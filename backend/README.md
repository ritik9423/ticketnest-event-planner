# TicketNest Backend (Java 17 + Spring Boot 3 + MySQL 8)

> [!IMPORTANT]
> ### 🔐 Quick Access & Test Credentials
>
> | Role | UI Route | API Endpoint | Email / ID | Password |
> | :--- | :--- | :--- | :--- | :--- |
> | 🏢 **Organization (`ORG_ADMIN`)** | `/login` *(or `/signup`)* | `POST /auth/login` | `org@ticketnest.local` | `OrgPass123!` |
> | 🛡️ **Platform Admin (`PLATFORM_ADMIN`)** | `/admin/login` | `POST /admin/auth/login` | `admin@ticketnest.local` | `Admin@1234` |
> | 🎟️ **Public Visitor** | `/discover` | `GET /public/events` | *No login required* | *—* |
>
> - Platform Admin is auto-seeded at startup when `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` are set.
> - New organizations can also sign up directly via `POST /auth/signup` (or `/signup`).

## Prerequisites
- Java 17 LTS
- Maven 3.9+
- MySQL 8 (MySQL Workbench)

## Database Setup (MySQL Workbench)
Run once in MySQL Workbench (or let `createDatabaseIfNotExist=true` create it automatically):

```sql
CREATE DATABASE IF NOT EXISTS ticketnest_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Flyway automatically runs `src/main/resources/db/migration/V1__init_schema.sql` and `V2__indexes.sql` on startup.

## Environment Variables
Set these before running `mvn spring-boot:run`:

```powershell
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your-mysql-password"
$env:JWT_SECRET="replace-with-at-least-32-character-base64-secret-key"
# Optional SMTP (Gmail / Mailpit) — omit MAIL_ENABLED if configured in db.properties.local
$env:MAIL_ENABLED="true"
$env:SMTP_HOST="smtp.gmail.com"
$env:SMTP_PORT="587"
$env:SMTP_USERNAME="your-email@gmail.com"
$env:SMTP_PASSWORD="your-smtp-app-password"
$env:SMTP_AUTH="true"
$env:SMTP_STARTTLS="true"
# Optional initial PLATFORM_ADMIN account seed
$env:ADMIN_SEED_EMAIL="admin@ticketnest.local"
$env:ADMIN_SEED_PASSWORD="Admin@1234"
```

## Run & Swagger UI
- Start server: `mvn spring-boot:run`
- Run tests (H2 in-memory MySQL mode): `mvn test`
- Swagger UI: `http://localhost:8081/swagger-ui.html`
- OpenAPI JSON: `http://localhost:8081/v3/api-docs`
