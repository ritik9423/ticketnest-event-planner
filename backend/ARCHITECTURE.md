# TicketNest — Product Concept, Multi-Tenant Architecture & Flow

## 1. Core Application Idea
TicketNest is a **multi-tenant event management and free ticketing SaaS platform** built for organizations (colleges, developer communities, startups, non-profits, and companies).

Each organization gets its own **isolated workspace** where it can:
1. Create and customize events with a **drag-and-drop Landing Page Builder** (themes, typography, sections).
2. Design **custom dynamic Registration Forms** (text, email, phone, dropdown, radio, checkbox, date, file).
3. Configure **free Ticket Categories** with capacity limits and open/close date windows.
4. Publish events to a **public discovery feed** (`/discover` and `/event/{slug}`) where attendees reserve free passes without creating an account.
5. Track **participant check-ins, analytics, and CSV exports** inside their private workspace.

At the platform level, a separate **Platform Admin Console** (`/admin/login`) oversees tenant health (activate/deactivate organizations) and moderates published events (take-down).

---

## 2. Three Actor Roles & Entry Points

| Actor | Auth Requirement | Capabilities | Data Scope |
|---|---|---|---|
| **Public Attendee** | None (unauthenticated) | Browse published events, view public event landing page, register for a free ticket, view ticket confirmation & QR code by `registrationCode` | Only `Published` (or `Registration Closed` view-only) events belonging to `active = true` organizations; no private participant PII or meeting URLs exposed |
| **Organization Admin (`ORG_ADMIN`)** | `POST /auth/login` or `POST /auth/signup` -> Bearer JWT (`orgId` claim) | Manage own organization profile, events, landing pages, forms, free ticket categories, participants, CSV exports, and dashboard analytics | **Strictly isolated to `principal.organizationId`** — cannot see or modify any other company's data |
| **Platform Admin (`PLATFORM_ADMIN`)** | `POST /admin/auth/login` -> Bearer JWT (`orgId = null`) | View platform-wide counts, activate/deactivate organizations, list all events/registrations, take down events | Platform governance via `/admin/**` only (`@PreAuthorize("hasRole('PLATFORM_ADMIN')")`) |

---

## 3. Multi-Tenant Data Isolation ("No Company Sees Another Company's Data")

1. **Signed JWT Tenant Binding (`JwtService` + `AuthPrincipal`)**
   - Every `ORG_ADMIN` token embeds `sub` (user ID), `role`, and `orgId` (organization UUID).
   - Tenant ID is **never** accepted from request bodies, query params, or headers — services always read `principal.getOrganizationId()`.
2. **Live Database Verification on Every Request (`JwtAuthFilter`)**
   - On every authenticated request, `JwtAuthFilter` loads `UserAccount` + `Organization` from MySQL and verifies:
     - The user account still exists and its role matches the token.
     - For `ORG_ADMIN`, the linked organization exists, matches `principal.getOrganizationId()`, and has `active = true`.
   - Deactivating an organization immediately revokes all existing tokens for that tenant.
3. **Repository-Level Ownership Queries (`EventService`, `TicketService`, `RegistrationService`, `DashboardService`)**
   - Every event lookup uses `eventRepository.findByIdAndOrganizationId(eventId, orgId)`.
   - Every ticket mutation verifies event ownership first, then `ticketRepository.findByIdAndEventId(ticketId, eventId)`.
   - Every participant status change verifies event ownership first, then `registrationRepository.findByIdAndEventId(registrationId, eventId)`.
   - Workspace lists (`GET /events`, `GET /registrations`, `GET /registrations/export`, `GET /dashboard`) filter by `organizationId` at the SQL query level.
   - Cross-tenant resource access returns `404 Not Found` (preventing ID enumeration).
4. **Public Endpoint Privacy**
   - `GET /public/events` and `GET /public/events/{slug}` strip internal `organizationId` and private online `meeting` URLs (`DomainMapper.toPublicEventResponse`) and hide Draft/Unpublished/Cancelled events and deactivated organizations.
   - `GET /public/registrations/{code}` only resolves by `TN-...` `registrationCode` (not internal UUIDs) and returns only confirmation summary fields (`PublicRegistrationResponse` — no raw form `answers`, `email`, or `phone`).

---

## 4. End-to-End Flow

```text
[Organization]
  Signup/Login (/auth/signup, /auth/login)
     -> Create Event (/events) -> Customize Landing Page & Form
     -> Add Free Ticket Categories (/events/{id}/tickets)
     -> Publish Event (/events/{id}/publish)

[Public Attendee]
  Browse (/public/events) -> View (/public/events/{slug})
     -> Submit Registration (/public/events/{slug}/registrations)
        -> Dynamic Field Validation
        -> Duplicate Email Check (uq_registrations_event_email)
        -> Atomic Seat Reservation (UPDATE ticket_categories SET used = used + 1 WHERE used < capacity ...)
        -> Registration Code (TN-XXXXXXXX) + Async Confirmation Email
     -> Confirmation Lookup (/public/registrations/{code})

[Organization Workspace]
  Dashboard (/dashboard) & Event Analytics (/events/{id}/analytics)
  Participants (/events/{id}/participants) -> Check-In / Cancel (releases seat) -> CSV Export

[Platform Admin]
  Admin Login (/admin/auth/login)
     -> Monitor Orgs & Events (/admin/dashboard)
     -> Deactivate Misbehaving Org (/admin/organizations/{id}/status)
     -> Take Down Event (/admin/events/{id}/take-down)
```
