import { db } from "./db";
import { users, tenants, brands, conversations, messages, type User, type InsertUser, type Tenant, type Brand, type Conversation, type Message } from "@shared/schema";
import { eq } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  // Auth
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Tenants & Brands
  getTenants(): Promise<Tenant[]>;
  createTenant(tenant: typeof tenants.$inferInsert): Promise<Tenant>;
  updateTenantStatus(id: number, status: string): Promise<Tenant>;
  getBrands(tenantId?: number): Promise<Brand[]>;
  createBrand(brand: typeof brands.$inferInsert): Promise<Brand>;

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
