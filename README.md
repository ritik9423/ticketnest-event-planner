# TicketNest — Multi-Tenant Event Management & Free Ticketing Platform

> **Build events, customize drag-and-drop landing pages & registration forms, issue free QR passes via email, and track live registrations over WebSockets — with strict organization-level tenant isolation.**

> [!IMPORTANT]
> ### 🔐 Quick Access & Test Credentials
>
> | Portal / Role | Entry Route | Email / ID | Password | Mode |
> | :--- | :--- | :--- | :--- | :--- |
> | 🏢 **Organization Workspace** (`ORG_ADMIN`) | `/login` *(or `/signup`)* | `org@ticketnest.local` | `OrgPass123!` | Full-Stack (MySQL + API) |
> | 🛡️ **Platform Admin Console** (`PLATFORM_ADMIN`) | `/admin/login` | `admin@ticketnest.local` | `Admin@1234` | Full-Stack (MySQL + API) |
> | 🧪 **Demo Platform Admin** | `/admin/login` | `admin@ticketnest.dev` | `Admin@123` | Frontend Demo Mode |
> | 🧪 **Demo Organization** | `/login` | *Any valid email* | *Any 8+ chars (or "Try Demo Workspace")* | Frontend Demo Mode |
> | 🎟️ **Public Visitor / Discovery** | `/discover` & `/event/<slug>` | *No login required* | *—* | Both Modes |
>
> - **Separated Entry Points:** Organization users sign in at `/login`; Platform Admins sign in separately at `/admin/login`.
> - **Live Frontend (Vercel):** [https://ticketnest-event-planner.vercel.app](https://ticketnest-event-planner.vercel.app)
> - **Live Backend API (AWS Elastic Beanstalk + RDS MySQL 8):** [https://ticketnest-api.duckdns.org](https://ticketnest-api.duckdns.org) ([Swagger UI](https://ticketnest-api.duckdns.org/swagger-ui.html)) — both credentials above are active and seeded with a published sample event (`techforward-summit-2027`).
> - **Fresh Local DB Setup:** Setting `ADMIN_SEED_EMAIL=admin@ticketnest.local` and `ADMIN_SEED_PASSWORD=Admin@1234` auto-creates the Platform Admin on boot (`AdminSeedRunner`). New organizations can also sign up directly at `/signup`.

> [!NOTE]
> **Two Operating Modes**
> - **Full-Stack Mode (`VITE_API_BASE_URL` set):** Connects to the Spring Boot 3 + MySQL 8 backend with JWT RBAC, Flyway migrations, atomic seat allocation, async HTML + QR email passes, CSV exports, and real-time WebSocket notifications (`/ws/notifications`).
> - **Frontend Demo Mode (`VITE_API_BASE_URL` unset):** Runs completely in-memory in the browser using seeded fixtures (`src/services/mock.ts`) — zero backend setup needed.

---

## Table of Contents
1. [Tech Stack & Architectural Choices](#1-tech-stack--architectural-choices)
2. [Project Structure](#2-project-structure)
3. [Database Schema & ER Diagram](#3-database-schema--er-diagram)
4. [Local Setup Instructions](#4-local-setup-instructions)
5. [Test Credentials](#5-test-credentials)
6. [Features Completed, Skipped & Known Issues](#6-features-completed-skipped--known-issues)
7. [Assumptions Made](#7-assumptions-made)
8. [Submission Deliverables & Demo Walkthrough Guide](#8-submission-deliverables--demo-walkthrough-guide)

---

## 1. Tech Stack & Architectural Choices

### Frontend
| Technology | Why Chosen |
|---|---|
| **React 19 + TypeScript** | Component-driven architecture with strict static typing (`exactOptionalPropertyTypes`, Zod schemas) to catch DTO mismatches between builders, forms, and API payloads early. |
| **TanStack Start / React Router + Nitro** | File-based type-safe routing (`src/routes/`) separating public visitor routes (`/discover`, `/event/$slug`), organization workspace (`/dashboard`, `/events/*`, `/participants`, `/analytics`), and isolated platform admin console (`/admin/*`). |
| **Tailwind CSS v4 + Radix UI + Lucide** | Rapid, accessible UI primitives with semantic CSS variables (`src/styles.css`) that allow each event to apply custom themes, fonts, radii, and spacing cleanly. |
| **dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`)** | Accessible drag-and-drop reordering for Landing Page sections and Registration Form fields with stable event-scoped `DndContext` IDs for SSR hydration compatibility. |
| **React Hook Form + Zod + Axios** | Declarative form validation and centralized HTTP client (`src/services/api.ts`) with bearer-token injection, 401 session cleanup, and blob downloads for CSV exports. |
| **Recharts + `qrcode.react`** | Interactive attendance/capacity charts on analytics views and instant client-side QR rendering on confirmation passes. |

### Backend
| Technology | Why Chosen |
|---|---|
| **Java 17 + Spring Boot 3.4.3** | Mature enterprise ecosystem combining REST controllers, Spring Security, JPA/Hibernate, WebSockets, and async email execution in a single deployable JAR. |
| **MySQL 8 + Flyway (`V1`–`V3`)** | ACID transactions for atomic seat reservation (`UPDATE ticket_categories SET used = used + 1 WHERE used < capacity`), native `JSON` columns for flexible per-event landing sections and dynamic form schemas, and versioned SQL migrations. |
| **Spring Security + JJWT (`0.12.6`)** | Stateless Bearer JWT authentication binding `ORG_ADMIN` users to `organizationId` and restricting `/admin/**` strictly to `PLATFORM_ADMIN`, backed by live DB user/org status validation on every request. |
| **Spring WebSocket (`TextWebSocketHandler`)** | Lightweight, low-latency real-time push over `/ws/notifications` scoped per `organizationId` and `PLATFORM_ADMIN` so dashboards update without page refresh. |
| **Spring Mail + ZXing (`3.5.3`)** | `@Async` HTML ticket confirmation emails with server-generated inline PNG QR passes (`cid:ticket-qr`), cancellation notices, welcome emails, staff invites, and password reset emails. |
| **Springdoc OpenAPI (`2.8.5`)** | Interactive Swagger UI (`/swagger-ui.html`) for API verification and reviewer testing. |

---

## 2. Project Structure

```text
.
├── .env.example                          # Frontend env template (VITE_API_BASE_URL)
├── package.json                          # React, TanStack, Vite, Vitest scripts
├── src/
│   ├── routes/                           # Thin file-based TanStack routes (org, public, admin)
│   ├── components/eventhub/              # Modular UI & state (store, builders, auth, admin, etc.)
│   ├── services/                         # Axios API client, domain services, and demo fixtures
│   └── test/                             # Vitest unit & routing tests
└── backend/
    ├── .env.example                      # Backend env template (MySQL, JWT, SMTP, Admin Seed)
    ├── ARCHITECTURE.md                   # Multi-tenant isolation & security architecture
    ├── pom.xml                           # Maven dependencies (Spring Boot 3.4.3, Flyway, MySQL, ZXing)
    └── src/main/
        ├── resources/
        │   ├── application.properties    # Env-driven Spring Boot config + optional db.properties.local
        │   └── db/migration/             # Flyway migrations (V1__init_schema.sql, V2, V3)
        └── java/com/ticketnest/api/
            ├── config/                   # AdminSeedRunner, OpenApiConfig, WebConfig, WebSocketConfig
            ├── controller/               # Auth, Event, Ticket, Registration, Public, Dashboard, Admin, Upload
            ├── dto/                      # Request/Response contracts & NotificationEventDto
            ├── entity/                   # JPA entities mapped to MySQL tables
            ├── repository/               # Tenant-scoped Spring Data JPA repositories
            ├── security/                 # JwtService, JwtAuthFilter, RateLimitFilter, SecurityConfig
            ├── service/                  # Business logic + Async MailService + CSV export
            └── websocket/                # Tenant-isolated NotificationSocketHandler
```

---

## 3. Database Schema & ER Diagram

Flyway automatically runs `V1__init_schema.sql`, `V2__indexes.sql`, and `V3__query_indexes.sql` on startup (`spring.jpa.hibernate.ddl-auto=validate`).

```mermaid
erDiagram
    organizations ||--o{ users : "employs"
    organizations ||--o{ events : "hosts"
    users ||--o{ password_reset_tokens : "requests"
    events ||--o{ ticket_categories : "offers"
    events ||--o{ registrations : "receives"
    ticket_categories ||--o{ registrations : "allocates"

    organizations {
        varchar_36 id PK
        varchar_160 name
        varchar_190 email
        varchar_40 phone
        text description
        varchar_512 logo
        tinyint active
        timestamp created_at
        timestamp updated_at
    }

    users {
        varchar_36 id PK
        varchar_36 organization_id FK "nullable for PLATFORM_ADMIN"
        varchar_160 full_name
        varchar_190 email UK
        varchar_255 password_hash
        varchar_32 role "ORG_ADMIN | PLATFORM_ADMIN"
        timestamp created_at
    }

    password_reset_tokens {
        varchar_36 id PK
        varchar_36 user_id FK
        varchar_128 token_hash UK
        timestamp expires_at
        tinyint used
    }

    events {
        varchar_36 id PK
        varchar_36 organization_id FK
        varchar_200 name
        text description
        varchar_80 category
        date event_date
        varchar_20 start_time
        varchar_20 end_time
        varchar_200 venue
        varchar_120 city
        varchar_255 address
        tinyint online
        varchar_512 meeting
        varchar_160 organizer
        varchar_190 email
        varchar_40 phone
        varchar_512 banner
        varchar_512 logo
        varchar_40 status "Draft | Published | Registration Closed | Cancelled | Unpublished"
        varchar_220 slug UK
        varchar_32 theme
        varchar_80 template
        varchar_60 font
        int radius
        int spacing
        varchar_32 background
        varchar_32 text_color
        json sections_json
        json fields_json
        timestamp created_at
        timestamp updated_at
    }

    ticket_categories {
        varchar_36 id PK
        varchar_36 event_id FK
        varchar_120 name "unique per event"
        text description
        int capacity "CHECK >= 1"
        int used "CHECK 0..capacity"
        tinyint closed
        date start_date
        date end_date
    }

    registrations {
        varchar_36 id PK
        varchar_32 registration_code UK "TN-XXXXXXXX"
        varchar_36 event_id FK
        varchar_36 ticket_id FK
        varchar_160 name
        varchar_190 email "unique per event"
        varchar_40 phone
        json answers_json
        varchar_32 status "Confirmed | Checked In | Cancelled"
        timestamp registered_at
    }
```

**Key Integrity & Performance Rules in SQL:**
- `uq_registrations_event_email`: Enforces one registration per email per event at the database level.
- `chk_ticket_used`: Guarantees `used >= 0 AND used <= capacity` so concurrent bookings can never oversell seats.
- Query indexes (`V2` & `V3`): `idx_events_org_status`, `idx_events_status_date`, `idx_tickets_event`, `idx_registrations_event`, `idx_registrations_event_status`, `idx_registrations_ticket`, `idx_users_org`, `idx_organizations_active`, `idx_reset_tokens_user`.

---

## 4. Local Setup Instructions

### Prerequisites
- **Node.js 20+** and `npm`
- **Java 17 LTS**
- **Maven 3.9+**
- **MySQL 8** (local server or MySQL Workbench)

### Option A: Full-Stack Setup (Frontend + Spring Boot + MySQL 8)

#### Step 1: Configure Environment Files
1. Copy the frontend `.env.example` to `.env.local` in the project root:
   ```bash
   cp .env.example .env.local
   ```
   Verify `.env.local` contains:
   ```env
   VITE_API_BASE_URL=http://localhost:8081
   ```

2. Review `backend/.env.example` and either export the variables in your shell or create a gitignored `backend/db.properties.local` file for local secrets (`LOCAL_DB_PASSWORD`, `LOCAL_SMTP_*`, etc.). Make sure **`JWT_SECRET`** is set (minimum 32 characters for HS256).

#### Step 2: Create MySQL Database
Run once in MySQL Workbench / CLI (or let `createDatabaseIfNotExist=true` create it automatically):
```sql
CREATE DATABASE IF NOT EXISTS ticketnest_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```
Flyway automatically applies `V1__init_schema.sql`, `V2__indexes.sql`, and `V3__query_indexes.sql` when Spring Boot starts.

#### Step 3: Start the Spring Boot Backend (Port `8081`)
In PowerShell:
```powershell
cd backend
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your-mysql-password"
$env:JWT_SECRET="replace-with-a-random-secret-at-least-32-characters-long"
$env:ADMIN_SEED_EMAIL="admin@ticketnest.local"
$env:ADMIN_SEED_PASSWORD="Admin@1234"
# Optional: enable SMTP email + QR pass delivery
$env:MAIL_ENABLED="false"
mvn spring-boot:run
```
- Backend API: `http://localhost:8081`
- Swagger UI: `http://localhost:8081/swagger-ui.html`
- WebSocket Endpoint: `ws://localhost:8081/ws/notifications`

#### Step 4: Start the Frontend (Port `3000` / Vite default)
In a new terminal at the project root:
```bash
npm install
npm run dev
```

#### Step 5: Run Verification Tests
- **Frontend** (TypeScript + Vitest + production SSR build):
  ```bash
  npx tsc --noEmit
  npm test
  npm run build
  ```
- **Backend** (H2 MySQL-mode integration & WebSocket isolation tests):
  ```bash
  mvn -f backend/pom.xml test
  ```

### Option B: Frontend-Only Demo Mode (No MySQL/Java Required)
Leave `.env.local` absent (or unset `VITE_API_BASE_URL`) and run:
```bash
npm install
npm run dev
```
The UI runs entirely in memory with preloaded sample events and demo workflows.

---

## 5. Test Credentials

> Note: No production secrets are committed to this repository.

### A. Full-Stack Mode (Spring Boot + MySQL 8)
| Role | Login URL | Email (ID) | Password |
|---|---|---|---|
| **Organization Workspace (`ORG_ADMIN`)** | `/login` *(or `/signup`)* | `org@ticketnest.local` | `OrgPass123!` |
| **Platform Admin (`PLATFORM_ADMIN`)** | `/admin/login` | `admin@ticketnest.local` | `Admin@1234` *(auto-seeded via `ADMIN_SEED_*`)* |

*(On a fresh local MySQL database, `AdminSeedRunner` creates the admin account automatically from `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD`, and any organization can be registered immediately via `/signup`.)*

### B. Frontend-Only Demo Mode (`VITE_API_BASE_URL` unset)
| Role | Login URL | Credentials |
|---|---|---|
| **Demo Organization** | `/login` | Any valid email + any 8+ character password (or click **Try Demo Workspace**) |
| **Demo Platform Admin** | `/admin/login` | `admin@ticketnest.dev` / `Admin@123` |

---

## 6. Features Completed, Skipped & Known Issues

### Features Completed
- **Authentication & Multi-Tenancy**:
  - Organization signup (with optional logo upload), login, logout (JWT blacklist), forgot/reset password flow, and team/staff member invitations.
  - Strict database + JWT tenant isolation (`ORG_ADMIN` scoped to `organizationId`; cross-tenant resource lookups return `404`; deactivating an org immediately invalidates active tokens).
- **Event Management Lifecycle**:
  - Create, edit, duplicate, search, filter, publish, unpublish, close registration, and cancel events with unique auto-generated slugs.
- **Drag-and-Drop Landing Page Builder**:
  - Add, remove, toggle visibility, and drag-and-drop reorder 10 section types (`Hero`, `About the Event`, `Event Highlights`, `Event Schedule`, `Speakers / Guests`, `Sponsors`, `Venue Details`, `FAQs`, `Contact Information`, `Registration Call-to-Action`).
  - Per-event theming: templates, primary accent color, background/text color, font family, border radius, spacing, hero alignment, and CTA label saved as JSON (`sections_json`).
- **Dynamic Registration Form Builder**:
  - Add, edit, duplicate, delete, and drag-and-drop reorder 10 field types (`Short Text`, `Long Text`, `Email`, `Phone`, `Number`, `Dropdown`, `Radio`, `Checkbox`, `Date`, `File Upload`) with required flags, options, default values, help text, and min/max length validation saved as JSON (`fields_json`).
- **Free Ticketing & Public Visitor Flow**:
  - Ticket categories with capacity limits, open/close date windows, and manual close toggle.
  - Public discovery catalog (`/discover`) and branded event landing page (`/event/$slug`).
  - Visitor registration (`/event/$slug/register`) with dynamic field validation, duplicate email protection, atomic DB capacity reservation, confirmation screen (`/registration-success/$registrationId`), and QR pass.
- **Participants, Check-In, Analytics & Export**:
  - Event-level and workspace-wide participants table, search/filter, status updates (Confirm / Check In / Cancel releasing seat capacity), QR code check-in lookup, analytics dashboards, and backend-generated CSV export (`GET /events/{id}/participants/export` & `/registrations/export`).
- **Automated Email + QR Delivery & Live WebSocket Notifications**:
  - `@Async` HTML confirmation email with inline ZXing QR pass on booking, cancellation emails, org welcome email, and staff invite email.
  - Real-time tenant-isolated WebSocket notifications (`/ws/notifications`) updating the topbar bell, unread badge, toast alerts, and workspace counts without refreshing the page.
- **Platform Admin Console**:
  - Dedicated `/admin/login` and `/admin/dashboard`, organization activation/deactivation, global event monitoring, event moderation takedown, and global registration viewer.
- **Responsive Design**:
  - Mobile, tablet, and desktop layouts with off-canvas workspace navigation at `<= 800px`.

### Features Skipped / Deferred
- **Paid Ticketing / Payment Gateway (Stripe/Razorpay)**: Intentionally scoped to free tickets (`capacity`, `used`, date windows) per project requirements.
- **Google OAuth2 Social Login**: UI button displays an explicit notice (`Google OAuth2 is not enabled on this server yet`); email/password auth is used instead.
- **Cloud Object Storage (S3 / GCS)**: Uploaded logos, banners, and registration files are saved to local disk (`UPLOAD_DIR=./uploads`) rather than an external bucket.
- **Rich-Text WYSIWYG & Nested Speaker/Sponsor Sub-Tables**: Section content (agenda, speakers, sponsors, FAQs) is stored as structured JSON/line-delimited content inside `sections_json` rather than separate relational CRUD tables.
- **Distributed Cache / Redis**: Rate limiting (`RateLimitFilter`) and JWT logout revocation (`TokenBlacklistService`) run in-memory per JVM instance rather than Redis.

### Known Issues & Limitations
- **Local File Persistence on Ephemeral Hosts**: Hosting platforms with ephemeral disks (e.g., Render free tier) reset `./uploads` across restarts unless mounted to persistent storage or replaced with S3/Cloudinary.
- **SMTP Credentials Required for Live Email**: If `MAIL_ENABLED=false` or Gmail App Password / SMTP credentials are omitted, confirmation emails are skipped cleanly with a server log entry instead of failing registration.
- **Password Reset Email Link Handling**: `MailService.sendPasswordReset` sends the reset token email when SMTP is enabled; in local testing without SMTP, reset flow relies on configured SMTP or direct token testing.
- **Single-Node WebSocket State**: `NotificationSocketHandler` tracks active WebSocket sessions in-memory (`ConcurrentHashMap`), so multi-instance horizontal scaling would require a message broker (STOMP/Redis PubSub).

---

## 7. Assumptions Made
1. **Free Events Only**: All ticket categories represent free passes (`used` tracked out of `capacity`) with one registration allowed per attendee email per event (`uq_registrations_event_email`).
2. **One Workspace Role per User**: An account is either `ORG_ADMIN` belonging to a single organization or `PLATFORM_ADMIN` (`organization_id = NULL`) signing in through separate login entry points (`/login` vs `/admin/login`).
3. **Public Visibility Rules**: Visitors only see `Published` (or view-only `Registration Closed`) events belonging to `active = true` organizations; private online meeting links are withheld from public event listings until registration/confirmation rules apply.
4. **Timezone & Date Semantics**: Event dates and ticket open/close windows evaluate consistently against the server/MySQL configured timezone (`Asia/Kolkata` in `application.properties` by default).
5. **JWT Secret Provisioning**: Deployments provide a strong `JWT_SECRET` (`>= 32` characters) via environment variables; the backend intentionally fails fast at startup if `JWT_SECRET` is missing rather than falling back to an insecure default.

---

## 8. Submission Deliverables & Demo Walkthrough Guide

### Submission Checklist
- [x] **GitHub Repository**: [https://github.com/ritik9423/ticketnest-event-planner](https://github.com/ritik9423/ticketnest-event-planner)
- [x] **Live Backend API (AWS Elastic Beanstalk + RDS MySQL 8 + HTTPS/WSS)**: `https://ticketnest-api.duckdns.org` ([Swagger API Docs](https://ticketnest-api.duckdns.org/swagger-ui.html))
- [x] **Live Frontend URL (Vercel)**: [https://ticketnest-event-planner.vercel.app](https://ticketnest-event-planner.vercel.app)
- [ ] **Demo Video (3–5 minutes, Loom / Unlisted YouTube)**: `[Add Loom / YouTube link here]`

### 3–5 Minute Demo Video Walkthrough Script
1. **Org Sign-Up (`/signup`)** (~30s): Register a new organization workspace (name, email, password, optional logo) → auto-redirect to `/dashboard` + welcome email triggered.
2. **Create Event (`/events/create`)** (~30s): Enter event title, category, date/time, venue/online toggle, and description.
3. **Build Landing Page (`/events/$id/landing-page`)** (~45s): Reorder sections with drag-and-drop, edit Hero/Schedule/FAQs, customize theme color, font, spacing, and template, and preview live.
4. **Build Registration Form (`/events/$id/registration-form`)** (~45s): Add custom fields (e.g., Dropdown, Radio, File Upload), set required/help text, drag to reorder, and save.
5. **Set Ticket Categories (`/events/$id/tickets`)** (~30s): Create free ticket tiers (e.g., General Admission, VIP Pass) with seat capacities and registration date windows.
6. **Publish (`/events/$id`)** (~20s): Toggle status from `Draft` → `Published` and copy the public `/event/$slug` URL (and show it listed on `/discover`).
7. **Register as a Visitor (`/event/$slug` → `/event/$slug/register`)** (~45s): Open in an incognito/second tab, pick a ticket tier, fill the custom registration form, submit → show instant QR confirmation pass (`/registration-success/$id`) + auto QR email + **live WebSocket toast/bell update** on the organizer tab without refreshing!
8. **View Participants & Export (`/events/$id/participants`)** (~30s): Filter participants, check in an attendee (or verify QR code), and click **Export CSV** to download the participant sheet.
