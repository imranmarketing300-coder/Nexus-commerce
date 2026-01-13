import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { ROLES } from "@shared/schema";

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
  const existingUser = await storage.getUserByUsername("founder");
  if (!existingUser) {
    const hashedPassword = await hashPassword("founder123");
    const tenant = await storage.createTenant({ name: "Primary Tenant", slug: "primary", plan: "enterprise", status: "active" });
    await storage.createUser({ 
      username: "founder", 
      password: hashedPassword, 
      email: "founder@example.com", 
      role: ROLES.FOUNDER_SUPER_ADMIN,
      tenantId: tenant.id
    });
    console.log("Seeded founder user");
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
    const tenant = await storage.createTenant(input);
    res.status(201).json(tenant);
  });

  const tenantStatusSchema = z.object({ status: z.enum(["trial", "active", "suspended"]) });
  
  app.patch(api.admin.tenants.updateStatus.path, requireSuperAdmin, async (req, res) => {
    const parsed = tenantStatusSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    
    const tenant = await storage.updateTenantStatus(Number(req.params.id), parsed.data.status);
    res.json(tenant);
  });

  // Integrations (Super Admin)
  app.get(api.admin.integrations.list.path, requireSuperAdmin, async (req, res) => {
    const integrations = await storage.getIntegrations();
    res.json(integrations);
  });

  app.post(api.admin.integrations.create.path, requireSuperAdmin, async (req, res) => {
    const input = api.admin.integrations.create.input.parse(req.body);
    const integration = await storage.createIntegration(input);
    res.status(201).json(integration);
  });

  const integrationStatusSchema = z.object({ status: z.enum(["active", "inactive", "error"]) });
  
  app.patch(api.admin.integrations.updateStatus.path, requireSuperAdmin, async (req, res) => {
    const parsed = integrationStatusSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    
    const integration = await storage.updateIntegrationStatus(Number(req.params.id), parsed.data.status);
    res.json(integration);
  });

  // Billing (Super Admin)
  app.get(api.admin.billing.invoices.list.path, requireSuperAdmin, async (req, res) => {
    const invoices = await storage.getInvoices();
    res.json(invoices);
  });

  app.post(api.admin.billing.invoices.create.path, requireSuperAdmin, async (req, res) => {
    const input = api.admin.billing.invoices.create.input.parse(req.body);
    const invoice = await storage.createInvoice(input);
    res.status(201).json(invoice);
  });

  // Brands
  app.get(api.brands.list.path, requireAuth, async (req, res) => {
    const brands = await storage.getBrands(req.user!.tenantId);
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

  return httpServer;
}
