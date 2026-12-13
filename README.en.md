# CoreFlow Platform

🇪🇸 [Leer en español](README.md)

![Version](https://img.shields.io/badge/version-1.0.0-c0262d)
![Frontend](https://img.shields.io/badge/Frontend-React%20%2B%20Vite%20%2B%20TS-2563eb)
![Backend](https://img.shields.io/badge/Backend-NestJS%20%2B%20TS-e0234e)
![Database](https://img.shields.io/badge/Database-Supabase-3ecf8e)

Full-stack web application designed to manage users, JWT-authenticated sessions, and persistent cloud data through a decoupled three-tier architecture. The React and TypeScript web client communicates via a modular NestJS REST API backed by Supabase, with independent production deployments.

Author: **Mariano Penalva Vázquez**

---

![Captura de la landing page](https://i.imgur.com/7zX8BAg.png)


## Features

- **Decoupled three-tier architecture**: strict separation between the web client (React), REST API (NestJS), and cloud database (Supabase), keeping credentials and business logic off the browser.
- **JWT authentication and session control**
  - Server-validated user registration and login flows.
  - Token signing and verification using a server-side secret (`JWT_SECRET`).
  - Client-side session persistence and automatic injection of `Authorization: Bearer <token>` headers on protected requests.
- **Centralized HTTP client (`api.ts`)**: single `apiFetch` wrapper over `fetch` handling environment base URLs, JSON headers, session tokens, and consistent HTTP response and error parsing.
- **Modular NestJS backend**: structured into modules, controllers, and services with strict TypeScript typing, making maintenance and feature expansion straightforward without tight coupling.
- **Environment-based security and configuration**: server-side payload validation, explicit CORS policies for the Vercel production origin, and environment variable secret management.
- **Cloud continuous deployment**: frontend served as an SPA on **Vercel** and Node.js/NestJS API hosted independently on **Render**.
- **Built for scalability**: modular foundation ready to incorporate new domains, role-based access control, caching layers, automated test suites, or infrastructure scaling without rewriting the core.

---

## Requirements

- **Node.js** 18 or higher and **npm** (for local execution).
- Configured **Supabase** project (database and connection credentials).
- **Vercel** and **Render** accounts for cloud deployment.

---

## Installation

1. Clone this repository:
   ```bash
   git clone https://github.com/marianopenalva/coreflow-platform.git
   cd coreflow-platform
   ```
2. Install server (backend) dependencies:
   ```bash
   cd backend
   npm install
   ```
3. Install client (frontend) dependencies:
   ```bash
   cd ../frontend
   npm install
   ```

---

## Usage

### Local development

1. **Configure and start the backend (`backend/.env`):**
   Create a `.env` file inside `backend` with the port, JWT secret, and your Supabase credentials:
   ```env
   PORT=3000
   JWT_SECRET=your_long_random_secret_key
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_ANON_KEY=your_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   ```
   Start the server in development mode:
   ```bash
   npm run start:dev
   ```

2. **Configure and start the frontend (`frontend/.env.local`):**
   Point the client to your local API URL:
   ```env
   VITE_API_URL=http://localhost:3000
   ```
   Launch the Vite development server:
   ```bash
   npm run dev
   ```

### Production deployment (Render + Vercel)

- **Backend on Render:**
  - *Root Directory*: `backend`
  - *Build Command*: `npm install && npm run build`
  - *Start Command*: `npm run start:prod`
  - *Environment Variables*: `JWT_SECRET` and Supabase connection variables (`PORT` is assigned automatically by Render).
- **Frontend on Vercel:**
  - *Environment Variable*: `VITE_API_URL` pointing to the public Render URL (without a trailing `/`).
  - Trigger a **Redeploy** whenever `VITE_API_URL` is added or updated so Vite bundles the new value at build time.

---

## How It Works

1. **Interface & state (Frontend)**: the user interacts with React components. Upon login or when accessing protected views, the client retrieves the stored token and delegates network calls to `api.ts`.
2. **HTTP request & CORS**: the browser sends an HTTPS request to the Render domain with the `Authorization` header. NestJS validates the origin via CORS before routing the request.
3. **Validation & business logic (Backend)**: NestJS controllers receive the request, verify the JWT token, and delegate business rules to the corresponding services.
4. **Persistence (Supabase)**: the server queries or updates records in Supabase using private environment variables and returns a typed JSON response to the frontend.
5. **Cold start handling**: when running on Render's free tier, the container sleeps after periods of inactivity; the first request after idle wakes the instance and restores normal response times.

---

## Project Structure

```text
coreflow-platform/
├── backend/                        # NestJS + TypeScript REST API
│   ├── src/
│   │   ├── main.ts                 # Server bootstrap, dynamic port, and CORS setup
│   │   ├── app.module.ts           # Root application module
│   │   ├── auth/                   # Authentication module, login, register, and JWT strategy
│   │   └── ...                     # Business modules, controllers, and services
│   ├── package.json                # Build and production scripts (start:prod)
│   └── tsconfig.json               # Server TypeScript configuration
└── frontend/                       # React + TypeScript + Vite SPA
    ├── src/
    │   ├── api.ts                  # Centralized HTTP client (VITE_API_URL + Bearer JWT)
    │   ├── main.tsx                # React entry point
    │   ├── App.tsx                 # Routing and main view layout
    │   ├── components/             # Reusable UI components
    │   └── pages/                  # Application views (login, dashboard, management, etc.)
    ├── index.html                  # Root HTML template
    ├── package.json                # Vite dependencies and scripts
    └── vite.config.ts              # Bundler configuration
```

---

## Scalability & Future Evolution

The architecture is designed to support both functional expansion and higher traffic loads without reworking the foundation:

- **Functional scalability (codebase)**: NestJS's modular structure makes it straightforward to add new domains, user roles, granular permissions, or standalone endpoints as isolated modules. On the frontend, centralizing `apiFetch` allows adding new views while keeping a single control point for authentication and error handling.
- **Infrastructure scalability**: separating static/SPA hosting (Vercel) from the API server (Render) enables independent scaling of each layer. Upgrading the backend to an always-on instance eliminates cold starts, while adding caching layers or Supabase read replicas supports higher concurrency.
- **Quality & observability**: the TypeScript foundation is ready for expanding unit and end-to-end test suites with Jest/Playwright, alongside structured logging and production monitoring.

---

## Key Conventions & Variables

- **Client environment prefix**: all browser-exposed variables use the `VITE_` prefix (injected at build time).
- **Authentication header**: `Authorization: Bearer <JWT>`.
- **Production URL (Frontend)**: `https://vercel-tfg.vercel.app`

---

## Version

**1.0.0**: initial stable release deployed to production.

---

## Author

**Mariano Penalva Vázquez**

## License

Developed as a Final Degree Project (TFG) in Web Application Development (DAW).
