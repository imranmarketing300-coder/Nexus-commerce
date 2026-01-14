import { db } from "./db";
import { users, tenants, brands, conversations, messages, auditLogs, integrations, invoices, whatsappTemplates, whatsappCampaigns, campaignSegments, subscriberOptIns, whatsappUsage, orders, csatRatings, agentStats, dailyAnalytics, courierAccounts, customers, type User, type InsertUser, type Tenant, type Brand, type Conversation, type Message, type AuditLog, type Integration, type Invoice, type WhatsappTemplate, type WhatsappCampaign, type CampaignSegment, type SubscriberOptIn, type WhatsappUsage, type Order, type CsatRating, type AgentStat, type DailyAnalytic, type CourierAccount, type Customer } from "@shared/schema";
import { eq, sql, and, desc, gte, lte } from "drizzle-orm";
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
  getConversations(tenantId: number, brandId?: number): Promise<Conversation[]>;
  getConversation(id: number, tenantId: number): Promise<Conversation | undefined>;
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

  // Analytics
  getAnalyticsOverview(tenantId: number): Promise<{
    todayRevenue: number;
    yesterdayRevenue: number;
    conversationsResolved: number;
    slaMet: number;
    avgCsat: number;
    cancellationRate: number;
    returnRate: number;
  }>;
  getRevenueHistory(tenantId: number, days: number): Promise<{ date: string; revenue: number }[]>;
  getOrdersByChannel(tenantId: number): Promise<{ channel: string; count: number; revenue: number }[]>;
  getChannelPerformance(tenantId: number): Promise<any[]>;
  getAgentPerformance(tenantId: number): Promise<any[]>;
  getCourierPerformance(tenantId: number): Promise<any[]>;
  getCsatDistribution(tenantId: number): Promise<{ rating: number; count: number }[]>;
  getOrders(tenantId: number, brandId?: number): Promise<Order[]>;
  getOrder(id: number, tenantId: number): Promise<Order | undefined>;
  createOrder(order: typeof orders.$inferInsert): Promise<Order>;
  updateOrder(id: number, tenantId: number, data: Partial<typeof orders.$inferInsert>): Promise<Order | undefined>;
  upsertShopifyOrders(tenantId: number, ordersList: typeof orders.$inferInsert[], brandId?: number): Promise<number>;

  // Platform-wide admin stats
  getPlatformStats(): Promise<{ totalConversations: number; totalMessages: number; aiHandledCount: number }>;
  getSecurityStats(): Promise<{ activeSessions: number; failedLogins: number; blockedIps: number }>;
  getAuditLogs(): Promise<AuditLog[]>;
  getUsersByTenant(tenantId: number): Promise<User[]>;
  getTenantActivityLogs(tenantId: number): Promise<AuditLog[]>;
  getTenantStats(tenantId: number): Promise<{ conversations: number; users: number; aiTokens: number }>;

  // Courier Accounts
  getCourierAccounts(tenantId: number): Promise<CourierAccount[]>;
  getCourierAccount(id: number, tenantId: number): Promise<CourierAccount | undefined>;
  createCourierAccount(account: typeof courierAccounts.$inferInsert): Promise<CourierAccount>;
  updateCourierAccount(id: number, tenantId: number, data: Partial<typeof courierAccounts.$inferInsert>): Promise<CourierAccount | undefined>;
  deleteCourierAccount(id: number, tenantId: number): Promise<boolean>;

  // Tenant-scoped Integration Management
  getIntegrationByType(tenantId: number, type: string): Promise<Integration | undefined>;
  getIntegrationById(id: number, tenantId: number): Promise<Integration | undefined>;
  updateIntegrationConfigByTenant(id: number, tenantId: number, config: any): Promise<Integration | undefined>;
  deleteIntegration(id: number, tenantId: number): Promise<boolean>;

  // Customer Management
  getCustomers(tenantId: number, brandId?: number): Promise<Customer[]>;
  getCustomer(id: number, tenantId: number): Promise<Customer | undefined>;
  getCustomerByExternalId(tenantId: number, externalId: string, source: string): Promise<Customer | undefined>;
  upsertShopifyCustomers(tenantId: number, customersList: typeof customers.$inferInsert[], brandId?: number): Promise<number>;
  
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

  async getIntegrationByType(tenantId: number, type: string): Promise<Integration | undefined> {
    const [integration] = await db.select().from(integrations)
      .where(and(eq(integrations.tenantId, tenantId), eq(integrations.type, type)));
    return integration;
  }

  async getIntegrationById(id: number, tenantId: number): Promise<Integration | undefined> {
    const [integration] = await db.select().from(integrations)
      .where(and(eq(integrations.id, id), eq(integrations.tenantId, tenantId)));
    return integration;
  }

  async updateIntegrationConfigByTenant(id: number, tenantId: number, config: any): Promise<Integration | undefined> {
    const [updated] = await db.update(integrations)
      .set({ config })
      .where(and(eq(integrations.id, id), eq(integrations.tenantId, tenantId)))
      .returning();
    return updated;
  }

  async deleteIntegration(id: number, tenantId: number): Promise<boolean> {
    const result = await db.delete(integrations)
      .where(and(eq(integrations.id, id), eq(integrations.tenantId, tenantId)))
      .returning();
    return result.length > 0;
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

  async getConversations(tenantId: number, brandId?: number): Promise<Conversation[]> {
    if (brandId) {
      return db.select().from(conversations).where(and(eq(conversations.tenantId, tenantId), eq(conversations.brandId, brandId))).orderBy(desc(conversations.updatedAt));
    }
    return db.select().from(conversations).where(eq(conversations.tenantId, tenantId)).orderBy(desc(conversations.updatedAt));
  }

  async getConversation(id: number, tenantId: number): Promise<Conversation | undefined> {
    const [conv] = await db.select().from(conversations).where(and(eq(conversations.id, id), eq(conversations.tenantId, tenantId)));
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

  // === Analytics ===
  async getAnalyticsOverview(tenantId: number) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Get today's orders
    const todayOrders = await db.select().from(orders).where(
      and(eq(orders.tenantId, tenantId), gte(orders.createdAt, today))
    );
    const todayRevenue = todayOrders.reduce((sum, o) => sum + parseFloat(o.amount || "0"), 0);

    // Get yesterday's orders
    const yesterdayOrders = await db.select().from(orders).where(
      and(
        eq(orders.tenantId, tenantId),
        gte(orders.createdAt, yesterday),
        lte(orders.createdAt, today)
      )
    );
    const yesterdayRevenue = yesterdayOrders.reduce((sum, o) => sum + parseFloat(o.amount || "0"), 0);

    // Conversations resolved
    const allConversations = await db.select().from(conversations).where(eq(conversations.tenantId, tenantId));
    const resolvedConversations = allConversations.filter(c => c.status === "resolved" || c.status === "closed");

    // CSAT data
    const csatData = await db.select().from(csatRatings).where(eq(csatRatings.tenantId, tenantId));
    const avgCsat = csatData.length > 0 
      ? csatData.reduce((sum, c) => sum + c.rating, 0) / csatData.length 
      : 0;

    // Calculate rates from orders
    const allOrders = await db.select().from(orders).where(eq(orders.tenantId, tenantId));
    const cancelledOrders = allOrders.filter(o => o.status === "cancelled");
    const returnedOrders = allOrders.filter(o => o.status === "returned");
    const cancellationRate = allOrders.length > 0 ? (cancelledOrders.length / allOrders.length) * 100 : 0;
    const returnRate = allOrders.length > 0 ? (returnedOrders.length / allOrders.length) * 100 : 0;

    return {
      todayRevenue,
      yesterdayRevenue,
      conversationsResolved: resolvedConversations.length,
      slaMet: 96, // Would calculate from agent_stats in production
      avgCsat: parseFloat(avgCsat.toFixed(1)),
      cancellationRate: parseFloat(cancellationRate.toFixed(1)),
      returnRate: parseFloat(returnRate.toFixed(1)),
    };
  }

  async getRevenueHistory(tenantId: number, days: number) {
    const result: { date: string; revenue: number }[] = [];
    const today = new Date();
    
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      
      const nextDay = new Date(date);
      nextDay.setDate(nextDay.getDate() + 1);

      const dayOrders = await db.select().from(orders).where(
        and(
          eq(orders.tenantId, tenantId),
          gte(orders.createdAt, date),
          lte(orders.createdAt, nextDay)
        )
      );

      const revenue = dayOrders.reduce((sum, o) => sum + parseFloat(o.amount || "0"), 0);
      result.push({
        date: date.toLocaleDateString("en-US", { weekday: "short" }),
        revenue
      });
    }

    return result;
  }

  async getOrdersByChannel(tenantId: number) {
    const allOrders = await db.select().from(orders).where(eq(orders.tenantId, tenantId));
    const channelMap: Record<string, { count: number; revenue: number }> = {};

    for (const order of allOrders) {
      if (!channelMap[order.channel]) {
        channelMap[order.channel] = { count: 0, revenue: 0 };
      }
      channelMap[order.channel].count++;
      channelMap[order.channel].revenue += parseFloat(order.amount || "0");
    }

    return Object.entries(channelMap).map(([channel, data]) => ({
      channel,
      count: data.count,
      revenue: data.revenue
    }));
  }

  async getChannelPerformance(tenantId: number) {
    const allOrders = await db.select().from(orders).where(eq(orders.tenantId, tenantId));
    const csatData = await db.select().from(csatRatings).where(eq(csatRatings.tenantId, tenantId));
    
    const channelMap: Record<string, any> = {};

    for (const order of allOrders) {
      const source = order.source || order.channel;
      if (!channelMap[source]) {
        channelMap[source] = {
          source,
          channel: order.channel,
          orders: 0,
          revenue: 0,
          cancelled: 0,
          returned: 0,
        };
      }
      channelMap[source].orders++;
      channelMap[source].revenue += parseFloat(order.amount || "0");
      if (order.status === "cancelled") channelMap[source].cancelled++;
      if (order.status === "returned") channelMap[source].returned++;
    }

    return Object.values(channelMap).map((ch: any) => ({
      source: ch.source,
      orders: ch.orders,
      revenue: ch.revenue,
      aov: ch.orders > 0 ? Math.round(ch.revenue / ch.orders) : 0,
      cancelRate: ch.orders > 0 ? parseFloat(((ch.cancelled / ch.orders) * 100).toFixed(1)) : 0,
      returnRate: ch.orders > 0 ? parseFloat(((ch.returned / ch.orders) * 100).toFixed(1)) : 0,
      csat: 4.3, // Would aggregate from csatRatings by channel
      sla: 95, // Would calculate from agent_stats
    }));
  }

  async getAgentPerformance(tenantId: number) {
    const agents = await db.select().from(users).where(
      and(eq(users.tenantId, tenantId), eq(users.role, "AGENT"))
    );
    
    // In production, this would aggregate from agent_stats table
    return agents.map(agent => ({
      id: agent.id,
      name: agent.username,
      conversations: 0,
      firstResponseTime: "0m 0s",
      resolutionTime: "0m 0s",
      csat: 0,
      slaMet: 0,
    }));
  }

  async getCourierPerformance(tenantId: number) {
    const allOrders = await db.select().from(orders).where(eq(orders.tenantId, tenantId));
    const courierMap: Record<string, any> = {};

    for (const order of allOrders) {
      const courier = order.courierName || "Unknown";
      if (!courierMap[courier]) {
        courierMap[courier] = {
          courier,
          orders: 0,
          delivered: 0,
          rto: 0,
          totalDays: 0,
          onTime: 0,
        };
      }
      courierMap[courier].orders++;
      if (order.status === "delivered") {
        courierMap[courier].delivered++;
        if (order.deliveryDays) courierMap[courier].totalDays += order.deliveryDays;
        if (order.isOnTime) courierMap[courier].onTime++;
      }
      if (order.status === "cancelled" || order.status === "returned") {
        courierMap[courier].rto++;
      }
    }

    return Object.values(courierMap).map((c: any) => ({
      courier: c.courier,
      orders: c.orders,
      delivered: c.delivered,
      rtoRate: c.orders > 0 ? parseFloat(((c.rto / c.orders) * 100).toFixed(1)) : 0,
      avgDays: c.delivered > 0 ? parseFloat((c.totalDays / c.delivered).toFixed(1)) : 0,
      onTimeRate: c.delivered > 0 ? parseFloat(((c.onTime / c.delivered) * 100).toFixed(1)) : 0,
    }));
  }

  async getCsatDistribution(tenantId: number) {
    const csatData = await db.select().from(csatRatings).where(eq(csatRatings.tenantId, tenantId));
    const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    for (const csat of csatData) {
      distribution[csat.rating] = (distribution[csat.rating] || 0) + 1;
    }

    return Object.entries(distribution).map(([rating, count]) => ({
      rating: parseInt(rating),
      count
    }));
  }

  async getOrders(tenantId: number, brandId?: number): Promise<Order[]> {
    if (brandId) {
      return db.select().from(orders).where(and(eq(orders.tenantId, tenantId), eq(orders.brandId, brandId))).orderBy(desc(orders.createdAt));
    }
    return db.select().from(orders).where(eq(orders.tenantId, tenantId)).orderBy(desc(orders.createdAt));
  }

  async getOrder(id: number, tenantId: number): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(and(eq(orders.id, id), eq(orders.tenantId, tenantId)));
    return order;
  }

  async createOrder(order: typeof orders.$inferInsert): Promise<Order> {
    const [newOrder] = await db.insert(orders).values(order).returning();
    return newOrder;
  }

  async updateOrder(id: number, tenantId: number, data: Partial<typeof orders.$inferInsert>): Promise<Order | undefined> {
    const [updated] = await db.update(orders)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(orders.id, id), eq(orders.tenantId, tenantId)))
      .returning();
    return updated;
  }

  async upsertShopifyOrders(tenantId: number, ordersList: typeof orders.$inferInsert[], brandId?: number): Promise<number> {
    if (ordersList.length === 0) return 0;
    
    let insertedCount = 0;
    for (const order of ordersList) {
      // Check if order already exists by externalOrderId
      const [existing] = await db.select()
        .from(orders)
        .where(and(
          eq(orders.tenantId, tenantId),
          eq(orders.externalOrderId, order.externalOrderId || "")
        ));
      
      if (!existing) {
        await db.insert(orders).values({ ...order, tenantId, brandId: brandId || order.brandId });
        insertedCount++;
      }
    }
    return insertedCount;
  }

  async getPlatformStats() {
    const allConversations = await db.select().from(conversations);
    const allMessages = await db.select().from(messages);
    
    const aiHandledCount = allMessages.filter(m => m.senderType === "bot").length;
    
    return {
      totalConversations: allConversations.length,
      totalMessages: allMessages.length,
      aiHandledCount,
    };
  }

  async getSecurityStats() {
    return {
      activeSessions: 0,
      failedLogins: 0,
      blockedIps: 0,
    };
  }

  async getAuditLogs(): Promise<AuditLog[]> {
    return db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100);
  }

  async getUsersByTenant(tenantId: number): Promise<User[]> {
    return db.select().from(users).where(eq(users.tenantId, tenantId));
  }

  async getTenantActivityLogs(tenantId: number): Promise<AuditLog[]> {
    const tenantUsers = await db.select().from(users).where(eq(users.tenantId, tenantId));
    const userIds = tenantUsers.map(u => u.id);
    if (userIds.length === 0) return [];
    
    const allLogs = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100);
    return allLogs.filter(log => log.userId && userIds.includes(log.userId)).slice(0, 50);
  }

  async getTenantStats(tenantId: number) {
    const tenantConversations = await db.select().from(conversations).where(eq(conversations.tenantId, tenantId));
    const tenantUsers = await db.select().from(users).where(eq(users.tenantId, tenantId));
    
    return {
      conversations: tenantConversations.length,
      users: tenantUsers.length,
      aiTokens: 0,
    };
  }

  // Courier Account Methods
  async getCourierAccounts(tenantId: number): Promise<CourierAccount[]> {
    return db.select().from(courierAccounts).where(eq(courierAccounts.tenantId, tenantId)).orderBy(desc(courierAccounts.createdAt));
  }

  async getCourierAccount(id: number, tenantId: number): Promise<CourierAccount | undefined> {
    const [account] = await db.select().from(courierAccounts).where(and(eq(courierAccounts.id, id), eq(courierAccounts.tenantId, tenantId)));
    return account;
  }

  async createCourierAccount(account: typeof courierAccounts.$inferInsert): Promise<CourierAccount> {
    const [newAccount] = await db.insert(courierAccounts).values(account).returning();
    return newAccount;
  }

  async updateCourierAccount(id: number, tenantId: number, data: Partial<typeof courierAccounts.$inferInsert>): Promise<CourierAccount | undefined> {
    const [updated] = await db.update(courierAccounts)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(courierAccounts.id, id), eq(courierAccounts.tenantId, tenantId)))
      .returning();
    return updated;
  }

  async deleteCourierAccount(id: number, tenantId: number): Promise<boolean> {
    const result = await db.delete(courierAccounts).where(and(eq(courierAccounts.id, id), eq(courierAccounts.tenantId, tenantId)));
    return true;
  }

  // Customer Methods
  async getCustomers(tenantId: number, brandId?: number): Promise<Customer[]> {
    if (brandId) {
      return db.select().from(customers).where(and(eq(customers.tenantId, tenantId), eq(customers.brandId, brandId))).orderBy(desc(customers.createdAt));
    }
    return db.select().from(customers).where(eq(customers.tenantId, tenantId)).orderBy(desc(customers.createdAt));
  }

  async getCustomer(id: number, tenantId: number): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(and(eq(customers.id, id), eq(customers.tenantId, tenantId)));
    return customer;
  }

  async getCustomerByExternalId(tenantId: number, externalId: string, source: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(and(
      eq(customers.tenantId, tenantId),
      eq(customers.externalCustomerId, externalId),
      eq(customers.source, source)
    ));
    return customer;
  }

  async upsertShopifyCustomers(tenantId: number, customersList: typeof customers.$inferInsert[], brandId?: number): Promise<number> {
    if (customersList.length === 0) return 0;
    
    let insertedCount = 0;
    for (const customer of customersList) {
      const existing = await this.getCustomerByExternalId(tenantId, customer.externalCustomerId || "", "shopify");
      
      if (existing) {
        // Update existing customer
        await db.update(customers)
          .set({ 
            ...customer, 
            tenantId,
            brandId: brandId || customer.brandId,
            updatedAt: new Date() 
          })
          .where(eq(customers.id, existing.id));
      } else {
        // Insert new customer
        await db.insert(customers).values({ ...customer, tenantId, brandId: brandId || customer.brandId });
        insertedCount++;
      }
    }
    return insertedCount;
  }
}

export const storage = new DatabaseStorage();
