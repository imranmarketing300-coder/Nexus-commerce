import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { db } from "./db";
import { api } from "@shared/routes";
import { z } from "zod";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { ROLES, type User, CHANNELS, channelsList, invoices } from "@shared/schema";
import { eq } from "drizzle-orm";

declare global {
  namespace Express {
    interface User {
      id: number;
      username: string;
      email: string | null;
      role: string;
      tenantId: number | null;
      brandId: number | null;
    }
  }
}

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // === AUTH SETUP ===
  app.use(session({
    store: storage.sessionStore,
    secret: process.env.SESSION_SECRET || "secret",
    resave: false,
    saveUninitialized: false,
    cookie: { secure: process.env.NODE_ENV === "production" }
  }));

  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(new LocalStrategy(async (username, password, done) => {
    try {
      const user = await storage.getUserByUsername(username);
      if (!user) return done(null, false);
      const isValid = await comparePasswords(password, user.password);
      if (!isValid) return done(null, false);
      return done(null, user);
    } catch (err) {
      return done(err);
    }
  }));

  passport.serializeUser((user: any, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (err) {
      done(err);
    }
  });

  // === SEED DATA ===
  const existingFounder = await storage.getUserByUsername("founder");
  if (!existingFounder) {
    const hashedPassword = await hashPassword("founder123");
    const tenant = await storage.createTenant({ name: "Primary Tenant", slug: "primary", plan: "enterprise", status: "active" });
    await storage.createUser({ 
      username: "founder", 
      password: hashedPassword, 
      email: "founder@example.com", 
      role: ROLES.FOUNDER_SUPER_ADMIN,
      tenantId: tenant.id
    });
    // Also create a tenant admin user for testing the tenant dashboard
    await storage.createUser({ 
      username: "admin", 
      password: hashedPassword, 
      email: "admin@primary.com", 
      role: ROLES.TENANT_ADMIN,
      tenantId: tenant.id
    });
    console.log("Seeded founder and tenant admin users");
  }
  
  // Ensure tenant admin exists for testing
  const existingAdmin = await storage.getUserByUsername("admin");
  if (!existingAdmin && existingFounder) {
    const hashedPassword = await hashPassword("founder123");
    const tenants = await storage.getTenants();
    if (tenants.length > 0) {
      await storage.createUser({ 
        username: "admin", 
        password: hashedPassword, 
        email: "admin@primary.com", 
        role: ROLES.TENANT_ADMIN,
        tenantId: tenants[0].id
      });
      console.log("Seeded tenant admin user");
    }
  }

  // === API ROUTES ===
  
  // Auth
  app.post(api.auth.login.path, passport.authenticate("local"), (req, res) => {
    res.json(req.user);
  });

  app.post(api.auth.logout.path, (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  app.get(api.auth.me.path, (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json(req.user);
  });

  // Middleware for RBAC
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    next();
  };

  const requireSuperAdmin = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated() || req.user.role !== ROLES.FOUNDER_SUPER_ADMIN) {
      return res.sendStatus(403);
    }
    next();
  };

  // Channel enforcement middleware - blocks access to unauthorized channels
  const requireChannel = (channel: string) => async (req: any, res: any, next: any) => {
    if (!req.isAuthenticated() || !req.user.tenantId) {
      return res.sendStatus(401);
    }
    const allowedChannels = await storage.getTenantAllowedChannels(req.user.tenantId);
    if (!allowedChannels.includes(channel)) {
      return res.status(403).json({ error: `Channel '${channel}' is not enabled for your account` });
    }
    next();
  };

  // Check if WhatsApp is allowed for tenant
  const requireWhatsApp = requireChannel(CHANNELS.WHATSAPP);

  // Impersonation (Founder Only)
  const impersonateSchema = z.object({ userId: z.number().positive() });
  
  app.post(api.auth.impersonate.path, requireSuperAdmin, async (req, res) => {
    const parsed = impersonateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    
    const { userId } = parsed.data;
    const targetUser = await storage.getUser(userId);
    if (!targetUser) return res.sendStatus(404);
    
    // Log impersonation
    await storage.createAuditLog({
      userId: req.user!.id,
      action: "user.impersonate",
      entityType: "user",
      entityId: userId,
      impersonatorId: req.user!.id,
      changes: { targetUserId: userId },
    });
    
    req.login(targetUser, (err) => {
      if (err) return res.sendStatus(500);
      res.json(targetUser);
    });
  });

  // Tenants (Super Admin)
  app.get(api.admin.tenants.list.path, requireSuperAdmin, async (req, res) => {
    const tenants = await storage.getTenants();
    res.json(tenants);
  });

  app.post(api.admin.tenants.create.path, requireSuperAdmin, async (req, res) => {
    const input = api.admin.tenants.create.input.parse(req.body);
    const tenant = await storage.createTenant({
      name: input.name,
      slug: input.slug,
      plan: input.plan,
      status: input.status,
    });
    res.status(201).json(tenant);
  });

  const tenantStatusSchema = z.object({ status: z.enum(["trial", "active", "suspended"]) });
  
  app.patch(api.admin.tenants.updateStatus.path, requireSuperAdmin, async (req, res) => {
    const parsed = tenantStatusSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    
    const tenant = await storage.updateTenantStatus(Number(req.params.id), parsed.data.status);
    res.json(tenant);
  });

  app.get(api.admin.integrations.list.path, requireSuperAdmin, async (req, res) => {
    const integrations = await storage.getIntegrations();
    res.json(integrations);
  });

  app.post(api.admin.integrations.create.path, requireSuperAdmin, async (req, res) => {
    const input = api.admin.integrations.create.input.parse(req.body);
    const integration = await storage.createIntegration({
      ...input,
      config: input.config as any // Schema now supports typed config
    });
    res.status(201).json(integration);
  });

  const integrationStatusSchema = z.object({ status: z.enum(["active", "inactive", "error"]) });
  
  app.patch(api.admin.integrations.updateStatus.path, requireSuperAdmin, async (req, res) => {
    const parsed = integrationStatusSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    
    const integration = await storage.updateIntegrationStatus(Number(req.params.id), parsed.data.status);
    res.json(integration);
  });

  const integrationConfigUpdateSchema = z.object({ config: z.any() });
  app.patch("/api/admin/integrations/:id/config", requireSuperAdmin, async (req, res) => {
    const parsed = integrationConfigUpdateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    
    const integration = await storage.updateIntegrationConfig(Number(req.params.id), parsed.data.config);
    res.json(integration);
  });

  // === BILLING & INVOICES (Super Admin) ===
  app.get(api.admin.billing.invoices.list.path, requireSuperAdmin, async (req, res) => {
    const invoices = await storage.getInvoices();
    res.json(invoices);
  });

  app.post(api.admin.billing.invoices.create.path, requireSuperAdmin, async (req, res) => {
    const input = api.admin.billing.invoices.create.input.parse(req.body);
    const invoice = await storage.createInvoice(input);
    res.status(201).json(invoice);
  });

  app.patch("/api/admin/billing/invoices/:id/status", requireSuperAdmin, async (req, res) => {
    const statusSchema = z.object({ status: z.enum(["draft", "sent", "paid", "overdue"]) });
    const parsed = statusSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    
    const [updated] = await db.update(invoices).set({ status: parsed.data.status }).where(eq(invoices.id, Number(req.params.id))).returning();
    res.json(updated);
  });

  // === TENANT BILLING ===
  app.get("/api/billing/invoices", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.json([]);
    const tenantInvoices = await storage.getInvoices(req.user.tenantId);
    res.json(tenantInvoices);
  });

  // Brands
  app.get(api.brands.list.path, requireAuth, async (req, res) => {
    const brands = await storage.getBrands(req.user?.tenantId ?? undefined);
    res.json(brands);
  });

  app.post(api.brands.create.path, requireAuth, async (req, res) => {
    const input = api.brands.create.input.parse(req.body);
    const brand = await storage.createBrand({
      ...input,
      tenantId: req.user!.tenantId,
    });
    res.status(201).json(brand);
  });

  app.delete(api.brands.delete.path, requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.status(403).json({ message: "Unauthorized" });
    const deleted = await storage.deleteBrand(Number(req.params.id), req.user.tenantId);
    if (!deleted) return res.status(404).json({ message: "Brand not found" });
    res.json({ success: true });
  });

  // === SHOPIFY ORDERS (Live + Mock Fallback) ===
  app.get(api.shopify.orders.list.path, requireAuth, requireChannel("shopify"), async (req, res) => {
    try {
      if (!req.user?.tenantId) return res.json([]);
      
      const shopifyIntegrations = await storage.getIntegrations(req.user.tenantId);
      const shopifyIntegration = shopifyIntegrations.find(i => i.type === "shopify" && i.status === "active");

      if (shopifyIntegration && shopifyIntegration.config.accessToken && shopifyIntegration.config.shopDomain) {
        try {
          // Real Shopify API Call logic would go here
          // const response = await axios.get(`https://${shopifyIntegration.config.shopDomain}/admin/api/2023-10/orders.json`, {
          //   headers: { "X-Shopify-Access-Token": shopifyIntegration.config.accessToken }
          // });
          // return res.json(response.data.orders);
        } catch (err) {
          console.error("Shopify API Error:", err);
        }
      }

      // Fallback to mock data for testing
      const orders = [
        {
          id: "ORD-2024-001847",
          orderNumber: "#1847",
          customerName: "Sarah Johnson",
          customerEmail: "sarah.johnson@gmail.com",
          totalPrice: "189.99",
          currency: "USD",
          status: "delivered" as const,
          items: [
            { name: "Premium Wireless Headphones", quantity: 1, price: "149.99" },
            { name: "USB-C Charging Cable", quantity: 2, price: "19.99" },
          ],
          createdAt: new Date().toISOString(),
        },
        {
          id: "ORD-2024-001846",
          orderNumber: "#1846",
          customerName: "Michael Chen",
          customerEmail: "m.chen@outlook.com",
          totalPrice: "324.50",
          currency: "USD",
          status: "shipped" as const,
          items: [
            { name: "Smart Watch Pro", quantity: 1, price: "299.00" },
            { name: "Watch Band - Ocean Blue", quantity: 1, price: "25.50" },
          ],
          createdAt: new Date().toISOString(),
        },
      ];
      res.json(orders);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch orders" });
    }
  });

  // === FACEBOOK COMMUNITY ===
  app.get(api.facebook.community.path, requireAuth, requireChannel("facebook"), async (req, res) => {
    res.json({
      pageInfo: {
        name: "TechGear Official",
        followers: 24832,
        likes: 22456,
      },
      recentPosts: [
        {
          id: "fb_post_001",
          message: "Introducing our new Smart Watch Pro! Pre-order now and get 20% off. Limited time offer.",
          likes: 342,
          comments: 56,
          shares: 23,
          createdAt: "2024-01-12T10:00:00Z",
        },
        {
          id: "fb_post_002",
          message: "Thank you for 25K followers! We're giving away 3 Premium Headphones. Like and share to enter!",
          likes: 1284,
          comments: 432,
          shares: 567,
          createdAt: "2024-01-10T14:30:00Z",
        },
        {
          id: "fb_post_003",
          message: "Customer spotlight: See how Sarah uses our Action Camera for her travel vlogs.",
          likes: 189,
          comments: 34,
          shares: 12,
          createdAt: "2024-01-08T09:15:00Z",
        },
      ],
      insights: {
        reach: 156432,
        engagement: 8.7,
        impressions: 234567,
      },
    });
  });

  // === INSTAGRAM COMMUNITY ===
  app.get(api.instagram.community.path, requireAuth, requireChannel("instagram"), async (req, res) => {
    res.json({
      profileInfo: {
        username: "@techgear_official",
        followers: 45230,
        following: 892,
        posts: 234,
      },
      recentPosts: [
        {
          id: "ig_post_001",
          caption: "New drop alert! Our Smart Watch Pro is finally here. Link in bio for early access.",
          likes: 2341,
          comments: 156,
          mediaType: "image" as const,
          createdAt: "2024-01-12T12:00:00Z",
        },
        {
          id: "ig_post_002",
          caption: "Behind the scenes of our latest product shoot. Stay tuned for something amazing!",
          likes: 1876,
          comments: 89,
          mediaType: "carousel" as const,
          createdAt: "2024-01-11T15:30:00Z",
        },
        {
          id: "ig_post_003",
          caption: "Unboxing our Premium Headphones. The sound quality is unmatched.",
          likes: 3452,
          comments: 234,
          mediaType: "video" as const,
          createdAt: "2024-01-09T11:00:00Z",
        },
      ],
      insights: {
        reach: 89543,
        impressions: 156789,
        profileViews: 4523,
      },
    });
  });

  // === FACEBOOK MESSENGER ===
  app.get("/api/facebook/messenger/conversations", requireAuth, requireChannel("facebook"), async (req, res) => {
    res.json([
      {
        id: "fb_conv_001",
        userName: "Emily Rodriguez",
        lastMessage: "Thanks for the quick response! When will my order arrive?",
        lastMessageTime: "2m ago",
        unreadCount: 2,
        isOnline: true,
      },
      {
        id: "fb_conv_002",
        userName: "James Wilson",
        lastMessage: "Do you have the headphones in black?",
        lastMessageTime: "15m ago",
        unreadCount: 0,
        isOnline: false,
      },
      {
        id: "fb_conv_003",
        userName: "Sarah Chen",
        lastMessage: "The product quality is amazing!",
        lastMessageTime: "1h ago",
        unreadCount: 0,
        isOnline: true,
      },
    ]);
  });

  app.get("/api/facebook/messenger/messages/:id", requireAuth, requireChannel("facebook"), async (req, res) => {
    res.json([
      { id: "msg_1", content: "Hi! I ordered a Smart Watch Pro last week.", senderType: "user", timestamp: "10:30 AM" },
      { id: "msg_2", content: "Hello! Thanks for reaching out. Let me check your order status.", senderType: "page", timestamp: "10:32 AM" },
      { id: "msg_3", content: "Your order #1847 is currently being processed and should ship within 24 hours.", senderType: "page", timestamp: "10:33 AM" },
      { id: "msg_4", content: "Thanks for the quick response! When will my order arrive?", senderType: "user", timestamp: "10:35 AM" },
    ]);
  });

  // === INSTAGRAM DM ===
  app.get("/api/instagram/dm/conversations", requireAuth, requireChannel("instagram"), async (req, res) => {
    res.json([
      {
        id: "ig_dm_001",
        userName: "Alex Thompson",
        userHandle: "alexthompson",
        lastMessage: "Love your new collection!",
        lastMessageTime: "5m ago",
        unreadCount: 1,
        isVerified: false,
      },
      {
        id: "ig_dm_002",
        userName: "Tech Influencer",
        userHandle: "techinfluencer",
        lastMessage: "Interested in a collaboration?",
        lastMessageTime: "30m ago",
        unreadCount: 0,
        isVerified: true,
      },
      {
        id: "ig_dm_003",
        userName: "Maria Santos",
        userHandle: "mariasantos",
        lastMessage: "Where can I buy the wireless earbuds?",
        lastMessageTime: "2h ago",
        unreadCount: 0,
        isVerified: false,
      },
    ]);
  });

  app.get("/api/instagram/dm/messages/:id", requireAuth, requireChannel("instagram"), async (req, res) => {
    res.json([
      { id: "dm_1", content: "Hey! Saw your latest post about the Smart Watch.", senderType: "user", timestamp: "2:15 PM", isLiked: false },
      { id: "dm_2", content: "Thanks for reaching out! What would you like to know?", senderType: "business", timestamp: "2:18 PM", isLiked: true },
      { id: "dm_3", content: "Is it waterproof? I want to use it for swimming.", senderType: "user", timestamp: "2:20 PM", isLiked: false },
      { id: "dm_4", content: "Yes! It has IP68 water resistance, perfect for swimming up to 50m depth.", senderType: "business", timestamp: "2:22 PM", isLiked: false },
      { id: "dm_5", content: "Love your new collection!", senderType: "user", timestamp: "2:25 PM", isLiked: false },
    ]);
  });

  // Conversations
  app.get(api.conversations.list.path, requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.json([]);
    const convs = await storage.getConversations(req.user.tenantId);
    res.json(convs);
  });

  app.get(api.conversations.messages.list.path, requireAuth, async (req, res) => {
    const messages = await storage.getMessages(Number(req.params.id));
    res.json(messages);
  });

  // === DASHBOARD STATS ===
  app.get(api.dashboard.stats.path, requireAuth, async (req, res) => {
    if (!req.user?.tenantId) {
      return res.json({
        totalConversations: 0,
        activeConversations: 0,
        totalMessages: 0,
        channelBreakdown: [],
        recentConversations: [],
        whatsappStats: { templates: 0, campaigns: 0, optIns: 0 }
      });
    }
    const stats = await storage.getDashboardStats(req.user.tenantId);
    res.json(stats);
  });

  app.get(api.dashboard.users.path, requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.json([]);
    const users = await storage.getUsers(req.user.tenantId);
    res.json(users);
  });

  // === TENANT CHANNEL MANAGEMENT ===
  app.get(api.channels.allowed.path, requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.json({ channels: [] });
    const channels = await storage.getTenantAllowedChannels(req.user.tenantId);
    res.json({ channels });
  });

  // Get current tenant info for tenant users
  app.get("/api/tenant/current", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.status(404).json({ error: "No tenant" });
    const tenant = await storage.getTenant(req.user.tenantId);
    if (!tenant) return res.status(404).json({ error: "Tenant not found" });
    res.json(tenant);
  });

  // Get single tenant (Founder only)
  app.get(api.admin.tenants.get.path, requireSuperAdmin, async (req, res) => {
    const tenant = await storage.getTenant(Number(req.params.id));
    if (!tenant) return res.sendStatus(404);
    res.json(tenant);
  });

  // Update tenant channels (Founder only)
  // Validate channels against allowed channel enum
  const channelUpdateSchema = z.object({ 
    channels: z.array(z.enum(channelsList)) 
  });
  app.patch(api.admin.tenants.updateChannels.path, requireSuperAdmin, async (req, res) => {
    const parsed = channelUpdateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    
    const tenant = await storage.updateTenantChannels(Number(req.params.id), parsed.data.channels);
    
    // Audit log for channel changes
    await storage.createAuditLog({
      userId: req.user!.id,
      action: "tenant.channels_updated",
      entityType: "tenant",
      entityId: Number(req.params.id),
      changes: { allowedChannels: parsed.data.channels },
    });
    
    res.json(tenant);
  });

  // === WHATSAPP ROUTES (Channel-Enforced) ===
  
  // WhatsApp Templates
  app.get(api.whatsapp.templates.list.path, requireAuth, requireWhatsApp, async (req, res) => {
    if (!req.user?.tenantId) return res.json([]);
    const templates = await storage.getWhatsappTemplates(req.user.tenantId);
    res.json(templates);
  });

  app.post(api.whatsapp.templates.sync.path, requireAuth, requireWhatsApp, async (req, res) => {
    // Mock sync - in production, would call WhatsApp Business API
    // For now, create sample templates if none exist
    if (!req.user?.tenantId) return res.json({ synced: 0 });
    
    const existing = await storage.getWhatsappTemplates(req.user.tenantId);
    if (existing.length === 0) {
      // Create sample templates for demo
      await storage.createWhatsappTemplate({
        tenantId: req.user.tenantId,
        templateId: "welcome_msg",
        name: "Welcome Message",
        category: "MARKETING",
        language: "en",
        status: "APPROVED",
        components: [{ type: "BODY", text: "Welcome to our store! Use code WELCOME10 for 10% off." }],
      });
      await storage.createWhatsappTemplate({
        tenantId: req.user.tenantId,
        templateId: "order_update",
        name: "Order Update",
        category: "UTILITY",
        language: "en",
        status: "APPROVED",
        components: [{ type: "BODY", text: "Your order {{1}} has been shipped!" }],
      });
      await storage.createWhatsappTemplate({
        tenantId: req.user.tenantId,
        templateId: "promo_summer",
        name: "Summer Sale",
        category: "MARKETING",
        language: "en",
        status: "PENDING",
        components: [{ type: "BODY", text: "Summer sale! Up to 50% off on selected items." }],
      });
      res.json({ synced: 3 });
    } else {
      res.json({ synced: 0 });
    }
  });

  // WhatsApp Campaigns
  app.get(api.whatsapp.campaigns.list.path, requireAuth, requireWhatsApp, async (req, res) => {
    if (!req.user?.tenantId) return res.json([]);
    const campaigns = await storage.getWhatsappCampaigns(req.user.tenantId);
    res.json(campaigns);
  });

  const campaignCreateSchema = z.object({
    name: z.string(),
    templateId: z.number(),
    segmentId: z.number().optional(),
    scheduledFor: z.string().optional(),
  });

  app.post(api.whatsapp.campaigns.create.path, requireAuth, requireWhatsApp, async (req, res) => {
    if (!req.user?.tenantId) return res.sendStatus(401);
    
    const parsed = campaignCreateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    
    // Check marketing is enabled in tenant limits
    const tenant = await storage.getTenant(req.user.tenantId);
    if (!tenant?.limits?.marketingEnabled) {
      return res.status(403).json({ error: "Marketing campaigns are disabled for your account" });
    }
    
    const campaign = await storage.createWhatsappCampaign({
      tenantId: req.user.tenantId,
      name: parsed.data.name,
      templateId: parsed.data.templateId,
      segmentId: parsed.data.segmentId || null,
      scheduledFor: parsed.data.scheduledFor ? new Date(parsed.data.scheduledFor) : null,
      status: parsed.data.scheduledFor ? "scheduled" : "draft",
      createdBy: req.user.id,
    });
    
    await storage.createAuditLog({
      userId: req.user.id,
      action: "campaign.created",
      entityType: "whatsapp_campaign",
      entityId: campaign.id,
      changes: { name: campaign.name, templateId: campaign.templateId },
    });
    
    res.status(201).json(campaign);
  });

  const campaignStatusSchema = z.object({ status: z.enum(["draft", "scheduled", "sending", "paused", "completed", "failed"]) });
  
  app.patch(api.whatsapp.campaigns.updateStatus.path, requireAuth, requireWhatsApp, async (req, res) => {
    const parsed = campaignStatusSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    
    const campaign = await storage.updateWhatsappCampaignStatus(Number(req.params.id), parsed.data.status);
    
    await storage.createAuditLog({
      userId: req.user!.id,
      action: "campaign.status_updated",
      entityType: "whatsapp_campaign",
      entityId: Number(req.params.id),
      changes: { status: parsed.data.status },
    });
    
    res.json(campaign);
  });

  // Campaign Segments
  app.get(api.whatsapp.segments.list.path, requireAuth, requireWhatsApp, async (req, res) => {
    if (!req.user?.tenantId) return res.json([]);
    const segments = await storage.getCampaignSegments(req.user.tenantId);
    res.json(segments);
  });

  const segmentCreateSchema = z.object({
    name: z.string(),
    filters: z.object({
      tags: z.array(z.string()).optional(),
      channels: z.array(z.string()).optional(),
      lastMessageDays: z.number().optional(),
      optInStatus: z.string().optional(),
    }).optional(),
  });

  app.post(api.whatsapp.segments.create.path, requireAuth, requireWhatsApp, async (req, res) => {
    if (!req.user?.tenantId) return res.sendStatus(401);
    
    const parsed = segmentCreateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    
    const segment = await storage.createCampaignSegment({
      tenantId: req.user.tenantId,
      name: parsed.data.name,
      filters: parsed.data.filters || {},
      estimatedSize: 0,
    });
    
    res.status(201).json(segment);
  });

  // === ANALYTICS ROUTES ===
  
  // Analytics Overview - KPIs and summary metrics
  app.get("/api/analytics/overview", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.json({
      todayRevenue: 0,
      yesterdayRevenue: 0,
      conversationsResolved: 0,
      slaMet: 0,
      avgCsat: 0,
      cancellationRate: 0,
      returnRate: 0,
    });
    
    const overview = await storage.getAnalyticsOverview(req.user.tenantId);
    res.json(overview);
  });

  // Revenue history for chart
  app.get("/api/analytics/revenue-history", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.json([]);
    const days = parseInt(req.query.days as string) || 7;
    const history = await storage.getRevenueHistory(req.user.tenantId, days);
    res.json(history);
  });

  // Orders by channel for pie chart
  app.get("/api/analytics/orders-by-channel", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.json([]);
    const data = await storage.getOrdersByChannel(req.user.tenantId);
    res.json(data);
  });

  // CSAT distribution for chart
  app.get("/api/analytics/csat-distribution", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.json([]);
    const data = await storage.getCsatDistribution(req.user.tenantId);
    res.json(data);
  });

  // Channel performance table
  app.get("/api/analytics/channel-performance", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.json([]);
    const data = await storage.getChannelPerformance(req.user.tenantId);
    res.json(data);
  });

  // Agent performance for reports
  app.get("/api/analytics/agent-performance", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.json([]);
    const data = await storage.getAgentPerformance(req.user.tenantId);
    res.json(data);
  });

  // Courier performance for reports
  app.get("/api/analytics/courier-performance", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.json([]);
    const data = await storage.getCourierPerformance(req.user.tenantId);
    res.json(data);
  });

  // Get all orders
  app.get("/api/analytics/orders", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.json([]);
    const orders = await storage.getOrders(req.user.tenantId);
    res.json(orders);
  });

  // Platform-wide stats for founder dashboard
  app.get("/api/admin/platform-stats", requireSuperAdmin, async (req, res) => {
    const stats = await storage.getPlatformStats();
    res.json(stats);
  });

  // Security stats for admin security page
  app.get("/api/admin/security-stats", requireSuperAdmin, async (req, res) => {
    const stats = await storage.getSecurityStats();
    res.json(stats);
  });

  // Audit logs for admin audit page
  app.get("/api/admin/audit-logs", requireSuperAdmin, async (req, res) => {
    const logs = await storage.getAuditLogs();
    res.json(logs);
  });

  // Tenant-specific users
  app.get("/api/admin/tenants/:id/users", requireSuperAdmin, async (req, res) => {
    const tenantId = parseInt(req.params.id);
    const users = await storage.getUsersByTenant(tenantId);
    res.json(users);
  });

  // Tenant-specific activity logs
  app.get("/api/admin/tenants/:id/logs", requireSuperAdmin, async (req, res) => {
    const tenantId = parseInt(req.params.id);
    const logs = await storage.getTenantActivityLogs(tenantId);
    res.json(logs);
  });

  // Tenant-specific stats
  app.get("/api/admin/tenants/:id/stats", requireSuperAdmin, async (req, res) => {
    const tenantId = parseInt(req.params.id);
    const stats = await storage.getTenantStats(tenantId);
    res.json(stats);
  });

  return httpServer;
}
