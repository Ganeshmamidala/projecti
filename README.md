# SubSentry — Subscription & Renewal Tracker (MERN Stack)

SubSentry is a full-stack **MongoDB, Express.js, React.js, and Node.js (MERN)** application built to help individuals and small teams track recurring SaaS, cloud, and utility subscriptions, normalize multi-cycle billing into monthly/annual spend, monitor renewal deadlines, and enforce a monthly budget guardrail.

---

## Problem Statement

Recurring subscriptions billed across weekly, monthly, quarterly, and annual cycles make it hard to see true monthly spend and catch upcoming renewals before cards are charged. SubSentry centralizes subscription tracking into a single dashboard with normalized cost analytics, renewal logging, and budget alerts.

---

## Features & Workflows

1. **Normalized Spend Analytics Dashboard**
   - Converts `weekly`, `monthly`, `quarterly`, and `yearly` billing cycles into normalized monthly and projected annual spend.
   - Displays active, paused, and cancelled counts plus overdue and upcoming (7-day / 30-day) renewal counters.
   - Breaks down active monthly spend by category (`Cloud & Dev`, `Productivity`, `Entertainment`, `Utilities`, `Design & Media`, `Other`).
2. **Monthly Budget Guardrail**
   - Configurable monthly budget limit, display currency, and warning threshold percentage stored in MongoDB (`BudgetSetting`).
   - Visualizes budget utilization (`Within Budget`, `Near Limit`, `Over Budget`).
3. **Subscription CRUD & Lifecycle Management**
   - Create, edit, search, filter (by category, status, billing cycle), sort (by renewal date, monthly equivalent, or name), and delete subscriptions.
   - Pause, resume, or cancel subscriptions with explicit state validation.
4. **One-Click Renewal & Audit History**
   - Marking an active subscription as renewed (`POST /api/subscriptions/:id/renew`) atomically advances `nextRenewalDate` by one billing cycle (with end-of-month clamping, e.g. Jan 31 → Feb 28/29) and records an entry in the `RenewalLog` collection.
   - Slide-over drawer displays full plan metadata and chronological renewal audit history.
5. **CSV Export**
   - Exports the currently filtered subscription list directly from the browser as a `.csv` file.

---

## Technologies Used

- **Frontend:** React 19, Vite 6, Lucide React icons, CSS custom properties
- **Backend:** Node.js (v22), Express 4, Helmet, CORS, Morgan
- **Database:** MongoDB with Mongoose 8 ODM (`Subscription`, `RenewalLog`, `BudgetSetting` models)
- **Testing:** Node.js built-in test runner (`node --test`), `node:assert/strict`, Supertest

---

## Application Architecture

```text
subsentry/
├── package.json                     # Root scripts for dev, build, seed, and test
├── server/
│   ├── .env.example                 # Environment variable template
│   ├── src/
│   │   ├── app.js                   # Express app setup, middleware, health/meta routes
│   │   ├── server.js                # MongoDB connection and HTTP server bootstrap
│   │   ├── config/db.js             # Mongoose connection helper
│   │   ├── models/
│   │   │   ├── Subscription.js      # Core subscription schema, indexes, virtuals
│   │   │   ├── RenewalLog.js        # Renewal audit trail linked to Subscription
│   │   │   └── BudgetSetting.js     # Monthly budget guardrail configuration
│   │   ├── controllers/
│   │   │   ├── subscriptionController.js
│   │   │   └── settingsController.js
│   │   ├── routes/
│   │   │   ├── subscriptionRoutes.js
│   │   │   └── settingsRoutes.js
│   │   ├── middleware/
│   │   │   ├── validateObjectId.js  # Rejects malformed Mongo ObjectIds (400)
│   │   │   └── errorHandler.js      # Async wrapper & normalized JSON error responses
│   │   ├── utils/
│   │   │   ├── AppError.js          # Operational HTTP error class
│   │   │   └── billingUtils.js      # Billing normalization & UTC date advancement
│   │   └── seed/seedData.js         # Sample seed script for local demo data
│   └── tests/
│       ├── billingUtils.test.js     # Unit tests for date clamping & normalization
│       └── subscriptionApi.test.js  # Integration tests against MongoDB
└── client/
    ├── vite.config.js               # Proxies /api requests to localhost:5000 in dev
    └── src/
        ├── App.jsx                  # State coordination and API workflows
        ├── api/client.js            # Fetch wrapper with backend validation error parsing
        ├── utils/formatters.js      # Currency, UTC date formatting, CSV export
        └── components/              # Modular dashboard, filter, modal, and drawer UI
```

### Key API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service and MongoDB connection health check |
| `GET` | `/api/meta` | Supported categories, billing cycles, statuses, currencies |
| `GET` | `/api/subscriptions` | List subscriptions with search, filter, and sort query params |
| `GET` | `/api/subscriptions/summary` | Spend totals, category breakdown, upcoming renewals, budget status |
| `POST` | `/api/subscriptions` | Create a new subscription |
| `GET` | `/api/subscriptions/:id` | Get subscription details and `RenewalLog` history |
| `PUT` | `/api/subscriptions/:id` | Update subscription fields |
| `PATCH` | `/api/subscriptions/:id/status` | Transition status (`active`, `paused`, `cancelled`) |
| `POST` | `/api/subscriptions/:id/renew` | Advance `nextRenewalDate` by one cycle and log renewal |
| `DELETE` | `/api/subscriptions/:id` | Delete subscription and associated renewal logs |
| `GET` / `PUT` | `/api/settings/budget` | Retrieve or update monthly budget guardrail settings |

---

## Setup & Installation

### Prerequisites

- **Node.js** 18+ (tested on v22.17.1)
- **npm** 9+
- **MongoDB** running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas connection string)

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

Copy `server/.env.example` to `server/.env` and update values if needed:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/subsentry
CLIENT_ORIGIN=http://localhost:5173
NODE_ENV=development
```

### 3. Seed Sample Data (Optional)

```bash
npm run seed
```

---

## Running the Application

Start both the Express API (`http://localhost:5000`) and the React Vite dev server (`http://localhost:5173`) concurrently:

```bash
npm run dev
```

Or run each service separately:

```bash
# Terminal 1 - Backend API
npm run server

# Terminal 2 - React Frontend
npm run client
```

### Running Tests & Production Build

```bash
# Run backend unit and MongoDB/API integration tests
npm test

# Build the React frontend for production
npm run build
```

---

## Screenshots / Demonstration

> **[TODO before submission]:** Add screenshots or a short screen recording GIF/video of the running dashboard, Add/Edit modal, and Renewal Audit Drawer here.

---

## AI Development Experience (Code0 VS Code Extension)

> **[TODO before submission]:** This assignment requires using the **Code0 VS Code Extension** (`frigga.code0`) during development and documenting **3–5 specific activities** where you used it, what you independently verified, and the final outcome. Replace the placeholders below with notes from your own Code0 sessions in VS Code.

1. **Activity 1 — [Task Title]**
   - **How Code0 helped:** ...
   - **What I independently verified:** ...
   - **Outcome:** ...
2. **Activity 2 — [Task Title]**
   - **How Code0 helped:** ...
   - **What I independently verified:** ...
   - **Outcome:** ...
3. **Activity 3 — [Task Title]**
   - **How Code0 helped:** ...
   - **What I independently verified:** ...
   - **Outcome:** ...

---

## Known Limitations

1. **No Multi-Currency FX Conversion:** Individual subscriptions store their own `currency` (`USD`, `EUR`, `GBP`, `INR`), but dashboard totals (`activeMonthlySpend`, `categoryBreakdown`, and budget utilization) sum raw normalized amounts without live foreign-exchange conversion. Mixing currencies in one workspace will sum nominal values.
2. **Single-Workspace Mode (No Authentication):** The application operates as a single-user/team workspace (`BudgetSetting` uses a single `key: 'default'` document) without user login or role-based access control.
3. **In-App Reminders Only:** `reminderDays` and upcoming renewal counts are computed and highlighted in the dashboard UI, but outbound email/Slack/push notifications are not implemented.
4. **Sequential Renewal Logs Without MongoDB Transactions:** `POST /api/subscriptions/:id/renew` and `DELETE /api/subscriptions/:id` execute sequential Mongoose operations rather than multi-document replica-set transactions, assuming a standalone local MongoDB instance.
