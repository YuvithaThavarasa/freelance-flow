# FreelanceFlow 

An all-in-one web app for freelancers to manage **clients, projects, quotations, invoices and deadlines**, with **AI assistance** that writes proposals, client emails, project descriptions, requirement summaries and timelines.

Built with the **MERN** stack (MongoDB, Express, React, Node.js) and **Google Gemini** for AI.

## Features

| Module | What it does |
|---|---|
| Auth | Register / login (JWT, bcrypt), profile and business details, change password |
| Dashboard | Revenue collected, outstanding & overdue invoices, active projects, 6-month revenue chart, upcoming deadlines |
| Clients | CRUD, search, status (lead / active / inactive), per-client history |
| Projects | Scope, deliverables, budget, deadline, milestone checklist with progress |
| Quotations | Line items, discount, tax, statuses, **one-click convert to invoice** |
| Invoices | Auto numbering, statuses, **automatic overdue detection**, print / save as PDF |
| AI Assistant | Proposal generator, client email writer, project description, requirement summary, timeline & milestones, history |
| Plans | Free (10 AI generations / month) and Premium (unlimited). Upgrade is a **demo switch** - no payment is taken |

**AI workflow example:** type *"I need to develop an e-commerce website for a clothing business with product management, shopping cart and payment integration."* -> the AI returns a title, overview, scope of work, deliverables, estimated milestones and proposal text -> click **Create project from this** and the project, scope and dated milestones are created for you.

## Project structure

```
FreelanceFlow-ai/
  server/            Express API (ES modules)
    src/models/      User, Client, Project, Quotation, Invoice, AIGeneration
    src/routes/      auth, clients, projects, documents (quotations+invoices), dashboard, ai, plan
    src/services/    ai.js (Gemini + demo mode), quota.js (free/premium limits)
    src/seed.js      demo data
    test/            tests that need no database
  client/            React + Vite app
    src/pages/       one file per screen
  docs/              AI usage log + customer validation templates
  render.yaml        optional one-click deploy blueprint
```

## Prerequisites

- **Node.js 18+** (20 or 22 recommended) - check with `node -v`
- **MongoDB**: either local MongoDB Community, **or** a free MongoDB Atlas cluster (easiest)
- **Gemini API key** (free): https://aistudio.google.com/apikey - *optional*. Without it the app runs in **demo mode** with built-in sample AI responses so you can still click through everything.

## Setup and run locally

```bash
# 1. Install everything
cd FreelanceFlow-ai
npm run install:all

# 2. Configure the server
cp server/.env.example server/.env
#    then edit server/.env:
#      MONGODB_URI=...      (local: mongodb://127.0.0.1:27017/FreelanceFlow  or your Atlas string)
#      JWT_SECRET=...       (long random string)
#      GEMINI_API_KEY=...   (optional, enables real AI)

# 3. (optional) load demo data:  demo@gmail.com / Demo@1234
npm run seed

# 4. Run the API (terminal 1) -> http://localhost:5000
npm run dev:server

# 5. Run the React app (terminal 2) -> http://localhost:5173
npm run dev:client
```

Open http://localhost:5173. In development Vite proxies `/api` to the Express server, so no client config is needed.

Generate a JWT secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### Getting a free MongoDB Atlas database
1. Create an account at https://www.mongodb.com/atlas and create a free **M0** cluster.
2. *Database Access* -> add a database user (username + password).
3. *Network Access* -> add IP `0.0.0.0/0` (fine for a demo; restrict later).
4. *Connect* -> *Drivers* -> copy the connection string, replace `<password>`, and append the DB name, e.g. `mongodb+srv://user:pass@cluster0.xxxx.mongodb.net/FreelanceFlow`.

### Run the tests
```bash
npm test      # totals maths, AI demo output, quota logic, auth guards (no DB needed)
```

## Deployment (required by the brief)

The Express server also serves the built React app, so you deploy **one service**.

**Render.com (free tier):**
1. Push this repo to GitHub.
2. Create a MongoDB Atlas cluster (above) and copy the connection string.
3. Render -> *New* -> *Blueprint* (uses `render.yaml`) **or** *New Web Service* with
   - Build command: `npm run build`
   - Start command: `npm start`
   - Health check path: `/api/health`
4. Add environment variables: `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `NODE_ENV=production`.
5. Open the Render URL, register, and test. Put this URL in your submission. (Free instances sleep when idle - open the link once before your demo/recording so it is awake.)

Railway, Fly.io or any Node host work the same way (build: `npm run build`, start: `npm start`).

## API overview

All routes except `/api/auth/register`, `/api/auth/login` and `/api/health` require `Authorization: Bearer <token>`.

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT /api/auth/me`, `PUT /api/auth/password` |
| Clients | `GET/POST /api/clients`, `GET/PUT/DELETE /api/clients/:id` |
| Projects | `GET/POST /api/projects`, `GET/PUT/DELETE /api/projects/:id`, `PATCH /api/projects/:id/milestones/:mid` |
| Quotations | `GET/POST /api/quotations`, `GET/PUT/DELETE /:id`, `PATCH /:id/status`, `POST /:id/convert` |
| Invoices | `GET/POST /api/invoices`, `GET/PUT/DELETE /:id`, `PATCH /:id/status` |
| Dashboard | `GET /api/dashboard` |
| AI | `POST /api/ai/{proposal,email,description,summary,timeline}`, `GET /api/ai/history`, `GET /api/ai/status` |
| Plan | `GET /api/plan`, `POST /api/plan/upgrade`, `POST /api/plan/downgrade` |

## Design decisions worth explaining in your presentation

- **Every query is scoped by `user`**, and referenced client/project IDs are verified to belong to the caller - one user can never read or attach another user's data.
- **Whitelisted fields only** on create/update (no mass assignment of `user`, totals or `paidAt`).
- **Totals are computed on the server** (never trusted from the browser).
- **AI output is validated and normalised** before it reaches the UI, the model is asked for strict JSON, user text is treated as data in the system prompt, and inputs are length-capped.
- **Quota** is enforced server-side per calendar month and incremented only after a successful generation.
- AI key stays on the server; auth endpoints and AI endpoints are rate limited.

## Known limitations / future work

- Plan upgrade is simulated - production would use Stripe Checkout + webhooks.
- No email sending (AI drafts the email; user copies it or opens their mail app).
- PDF = browser print dialog; server-side PDF generation and a client portal for accepting quotes online are natural next steps.
- No automated browser (E2E) tests yet; no password-reset email flow.
- Recurring invoices, time tracking and multi-currency per document are not included.

## Required submission documents

Templates for the **customer validation** (`docs/CUSTOMER_VALIDATION.md`) and **AI usage evidence** (`docs/AI_USAGE_LOG.md`) are included. The brief requires the customer feedback to be genuine, so those must come from real conversations with real freelancers.
