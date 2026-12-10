# EventCraft — Event Management & Registration Platform

> **Live Production App:** [http://13.233.136.61/](http://13.233.136.61/) *(Deployed on AWS EC2 with Docker Compose, Nginx Reverse Proxy, MongoDB Atlas, and AWS S3)*

A multi-tenant, full-stack **Event Management & Registration Platform** built with the **MERN stack and TypeScript** for the Addon Shareware Private Limited hiring assignment.

Organizations can sign up, create and publish events, design custom no-code event landing pages, configure dynamic registration forms, manage free ticket categories with concurrency-safe capacity limits, share readable public event URLs (`/event/:slug`), collect participant registrations with automated confirmation emails & QR passes, and search, filter, and export attendee data to CSV.

---

## Table of Contents

1. [Main Features](#main-features)
2. [Tech Stack & Design Rationale](#tech-stack--design-rationale)
3. [Step-by-Step Application & Production Flow](#step-by-step-application--production-flow)
4. [Architecture Overview](#architecture-overview)
5. [Folder Structure](#folder-structure)
6. [Database Design & Relationships](#database-design--relationships)
7. [Local Setup Instructions](#local-setup-instructions)
8. [Environment Variables](#environment-variables)
9. [API Documentation](#api-documentation)
10. [Running Tests & Quality Checks](#running-tests--quality-checks)
11. [Demo Organization Workflow & Test Account](#demo-organization-workflow--test-account)
12. [Completed, Bonus & Deferred Features](#completed-bonus--deferred-features)
13. [Assumptions & Known Limitations](#assumptions--known-limitations)
14. [Deployment & Demo Walkthrough Checklist](#deployment--demo-walkthrough-checklist)

---

## Main Features

### Core Modules (Modules 1–9)
- **Organization Authentication & Multi-Tenant Isolation:** Secure signup/login/logout backed by `bcrypt` password hashing, JWT tokens in `HttpOnly` cookies, and server-side organization scoping (`authorizeEventOwnership` + scoped repository queries) so organizations can never access another tenant's events or registrations.
- **Organization Dashboard:** Displays total events, active published events, total registrations, upcoming & past event cards with capacity bars, recent registrations table, and a quick event switcher (`Organization Studio Modules`).
- **Event Management:** Full CRUD, draft/published/cancelled status workflow, close/reopen registration controls, readable slug generation with collision suffix handling, and Multer image uploads for event banners & logos.
- **No-Code Landing Page Builder:** Supports **9 configurable section types** (`Hero`, `About Event`, `Highlights`, `Schedule`, `Speakers`, `Sponsors`, `Venue`, `FAQs`, `Contact Information`), section add/edit/remove/reorder (up/down) & visibility toggles, **3 visual templates** (`modern`, `classic`, `minimal`), custom colors & fonts, image upload support, and split/full live preview.
- **Dynamic Registration Form Builder:** Configure custom participant fields across **9 field types** (`short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`), required/optional toggles, custom choice options, min/max validation rules, malicious/prototype-pollution key rejection, and live form preview.
- **Ticket Categories & Atomic Capacity Control:** Multiple free ticket tiers per event with registration start/end date windows, event-wide `maxRegistrations` caps, and atomic MongoDB `$inc` + `$expr` conditional updates to prevent overselling under concurrent requests.
- **Public Event Website (`/event/:slug`):** Unauthenticated visitor experience displaying the custom landing page, live ticket availability & registration window status, automatic dynamic registration form, and one-click share link.
- **Participant Registration & Email Confirmation:** Validates submissions against saved form rules, allocates seats atomically, prevents duplicate emails per event, generates unique registration IDs (`REG-YYYY-XXXXXX`), sends Nodemailer confirmation emails (with HTML escaping), and renders a printable confirmation page.
- **Participant Management & CSV Export:** Per-event summary cards, search by name/email/phone/registration ID, filters by ticket category & date range, full participant answer inspection modal, and formula-injection-safe CSV download.

---

## Tech Stack & Design Rationale

| Layer | Technology | Why It Was Chosen |
| --- | --- | --- |
| **Frontend** | React 19, Vite, TypeScript, Tailwind CSS v4, Framer Motion, `qrcode.react` | Strict type safety, fast Vite bundling, responsive utility CSS, smooth UI transitions, and client-side downloadable QR ticket passes. |
| **Client State & Forms** | TanStack Query, React Router v7, React Hook Form, Zod, Axios, Lucide React | Declarative API caching/invalidation, type-safe schema validation shared with backend conventions, and accessible icons. |
| **Backend** | Node.js, Express, TypeScript | Clean REST API composition, strong typing (`no-explicit-any`), and streamlined middleware pipelines. |
| **Database** | MongoDB Atlas + Mongoose | Ideal for hybrid workloads: relational `ObjectId` references for tenants/events/tickets combined with flexible embedded documents for variable landing page sections, dynamic form schemas, and custom participant answers. |
| **Media Storage** | AWS S3 (`@aws-sdk/client-s3`) + Multer (`memoryStorage`) + Local Fallback | Streams uploaded banners, logos, speaker avatars, and sponsor logos directly to AWS S3 (`PutObjectCommand`) with EC2 IAM Role support, or falls back to local disk in dev. |
| **Security & Email** | bcrypt, jsonwebtoken, Helmet, CORS, Zod, custom Rate Limiter, Nodemailer | Defense-in-depth validation, HTTP-only auth cookies, brute-force protection, and transactional confirmation emails. |
| **Testing** | Jest + Supertest (`ts-jest`) | Real end-to-end HTTP integration tests against MongoDB covering concurrency, isolation, S3 upload, CSV export, and security controls. |
| **Containerization & Hosting** | Docker, Docker Compose, Docker Hub (`indrama`), Nginx Reverse Proxy, AWS EC2 | Multi-stage Alpine builds, reverse proxy unifying frontend (`/`) and API (`/api/`) on port `80` for zero-CORS same-origin cookies, and pull-only EC2 production orchestration (`docker-compose.prod.yml`). |

---

## Step-by-Step Application & Production Flow

### A. End-to-End Application Workflow
1. **Organization Sign-Up & Auth (`/register`, `/login`):** Organizations register or sign in; passwords are hashed with `bcrypt` and a signed JWT is stored in an `HttpOnly` cookie (`emp_auth_token`).
2. **Organization Dashboard (`/dashboard`):** Displays organization KPIs (total events, active events, total registrations, upcoming count), upcoming/past event cards, recent registrations, and the quick-jump **Organization Studio Modules** switcher.
3. **Create Event & Upload Branding (`/events/new`):** Organizers configure event title, unique readable slug, schedule, online/offline venue, contact info, max seat limit, and upload event banners/logos to **AWS S3** (`POST /api/uploads/image`).
4. **No-Code Landing Page Builder (`/events/:id/landing-page`):** Assemble up to **9 modular sections** (`Hero`, `About`, `Highlights`, `Schedule`, `Speakers`, `Sponsors`, `Venue`, `FAQs`, `Contact`), upload section/speaker/sponsor images to S3, reorder sections (up/down), customize template (`modern`, `classic`, `minimal`), palette & font, and inspect live split/full preview.
5. **Dynamic Registration Form Builder (`/events/:id/form`):** Add/edit/reorder fields across **9 field types** with required toggles, custom choices, and min/max validation rules validated identically on client and server.
6. **Ticket Categories & Atomic Capacity (`/events/:id/tickets`):** Create multiple free pass tiers with seat quantities and registration open/close windows; capacity is decremented atomically in MongoDB (`$inc` + `$expr`) to prevent overselling.
7. **Publish & Public Microsite (`/event/:slug`):** Publishing unlocks a shareable public URL requiring no login, displaying the dynamic landing page, real-time seat remaining counters, and registration form.
8. **Visitor Registration, Email & QR Pass (`/event/:slug/confirmation`):** Submitting validates form rules, allocates a seat atomically, prevents duplicate email registrations, generates a unique `REG-YYYY-XXXXXX` ID, emails confirmation via Nodemailer, and renders a printable confirmation + **Download QR Ticket (PNG)**.
9. **Participant Management & CSV Export (`/events/:id/participants`):** Organizers search by name/email/phone/reg ID, filter by ticket tier or registration date, inspect full answers, toggle registrations open/closed, and export filtered CSV reports.

### B. Production Infrastructure Flow (Docker Hub + Nginx + AWS EC2)
```text
Browser (http://13.233.136.61/)
        │
        ▼  Port 80
┌───────────────────────────────────────────┐
│  Root Nginx Container (nginx.conf)        │
│   ├─ /api/*     ──► backend:5000          │
│   ├─ /uploads/* ──► backend:5000          │
│   └─ /*         ──► frontend:80 (React)   │
└─────────┬─────────────────────────────────┘
          │ Docker Bridge Network (eventcraft_net)
          ▼
┌─────────────────────┐
│  backend (Node 22)  │
│   ├─► MongoDB Atlas (Database)
│   ├─► AWS S3        (Event Images via EC2 IAM Role)
│   └─► Gmail SMTP    (Nodemailer Confirmation Emails)
└─────────────────────┘
```
1. Multi-stage Docker images (`frontend/Dockerfile`, `backend/Dockerfile`) are built cleanly and pushed to Docker Hub (`indrama/event-management-platform-frontend`, `indrama/event-management-platform-backend`).
2. On AWS EC2, `docker compose -f docker-compose.prod.yml pull && docker compose -f docker-compose.prod.yml up -d` pulls the prebuilt images without compiling on the server.
3. Root `nginx.conf` serves the React SPA and proxies `/api/*` to Express over `eventcraft_net` so frontend & API share one origin.

---

## Architecture Overview

- **Backend Layering (`MVC + Service + Repository`):**
  - `routes/` → Request routing, rate limiting, Zod validation, and auth/ownership middleware.
  - `controllers/` → Extracts validated inputs, calls services, and formats standard JSON responses (`apiResponse.ts`).
  - `services/` → Business logic (slug generation, atomic seat allocation & rollback, dynamic form evaluation, email dispatch, CSV formatting).
  - `repositories/` → Encapsulated Mongoose database queries scoped by `organizationId`.
  - `models/` & `validators/` → Schema constraints, indexes, and Zod runtime contracts.
- **Multi-Tenant Access Control:**
  - `organizationId` is derived strictly from the verified JWT payload attached to `req.organizationId` by `authenticate` middleware—never trusted from client request bodies.
  - `authorizeEventOwnership` verifies event ownership before any read/update/delete/export on event sub-resources.

---

## Folder Structure

```text
event-management-platform/
├── backend/
│   ├── src/
│   │   ├── config/          # Env validation (Zod) and MongoDB Atlas connection
│   │   ├── controllers/     # Express route handlers
│   │   ├── middleware/      # Auth, tenant ownership, Zod validator, Multer, rate limiter, error handler
│   │   ├── models/          # 6 Mongoose schemas & indexes
│   │   ├── repositories/    # Scoped MongoDB data access layer
│   │   ├── routes/          # Modular REST API routers
│   │   ├── services/        # Business logic, S3 StorageService & Nodemailer integration
│   │   ├── utils/           # JWT, HttpOnly cookies, CSV export, slugify, dynamic validator
│   │   ├── validators/      # Zod request schemas
│   │   ├── app.ts           # Express app setup (CORS, Helmet, routes)
│   │   └── server.ts        # DB-first server bootstrap
│   ├── tests/               # 15 Jest + Supertest integration & security suites
│   ├── Dockerfile           # Multi-stage Node 22 Alpine build
│   ├── ecosystem.config.cjs # PM2 configuration for non-Docker EC2 runs
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/      # AppLayout, Dashboard cards, 9 Landing renderers, UI primitives
│   │   ├── context/         # AuthContext & ToastContext
│   │   ├── lib/             # Configured Axios client (withCredentials)
│   │   ├── pages/           # Public, Auth, Dashboard, Builders, Confirmation QR, Participants
│   │   ├── services/        # Typed API client modules
│   │   └── types/           # TypeScript interfaces
│   ├── Dockerfile           # Multi-stage Vite + Nginx build
│   ├── nginx.conf           # SPA fallback & static asset caching
│   ├── vercel.json          # SPA fallback rewrite rules for Vercel
│   └── .env.example
├── docs/
│   ├── database-diagram.md  # Mermaid ER diagram & schema rationale
│   └── deployment-guide.md  # AWS EC2, Docker Hub, Nginx & Vercel production guide
├── docker-compose.yml       # Local full-stack Docker build & run
├── docker-compose.prod.yml  # EC2 pull-only Compose using Docker Hub (indrama)
├── nginx.conf               # Root Nginx reverse proxy (/ -> frontend, /api -> backend)
└── README.md
```

---

## Database Design & Relationships

The database uses **6 MongoDB collections** (`Organization`, `Event`, `LandingPage`, `RegistrationForm`, `TicketCategory`, `Registration`) combining normalized `ObjectId` references for relational integrity and multi-tenancy with embedded documents for dynamic page sections, form fields, and participant answers.

- Full Entity-Relationship diagram and index rationale: [docs/database-diagram.md](docs/database-diagram.md)

Key uniqueness & integrity indexes:
- `Organization.email` (unique)
- `Event.slug` (unique)
- `Registration.registrationId` (unique)
- Duplicate participant email guard per event (`eventId` + normalized `participantEmail` sparse/conditional unique check)

---

## Local Setup Instructions

### Prerequisites
- Node.js `v20+` and `npm`
- A MongoDB Atlas cluster connection string (`MONGO_PRODUCTION_URL` or `MONGODB_URI`)

### 1. Clone the Repository
```bash
git clone https://github.com/indramani-1mishra/event-management-platform.git
cd event-management-platform
```

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit backend/.env with your MongoDB Atlas URI, JWT_SECRET, and optional SMTP credentials
npm install
npm run verify:db   # Confirms MongoDB Atlas connectivity
npm run dev         # Starts Express API on http://localhost:5000
```

### 3. Frontend Setup
```bash
cd ../frontend
cp .env.example .env
# Default VITE_API_BASE_URL=http://localhost:5000/api
npm install
npm run dev         # Starts Vite dev server on http://localhost:5173
```

---

## Environment Variables

### Backend ([backend/.env.example](backend/.env.example))
| Variable | Description | Example |
| --- | --- | --- |
| `NODE_ENV` | Runtime environment (`development` / `test` / `production`) | `development` |
| `PORT` | Backend HTTP port | `5000` |
| `MONGO_PRODUCTION_URL` | MongoDB Atlas SRV connection string (preferred) | `mongodb+srv://...` |
| `MONGO_DB_NAME` | Target MongoDB database name | `event_management_platform` |
| `JWT_SECRET` | Strong secret for signing JWT auth tokens | `<random-secret>` |
| `JWT_EXPIRES_IN` | Token expiration window | `7d` |
| `CLIENT_URL` | Comma-separated allowed CORS origin(s) | `http://13.233.136.61` |
| `COOKIE_SECURE` | Optional cookie `Secure` override (`false` for HTTP IP, `true` for HTTPS) | `false` |
| `SMTP_HOST` | Optional Nodemailer SMTP host | `smtp.gmail.com` |
| `SMTP_PORT` | SMTP port (`587` / `465`) | `587` |
| `SMTP_USER` | SMTP username / sender address | `noreply@example.com` |
| `SMTP_PASSWORD` | SMTP password / app password | `<smtp-app-password>` |
| `AWS_REGION` | Optional AWS region for S3 image uploads | `ap-south-1` |
| `AWS_S3_BUCKET` | Optional S3 bucket name (`AWS_BUCKET_NAME` alias supported) | `eventcraft-media` |
| `AWS_ACCESS_KEY_ID` | Optional IAM access key ID (omit on EC2 with IAM Role) | `<aws-access-key>` |
| `AWS_SECRET_ACCESS_KEY` | Optional IAM secret key | `<aws-secret-key>` |
| `AWS_S3_PUBLIC_URL` | Optional CloudFront/custom S3 base URL override | `https://cdn.example.com` |

### Frontend ([frontend/.env.example](frontend/.env.example))
| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Base URL for backend `/api` routes | `http://localhost:5000/api` |

---

## API Documentation

### Public & System Endpoints
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Server health, environment, DB connection status, and uptime |
| `GET` | `/api/public/events/:slug` | Fetch published event, landing page, dynamic form, tickets & availability |
| `POST` | `/api/public/events/:slug/register` | Validate fields, allocate free ticket atomically, save & email confirmation |

### Auth & Organization Endpoints (`HttpOnly` JWT Cookie)
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register a new organization and issue auth cookie |
| `POST` | `/api/auth/login` | Authenticate organization and issue auth cookie |
| `POST` | `/api/auth/logout` | Clear auth cookie |
| `GET` | `/api/auth/me` | Return current authenticated organization profile |
| `PATCH` | `/api/organizations/profile` | Update organization profile fields |
| `GET` | `/api/dashboard` | Dashboard KPIs, upcoming/past events, and recent registrations |

### Protected Event, Builder, Ticket & Participant Endpoints
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` / `POST` | `/api/events` | List organization events (with filters) or create a new event |
| `GET` / `PATCH` / `DELETE` | `/api/events/:id` | Get, update (status/details/close reg), or delete an event |
| `POST` | `/api/uploads/image` | Upload custom banner/logo/section image (`Multer` + AWS S3 or local fallback) |
| `GET` / `PUT` | `/api/events/:eventId/landing-page` | Fetch or save 9 landing page sections, template, colors & font |
| `GET` / `PUT` | `/api/events/:eventId/form` | Fetch or save dynamic registration form fields & validation rules |
| `GET` / `POST` | `/api/events/:eventId/tickets` | List or create free ticket categories & date windows |
| `PATCH` / `DELETE` | `/api/events/:eventId/tickets/:ticketId` | Update or remove a ticket category |
| `GET` | `/api/events/:eventId/participants` | Search & filter event participants + per-tier stats |
| `GET` | `/api/events/:eventId/participants/:registrationId` | Inspect full submitted participant details |
| `GET` | `/api/events/:eventId/participants/export` | Export filtered event participants as CSV |

---

## Running Tests & Quality Checks

### Backend (`backend/`)
```bash
npm test          # Runs all 14 Jest + Supertest integration & security suites
npm run typecheck # Strict TypeScript check
npm run lint      # ESLint across src/ and tests/
npm run build     # Compiles dist/ for production
```

### Frontend (`frontend/`)
```bash
npm run typecheck    # Strict tsc -b check
npm run lint         # ESLint check
npm run format:check # Prettier verification
npm run build        # Production Vite bundle
```

---

## Demo Organization Workflow & Test Account

No default credentials are hardcoded in the repository for security reasons. To evaluate locally or in a demo:

1. Open [http://13.233.136.61/register](http://13.233.136.61/register) (or `http://localhost:5173/register` locally) and create a test organization (e.g., email `demo@eventcraft.local`, password `DemoPassword123`).
2. Or create a local test account via `POST /api/auth/register`.
3. Follow the built-in studio workflow directly from the Dashboard.

---

## Completed, Bonus & Deferred Features

### Completed
- **All 9 Core Assignment Modules** (Organization Auth & Isolation, Organization Dashboard, Event Creation & Media Upload, Dynamic Landing Page Builder, Dynamic Registration Form Builder, Free Ticket Categories & Atomic Capacity, Publishing & Public URLs, Participant Registration & Email Confirmation, Participant Management & CSV Export)
- **Bonus Features Completed:**
  - **3 Landing Page Templates** (`modern`, `classic`, `minimal`) + full theme color & font customization + S3 uploads across Hero, About, Speakers, and Sponsors
  - **Downloadable QR Code Entry Pass** (PNG download + printable pass on registration confirmation page)
  - **Extended Dynamic Field Rules** (min/max string length & min/max numeric range)
  - **Comprehensive Jest + Supertest Suite** (15 suites covering auth, multi-tenancy, events, builders, concurrency capacity, S3/local uploads, and security controls)
  - **Rate Limiting & Prototype-Pollution Guard** on public registration & auth endpoints

### Deferred / Skipped Features
- **Module 10 (Platform Admin Panel):** Intentionally deferred to keep Core Modules 1–9 production-grade within the assignment timeline.
- **Drag-and-Drop Section Ordering:** Implemented accessible Up/Down section & field reordering controls instead.
- **Registrations-Over-Time Analytics Chart:** Replaced by real-time stat cards, capacity gauges, and per-tier summary cards.

---

## Assumptions & Known Limitations

- **Free Registrations Only:** Ticket categories omit pricing/payment fields as required; `Event.maxRegistrations` caps combined registrations across all ticket tiers.
- **Image Storage (AWS S3 + Local Fallback):** When `AWS_REGION` and `AWS_S3_BUCKET` are set in `backend/.env`, `POST /api/uploads/image` streams images to AWS S3 (`@aws-sdk/client-s3`) and stores the full S3 URL. When omitted locally, uploads fall back seamlessly to `backend/uploads/` served at `/uploads`.
- **SMTP Optional Fallback:** When SMTP credentials are omitted locally, Nodemailer uses a safe JSON transport stub so registration flows never fail during local testing.

---

## Deployment & Demo Walkthrough Checklist

- **Deployment Guide:** See [docs/deployment-guide.md](docs/deployment-guide.md) for Docker Compose (`docker-compose.prod.yml` + root `nginx.conf` + Docker Hub), EC2 PM2, and Vercel setup instructions.
- **CI/CD Automation:** [.github/workflows/ci-cd.yml](.github/workflows/ci-cd.yml) runs TypeScript/ESLint/Prettier/build checks on every push & PR, conditionally rebuilds and pushes changed backend/frontend Docker images to Docker Hub via Buildx, and deploys updates to EC2 over SSH (`docker compose -f docker-compose.prod.yml pull && up -d`).
- **Live Deployment Links:**
  - **Production App (AWS EC2 + Docker + Nginx Reverse Proxy):** [http://13.233.136.61/](http://13.233.136.61/)
  - **API Health Endpoint:** [http://13.233.136.61/api/health](http://13.233.136.61/api/health)
  - **Docker Hub Images:** `indrama/event-management-platform-frontend:latest` &amp; `indrama/event-management-platform-backend:latest`

### 3–5 Minute Demo Video Checklist
1. Register/log in as an organization on `/register` or `/login`
2. Inspect KPI cards, upcoming events & **Organization Studio Modules** on `/dashboard`
3. Create an event (with banner upload + custom slug) → routed automatically to Landing Page Builder
4. Customize template/colors/sections (Hero, Speakers, Schedule, FAQs) and preview
5. Configure dynamic form fields + add free ticket tiers with capacity & dates
6. Publish the event and open `/event/:slug` in an incognito window (no login)
7. Complete visitor registration → view confirmation ID page &amp; download QR ticket pass (PNG)
8. Return to organizer dashboard → search/filter attendees and export CSV
