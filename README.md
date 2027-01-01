# Questline

Personal LARP character, gear inventory, event, reading, certificate, build-project, and deadline tracker with a rolling 30-day calendar and Gemini-powered planning advisor.

<!-- Screenshot placeholder: capture using docs/screenshots/SHOT_LIST.md -->
![Questline Overview Dashboard (placeholder — docs/screenshots/01-overview-dashboard.png)](docs/screenshots/01-overview-dashboard.png)

> **Note on screenshots:** Image links in this README are placeholders matching [`docs/screenshots/SHOT_LIST.md`](docs/screenshots/SHOT_LIST.md). Automated capture was skipped because Playwright/Chromium is not installed offline in this environment and the workspace views require Google Sign-In.

## About

Balancing LARP campaign prep (character sheets, gear maintenance, packing weight, weekend schedules) alongside classes, personal build projects, books, and certification tracks usually spreads information across disconnected notes and spreadsheets. Questline brings those records into one installable desktop-friendly web app backed by owner-scoped Firebase Firestore storage and server-side Gemini endpoints for briefings, Q&A, plot hooks, and text-to-checklist extraction.

## Features

All features below are verified in the codebase.

- **Overview dashboard (`src/components/OverviewView.tsx`)** — Aggregates kit packing percentage and total weight, 30-day event count, tasks due within 7 days, active certificate average progress, upcoming agenda feed, 30-day route, active character vitals quick-adjuster, and one-click sample workspace seeding (`Load sample workspace` via `seedSampleWorkspace` in `src/lib/firestoreService.ts`).
  - The stitched 30-day route (`src/components/RouteLine.tsx`) plots LARP events above the line and deadlines, courses and books below it. On narrow screens the agenda list takes its place.
- **Character sheets (`src/components/CharactersView.tsx`)** — Tracks active, reserve, and retired characters with level, system, role, faction, portrait presets, HP/Energy steppers (`-5/-1/+1/+5` and `-2/-1/+1/+2`), 6 core attributes (`might`, `agility`, `intellect`, `presence`, `lore`, `resolve`), skills, backstory, campaign notes, assigned inventory weight rollup, and AI-generated side quests/prop ideas (`POST /api/ai/character-hooks`).
  - <!-- Screenshot placeholder --> ![Character Sheets (placeholder)](docs/screenshots/03-characters-sheet.png)
- **Inventory & packing list (`src/components/InventoryView.tsx`)** — Manages `weapon`, `armor`, `garb`, `alchemy`, `camp`, and `prop` items with character assignment (or shared kit), quantity, weight (`kg`), condition (`ready`, `repair`, `missing`), storage location, one-click packed checkboxes, search, category tabs, and packing progress bar.
  - <!-- Screenshot placeholder --> ![Inventory Packing List (placeholder)](docs/screenshots/04-inventory-packing.png)
- **Event schedules (`src/components/EventsView.tsx`)** — Tracks `larp`, `workshop`, `social`, and `prep` events with multi-day date ranges, time labels, locations, linked characters, notes, and one-click status cycling (`planned` -> `confirmed` -> `packed` -> `done`).
- **Assignments & deadlines (`src/components/AssignmentsView.tsx`)** — Tracks `class` and `personal` deliverables with due dates, overdue highlighting, priority levels (`low`, `medium`, `high`), progress bars, show/hide completed toggle, and one-click completion checkboxes.
- **Certificates & courses (`src/components/CertificatesView.tsx`, `src/components/ProviderLogo.tsx`)** — Checklist (default) and Cards views with search, status tabs (`wishlist`, `studying`, `scheduled`, `earned`), earned checkbox toggle, study-hour/progress quick buttons, safe `https://` external links, inline SVG logos for 15+ providers (AWS, Microsoft, NVIDIA, Google Cloud, Deloitte, EY, KPMG, Anthropic, OpenAI, HashiCorp, Databricks, Oracle, Salesforce, Red Cross, Coursera), and **Import from text** powered by `POST /api/ai/parse-certificates` (`batchAddCertificates`, capped at 40 items per batch).
  - <!-- Screenshot placeholder --> ![Certificates Checklist (placeholder)](docs/screenshots/05-certificates-checklist.png)
- **Projects to Build (`src/components/ProjectsView.tsx`)** — Checklist (default) and Cards views for coding, hardware, AI, or creative project ideas with category, stack, difficulty (`beginner`, `intermediate`, `advanced`), status (`idea`, `building`, `built`), `+25%` progress stepping, built checkbox toggle, safe `https://` reference links, search, and **Import from text** powered by `POST /api/ai/parse-projects` (`batchAddProjects`, capped at 40 items per batch).
  - <!-- Screenshot placeholder --> ![Projects to Build (placeholder)](docs/screenshots/06-projects-to-build.png)
- **Reading list (`src/components/BooksView.tsx`)** — Tracks `to_read`, `reading`, and `finished` books with author, genre, target finish date, rating (`0–5`), page progress bars, and `+15` / `+40` page buttons.
- **30-day rolling calendar (`src/components/RollingCalendar.tsx`, `src/lib/dates.ts`)** — Renders a week-aligned grid covering the next 30 days across events (including multi-day ranges), assignments, certificate target dates, and book target dates, with category filtering and quick event creation on any selected day. (Project ideas do not have date fields, so they do not appear on the calendar.)
  - <!-- Screenshot placeholder --> ![30-Day Calendar (placeholder)](docs/screenshots/07-calendar-30-day.png)
- **AI Quest Advisor (`src/components/AdvisorView.tsx`, `server.ts`)** — Server-side Express proxy calling Google Gemini (`gemini-helium` via `@google/genai` Interactions API) for workspace briefings (`POST /api/ai/briefing`), planning Q&A (`POST /api/ai/ask`) with saved insight history, character plot hooks (`POST /api/ai/character-hooks`), and structured list extraction for certificates and projects.
- **Owner-scoped Firebase Auth & Firestore (`firestore.rules`, `src/lib/firebase.ts`)** — Google Sign-In (`signInWithPopup`) with strict owner-only read/write rules, `email_verified == true` requirement for writes, strict field allowlists, safe URL validation (`https://` or local `/` paths only), and server timestamp enforcement.
- **Installable desktop PWA (`vite.config.ts`, `src/components/DesktopPwaUi.tsx`, `src/lib/usePWAInstall.ts`)** — Configured with `vite-plugin-pwa` (Workbox service worker, standalone manifest, generated icons in `public/`, bundled font, install guide dialog, and offline shell banner).

## Brand

Logo files are in `public/brand/`. Colour, type and component rules are in [`docs/brand/DESIGN.md`](docs/brand/DESIGN.md), and `docs/brand/brand-sheet.html` shows them as a page. Light and dark themes follow the system, or can be set in the sidebar.

## Tech Stack

Versions match `package.json`.

![React 19](https://img.shields.io/badge/React-19.0.1-61DAFB?logo=react&logoColor=white)
![TypeScript 7](https://img.shields.io/badge/TypeScript-7.0.2-3178C6?logo=typescript&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8.3.0-646CFF?logo=vite&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4.3.3-06B6D4?logo=tailwindcss&logoColor=white)
![Express 4](https://img.shields.io/badge/Express-4.21.2-000000?logo=express&logoColor=white)
![Firebase 13](https://img.shields.io/badge/Firebase-13.5.1-FFCA28?logo=firebase&logoColor=black)
![Google GenAI SDK](https://img.shields.io/badge/@google%2Fgenai-2.4.0-4285F4?logo=google&logoColor=white)
![vite-plugin-pwa 2](https://img.shields.io/badge/vite--plugin--pwa-2.0.0-5A0FC8)

- **Frontend:** React `^19.0.1`, TypeScript `^7.0.2`, Vite `^8.3.0`, Tailwind CSS `^4.3.3` (`@tailwindcss/vite`), `lucide-react` `^0.546.0`
- **Backend proxy:** Express `^4.21.2`, `dotenv` `^17.2.3`, `tsx` `^4.21.0`
- **AI SDK & model:** `@google/genai` `^2.4.0` using `ai.interactions.create` with model `gemini-helium` (`server.ts`)
- **Auth & database:** Firebase `^13.5.1` (Google Auth + Cloud Firestore)
- **Rules linting:** ESLint `^10.17.0` with `@firebase/eslint-plugin-security-rules` `^0.0.2`
- **PWA / packaging:** `vite-plugin-pwa` `^2.0.0` (Workbox precaching)

## Architecture

### Folder Structure

```text
.
├── .env.example                 # Required env var names (GEMINI_API_KEY, APP_URL)
├── docs/
│   └── screenshots/
│       └── SHOT_LIST.md         # Capture instructions and placeholder filenames
├── eslint.config.js             # ESLint flat config for firestore.rules
├── firebase-applet-config.json  # Client Firebase config (loaded by src/lib/firebase.ts)
├── firebase-blueprint.json      # Firestore entity schemas & collection paths
├── firestore.rules              # Owner-only Firestore security rules
├── firestore.rules.test.ts      # Static "Dirty Dozen" rule test cases spec
├── index.html                   # SPA entry point, fonts, meta & PWA tags
├── metadata.json                # App name, description, capabilities
├── package.json                 # Scripts and dependencies
├── public/                      # PWA icons (SVG + 192/512/maskable/apple-touch PNGs)
├── security_spec.md             # Security rules documentation
├── server.ts                    # Express server + Vite middleware + /api/ai/* routes
├── src/
│   ├── App.tsx                  # Auth gate, workspace state, CRUD & view routing
│   ├── main.tsx                 # React mount + service worker registration
│   ├── index.css                # Tailwind v4 theme tokens & base styles
│   ├── types.ts                 # Domain & API TypeScript interfaces
│   ├── assets/images/           # Local banner and 3 character portraits
│   ├── components/              # AppShell, StitchUi, views, forms, calendar, PWA UI
│   └── lib/                     # Firebase, Firestore CRUD, AI client, dates, validation, sample data
├── tsconfig.json                # TypeScript config
└── vite.config.ts               # Vite, Tailwind, VitePWA, and asset copy plugin
```

### Data & Request Flow

```mermaid
flowchart LR
  User["Browser / Installed Desktop PWA"] --> React["React SPA (src/App.tsx)"]
  React -->|"Google Sign-In & owner-scoped CRUD"| Firebase["Firebase Auth + Firestore"]
  React -->|"POST /api/ai/*"| Server["Express Server (server.ts)"]
  Server -->|"GEMINI_API_KEY (server-side)"| Gemini["Gemini API (gemini-helium)"]
  Firebase --- Rules["firestore.rules"]
```

### Firestore Collections

All user data lives under `/users/{userId}` with owner-only access (`request.auth.uid == userId`, verified email required for writes):

- `/users/{userId}` — `UserProfile` (`ownerId`, `displayName`, `photoURL`, `demoSeeded`)
- `/users/{userId}/characters/{characterId}` — `CharacterSheet`
- `/users/{userId}/inventory/{itemId}` — `InventoryItem`
- `/users/{userId}/events/{eventId}` — `ScheduleEvent`
- `/users/{userId}/books/{bookId}` — `BookEntry`
- `/users/{userId}/certificates/{certId}` — `CertificateGoal`
- `/users/{userId}/projects/{projectId}` — `ProjectIdea`
- `/users/{userId}/assignments/{assignmentId}` — `AssignmentTask`
- `/users/{userId}/aiInsights/{insightId}` — `AiInsight`

## Getting Started

### Prerequisites

- Node.js `v22.24.0` (verified in this environment) and npm `10.9.9`
- A Firebase project configured in `firebase-applet-config.json` with Google Sign-In and Cloud Firestore enabled, plus `firestore.rules` deployed
- A Gemini API key for the `/api/ai/*` endpoints

### Install

```bash
npm install
```

### Environment Variables

Variables defined in `.env.example` or read in code:

| Variable | Required | Used In | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes (for AI features) | `server.ts` | Server-side key passed to `GoogleGenAI` for `/api/ai/*` routes. |
| `APP_URL` | Optional / hosting | `.env.example` | Hosted application URL for self-referential links/endpoints. |
| `PORT` | Optional | `server.ts` | HTTP server port (defaults to `3000`). |
| `NODE_ENV` | Optional | `server.ts` | Set to `production` to serve built assets from `dist/`. |
| `DISABLE_HMR` | Optional | `vite.config.ts` | Set to `true` to disable Vite HMR and file watching. |

Create a local `.env` file with at least `GEMINI_API_KEY` before starting the server. Never commit `.env` or real API keys.

### Run

```bash
# Development (Express + Vite middleware on http://localhost:3000)
npm run dev
```

On first sign-in, click **Load sample workspace** on the Overview screen to populate starter LARP characters, inventory, events, books, certificates, assignments, and projects from `src/lib/sampleData.ts`.

### Build & Production Start

```bash
# Build client bundle and PWA service worker into dist/
npm run build

# Preview static Vite build only (does not serve /api/ai/* routes)
npm run preview

# Start Express server directly (serves dist/ when NODE_ENV=production)
NODE_ENV=production npm start
```

> `[VERIFY]` `package.json` defines `"start": "node server.ts"` (raw TypeScript entrypoint without a separate compile step). Confirm your runtime Node version supports executing `.ts` files directly or update the start workflow as needed.

### Checks & Tests

There is no `npm test` script in `package.json`. Available verified checks:

```bash
# TypeScript typecheck
npm run lint

# Lint Firestore security rules
npx eslint firestore.rules

# Clean build artifacts
npm run clean
```

> `[VERIFY]` `firestore.rules.test.ts` documents static "Dirty Dozen" test cases, but `@firebase/rules-unit-testing` and the Firebase Firestore Emulator are not listed in `package.json`. Running emulator tests has not been verified here.

## Screenshots Gallery

All images below are placeholders defined in [`docs/screenshots/SHOT_LIST.md`](docs/screenshots/SHOT_LIST.md):

| View | Placeholder |
| --- | --- |
| Sign-In (`1440x900`) | ![Sign-In placeholder](docs/screenshots/02-sign-in.png) |
| Overview (`1440x900`) | ![Overview placeholder](docs/screenshots/01-overview-dashboard.png) |
| Characters (`1440x900`) | ![Characters placeholder](docs/screenshots/03-characters-sheet.png) |
| Inventory (`1440x900`) | ![Inventory placeholder](docs/screenshots/04-inventory-packing.png) |
| Certificates (`1440x900`) | ![Certificates placeholder](docs/screenshots/05-certificates-checklist.png) |
| Projects (`1440x900`) | ![Projects placeholder](docs/screenshots/06-projects-to-build.png) |
| 30-Day Calendar (`1440x900`) | ![30-Day Calendar placeholder](docs/screenshots/07-calendar-30-day.png) |
| Mobile Overview (`390x844`) | ![Mobile Overview placeholder](docs/screenshots/08-mobile-overview.png) |

## Challenges and What I Learned

Evident directly from repository code and configuration:

- **PWA precache bundle limit:** `vite.config.ts` sets `workbox.maximumFileSizeToCacheInBytes` to `5 * 1024 * 1024` (above Workbox's default 2 MiB) so unminified builds still precache cleanly.
- **Preventing unsafe links & rule regressions:** Both the UI (`safeHref` in `CertificatesView.tsx` and `ProjectsView.tsx`) and Firestore rules (`isValidSafeUrl`) restrict external URLs to `https://` (or local `/` paths), while `eslint.config.js` applies `@firebase/eslint-plugin-security-rules` directly to `firestore.rules`.
- **Legacy Firestore document compatibility:** Quick progress/earned toggles pass `url` through alongside status/progress updates so older certificate documents without a `url` field still satisfy strict rule allowlists.
- **Keeping AI keys off the client:** All `@google/genai` usage is isolated inside `server.ts` behind `/api/ai/*` endpoints rather than bundled into client code.
- Additional project-specific lessons or iteration history: `[VERIFY — no git commit history present in this workspace]`.

## Roadmap

No `TODO`, `FIXME`, `HACK`, or `XXX` comments were found in `src/`, `server.ts`, or `firestore.rules`. Minor inconsistencies spotted during the code scan (potential follow-up items):

- Include `data.projects.length === 0` in the `isEmpty` check inside `src/components/OverviewView.tsx`.
- Update the briefing card subtitle in `src/components/AdvisorView.tsx` from `"all 6 tracker sections"` to reflect the added Projects section (`7`).
- Add an automated test runner if running `firestore.rules.test.ts` against the Firebase Emulator is desired.
- Replace placeholder screenshot paths once captured via `docs/screenshots/SHOT_LIST.md`.

## Author

- **George Sameh**
- GitHub: `[VERIFY — no git repository or remote configured in this directory]`
- Other contributors: `[VERIFY — no git history available]`
