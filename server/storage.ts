import { db } from "./db";
import { users, tenants, brands, conversations, messages, auditLogs, integrations, invoices, whatsappTemplates, whatsappCampaigns, campaignSegments, subscriberOptIns, whatsappUsage, type User, type InsertUser, type Tenant, type Brand, type Conversation, type Message, type AuditLog, type Integration, type Invoice, type WhatsappTemplate, type WhatsappCampaign, type CampaignSegment, type SubscriberOptIn, type WhatsappUsage } from "@shared/schema";
import { eq, sql, and } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  // Auth & Impersonation
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  createAuditLog(log: typeof auditLogs.$inferInsert): Promise<AuditLog>;
  
  // Tenants & Brands
  getTenants(): Promise<Tenant[]>;
  createTenant(tenant: typeof tenants.$inferInsert): Promise<Tenant>;
  updateTenantStatus(id: number, status: string): Promise<Tenant>;
  getBrands(tenantId?: number): Promise<Brand[]>;
  createBrand(brand: typeof brands.$inferInsert): Promise<Brand>;
  deleteBrand(id: number, tenantId: number): Promise<boolean>;

  // Integrations
  getIntegrations(tenantId?: number): Promise<Integration[]>;
  createIntegration(integration: typeof integrations.$inferInsert): Promise<Integration>;
  updateIntegrationStatus(id: number, status: string): Promise<Integration>;

  // Billing
  getInvoices(tenantId?: number): Promise<Invoice[]>;
  createInvoice(invoice: typeof invoices.$inferInsert): Promise<Invoice>;

  // Conversations
  getConversations(tenantId: number): Promise<Conversation[]>;
  getConversation(id: number): Promise<Conversation | undefined>;
  getMessages(conversationId: number): Promise<Message[]>;
  createMessage(message: typeof messages.$inferInsert): Promise<Message>;

  // Tenant Channel Management
  getTenant(id: number): Promise<Tenant | undefined>;
  updateTenantChannels(id: number, channels: string[]): Promise<Tenant>;
  getTenantAllowedChannels(tenantId: number): Promise<string[]>;

  // WhatsApp Templates
  getWhatsappTemplates(tenantId: number): Promise<WhatsappTemplate[]>;
  createWhatsappTemplate(template: typeof whatsappTemplates.$inferInsert): Promise<WhatsappTemplate>;
  updateWhatsappTemplateStatus(id: number, status: string): Promise<WhatsappTemplate>;

  // WhatsApp Campaigns
  getWhatsappCampaigns(tenantId: number): Promise<WhatsappCampaign[]>;
  createWhatsappCampaign(campaign: typeof whatsappCampaigns.$inferInsert): Promise<WhatsappCampaign>;
  updateWhatsappCampaignStatus(id: number, status: string): Promise<WhatsappCampaign>;

  // Campaign Segments
  getCampaignSegments(tenantId: number): Promise<CampaignSegment[]>;
  createCampaignSegment(segment: typeof campaignSegments.$inferInsert): Promise<CampaignSegment>;

  // Opt-ins
  getSubscriberOptIns(tenantId: number): Promise<SubscriberOptIn[]>;
  checkOptInStatus(tenantId: number, phone: string): Promise<SubscriberOptIn | undefined>;

  // Dashboard Stats
  getDashboardStats(tenantId: number): Promise<{
    totalConversations: number;
    activeConversations: number;
    totalMessages: number;
    channelBreakdown: { channel: string; count: number }[];
    recentConversations: Conversation[];
    whatsappStats: { templates: number; campaigns: number; optIns: number };
  }>;

  // Users management
  getUsers(tenantId?: number): Promise<User[]>;
  
  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresSessionStore({
      pool,
      createTableIfMissing: true,
    });
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async createAuditLog(log: typeof auditLogs.$inferInsert): Promise<AuditLog> {
    const [newLog] = await db.insert(auditLogs).values(log).returning();
    return newLog;
  }

  async getTenants(): Promise<Tenant[]> {
    return db.select().from(tenants);
  }

  async createTenant(tenant: typeof tenants.$inferInsert): Promise<Tenant> {
    const [newTenant] = await db.insert(tenants).values(tenant).returning();
    return newTenant;
  }

  async updateTenantStatus(id: number, status: string): Promise<Tenant> {
    const [updated] = await db.update(tenants).set({ status }).where(eq(tenants.id, id)).returning();
    return updated;
  }

  async getBrands(tenantId?: number): Promise<Brand[]> {
    if (tenantId) {
      return db.select().from(brands).where(eq(brands.tenantId, tenantId));
    }
    return db.select().from(brands);
  }

  async createBrand(brand: typeof brands.$inferInsert): Promise<Brand> {
    const [newBrand] = await db.insert(brands).values(brand).returning();
    return newBrand;
  }

  async deleteBrand(id: number, tenantId: number): Promise<boolean> {
    const result = await db.delete(brands)
      .where(and(eq(brands.id, id), eq(brands.tenantId, tenantId)))
      .returning();
    return result.length > 0;
  }

  async getIntegrations(tenantId?: number): Promise<Integration[]> {
    if (tenantId) {
      return db.select().from(integrations).where(eq(integrations.tenantId, tenantId));
    }
    return db.select().from(integrations);
  }

  async createIntegration(integration: typeof integrations.$inferInsert): Promise<Integration> {
    const [newIntegration] = await db.insert(integrations).values(integration).returning();
    return newIntegration;
  }

  async updateIntegrationStatus(id: number, status: string): Promise<Integration> {
    const [updated] = await db.update(integrations).set({ status }).where(eq(integrations.id, id)).returning();
    return updated;
  }

  async updateIntegrationConfig(id: number, config: any): Promise<Integration> {
    const [integration] = await db
      .update(integrations)
      .set({ config })
      .where(eq(integrations.id, id))
      .returning();
    if (!integration) throw new Error("Integration not found");
    return integration;
  }

  async getInvoices(tenantId?: number): Promise<Invoice[]> {
    if (tenantId) {
      return db.select().from(invoices).where(eq(invoices.tenantId, tenantId));
    }
    return db.select().from(invoices);
  }

  async createInvoice(invoice: typeof invoices.$inferInsert): Promise<Invoice> {
    const [newInvoice] = await db.insert(invoices).values(invoice).returning();
    return newInvoice;
  }

  async getConversations(tenantId: number): Promise<Conversation[]> {
    return db.select().from(conversations).where(eq(conversations.tenantId, tenantId));
  }

  async getConversation(id: number): Promise<Conversation | undefined> {
    const [conv] = await db.select().from(conversations).where(eq(conversations.id, id));
    return conv;
  }

  async getMessages(conversationId: number): Promise<Message[]> {
    return db.select().from(messages).where(eq(messages.conversationId, conversationId));
  }

  async createMessage(message: typeof messages.$inferInsert): Promise<Message> {
    const [msg] = await db.insert(messages).values(message).returning();
    return msg;
  }

  // === Tenant Channel Management ===
  async getTenant(id: number): Promise<Tenant | undefined> {
    const [tenant] = await db.select().from(tenants).where(eq(tenants.id, id));
    return tenant;
  }

  async updateTenantChannels(id: number, channels: string[]): Promise<Tenant> {
    const [updated] = await db.update(tenants).set({ allowedChannels: channels }).where(eq(tenants.id, id)).returning();
    return updated;
  }

  async getTenantAllowedChannels(tenantId: number): Promise<string[]> {
    const tenant = await this.getTenant(tenantId);
    return tenant?.allowedChannels || ["whatsapp", "facebook", "instagram", "shopify"];
  }

  // === WhatsApp Templates ===
  async getWhatsappTemplates(tenantId: number): Promise<WhatsappTemplate[]> {
    return db.select().from(whatsappTemplates).where(eq(whatsappTemplates.tenantId, tenantId));
  }

  async createWhatsappTemplate(template: typeof whatsappTemplates.$inferInsert): Promise<WhatsappTemplate> {
    const [newTemplate] = await db.insert(whatsappTemplates).values(template).returning();
    return newTemplate;
  }

  async updateWhatsappTemplateStatus(id: number, status: string): Promise<WhatsappTemplate> {
    const [updated] = await db.update(whatsappTemplates).set({ status }).where(eq(whatsappTemplates.id, id)).returning();
    return updated;
  }

  // === WhatsApp Campaigns ===
  async getWhatsappCampaigns(tenantId: number): Promise<WhatsappCampaign[]> {
    return db.select().from(whatsappCampaigns).where(eq(whatsappCampaigns.tenantId, tenantId));
  }

  async createWhatsappCampaign(campaign: typeof whatsappCampaigns.$inferInsert): Promise<WhatsappCampaign> {
    const [newCampaign] = await db.insert(whatsappCampaigns).values(campaign).returning();
    return newCampaign;
  }

  async updateWhatsappCampaignStatus(id: number, status: string): Promise<WhatsappCampaign> {
    const [updated] = await db.update(whatsappCampaigns).set({ status }).where(eq(whatsappCampaigns.id, id)).returning();
    return updated;
  }

  // === Campaign Segments ===
  async getCampaignSegments(tenantId: number): Promise<CampaignSegment[]> {
    return db.select().from(campaignSegments).where(eq(campaignSegments.tenantId, tenantId));
  }

  async createCampaignSegment(segment: typeof campaignSegments.$inferInsert): Promise<CampaignSegment> {
    const [newSegment] = await db.insert(campaignSegments).values(segment).returning();
    return newSegment;
  }

  // === Opt-ins ===
  async getSubscriberOptIns(tenantId: number): Promise<SubscriberOptIn[]> {
    return db.select().from(subscriberOptIns).where(eq(subscriberOptIns.tenantId, tenantId));
  }

  async checkOptInStatus(tenantId: number, phone: string): Promise<SubscriberOptIn | undefined> {
    const [optIn] = await db.select().from(subscriberOptIns).where(
      and(eq(subscriberOptIns.tenantId, tenantId), eq(subscriberOptIns.customerPhone, phone))
    );
    return optIn;
  }

  // === Dashboard Stats ===
  async getDashboardStats(tenantId: number) {
    const allConversations = await db.select().from(conversations).where(eq(conversations.tenantId, tenantId));
    const activeConversations = allConversations.filter(c => c.status === 'open' || c.status === 'pending');
    
    // Get message count
    const conversationIds = allConversations.map(c => c.id);
    let totalMessages = 0;
    for (const convId of conversationIds) {
      const msgs = await db.select().from(messages).where(eq(messages.conversationId, convId));
      totalMessages += msgs.length;
    }

    // Channel breakdown
    const channelCounts: Record<string, number> = {};
    for (const conv of allConversations) {
      channelCounts[conv.channel] = (channelCounts[conv.channel] || 0) + 1;
    }
    const channelBreakdown = Object.entries(channelCounts).map(([channel, count]) => ({ channel, count }));

    // Recent conversations (last 5)
    const recentConversations = allConversations.slice(-5).reverse();

    // WhatsApp stats
    const templates = await this.getWhatsappTemplates(tenantId);
    const campaigns = await this.getWhatsappCampaigns(tenantId);
    const optIns = await this.getSubscriberOptIns(tenantId);

    return {
      totalConversations: allConversations.length,
      activeConversations: activeConversations.length,
      totalMessages,
      channelBreakdown,
      recentConversations,
      whatsappStats: {
        templates: templates.length,
        campaigns: campaigns.length,
        optIns: optIns.length
      }
    };
  }

  // === Users ===
  async getUsers(tenantId?: number): Promise<User[]> {
    if (tenantId) {
      return db.select().from(users).where(eq(users.tenantId, tenantId));
    }
    return db.select().from(users);
  }
}

export const storage = new DatabaseStorage();
