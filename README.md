# PowerPulse — AI-Powered Energy Intelligence Platform

**Tagline:** *Know where your power goes.*

PowerPulse is an enterprise energy intelligence platform built for commercial facilities, universities, SMBs, and multi-source microgrid operations in Nigeria (and adaptable globally). It unifies Grid Electricity, Diesel/Petrol Generators, Solar PV, and Battery Storage telemetry into a single operational ledger, with deterministic Naira (`₦`) and `kWh` accounting paired with Google Gemini AI interpretation.

---

## Product Overview

Organizations operating across multiple power sources face fragmented meter logs, opaque generator fuel economics, and unexpected electricity bill spikes. PowerPulse resolves this by:

- **Centralizing multi-source energy records** across Utility Grid, Diesel/Petrol Generators, Solar PV, and Battery Storage.
- **Enforcing deterministic financial & energy math** (`₦/kWh`, fuel yield `kWh/L`, source share %, and non-double-counted battery discharge accounting).
- **Providing grounded AI energy analysis** via Google Gemini (`@google/genai`), where Gemini strictly interprets calculated database metrics rather than fabricating figures.
- **Delivering audit-ready reports** with CSV exports and print-to-PDF operational summaries.

---

## Key Features

1. **Overview Operations Dashboard**
   - Four core KPIs: Total Energy Consumption (`kWh` / `MWh`), Total Energy Expenditure (`₦`), Blended Energy Cost (`₦/kWh`), and Generator Operating Hours.
   - Period-over-period comparisons computed dynamically against the prior equivalent date window.
   - Daily Energy Consumption stacked chart, Energy Source Distribution breakdown, Expenditure Breakdown with per-source unit costs, Operational Observations (deterministic + live Gemini refresh), and Recent Records table.
2. **Energy Records Ledger (Full CRUD)**
   - Create, edit, and delete energy records with strict form validation.
   - Conditional fields for generator fuel (`litres`) and runtime (`hours`), plus battery cycle direction (`discharge` vs `charge`).
   - Live search, energy source segmented filters, building filters, date range presets (`7d`, `14d`, `30d`, `all`, `custom`), multi-column sorting, and CSV export.
3. **Analytics Module**
   - Daily, weekly, and monthly energy mix and expenditure trend charts.
   - Generator fuel yield (`kWh/L`) and thermal unit cost analytics.
   - Building/zone comparison table and deterministic spending anomaly alerts.
4. **Gemini Energy Analyst**
   - Grounded Q&A workspace receiving structured summary telemetry, source breakdown, daily series, and anomalies.
   - Strictly separates recorded measurements from operational recommendations and falls back gracefully if the Gemini API is unavailable.
5. **Reports Module**
   - Weekly, Monthly, and Performance Summary reports with Gemini-generated executive narratives.
   - One-click CSV export and print-ready PDF formatting.
6. **Settings & Demo Mode**
   - Illustrative 14-day demonstration dataset (`PowerPulse Demo Facility — Minna`, 29 fictional records).
   - Configurable facility name, location, display unit (`kWh` / `MWh`), manager profile, and one-click Demo Data Reset.

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide React
- **Backend:** Node.js, Express (`server.ts`)
- **AI Integration:** Google Gen AI SDK (`@google/genai`, `gemini-4-hydrogen`) executed strictly server-side
- **Persistence:** LocalStorage Repository (`src/services/storageService.ts`) with clean abstraction for Firebase Cloud Firestore integration

---

## Architecture Overview

```
├── server.ts                          # Express server, Vite dev middleware, static prod serving, /api/ai/* endpoints
├── src/
│   ├── types/energy.ts                # Core TypeScript domain & summary interfaces
│   ├── data/demoData.ts               # Illustrative 14-day Minna facility dataset (29 records)
│   ├── utils/
│   │   ├── calculations.ts            # Pure deterministic KPI, series, anomaly, CSV, and fallback calculations
│   │   ├── calculations.test.ts       # Node built-in test runner unit tests
│   │   └── formatting.ts              # en-NG Naira formatting, kWh/MWh formatting, source metadata
│   ├── services/
│   │   ├── storageService.ts          # Repository abstraction (LocalStorage active, Firestore-ready)
│   │   └── aiService.ts               # Typed client requests to /api/health & /api/ai/*
│   └── components/
│       ├── layout/                    # Sidebar & TopBar navigation
│       ├── common/                    # KpiCard & EmptyState
│       ├── charts/                    # Recharts ConsumptionTrend, SourceDistribution, ExpenditureBreakdown
│       ├── records/                   # RecordModal (Add/Edit with validation)
│       └── pages/                     # Overview, Records, Analytics, Analyst, Reports, Settings
├── api/                               # Vercel Serverless Functions (/api/health, /api/ai/*)
├── server/
│   └── aiHandlers.ts                  # Shared server-side Gemini AI handlers
├── server.ts                          # Express server for local dev & Cloud Run
├── vercel.json                        # Vercel build & SPA routing configuration
└── metadata.json                      # Application capability metadata
```

---

## Installation & Local Development

### Prerequisites

- Node.js `v20+` (tested on `v22.23.5`)
- npm

### Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and add your server-side Gemini API key:
   ```bash
   cp .env.example .env
   ```
   Set `GEMINI_API_KEY` in `.env` (never commit `.env` or expose keys in `VITE_*` variables).

3. **Run unit tests:**
   ```bash
   npm test
   ```

4. **Start development server (Express + Vite on port 3000):**
   ```bash
   npm run dev
   ```

5. **Type-check and build for production:**
   ```bash
   npm run lint
   npm run build
   npm start
   ```

---

## Environment Variables

| Variable | Required | Description |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Recommended | Server-side Google Gemini API key used by `server.ts` and `api/*`. If unset, the app automatically activates deterministic fallback insights while keeping all core features operational. |
| `PORT` | Optional | HTTP server port for Express (defaults to `3000`). |
| `NODE_ENV` | Optional | Set to `production` when serving the compiled `dist/` bundle via `npm start`. |

---

## Deployment

### Option A: Vercel (Recommended for GitHub Workflow)

PowerPulse includes `vercel.json` and serverless endpoints under `api/` (`/api/health`, `/api/ai/analyze`, `/api/ai/observations`, `/api/ai/report`) so both the React/Vite frontend and server-side Gemini API routes deploy seamlessly on Vercel:

1. Push the repository to GitHub (`powerpulse-energy-intelligence`).
2. Import the GitHub repository in **Vercel → Add New Project**.
3. Keep Framework Preset as **Vite** (`npm run build`, output directory `dist`).
4. Add environment variable `GEMINI_API_KEY` in **Project Settings → Environment Variables**.
5. Click **Deploy**.

### Option B: Google Cloud Run / AI Studio

1. Build the frontend bundle: `npm run build`
2. Configure `GEMINI_API_KEY` as a runtime secret (e.g., AI Studio Secrets panel or Cloud Run Secret Manager).
3. Start the production server with `NODE_ENV=production node server.ts` listening on `0.0.0.0:3000` (or `$PORT`).

