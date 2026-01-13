import { z } from 'zod';
import { insertUserSchema, insertTenantSchema, insertBrandSchema, insertConversationSchema, insertMessageSchema, insertIntegrationSchema, insertInvoiceSchema, users, tenants, brands, conversations, messages, integrations, invoices, ROLES } from './schema';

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
