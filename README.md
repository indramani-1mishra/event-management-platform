# Event Management & Registration Platform

A multi-tenant full-stack Event Management & Registration Platform built with the MERN stack and TypeScript. Organizations can sign up, create and manage events, build custom no-code event landing pages, configure dynamic registration forms, manage free ticket categories with concurrency-safe capacity limits, publish public event pages, and manage/export participant registrations.

## Tech Stack

- **Frontend:** React, Vite, TypeScript, Tailwind CSS, React Router, Axios, TanStack Query, React Hook Form, Zod, Lucide React
- **Backend:** Node.js, Express, TypeScript, Mongoose, JWT (HTTP-only cookies), bcrypt, Zod, Nodemailer, Multer
- **Database:** MongoDB Atlas
- **Testing:** Jest, Supertest
- **Deployment Targets:** Vercel (Frontend), AWS EC2 (Backend), MongoDB Atlas (Database)

## Architecture

- **Backend Pattern:** MVC + Service + Repository pattern for clean separation of HTTP handling, business logic, and database queries
- **Multi-Tenancy:** Organization-scoped data isolation enforced on the server from authenticated JWT context

## Project Structure

```text
event-management-platform/
├── frontend/     # React + Vite + TypeScript client application
├── backend/      # Node.js + Express + TypeScript REST API
├── docs/         # Database diagrams, API documentation, and notes
├── .gitignore
└── README.md
```

## Development Status

- [x] **Phase 0:** Project initialization and Git repository setup
- [x] **Phase 1:** Frontend and backend setup
- [x] **Phase 2:** MongoDB Atlas connection
- [x] **Phase 3:** Database schemas and relationships
- [x] **Phase 4:** Organization authentication
- [x] **Phase 5:** Multi-tenant authorization and data isolation
- [x] **Phase 6:** Event management (CRUD, status workflow, slug collisions, image upload)
- [x] **Phase 7:** Dynamic landing page builder (9 section types, themes, templates, live preview)
- [x] **Phase 8:** Dynamic registration form builder (9 field types, validation, interactive preview)
- [x] **Phase 9:** Ticket categories and concurrency-safe capacity allocation
- [x] **Phase 10:** Public event website (`/event/:slug`)
- [x] **Phase 11:** Participant registration (atomic allocation, duplicate prevention, confirmation email & page)
- [x] **Phase 12:** Organization dashboard (stats, upcoming/past events, recent registrations)
- [x] **Phase 13:** Participant management (search, filters, full details, CSV export)
- [x] **Phase 14:** UI/UX improvements (toasts, confirmation dialogs, skeleton loaders, workflow stepper)
- [x] **Phase 15:** Testing and security hardening (rate limiting, CORS, validation, 14 Jest + Supertest suites)
- [x] **Phase 16:** Production deployment configuration (Vercel SPA rewrites, EC2 PM2 + Nginx guide, production CORS & cookie support)
- [ ] **Phase 17:** Final comprehensive documentation & submission checklist
