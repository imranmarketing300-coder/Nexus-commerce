import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { db, testConnection } from "./db";
import { api } from "@shared/routes";
import { z } from "zod";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { ROLES, type User, CHANNELS, channelsList, invoices, insertCourierAccountSchema } from "@shared/schema";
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
  // Test database connection on startup
  console.log("Testing database connection...");
  await testConnection();

  // === AUTH SETUP ===
  // Trust proxy for production (Replit uses reverse proxy)
  if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
  }

  app.use(session({
    store: storage.sessionStore,
    secret: process.env.SESSION_SECRET || "secret",
    resave: false,
    saveUninitialized: false,
    cookie: { 
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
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
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Please log in to continue" });
    }
    if (req.user.role !== ROLES.FOUNDER_SUPER_ADMIN) {
      return res.status(403).json({ error: "Access denied. Founder access required." });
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
    try {
      const { name, slug, plan, allowedChannels } = req.body;
      
      if (!name || !slug) {
        return res.status(400).json({ error: "Name and slug are required" });
      }

      const defaultChannelsByPlan: Record<string, string[]> = {
        free: ["whatsapp"],
        pro: ["whatsapp", "facebook", "instagram"],
        enterprise: ["whatsapp", "facebook", "instagram", "shopify"],
      };

      const finalPlan = plan || "free";
      const finalChannels = allowedChannels?.length > 0 
        ? allowedChannels 
        : defaultChannelsByPlan[finalPlan] || ["whatsapp"];

      const tenant = await storage.createTenant({
        name,
        slug,
        plan: finalPlan,
        status: "active",
        allowedChannels: finalChannels,
      });
      res.status(201).json(tenant);
    } catch (err: any) {
      console.error("Create tenant error:", err);
      if (err.code === "23505") {
        return res.status(400).json({ error: "A tenant with this slug already exists" });
      }
      res.status(500).json({ error: "Failed to create tenant" });
    }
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

  // === SHOPIFY ORDERS (Real Data Only) ===
  app.get(api.shopify.orders.list.path, requireAuth, requireChannel("shopify"), async (req, res) => {
    try {
      if (!req.user?.tenantId) return res.json([]);
      
      // Support brand filtering via query parameter
      const brandId = req.query.brandId ? parseInt(req.query.brandId as string) : undefined;
      
      // Fetch Shopify orders from database (synced from Shopify API)
      const allOrders = await storage.getOrders(req.user.tenantId, brandId);
      const shopifyOrders = allOrders.filter(order => order.channel === "shopify");
      
      res.json(shopifyOrders);
    } catch (err) {
      console.error("Error fetching Shopify orders:", err);
      res.status(500).json({ error: "Failed to fetch orders" });
    }
  });

  // Get single order by ID
  app.get("/api/shopify/orders/:id", requireAuth, requireChannel("shopify"), async (req, res) => {
    try {
      if (!req.user?.tenantId) return res.status(403).json({ error: "Unauthorized" });
      
      const order = await storage.getOrder(Number(req.params.id), req.user.tenantId);
      if (!order) return res.status(404).json({ error: "Order not found" });
      
      res.json(order);
    } catch (err) {
      console.error("Error fetching order:", err);
      res.status(500).json({ error: "Failed to fetch order" });
    }
  });

  // Update order (status, notes, tags) and sync to Shopify
  app.patch("/api/shopify/orders/:id", requireAuth, requireChannel("shopify"), async (req, res) => {
    try {
      if (!req.user?.tenantId) return res.status(403).json({ error: "Unauthorized" });
      
      const orderId = Number(req.params.id);
      
      // Validate request body with zod
      const orderUpdateSchema = z.object({
        status: z.enum(["pending", "paid", "shipped", "delivered", "cancelled", "refunded"]).optional(),
        notes: z.string().max(5000).transform(s => s.trim()).optional(),
        tags: z.array(
          z.string().min(1).max(100).transform(s => s.trim()).refine(s => s.length > 0 && !s.includes(":"), {
            message: "Tags must be non-empty and cannot contain colons"
          })
        ).max(50).optional(),
      }).strict();
      
      const parseResult = orderUpdateSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "Invalid request data", details: parseResult.error.format() });
      }
      
      const { status, notes, tags } = parseResult.data;
      
      // Get order first to verify ownership
      const order = await storage.getOrder(orderId, req.user.tenantId);
      if (!order) return res.status(404).json({ error: "Order not found" });
      
      // Canonicalize tags: trim, lowercase, deduplicate
      const canonicalizeTags = (tagList: string[]): string[] => {
        const normalized = tagList.map(t => t.trim().toLowerCase()).filter(t => t.length > 0);
        return Array.from(new Set(normalized));
      };
      
      // Update order locally with only validated fields
      const updateData: { status?: string; notes?: string; tags?: string[] } = {};
      if (status !== undefined) updateData.status = status;
      if (notes !== undefined) updateData.notes = notes;
      
      // Build canonical tags - merge existing, new, and status tag
      const existingTags = order.tags || [];
      // Convert legacy colon-format status tags to hyphen format and remove them
      const cleanedExisting = existingTags
        .filter(t => !t.startsWith("status:") && !t.startsWith("status-"))
        .map(t => t.trim().toLowerCase())
        .filter(t => t.length > 0);
      
      // Determine which status to use - new status if provided, otherwise keep existing
      const effectiveStatus = status ?? order.status;
      
      if (tags !== undefined) {
        const newTags = canonicalizeTags(tags);
        const allTags = Array.from(new Set([...cleanedExisting, ...newTags]));
        // Always include status tag to maintain consistency
        allTags.push(`status-${effectiveStatus}`);
        updateData.tags = allTags;
      } else if (status !== undefined) {
        // Status changed but no tags provided - add status tag to existing
        const allTags = Array.from(new Set([...cleanedExisting, `status-${status}`]));
        updateData.tags = allTags;
      }
      
      const updatedOrder = await storage.updateOrder(orderId, req.user.tenantId, updateData);
      if (!updatedOrder) return res.status(500).json({ error: "Failed to update order" });
      
      // Sync to Shopify using the canonical updated order data
      if (order.externalOrderId) {
        try {
          const integration = await storage.getIntegrationByType(req.user.tenantId, "shopify");
          const configSchema = z.object({ shopDomain: z.string(), accessToken: z.string() });
          const configResult = configSchema.safeParse(integration?.config);
          
          if (configResult.success) {
            const config = configResult.data;
            
            // Build Shopify update payload from updated order
            const shopifyPayload: any = { order: {} };
            
            // Add notes to Shopify
            if (notes !== undefined) {
              shopifyPayload.order.note = updatedOrder.notes || "";
            }
            
            // Add tags to Shopify from the canonical updated order
            if (tags !== undefined && updatedOrder.tags) {
              // Include status tag if status changed
              const allTags = [...updatedOrder.tags];
              if (status && !allTags.includes(`status-${status}`)) {
                allTags.push(`status-${status}`);
              }
              shopifyPayload.order.tags = allTags.join(", ");
            } else if (status) {
              // Just add status tag
              shopifyPayload.order.tags = `status-${status}`;
            }
            
            // Only call Shopify if we have something to update
            if (shopifyPayload.order.note !== undefined || shopifyPayload.order.tags !== undefined) {
              const shopifyResponse = await fetch(
                `https://${config.shopDomain}/admin/api/2024-01/orders/${order.externalOrderId}.json`,
                {
                  method: "PUT",
                  headers: {
                    "X-Shopify-Access-Token": config.accessToken,
                    "Content-Type": "application/json",
                  },
                  body: JSON.stringify(shopifyPayload),
                }
              );
              
              if (!shopifyResponse.ok) {
                console.error("Shopify update failed:", await shopifyResponse.text());
                // Still return success as local update worked
              }
            }
          }
        } catch (shopifyErr) {
          console.error("Error syncing to Shopify:", shopifyErr);
          // Don't fail the request - local update succeeded
        }
      }
      
      res.json(updatedOrder);
    } catch (err) {
      console.error("Error updating order:", err);
      res.status(500).json({ error: "Failed to update order" });
    }
  });

  // Confirm order action
  app.post("/api/shopify/orders/:id/confirm", requireAuth, requireChannel("shopify"), async (req, res) => {
    try {
      if (!req.user?.tenantId) return res.status(403).json({ error: "Unauthorized" });
      
      const orderId = Number(req.params.id);
      const order = await storage.getOrder(orderId, req.user.tenantId);
      if (!order) return res.status(404).json({ error: "Order not found" });
      
      // Business rule: can only confirm pending orders
      if (order.status === "cancelled" || order.status === "refunded") {
        return res.status(400).json({ error: "Cannot confirm a cancelled or refunded order" });
      }
      if (order.status !== "pending") {
        return res.status(400).json({ error: "Order is already confirmed" });
      }
      
      // Deduplicate tags
      const existingTags = order.tags || [];
      const newTags = ["confirmed", `confirmed_at:${new Date().toISOString()}`];
      const mergedTags = Array.from(new Set([...existingTags, ...newTags]));
      
      // Update status to confirmed
      const updatedOrder = await storage.updateOrder(orderId, req.user.tenantId, { 
        status: "paid",
        tags: mergedTags
      });
      
      // Sync confirmation to Shopify using updated tags
      if (order.externalOrderId && updatedOrder?.tags) {
        try {
          const integration = await storage.getIntegrationByType(req.user.tenantId, "shopify");
          const configSchema = z.object({ shopDomain: z.string(), accessToken: z.string() });
          const configResult = configSchema.safeParse(integration?.config);
          
          if (configResult.success) {
            const config = configResult.data;
            
            await fetch(
              `https://${config.shopDomain}/admin/api/2024-01/orders/${order.externalOrderId}.json`,
              {
                method: "PUT",
                headers: {
                  "X-Shopify-Access-Token": config.accessToken,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  order: {
                    tags: updatedOrder.tags.join(", ")
                  }
                }),
              }
            );
          }
        } catch (shopifyErr) {
          console.error("Error syncing confirmation to Shopify:", shopifyErr);
        }
      }
      
      res.json(updatedOrder);
    } catch (err) {
      console.error("Error confirming order:", err);
      res.status(500).json({ error: "Failed to confirm order" });
    }
  });

  // Cancel order action
  app.post("/api/shopify/orders/:id/cancel", requireAuth, requireChannel("shopify"), async (req, res) => {
    try {
      if (!req.user?.tenantId) return res.status(403).json({ error: "Unauthorized" });
      
      const orderId = Number(req.params.id);
      
      // Validate request body
      const cancelSchema = z.object({
        reason: z.string().max(500).optional(),
      }).strict();
      
      const parseResult = cancelSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "Invalid request data", details: parseResult.error.format() });
      }
      
      const { reason } = parseResult.data;
      
      const order = await storage.getOrder(orderId, req.user.tenantId);
      if (!order) return res.status(404).json({ error: "Order not found" });
      
      // Business rule: can only cancel non-cancelled/refunded orders
      if (order.status === "cancelled") {
        return res.status(400).json({ error: "Order is already cancelled" });
      }
      if (order.status === "refunded") {
        return res.status(400).json({ error: "Cannot cancel a refunded order" });
      }
      if (order.status === "delivered") {
        return res.status(400).json({ error: "Cannot cancel a delivered order - please initiate a refund instead" });
      }
      
      // Deduplicate tags
      const existingTags = order.tags || [];
      const cancelTags = ["cancelled", `cancelled_at:${new Date().toISOString()}`];
      if (reason) cancelTags.push(`cancel_reason:${reason.replace(/:/g, "-")}`); // Sanitize colon from reason
      const mergedTags = Array.from(new Set([...existingTags, ...cancelTags]));
      
      const cancelNote = reason || "Customer requested cancellation";
      const updatedOrder = await storage.updateOrder(orderId, req.user.tenantId, { 
        status: "cancelled",
        tags: mergedTags,
        notes: order.notes ? `${order.notes}\n\nCancelled: ${cancelNote}` : `Cancelled: ${cancelNote}`
      });
      
      // Sync cancellation to Shopify
      if (order.externalOrderId) {
        try {
          const integration = await storage.getIntegrationByType(req.user.tenantId, "shopify");
          const configSchema = z.object({ shopDomain: z.string(), accessToken: z.string() });
          const configResult = configSchema.safeParse(integration?.config);
          
          if (configResult.success) {
            const config = configResult.data;
            
            // Cancel order in Shopify
            await fetch(
              `https://${config.shopDomain}/admin/api/2024-01/orders/${order.externalOrderId}/cancel.json`,
              {
                method: "POST",
                headers: {
                  "X-Shopify-Access-Token": config.accessToken,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  reason: reason || "customer",
                  email: true
                }),
              }
            );
          }
        } catch (shopifyErr) {
          console.error("Error syncing cancellation to Shopify:", shopifyErr);
        }
      }
      
      res.json(updatedOrder);
    } catch (err) {
      console.error("Error cancelling order:", err);
      res.status(500).json({ error: "Failed to cancel order" });
    }
  });

  // === FACEBOOK COMMUNITY (Real Data Only) ===
  app.get(api.facebook.community.path, requireAuth, requireChannel("facebook"), async (req, res) => {
    // Return empty state - no data until Facebook is connected
    res.json({
      pageInfo: { name: "", followers: 0, likes: 0 },
      recentPosts: [],
      insights: { reach: 0, engagement: 0, impressions: 0 },
    });
  });

  // === INSTAGRAM COMMUNITY (Real Data Only) ===
  app.get(api.instagram.community.path, requireAuth, requireChannel("instagram"), async (req, res) => {
    // Return empty state - no data until Instagram is connected
    res.json({
      profileInfo: { username: "", followers: 0, following: 0, posts: 0 },
      recentPosts: [],
      insights: { reach: 0, impressions: 0, profileViews: 0 },
    });
  });

  // === FACEBOOK MESSENGER (Real Data Only) ===
  app.get("/api/facebook/messenger/conversations", requireAuth, requireChannel("facebook"), async (req, res) => {
    // Return empty array - no conversations until Facebook is connected
    res.json([]);
  });

  app.get("/api/facebook/messenger/messages/:id", requireAuth, requireChannel("facebook"), async (req, res) => {
    // Return empty array - no messages until Facebook is connected
    res.json([]);
  });

  // === INSTAGRAM DM (Real Data Only) ===
  app.get("/api/instagram/dm/conversations", requireAuth, requireChannel("instagram"), async (req, res) => {
    // Return empty array - no conversations until Instagram is connected
    res.json([]);
  });

  app.get("/api/instagram/dm/messages/:id", requireAuth, requireChannel("instagram"), async (req, res) => {
    // Return empty array - no messages until Instagram is connected
    res.json([]);
  });

  // Conversations
  app.get(api.conversations.list.path, requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.json([]);
    const brandId = req.query.brandId ? parseInt(req.query.brandId as string) : undefined;
    const convs = await storage.getConversations(req.user.tenantId, brandId);
    res.json(convs);
  });

  app.get(api.conversations.messages.list.path, requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.status(403).json({ message: "Tenant not found" });
    
    // Verify conversation belongs to the requesting user's tenant
    const conversation = await storage.getConversation(Number(req.params.id), req.user.tenantId);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }
    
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
    const brandId = req.query.brandId ? parseInt(req.query.brandId as string) : undefined;
    const orders = await storage.getOrders(req.user.tenantId, brandId);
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

  // === COURIER ACCOUNTS (Tenant-facing) ===
  // Get all courier accounts for current tenant
  app.get("/api/courier-accounts", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.json([]);
    const accounts = await storage.getCourierAccounts(req.user.tenantId);
    res.json(accounts);
  });

  // Get single courier account
  app.get("/api/courier-accounts/:id", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.status(403).json({ message: "Tenant not found" });
    const account = await storage.getCourierAccount(parseInt(req.params.id), req.user.tenantId);
    if (!account) return res.status(404).json({ message: "Courier account not found" });
    res.json(account);
  });

  // Create courier account with validation
  app.post("/api/courier-accounts", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.status(403).json({ message: "Tenant not found" });
    
    const validationResult = insertCourierAccountSchema.safeParse({ ...req.body, tenantId: req.user.tenantId });
    if (!validationResult.success) {
      return res.status(400).json({ message: "Invalid data", errors: validationResult.error.errors });
    }
    
    const account = await storage.createCourierAccount(validationResult.data);
    res.json(account);
  });

  // Update courier account with validation
  app.patch("/api/courier-accounts/:id", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.status(403).json({ message: "Tenant not found" });
    
    const existing = await storage.getCourierAccount(parseInt(req.params.id), req.user.tenantId);
    if (!existing) return res.status(404).json({ message: "Courier account not found" });
    
    // Strip tenantId and id from update payload to prevent cross-tenant hijacking
    const { tenantId, id, ...safeUpdateData } = req.body;
    
    const account = await storage.updateCourierAccount(parseInt(req.params.id), req.user.tenantId, safeUpdateData);
    if (!account) return res.status(404).json({ message: "Courier account not found" });
    res.json(account);
  });

  // Delete courier account with validation
  app.delete("/api/courier-accounts/:id", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.status(403).json({ message: "Tenant not found" });
    
    const existing = await storage.getCourierAccount(parseInt(req.params.id), req.user.tenantId);
    if (!existing) return res.status(404).json({ message: "Courier account not found" });
    
    await storage.deleteCourierAccount(parseInt(req.params.id), req.user.tenantId);
    res.json({ success: true });
  });

  // === TENANT INTEGRATIONS (Self-service) ===
  // Get all integrations for current tenant
  app.get("/api/integrations", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.json([]);
    const list = await storage.getIntegrations(req.user.tenantId);
    res.json(list);
  });

  // Get Shopify integration for current tenant
  app.get("/api/integrations/shopify", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.status(403).json({ message: "Tenant not found" });
    const integration = await storage.getIntegrationByType(req.user.tenantId, "shopify");
    res.json(integration || null);
  });

  // Helper function to fetch orders from Shopify
  async function fetchShopifyOrders(shopDomain: string, accessToken: string, tenantId: number, brandId?: number): Promise<number> {
    try {
      // Fetch last 250 orders (Shopify API limit per request), then paginate for more
      let allOrders: any[] = [];
      let pageInfo: string | null = null;
      const limit = 250;
      
      // Fetch up to 2 pages (500 orders max)
      for (let page = 0; page < 2 && allOrders.length < 500; page++) {
        let url = `https://${shopDomain}/admin/api/2024-01/orders.json?limit=${limit}&status=any`;
        if (pageInfo) {
          url = `https://${shopDomain}/admin/api/2024-01/orders.json?limit=${limit}&page_info=${pageInfo}`;
        }
        
        const response = await fetch(url, {
          headers: {
            "X-Shopify-Access-Token": accessToken,
            "Content-Type": "application/json",
          },
        });
        
        if (!response.ok) break;
        
        const data = await response.json();
        if (!data.orders || data.orders.length === 0) break;
        
        allOrders = allOrders.concat(data.orders);
        
        // Check for next page
        const linkHeader = response.headers.get("Link");
        if (linkHeader && linkHeader.includes('rel="next"')) {
          const match = linkHeader.match(/page_info=([^>]+)>; rel="next"/);
          pageInfo = match ? match[1] : null;
        } else {
          break;
        }
      }
      
      // Transform Shopify orders to our format
      const ordersToInsert = allOrders.slice(0, 500).map((shopifyOrder: any) => ({
        tenantId,
        brandId,
        externalOrderId: String(shopifyOrder.id),
        customerName: shopifyOrder.customer 
          ? `${shopifyOrder.customer.first_name || ""} ${shopifyOrder.customer.last_name || ""}`.trim() || "Guest"
          : "Guest",
        customerEmail: shopifyOrder.customer?.email || null,
        customerPhone: shopifyOrder.customer?.phone || shopifyOrder.shipping_address?.phone || null,
        channel: "shopify",
        source: "shopify_import",
        status: mapShopifyStatus(shopifyOrder.fulfillment_status, shopifyOrder.cancelled_at),
        paymentStatus: mapShopifyPaymentStatus(shopifyOrder.financial_status),
        amount: shopifyOrder.total_price || "0",
        currency: shopifyOrder.currency || "USD",
        createdAt: new Date(shopifyOrder.created_at),
      }));
      
      return await storage.upsertShopifyOrders(tenantId, ordersToInsert, brandId);
    } catch (error) {
      console.error("Error fetching Shopify orders:", error);
      return 0;
    }
  }
  
  function mapShopifyStatus(fulfillmentStatus: string | null, cancelledAt: string | null): string {
    if (cancelledAt) return "cancelled";
    switch (fulfillmentStatus) {
      case "fulfilled": return "delivered";
      case "partial": return "shipped";
      case null: return "pending";
      default: return "pending";
    }
  }
  
  function mapShopifyPaymentStatus(financialStatus: string): string {
    switch (financialStatus) {
      case "paid": return "paid";
      case "refunded": case "partially_refunded": return "refunded";
      case "pending": case "authorized": return "pending";
      default: return "pending";
    }
  }

  // Helper function to fetch customers from Shopify
  async function fetchShopifyCustomers(shopDomain: string, accessToken: string, tenantId: number, brandId?: number): Promise<number> {
    try {
      let allCustomers: any[] = [];
      let pageInfo: string | null = null;
      const limit = 250;
      
      // Fetch up to 2 pages (500 customers max)
      for (let page = 0; page < 2 && allCustomers.length < 500; page++) {
        let url = `https://${shopDomain}/admin/api/2024-01/customers.json?limit=${limit}`;
        if (pageInfo) {
          url = `https://${shopDomain}/admin/api/2024-01/customers.json?limit=${limit}&page_info=${pageInfo}`;
        }
        
        const response = await fetch(url, {
          headers: {
            "X-Shopify-Access-Token": accessToken,
            "Content-Type": "application/json",
          },
        });
        
        if (!response.ok) break;
        
        const data = await response.json();
        if (!data.customers || data.customers.length === 0) break;
        
        allCustomers = allCustomers.concat(data.customers);
        
        const linkHeader = response.headers.get("Link");
        if (linkHeader && linkHeader.includes('rel="next"')) {
          const match = linkHeader.match(/page_info=([^>]+)>; rel="next"/);
          pageInfo = match ? match[1] : null;
        } else {
          break;
        }
      }
      
      // Transform Shopify customers to our format
      const customersToInsert = allCustomers.slice(0, 500).map((shopifyCustomer: any) => {
        const defaultAddress = shopifyCustomer.default_address || {};
        return {
          tenantId,
          brandId,
          externalCustomerId: String(shopifyCustomer.id),
          source: "shopify" as const,
          firstName: shopifyCustomer.first_name || null,
          lastName: shopifyCustomer.last_name || null,
          email: shopifyCustomer.email || null,
          phone: shopifyCustomer.phone || defaultAddress.phone || null,
          address1: defaultAddress.address1 || null,
          address2: defaultAddress.address2 || null,
          city: defaultAddress.city || null,
          province: defaultAddress.province || null,
          country: defaultAddress.country || null,
          zip: defaultAddress.zip || null,
          totalOrders: shopifyCustomer.orders_count || 0,
          totalSpent: shopifyCustomer.total_spent || "0",
          currency: shopifyCustomer.currency || "USD",
          acceptsMarketing: shopifyCustomer.accepts_marketing || false,
          tags: shopifyCustomer.tags || null,
          note: shopifyCustomer.note || null,
          lastOrderAt: shopifyCustomer.last_order_id ? new Date() : null,
          createdAt: new Date(shopifyCustomer.created_at),
        };
      });
      
      return await storage.upsertShopifyCustomers(tenantId, customersToInsert, brandId);
    } catch (error) {
      console.error("Error fetching Shopify customers:", error);
      return 0;
    }
  }

  // Connect Shopify store (create or update integration)
  app.post("/api/integrations/shopify", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.status(403).json({ message: "Tenant not found" });
    
    const { shopDomain, accessToken, apiKey, apiSecret } = req.body;
    if (!shopDomain || !accessToken) {
      return res.status(400).json({ message: "Shop domain and access token are required" });
    }

    // Validate Shopify domain to prevent SSRF attacks
    const shopifyDomainPattern = /^[a-zA-Z0-9][a-zA-Z0-9-]*\.myshopify\.com$/;
    if (!shopifyDomainPattern.test(shopDomain)) {
      return res.status(400).json({ 
        message: "Invalid Shopify domain. Must be in format: yourstore.myshopify.com" 
      });
    }

    const existing = await storage.getIntegrationByType(req.user.tenantId, "shopify");
    
    // Get brandId from request body (optional) or user's default brand
    const brandId = req.body.brandId || req.user.brandId;
    
    if (existing) {
      // Update existing integration
      const updated = await storage.updateIntegrationConfigByTenant(existing.id, req.user.tenantId, {
        shopDomain,
        accessToken,
        apiKey: apiKey || "",
        apiSecret: apiSecret || "",
      });
      
      // Log the action
      await storage.createAuditLog({
        userId: req.user.id,
        action: "updated",
        entityType: "shopify_integration",
        entityId: existing.id,
        changes: { shopDomain },
      });
      
      // Fetch orders and customers in background (don't wait for response)
      const tenantId = req.user.tenantId;
      const integrationBrandId = existing.brandId || brandId;
      Promise.all([
        fetchShopifyOrders(shopDomain, accessToken, tenantId, integrationBrandId),
        fetchShopifyCustomers(shopDomain, accessToken, tenantId, integrationBrandId)
      ]).then(([ordersCount, customersCount]) => {
        console.log(`Synced ${ordersCount} orders and ${customersCount} customers for tenant ${tenantId}, brand ${integrationBrandId}`);
      });
      
      return res.json({ ...updated, ordersSyncing: true, customersSyncing: true });
    }

    // Create new integration
    const newIntegration = await storage.createIntegration({
      type: "shopify",
      tenantId: req.user.tenantId,
      brandId: brandId || undefined,
      config: {
        shopDomain,
        accessToken,
        apiKey: apiKey || "",
        apiSecret: apiSecret || "",
      },
      status: "active",
    });

    await storage.createAuditLog({
      userId: req.user.id,
      action: "created",
      entityType: "shopify_integration",
      entityId: newIntegration.id,
      changes: { shopDomain },
    });

    // Fetch orders and customers in background (don't wait for response)
    const tenantId = req.user.tenantId;
    const newIntegrationBrandId = newIntegration.brandId || brandId;
    Promise.all([
      fetchShopifyOrders(shopDomain, accessToken, tenantId, newIntegrationBrandId),
      fetchShopifyCustomers(shopDomain, accessToken, tenantId, newIntegrationBrandId)
    ]).then(([ordersCount, customersCount]) => {
      console.log(`Synced ${ordersCount} orders and ${customersCount} customers for tenant ${tenantId}, brand ${newIntegrationBrandId}`);
    });

    res.json({ ...newIntegration, ordersSyncing: true, customersSyncing: true });
  });

  // Disconnect Shopify store
  app.delete("/api/integrations/shopify", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.status(403).json({ message: "Tenant not found" });
    
    const existing = await storage.getIntegrationByType(req.user.tenantId, "shopify");
    if (!existing) return res.status(404).json({ message: "Shopify integration not found" });
    
    await storage.deleteIntegration(existing.id, req.user.tenantId);
    
    await storage.createAuditLog({
      userId: req.user.id,
      action: "deleted",
      entityType: "shopify_integration",
      entityId: existing.id,
      changes: null,
    });
    
    res.json({ success: true });
  });

  // Test Shopify connection
  app.post("/api/integrations/shopify/test", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.status(403).json({ message: "Tenant not found" });
    
    const { shopDomain, accessToken } = req.body;
    if (!shopDomain || !accessToken) {
      return res.status(400).json({ success: false, message: "Shop domain and access token are required" });
    }

    // Validate Shopify domain to prevent SSRF attacks
    const shopifyDomainPattern = /^[a-zA-Z0-9][a-zA-Z0-9-]*\.myshopify\.com$/;
    if (!shopifyDomainPattern.test(shopDomain)) {
      return res.status(400).json({ 
        success: false, 
        message: "Invalid Shopify domain. Must be in format: yourstore.myshopify.com" 
      });
    }

    try {
      // Test the Shopify API connection
      const response = await fetch(`https://${shopDomain}/admin/api/2024-01/shop.json`, {
        headers: {
          "X-Shopify-Access-Token": accessToken,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const data = await response.json();
        res.json({ success: true, shop: data.shop });
      } else {
        const errorText = await response.text();
        res.json({ success: false, message: `Failed to connect: ${response.status} - ${errorText}` });
      }
    } catch (error: any) {
      res.json({ success: false, message: error.message || "Connection failed" });
    }
  });

  // === CUSTOMER MANAGEMENT ===
  // Get all customers for tenant (optionally filtered by brand)
  app.get("/api/customers", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.json([]);
    const brandId = req.query.brandId ? parseInt(req.query.brandId as string) : undefined;
    const customerList = await storage.getCustomers(req.user.tenantId, brandId);
    res.json(customerList);
  });

  // Get single customer
  app.get("/api/customers/:id", requireAuth, async (req, res) => {
    if (!req.user?.tenantId) return res.status(403).json({ message: "Tenant not found" });
    const customer = await storage.getCustomer(parseInt(req.params.id), req.user.tenantId);
    if (!customer) return res.status(404).json({ message: "Customer not found" });
    res.json(customer);
  });

  // Get Shopify customers specifically
  app.get("/api/shopify/customers", requireAuth, requireChannel("shopify"), async (req, res) => {
    if (!req.user?.tenantId) return res.json([]);
    const allCustomers = await storage.getCustomers(req.user.tenantId);
    const shopifyCustomers = allCustomers.filter(c => c.source === "shopify");
    res.json(shopifyCustomers);
  });

  return httpServer;
}
