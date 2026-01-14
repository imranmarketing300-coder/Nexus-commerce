# NexusCommerce - Conversational Commerce SaaS Platform

## Overview

NexusCommerce is a multi-tenant conversational commerce SaaS platform similar to MyAlice. It provides enterprise-level customer communication management with a unified inbox for WhatsApp, Instagram, Messenger, and live chat. The platform features a two-tier architecture: a Founder/Super Admin control plane for platform management, and a Customer/Tenant operational portal for day-to-day business operations.

**Core Purpose:**
- Multi-channel customer conversation management
- Multi-tenant architecture with brand-level isolation
- Centralized platform administration by Founder
- Self-service operational portal for tenants/brands

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework:** React 18 with TypeScript
- **Routing:** Wouter (lightweight alternative to React Router)
- **State Management:** TanStack Query (React Query) for server state
- **UI Components:** shadcn/ui built on Radix UI primitives
- **Styling:** Tailwind CSS with CSS variables for theming
- **Charts:** Recharts for dashboard analytics
- **Build Tool:** Vite with custom plugins for Replit integration

### Backend Architecture
- **Runtime:** Node.js with Express
- **Language:** TypeScript (ESM modules)
- **API Pattern:** REST with typed route definitions in `shared/routes.ts`
- **Authentication:** Passport.js with local strategy + express-session
- **Session Store:** PostgreSQL via connect-pg-simple

### Database Layer
- **Database:** PostgreSQL
- **ORM:** Drizzle ORM with drizzle-zod for validation
- **Schema Location:** `shared/schema.ts`
- **Migrations:** Drizzle Kit (`drizzle-kit push`)

### Multi-Tenant Data Model
- **Tenants:** Top-level organizations with subscription plans and usage limits
- **Brands:** Sub-entities under tenants (e.g., multiple storefronts)
- **Users:** Belong to tenants with role-based access (RBAC)
- **Conversations/Messages:** Isolated per tenant AND brand

### Brand-Level Data Isolation
All core data tables include `brandId` for complete brand-level isolation:
- **conversations** - Required brandId for inbox separation
- **orders** - Optional brandId for Shopify order tracking per store
- **customers** - Optional brandId for customer data per brand
- **integrations** - Optional brandId for brand-specific API connections
- **whatsappTemplates, whatsappCampaigns, campaignSegments** - Optional brandId
- **subscriberOptIns, whatsappUsage** - Optional brandId for usage tracking
- **csatRatings, agentStats, dailyAnalytics** - Optional brandId for per-brand reporting
- **courierAccounts** - Optional brandId for shipping configurations

API endpoints support `?brandId=X` query parameter for filtered data retrieval.

### Role-Based Access Control (RBAC)
Six defined roles with hierarchical permissions:
1. `FOUNDER_SUPER_ADMIN` - Platform-wide control, irreversible authority
2. `PLATFORM_ADMIN` - Assists founder with platform operations
3. `TENANT_ADMIN` - Manages their organization
4. `BRAND_ADMIN` - Manages specific brand within tenant
5. `AGENT` - Handles customer conversations
6. `ANALYST` - Read-only access to reports

### Channel Access Control
- **Channels:** Four supported channels: whatsapp, facebook, instagram, shopify
- **Channel Restrictions:** Founders can enable/disable channels per tenant
- **WhatsApp-Only Mode:** Special UI indication when only WhatsApp is enabled
- **Backend Enforcement:** `requireChannel` middleware validates channel access on all channel-specific API routes
- **Tenant Isolation:** Sidebar navigation only shows allowed channels for each tenant

### Key Design Patterns
- **Control Plane vs Data Plane:** Founder manages platform infrastructure; tenants operate within their boundaries
- **Tenant Isolation:** All data queries scoped by tenant ID
- **API-First Design:** Shared route definitions ensure type safety between client and server
- **Immutable Audit Logs:** All administrative actions logged for compliance

### Directory Structure
```
├── client/src/          # React frontend
│   ├── components/      # Reusable UI components
│   ├── hooks/           # Custom React hooks (auth, data fetching)
│   ├── pages/           # Route components
│   └── lib/             # Utilities and query client
├── server/              # Express backend
│   ├── routes.ts        # API route handlers
│   ├── storage.ts       # Database access layer
│   └── db.ts            # Database connection
├── shared/              # Shared between client/server
│   ├── schema.ts        # Drizzle database schema
│   └── routes.ts        # API contract definitions
└── migrations/          # Database migrations
```

## External Dependencies

### Database
- **PostgreSQL:** Primary data store (required via `DATABASE_URL` environment variable)
- **connect-pg-simple:** Session persistence in PostgreSQL

### Third-Party Integrations (Planned/Configurable)
- WhatsApp Business API
- Facebook Messenger
- Instagram DM
- Shopify (e-commerce integration)
- Email (SMTP)
- Webhooks

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit` - Database ORM and migrations
- `@tanstack/react-query` - Server state management
- `passport` / `passport-local` - Authentication
- `zod` / `drizzle-zod` - Runtime validation
- `recharts` - Dashboard visualizations
- `date-fns` - Date formatting
- Radix UI primitives - Accessible component foundations

### Environment Variables Required
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Express session encryption key (optional, defaults to "secret")