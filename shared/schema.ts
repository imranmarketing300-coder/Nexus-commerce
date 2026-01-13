import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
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
  plan: text("plan").default("free").notNull(),
  status: text("status").default("active").notNull(), // 'active', 'suspended'
  createdAt: timestamp("created_at").defaultNow(),
});

// === BRANDS ===
export const brands = pgTable("brands", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  tenantId: integer("tenant_id").references(() => tenants.id),
  shopifyDomain: text("shopify_domain"),
  createdAt: timestamp("created_at").defaultNow(),
});

// === USERS ===
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(), // Hashed
  email: text("email"),
  role: text("role", { enum: rolesEnum }).default("AGENT").notNull(),
  tenantId: integer("tenant_id").references(() => tenants.id), // Null for Super Admins
  brandId: integer("brand_id").references(() => brands.id),   // Null for Tenant Admins
  createdAt: timestamp("created_at").defaultNow(),
});

// === CONVERSATIONS (Unified Inbox) ===
export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").references(() => tenants.id).notNull(),
  brandId: integer("brand_id").references(() => brands.id).notNull(),
  customerName: text("customer_name").notNull(),
  channel: text("channel").notNull(), // 'shopify_chat', 'whatsapp', 'email'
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
  senderType: text("sender_type").notNull(), // 'agent', 'customer', 'system'
  senderId: integer("sender_id"), // Null if customer
  createdAt: timestamp("created_at").defaultNow(),
});

// === RELATIONS ===
export const usersRelations = relations(users, ({ one, many }) => ({
  tenant: one(tenants, { fields: [users.tenantId], references: [tenants.id] }),
  brand: one(brands, { fields: [users.brandId], references: [brands.id] }),
}));

export const tenantsRelations = relations(tenants, ({ many }) => ({
  brands: many(brands),
  users: many(users),
}));

export const brandsRelations = relations(brands, ({ one, many }) => ({
  tenant: one(tenants, { fields: [brands.tenantId], references: [tenants.id] }),
  users: many(users),
  conversations: many(conversations),
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  brand: one(brands, { fields: [conversations.brandId], references: [brands.id] }),
  messages: many(messages),
  assignee: one(users, { fields: [conversations.assignedTo], references: [users.id] }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, { fields: [messages.conversationId], references: [conversations.id] }),
}));

// === SCHEMAS ===
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertTenantSchema = createInsertSchema(tenants).omit({ id: true, createdAt: true });
export const insertBrandSchema = createInsertSchema(brands).omit({ id: true, createdAt: true });
export const insertConversationSchema = createInsertSchema(conversations).omit({ id: true, createdAt: true, updatedAt: true });
export const insertMessageSchema = createInsertSchema(messages).omit({ id: true, createdAt: true });

// === TYPES ===
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Tenant = typeof tenants.$inferSelect;
export type Brand = typeof brands.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
export type Message = typeof messages.$inferSelect;
