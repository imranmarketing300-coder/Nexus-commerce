import { z } from 'zod';
import { insertUserSchema, insertTenantSchema, insertBrandSchema, insertConversationSchema, insertMessageSchema, insertIntegrationSchema, insertInvoiceSchema, insertWhatsappTemplateSchema, insertWhatsappCampaignSchema, insertCampaignSegmentSchema, users, tenants, brands, conversations, messages, integrations, invoices, whatsappTemplates, whatsappCampaigns, campaignSegments, ROLES } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
};

export const api = {
  auth: {
    login: {
      method: 'POST' as const,
      path: '/api/login',
      input: z.object({
        username: z.string(),
        password: z.string(),
      }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/logout',
      responses: {
        200: z.void(),
      },
    },
    me: {
      method: 'GET' as const,
      path: '/api/user',
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
    impersonate: {
      method: 'POST' as const,
      path: '/api/admin/impersonate',
      input: z.object({ userId: z.number() }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        403: errorSchemas.unauthorized,
      },
    }
  },
  admin: {
    tenants: {
      list: {
        method: 'GET' as const,
        path: '/api/admin/tenants',
        responses: {
          200: z.array(z.custom<typeof tenants.$inferSelect>()),
        },
      },
      create: {
        method: 'POST' as const,
        path: '/api/admin/tenants',
        input: insertTenantSchema,
        responses: {
          201: z.custom<typeof tenants.$inferSelect>(),
          400: errorSchemas.validation,
        },
      },
      updateStatus: {
        method: 'PATCH' as const,
        path: '/api/admin/tenants/:id/status',
        input: z.object({ status: z.enum(['active', 'suspended']) }),
        responses: {
          200: z.custom<typeof tenants.$inferSelect>(),
        },
      },
      updateChannels: {
        method: 'PATCH' as const,
        path: '/api/admin/tenants/:id/channels',
        input: z.object({ channels: z.array(z.string()) }),
        responses: {
          200: z.custom<typeof tenants.$inferSelect>(),
        },
      },
      get: {
        method: 'GET' as const,
        path: '/api/admin/tenants/:id',
        responses: {
          200: z.custom<typeof tenants.$inferSelect>(),
          404: errorSchemas.notFound,
        },
      }
    },
    integrations: {
      list: {
        method: 'GET' as const,
        path: '/api/admin/integrations',
        responses: {
          200: z.array(z.custom<typeof integrations.$inferSelect>()),
        },
      },
      create: {
        method: 'POST' as const,
        path: '/api/admin/integrations',
        input: insertIntegrationSchema,
        responses: {
          201: z.custom<typeof integrations.$inferSelect>(),
        },
      },
      updateStatus: {
        method: 'PATCH' as const,
        path: '/api/admin/integrations/:id/status',
        input: z.object({ status: z.enum(['active', 'disabled']) }),
        responses: {
          200: z.custom<typeof integrations.$inferSelect>(),
        },
      }
    },
    billing: {
      invoices: {
        list: {
          method: 'GET' as const,
          path: '/api/admin/billing/invoices',
          responses: {
            200: z.array(z.custom<typeof invoices.$inferSelect>()),
          },
        },
        create: {
          method: 'POST' as const,
          path: '/api/admin/billing/invoices',
          input: insertInvoiceSchema,
          responses: {
            201: z.custom<typeof invoices.$inferSelect>(),
          },
        }
      }
    }
  },
  brands: {
    list: {
      method: 'GET' as const,
      path: '/api/brands',
      responses: {
        200: z.array(z.custom<typeof brands.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/brands',
      input: insertBrandSchema.omit({ tenantId: true }),
      responses: {
        201: z.custom<typeof brands.$inferSelect>(),
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/brands/:id',
      responses: {
        200: z.object({ success: z.boolean() }),
        404: errorSchemas.notFound,
      },
    },
  },
  shopify: {
    orders: {
      list: {
        method: 'GET' as const,
        path: '/api/shopify/orders',
        responses: {
          200: z.array(z.object({
            id: z.string(),
            orderNumber: z.string(),
            customerName: z.string(),
            customerEmail: z.string(),
            totalPrice: z.string(),
            currency: z.string(),
            status: z.enum(['pending', 'paid', 'shipped', 'delivered', 'cancelled', 'refunded']),
            items: z.array(z.object({
              name: z.string(),
              quantity: z.number(),
              price: z.string(),
            })),
            createdAt: z.string(),
          })),
        },
      },
    },
  },
  facebook: {
    community: {
      method: 'GET' as const,
      path: '/api/facebook/community',
      responses: {
        200: z.object({
          pageInfo: z.object({
            name: z.string(),
            followers: z.number(),
            likes: z.number(),
          }),
          recentPosts: z.array(z.object({
            id: z.string(),
            message: z.string(),
            likes: z.number(),
            comments: z.number(),
            shares: z.number(),
            createdAt: z.string(),
          })),
          insights: z.object({
            reach: z.number(),
            engagement: z.number(),
            impressions: z.number(),
          }),
        }),
      },
    },
  },
  instagram: {
    community: {
      method: 'GET' as const,
      path: '/api/instagram/community',
      responses: {
        200: z.object({
          profileInfo: z.object({
            username: z.string(),
            followers: z.number(),
            following: z.number(),
            posts: z.number(),
          }),
          recentPosts: z.array(z.object({
            id: z.string(),
            caption: z.string(),
            likes: z.number(),
            comments: z.number(),
            mediaType: z.enum(['image', 'video', 'carousel']),
            createdAt: z.string(),
          })),
          insights: z.object({
            reach: z.number(),
            impressions: z.number(),
            profileViews: z.number(),
          }),
        }),
      },
    },
  },
  conversations: {
    list: {
      method: 'GET' as const,
      path: '/api/conversations',
      responses: {
        200: z.array(z.custom<typeof conversations.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/conversations/:id',
      responses: {
        200: z.custom<typeof conversations.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    messages: {
      list: {
        method: 'GET' as const,
        path: '/api/conversations/:id/messages',
        responses: {
          200: z.array(z.custom<typeof messages.$inferSelect>()),
        },
      },
      create: {
        method: 'POST' as const,
        path: '/api/conversations/:id/messages',
        input: z.object({ content: z.string() }),
        responses: {
          201: z.custom<typeof messages.$inferSelect>(),
        },
      },
    },
  },
  channels: {
    allowed: {
      method: 'GET' as const,
      path: '/api/channels/allowed',
      responses: {
        200: z.object({ channels: z.array(z.string()) }),
      },
    },
  },
  whatsapp: {
    templates: {
      list: {
        method: 'GET' as const,
        path: '/api/whatsapp/templates',
        responses: {
          200: z.array(z.custom<typeof whatsappTemplates.$inferSelect>()),
        },
      },
      sync: {
        method: 'POST' as const,
        path: '/api/whatsapp/templates/sync',
        responses: {
          200: z.object({ synced: z.number() }),
        },
      },
    },
    campaigns: {
      list: {
        method: 'GET' as const,
        path: '/api/whatsapp/campaigns',
        responses: {
          200: z.array(z.custom<typeof whatsappCampaigns.$inferSelect>()),
        },
      },
      create: {
        method: 'POST' as const,
        path: '/api/whatsapp/campaigns',
        input: z.object({
          name: z.string(),
          templateId: z.number(),
          segmentId: z.number().optional(),
          scheduledFor: z.string().optional(),
        }),
        responses: {
          201: z.custom<typeof whatsappCampaigns.$inferSelect>(),
          400: errorSchemas.validation,
        },
      },
      updateStatus: {
        method: 'PATCH' as const,
        path: '/api/whatsapp/campaigns/:id/status',
        input: z.object({ status: z.enum(['draft', 'scheduled', 'sending', 'paused', 'completed', 'failed']) }),
        responses: {
          200: z.custom<typeof whatsappCampaigns.$inferSelect>(),
        },
      },
    },
    segments: {
      list: {
        method: 'GET' as const,
        path: '/api/whatsapp/segments',
        responses: {
          200: z.array(z.custom<typeof campaignSegments.$inferSelect>()),
        },
      },
      create: {
        method: 'POST' as const,
        path: '/api/whatsapp/segments',
        input: z.object({
          name: z.string(),
          filters: z.object({
            tags: z.array(z.string()).optional(),
            channels: z.array(z.string()).optional(),
            lastMessageDays: z.number().optional(),
            optInStatus: z.string().optional(),
          }).optional(),
        }),
        responses: {
          201: z.custom<typeof campaignSegments.$inferSelect>(),
        },
      },
    },
    channels: {
      allowed: {
        method: 'GET' as const,
        path: '/api/tenant/channels',
        responses: {
          200: z.object({ channels: z.array(z.string()) }),
        },
      },
    },
  },
  dashboard: {
    stats: {
      method: 'GET' as const,
      path: '/api/dashboard/stats',
      responses: {
        200: z.object({
          totalConversations: z.number(),
          activeConversations: z.number(),
          totalMessages: z.number(),
          channelBreakdown: z.array(z.object({ channel: z.string(), count: z.number() })),
          recentConversations: z.array(z.custom<typeof conversations.$inferSelect>()),
          whatsappStats: z.object({
            templates: z.number(),
            campaigns: z.number(),
            optIns: z.number(),
          }),
        }),
      },
    },
    users: {
      method: 'GET' as const,
      path: '/api/dashboard/users',
      responses: {
        200: z.array(z.custom<typeof users.$inferSelect>()),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
