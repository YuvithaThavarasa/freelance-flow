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



