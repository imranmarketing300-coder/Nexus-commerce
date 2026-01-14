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

// === CHANNEL TYPES ===
export const CHANNELS = {
  WHATSAPP: "whatsapp",
  FACEBOOK: "facebook",
  INSTAGRAM: "instagram",
  SHOPIFY: "shopify",
} as const;

export type Channel = typeof CHANNELS[keyof typeof CHANNELS];
export const channelsList = Object.values(CHANNELS) as [string, ...string[]];

// Channel display info for UI
export const CHANNEL_INFO: Record<Channel, { label: string; icon: string; color: string }> = {
  whatsapp: { label: "WhatsApp", icon: "MessageCircle", color: "#25D366" },
  facebook: { label: "Facebook Messenger", icon: "Facebook", color: "#0084FF" },
  instagram: { label: "Instagram DM", icon: "Instagram", color: "#E4405F" },
  shopify: { label: "Shopify", icon: "ShoppingBag", color: "#96BF48" },
};

// === TENANTS ===
export const tenants = pgTable("tenants", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  plan: text("plan").default("free").notNull(), // 'free', 'pro', 'enterprise'
  status: text("status").default("active").notNull(), // 'active', 'suspended'
  allowedChannels: text("allowed_channels").array().default(["whatsapp", "facebook", "instagram", "shopify"]),
  limits: jsonb("limits").$type<{
    messages: number;
    agents: number;
    brands: number;
    whatsappMessages?: number;
    marketingEnabled?: boolean;
  }>().default({ messages: 1000, agents: 5, brands: 1, whatsappMessages: 500, marketingEnabled: true }),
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
  config: jsonb("config").$type<{
    apiKey?: string;
    apiSecret?: string;
    accessToken?: string;
    shopDomain?: string;
    webhookSecret?: string;
    pageId?: string;
    appId?: string;
    appSecret?: string;
  }>().notNull(), // Encrypted credentials would go here in production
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

// === WHATSAPP TEMPLATES ===
export const whatsappTemplates = pgTable("whatsapp_templates", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").references(() => tenants.id).notNull(),
  brandId: integer("brand_id").references(() => brands.id),
  templateId: text("template_id").notNull(), // WhatsApp API template ID
  name: text("name").notNull(),
  category: text("category").notNull(), // 'MARKETING', 'UTILITY', 'AUTHENTICATION'
  language: text("language").notNull(),
  status: text("status").notNull(), // 'APPROVED', 'PENDING', 'REJECTED'
  components: jsonb("components").$type<{
    type: string;
    format?: string;
    text?: string;
    buttons?: Array<{ type: string; text: string; url?: string }>;
  }[]>(),
  lastSyncedAt: timestamp("last_synced_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// === CAMPAIGN SEGMENTS ===
export const campaignSegments = pgTable("campaign_segments", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").references(() => tenants.id).notNull(),
  brandId: integer("brand_id").references(() => brands.id),
  name: text("name").notNull(),
  filters: jsonb("filters").$type<{
    tags?: string[];
    channels?: string[];
    lastMessageDays?: number;
    optInStatus?: string;
  }>(),
  estimatedSize: integer("estimated_size").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// === WHATSAPP CAMPAIGNS ===
export const whatsappCampaigns = pgTable("whatsapp_campaigns", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").references(() => tenants.id).notNull(),
  brandId: integer("brand_id").references(() => brands.id),
  name: text("name").notNull(),
  templateId: integer("template_id").references(() => whatsappTemplates.id).notNull(),
  segmentId: integer("segment_id").references(() => campaignSegments.id),
  status: text("status").default("draft").notNull(), // 'draft', 'scheduled', 'sending', 'completed', 'paused', 'failed'
  scheduledFor: timestamp("scheduled_for"),
  sentCount: integer("sent_count").default(0),
  deliveredCount: integer("delivered_count").default(0),
  failedCount: integer("failed_count").default(0),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

// === SUBSCRIBER OPT-INS ===
export const subscriberOptIns = pgTable("subscriber_opt_ins", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").references(() => tenants.id).notNull(),
  brandId: integer("brand_id").references(() => brands.id),
  customerPhone: text("customer_phone").notNull(),
  channel: text("channel").notNull(),
  optInStatus: text("opt_in_status").default("pending").notNull(), // 'pending', 'confirmed', 'revoked'
  optInSource: text("opt_in_source"), // 'website', 'whatsapp', 'import'
  optInAt: timestamp("opt_in_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// === WHATSAPP USAGE TRACKING ===
export const whatsappUsage = pgTable("whatsapp_usage", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").references(() => tenants.id).notNull(),
  brandId: integer("brand_id").references(() => brands.id),
  date: timestamp("date").notNull(),
  messagesSent: integer("messages_sent").default(0),
  templatesUsed: integer("templates_used").default(0),
  marketingMessages: integer("marketing_messages").default(0),
  utilityMessages: integer("utility_messages").default(0),
});

// === ORDERS (for analytics) ===
export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").references(() => tenants.id).notNull(),
  brandId: integer("brand_id").references(() => brands.id),
  externalOrderId: text("external_order_id"), // Shopify order ID
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email"),
  customerPhone: text("customer_phone"),
  channel: text("channel").notNull(), // 'whatsapp', 'instagram', 'paid_meta', 'google', etc.
  source: text("source"), // 'paid_meta_retarg', 'organic_ig_dm', etc.
  status: text("status").default("pending").notNull(), // 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned'
  paymentStatus: text("payment_status").default("pending").notNull(), // 'pending', 'paid', 'refunded'
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").default("USD"),
  courierName: text("courier_name"), // 'PostEx', 'Leopards', 'Trax', etc.
  deliveryDays: integer("delivery_days"),
  isOnTime: boolean("is_on_time"),
  notes: text("notes"), // Internal notes that sync to Shopify order notes
  tags: text("tags").array(), // Tags that sync to Shopify order tags
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// === CUSTOMERS (per brand/tenant) ===
export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").references(() => tenants.id).notNull(),
  brandId: integer("brand_id").references(() => brands.id),
  externalCustomerId: text("external_customer_id"), // Shopify customer ID
  source: text("source").default("shopify").notNull(), // 'shopify', 'whatsapp', 'facebook', 'instagram', 'manual'
  firstName: text("first_name"),
  lastName: text("last_name"),
  email: text("email"),
  phone: text("phone"),
  address1: text("address1"),
  address2: text("address2"),
  city: text("city"),
  province: text("province"),
  country: text("country"),
  zip: text("zip"),
  totalOrders: integer("total_orders").default(0),
  totalSpent: numeric("total_spent", { precision: 12, scale: 2 }).default("0"),
  currency: text("currency").default("USD"),
  acceptsMarketing: boolean("accepts_marketing").default(false),
  tags: text("tags"), // comma-separated tags
  note: text("note"),
  lastOrderAt: timestamp("last_order_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// === COURIER ACCOUNTS ===
export const courierAccounts = pgTable("courier_accounts", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").references(() => tenants.id).notNull(),
  brandId: integer("brand_id").references(() => brands.id),
  serviceProvider: text("service_provider").notNull(), // 'Leopards', 'TCS', 'Call Courier', 'TRAX', 'Swyft', 'AHL', 'PostEX', 'BarqRaftar'
  accountType: text("account_type").default("local").notNull(), // 'local', 'corporate'
  location: text("location"),
  serviceType: text("service_type"), // 'OverNight', 'COD', 'SameDay', etc.
  status: text("status").default("active").notNull(), // 'active', 'inactive'
  
  // API Credentials
  accessToken: text("access_token"),
  bearerToken: text("bearer_token"),
  clientId: text("client_id"),
  clientSecret: text("client_secret"),
  accountNumber: text("account_number"),
  username: text("username"),
  password: text("password"),
  
  // Consignee Information (Default sender info)
  consigneeName: text("consignee_name"),
  consigneeEmail: text("consignee_email"),
  consigneePhone: text("consignee_phone"),
  consigneeAddress: text("consignee_address"),
  
  // Shipping Settings
  minimumWeight: numeric("minimum_weight", { precision: 5, scale: 2 }),
  weightUnit: text("weight_unit").default("Kg"), // 'Kg', 'Lb'
  costCenterCode: text("cost_center_code"),
  city: text("city"),
  fragile: boolean("fragile").default(false),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// === CSAT RATINGS ===
export const csatRatings = pgTable("csat_ratings", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").references(() => tenants.id).notNull(),
  brandId: integer("brand_id").references(() => brands.id),
  conversationId: integer("conversation_id").references(() => conversations.id),
  agentId: integer("agent_id").references(() => users.id),
  rating: integer("rating").notNull(), // 1-5
  feedback: text("feedback"),
  channel: text("channel"),
  createdAt: timestamp("created_at").defaultNow(),
});

// === AGENT PERFORMANCE STATS ===
export const agentStats = pgTable("agent_stats", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").references(() => tenants.id).notNull(),
  brandId: integer("brand_id").references(() => brands.id),
  agentId: integer("agent_id").references(() => users.id).notNull(),
  date: timestamp("date").notNull(),
  conversationsHandled: integer("conversations_handled").default(0),
  firstResponseTimeSeconds: integer("first_response_time_seconds").default(0),
  resolutionTimeSeconds: integer("resolution_time_seconds").default(0),
  slaMet: integer("sla_met").default(0), // count of SLA met conversations
  slaTotal: integer("sla_total").default(0), // total conversations for SLA
  createdAt: timestamp("created_at").defaultNow(),
});

// === DAILY ANALYTICS AGGREGATES ===
export const dailyAnalytics = pgTable("daily_analytics", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").references(() => tenants.id).notNull(),
  brandId: integer("brand_id").references(() => brands.id),
  date: timestamp("date").notNull(),
  totalRevenue: numeric("total_revenue", { precision: 12, scale: 2 }).default("0"),
  totalOrders: integer("total_orders").default(0),
  conversationsResolved: integer("conversations_resolved").default(0),
  avgCsat: numeric("avg_csat", { precision: 3, scale: 2 }),
  cancellationRate: numeric("cancellation_rate", { precision: 5, scale: 2 }),
  returnRate: numeric("return_rate", { precision: 5, scale: 2 }),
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

// Channel management schema for API validation
export const updateTenantChannelsSchema = z.object({
  allowedChannels: z.array(z.enum(channelsList as [string, ...string[]])).min(0),
});
export const insertTenantSchema = createInsertSchema(tenants).omit({ id: true, createdAt: true });
export const insertBrandSchema = createInsertSchema(brands).omit({ id: true, createdAt: true });
export const insertIntegrationSchema = createInsertSchema(integrations).omit({ id: true, createdAt: true });
export const insertInvoiceSchema = createInsertSchema(invoices).omit({ id: true, createdAt: true });
export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({ id: true, createdAt: true });
export const insertConversationSchema = createInsertSchema(conversations).omit({ id: true, createdAt: true, updatedAt: true });
export const insertMessageSchema = createInsertSchema(messages).omit({ id: true, createdAt: true });
export const insertWhatsappTemplateSchema = createInsertSchema(whatsappTemplates).omit({ id: true, createdAt: true, lastSyncedAt: true });
export const insertCampaignSegmentSchema = createInsertSchema(campaignSegments).omit({ id: true, createdAt: true });
export const insertWhatsappCampaignSchema = createInsertSchema(whatsappCampaigns).omit({ id: true, createdAt: true, completedAt: true });
export const insertSubscriberOptInSchema = createInsertSchema(subscriberOptIns).omit({ id: true, createdAt: true });
export const insertWhatsappUsageSchema = createInsertSchema(whatsappUsage).omit({ id: true });
export const insertOrderSchema = createInsertSchema(orders).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCsatRatingSchema = createInsertSchema(csatRatings).omit({ id: true, createdAt: true });
export const insertAgentStatsSchema = createInsertSchema(agentStats).omit({ id: true, createdAt: true });
export const insertDailyAnalyticsSchema = createInsertSchema(dailyAnalytics).omit({ id: true, createdAt: true });
export const insertCourierAccountSchema = createInsertSchema(courierAccounts).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCustomerSchema = createInsertSchema(customers).omit({ id: true, createdAt: true, updatedAt: true });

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
export type WhatsappTemplate = typeof whatsappTemplates.$inferSelect;
export type CampaignSegment = typeof campaignSegments.$inferSelect;
export type WhatsappCampaign = typeof whatsappCampaigns.$inferSelect;
export type SubscriberOptIn = typeof subscriberOptIns.$inferSelect;
export type WhatsappUsage = typeof whatsappUsage.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type CsatRating = typeof csatRatings.$inferSelect;
export type AgentStat = typeof agentStats.$inferSelect;
export type DailyAnalytic = typeof dailyAnalytics.$inferSelect;
export type CourierAccount = typeof courierAccounts.$inferSelect;
export type InsertCourierAccount = z.infer<typeof insertCourierAccountSchema>;
export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
