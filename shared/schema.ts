import { pgTable, text, serial, integer, boolean, timestamp, jsonb, numeric } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === RBAC ROLES ===
export const ROLES = {
  FOUNDER_SUPER_ADMIN: "FOUNDER_SUPER_ADMIN",
  PLATFORM_ADMIN: "PLATFORM_ADMIN",
  TENANT_ADMIN: "TENANT_ADMIN",
  BRAND_ADMIN: "BRAND_ADMIN",
  AGENT: "AGENT",
  ANALYST: "ANALYST",
} as const;

export type Role = keyof typeof ROLES;
export const rolesEnum = Object.values(ROLES) as [string, ...string[]];

// === TENANTS ===
export const tenants = pgTable("tenants", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  plan: text("plan").default("free").notNull(), // 'free', 'pro', 'enterprise'
  status: text("status").default("active").notNull(), // 'active', 'suspended'
  limits: jsonb("limits").$type<{
    messages: number;
    agents: number;
    brands: number;
  }>().default({ messages: 1000, agents: 5, brands: 1 }),
  createdAt: timestamp("created_at").defaultNow(),
});

// === BRANDS ===
export const brands = pgTable("brands", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  tenantId: integer("tenant_id").references(() => tenants.id),
  shopifyDomain: text("shopify_domain"),
  status: text("status").default("active").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// === USERS ===
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email"),
  role: text("role", { enum: rolesEnum }).default("AGENT").notNull(),
  tenantId: integer("tenant_id").references(() => tenants.id),
  brandId: integer("brand_id").references(() => brands.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// === INTEGRATIONS (Founder Managed) ===
export const integrations = pgTable("integrations", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(), // 'whatsapp', 'shopify', 'messenger'
  tenantId: integer("tenant_id").references(() => tenants.id),
  brandId: integer("brand_id").references(() => brands.id),
  config: jsonb("config").notNull(), // Encrypted credentials would go here
  status: text("status").default("active").notNull(),
  healthScore: integer("health_score").default(100),
  lastError: text("last_error"),
  createdAt: timestamp("created_at").defaultNow(),
});

// === BILLING & INVOICES ===
export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").references(() => tenants.id).notNull(),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  status: text("status").default("draft").notNull(), // 'draft', 'sent', 'paid', 'overdue'
  dueDate: timestamp("due_date").notNull(),
  billingCycle: text("billing_cycle").notNull(), // 'monthly', 'yearly'
  createdAt: timestamp("created_at").defaultNow(),
});

// === AUDIT LOGS ===
export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: integer("entity_id"),
  changes: jsonb("changes"),
  impersonatorId: integer("impersonator_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// === CONVERSATIONS (Unified Inbox) ===
export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").references(() => tenants.id).notNull(),
  brandId: integer("brand_id").references(() => brands.id).notNull(),
  customerName: text("customer_name").notNull(),
  channel: text("channel").notNull(),
  status: text("status").default("open").notNull(),
  assignedTo: integer("assigned_to").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// === MESSAGES ===
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").references(() => conversations.id).notNull(),
  content: text("content").notNull(),
  senderType: text("sender_type").notNull(),
  senderId: integer("sender_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

// === RELATIONS ===
export const usersRelations = relations(users, ({ one, many }) => ({
  tenant: one(tenants, { fields: [users.tenantId], references: [tenants.id] }),
  brand: one(brands, { fields: [users.brandId], references: [brands.id] }),
  auditLogs: many(auditLogs),
}));

export const tenantsRelations = relations(tenants, ({ many }) => ({
  brands: many(brands),
  users: many(users),
  invoices: many(invoices),
  integrations: many(integrations),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, { fields: [auditLogs.userId], references: [users.id] }),
  impersonator: one(users, { fields: [auditLogs.impersonatorId], references: [users.id] }),
}));

// === SCHEMAS ===
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertTenantSchema = createInsertSchema(tenants).omit({ id: true, createdAt: true });
export const insertBrandSchema = createInsertSchema(brands).omit({ id: true, createdAt: true });
export const insertIntegrationSchema = createInsertSchema(integrations).omit({ id: true, createdAt: true });
export const insertInvoiceSchema = createInsertSchema(invoices).omit({ id: true, createdAt: true });
export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({ id: true, createdAt: true });
export const insertConversationSchema = createInsertSchema(conversations).omit({ id: true, createdAt: true, updatedAt: true });
export const insertMessageSchema = createInsertSchema(messages).omit({ id: true, createdAt: true });

// === TYPES ===
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Tenant = typeof tenants.$inferSelect;
export type Brand = typeof brands.$inferSelect;
export type Integration = typeof integrations.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
export type Message = typeof messages.$inferSelect;
