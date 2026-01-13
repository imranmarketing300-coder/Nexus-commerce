import { db } from "./db";
import { users, tenants, brands, conversations, messages, auditLogs, integrations, invoices, type User, type InsertUser, type Tenant, type Brand, type Conversation, type Message, type AuditLog, type Integration, type Invoice } from "@shared/schema";
import { eq, sql } from "drizzle-orm";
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
}

export const storage = new DatabaseStorage();
