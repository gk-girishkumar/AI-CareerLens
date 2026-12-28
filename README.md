# AI CareerLens

**Live App:** [https://www.aicareerlens.in/](https://www.aicareerlens.in/)

**AI CareerLens** is a full-stack, AI-powered ATS (Applicant Tracking System) resume analyzer, optimizer, template auto-filler, and live job-matching platform. Built with **React 19 + Vite + Tailwind CSS v4** on the frontend and **Node.js + Express + Google Gemini 2.5 Flash** on the backend, it parses PDF/DOCX resumes in memory, scores ATS compatibility (with a deterministic rule-based fallback), tailors resumes to target job descriptions, and aggregates live jobs from LinkedIn, Indeed, Apna, and Internshala.

[![Live Demo](https://img.shields.io/badge/Live_Demo-www.aicareerlens.in-2563EB?style=flat&logo=vercel&logoColor=white)](https://www.aicareerlens.in/)
![React](https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8.1-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_4.19-339933?logo=node.js&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-2.5_Flash-4285F4?logo=google&logoColor=white)
![Clerk](https://img.shields.io/badge/Auth-Clerk-6C47FF?logo=clerk&logoColor=white)
![Firebase](https://img.shields.io/badge/Database-Firestore-FFCA28?logo=firebase&logoColor=black)
![Razorpay](https://img.shields.io/badge/Payments-Razorpay-0C2451?logo=razorpay&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)

---

## Table of Contents

- [Key Features](#key-features)
- [Free vs Pro Plans](#free-vs-pro-plans)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Project Directory Structure](#project-directory-structure)
- [Core Workflows & Diagrams](#core-workflows--diagrams)
  - [Resume Analysis Pipeline](#resume-analysis-pipeline)
  - [Hybrid AI + Rule-Based Scoring Flow](#hybrid-ai--rule-based-scoring-flow)
  - [Rule-Based ATS Scoring Weights](#rule-based-ats-scoring-weights)
  - [Live Job Aggregation & Matching Pipeline](#live-job-aggregation--matching-pipeline)
  - [Authentication, Scan Limits & Payment Flow](#authentication-scan-limits--payment-flow)
  - [Firestore Data Model](#firestore-data-model)
- [REST API Reference](#rest-api-reference)
- [Supported Target Roles (30)](#supported-target-roles-30)
- [Environment Variables](#environment-variables)
- [Local Development Setup](#local-development-setup)
- [Deployment (Vercel)](#deployment-vercel)
- [Security & Privacy](#security--privacy)

---

## Key Features

- **In-Memory Resume Parsing (PDF & DOCX)** — Extracts raw text and detects ATS-hostile elements (tables, multi-column layouts, embedded images, footer contact info, page count) using `pdf-parse` and `mammoth`. Files are never persisted to disk.
- **AI-Powered ATS Scoring (Gemini 2.5 Flash)** — Produces a structured JSON evaluation including overall score, parsing accuracy, keyword optimization, recruiter readiness, section breakdown, strengths, weaknesses, missing keywords, actionable suggestions, and before/after bullet rewrites.
- **Deterministic Offline Fallback Engine** — If `GEMINI_API_KEY` is missing or the AI call fails, scoring automatically falls back to a weighted 6-factor rule-based engine using role-specific keyword dictionaries and action-verb detection.
- **Target Job Description Matching** — Optionally paste a job description to score keyword alignment directly against the posting.
- **AI Auto-Tailor** — Rewrites and reorganizes the uploaded resume to align with a target role and job description while preserving quantified metrics and ATS-safe plain-text formatting.
- **ATS-Safe Templates & AI Auto-Fill** — Includes *Fresher Minimalist* and *Experienced Professional* templates that can be automatically populated from the parsed resume via Gemini.
- **Live Job Aggregation & Scoring** — Fetches live postings in parallel from **JSearch (RapidAPI)** and **SerpApi (Google Jobs)**, filters to **LinkedIn, Indeed, Apna, and Internshala**, deduplicates by apply URL, scores each job against the resume's tech stack, and supports location filtering.
- **Authentication & Subscription Gating** — Integrated with **Clerk** for authentication, **Firebase Firestore** for user profiles/usernames/scan counts/plan tracking, and **Razorpay** (`₹49 / month`) with HMAC-SHA256 server-side signature verification.

---

## Free vs Pro Plans

| Feature | Free Plan | Pro Plan (₹49 / month) |
| --- | :---: | :---: |
| ATS Resume Scans | Up to 3 scans | Unlimited |
| Detailed Score Breakdown & Insights | Yes | Yes |
| Job Recommendations | Yes | Yes |
| Simulated Job Match Scoring | Locked | Unlocked |
| ATS-Safe Template Downloads | Locked | Unlocked |
| AI Template Auto-Fill | Locked | Unlocked |
| AI Auto-Tailor to Job Description | Locked | Unlocked |

> Pro subscriptions last 1 month from verification and are automatically downgraded to `Free` on expiry during `/api/user-plan` checks.

---

## Technology Stack

### Frontend (`/frontend`)

| Technology | Version | Purpose |
| --- | --- | --- |
| React | `^19.2.7` | UI component library |
| Vite | `^8.1.1` | Build tool, dev server, and `/api` proxy |
| Tailwind CSS (`@tailwindcss/vite`) | `^4.3.2` | Utility-first styling |
| Clerk (`@clerk/clerk-react`) | `^5.61.8` | User authentication & session management |
| Lucide React | `^1.22.0` | Icon set |
| Razorpay Checkout (`checkout.js`) | CDN v1 | Client-side payment checkout modal |
| Oxlint | `^1.71.0` | Fast JavaScript/JSX linting |

### Backend (`/backend`)

| Technology | Version | Purpose |
| --- | --- | --- |
| Node.js (ESM) | `"type": "module"` | Runtime environment |
| Express | `^4.19.2` | REST API server |
| CORS | `^2.8.5` | Cross-origin resource sharing |
| Multer | `^1.4.5-lts.1` | In-memory file uploads (5 MB limit, `.pdf`/`.docx`) |
| `pdf-parse` | `^1.1.1` | PDF text extraction & metadata inspection |
| `mammoth` | `^1.8.0` | DOCX text & HTML extraction (table/image checks) |
| Google GenAI (`@google/genai`) | `^2.10.0` | Gemini `gemini-2.5-flash` scoring, auto-fill & auto-tailor |
| Firebase Admin (`firebase-admin`) | `^14.1.0` | Firestore persistence (users, plans, scan counts, usernames) |
| Razorpay SDK | `^2.9.6` | Order creation & payment integration |
| `crypto` (Node built-in) | built-in | HMAC-SHA256 Razorpay signature verification |
| `dotenv` | `^16.4.5` | Environment variable loading |
| Nodemon | `^3.1.4` | Development auto-reload (devDependency) |

### External Services & Deployment

| Service | Role |
| --- | --- |
| **Google Gemini API** | LLM inference (`gemini-2.5-flash`) |
| **JSearch (RapidAPI)** | Live job listings aggregator |
| **SerpApi (Google Jobs)** | Live job listings aggregator (`gl=in`) |
| **Clerk** | Auth provider & publishable key |
| **Firebase Firestore** | NoSQL cloud database |
| **Razorpay** | Payment gateway (INR) |
| **Vercel** | Serverless hosting for backend (`@vercel/node`) and static SPA hosting for frontend |

---

## System Architecture

```mermaid
flowchart LR
    User(["End User (Browser)"])

    subgraph Client["Frontend (React 19 + Vite + Tailwind v4)"]
        UI["App.jsx<br/>(Scanner, Insights, Jobs, Templates, Pricing)"]
        ClerkClient["ClerkProvider<br/>(@clerk/clerk-react)"]
        RzpCheckout["Razorpay Checkout JS"]
    end

    subgraph Server["Backend (Express on Vercel @vercel/node)"]
        API["server.js<br/>(REST API + Multer Memory Storage)"]
        Parser["parser.js<br/>(pdf-parse + mammoth)"]
        Scorer["scorer.js<br/>(Gemini + Rule Fallback)"]
        Keywords["keywords.js<br/>(30 Roles + Action Verbs)"]
        Jobs["jobs.js<br/>(Job Aggregator & Dedup)"]
        JobScorer["jobScorer.js<br/>(Tech Match Scorer)"]
    end

    subgraph External["External Cloud Services"]
        ClerkAuth["Clerk Auth"]
        Gemini["Google Gemini<br/>(gemini-2.5-flash)"]
        Firestore[("Firebase Firestore<br/>(users collection)")]
        Razorpay["Razorpay API"]
        JSearch["JSearch API<br/>(RapidAPI)"]
        SerpApi["SerpApi<br/>(Google Jobs)"]
    end

    User --> UI
    UI <--> ClerkClient
    ClerkClient <--> ClerkAuth
    UI <--> RzpCheckout
    RzpCheckout <--> Razorpay

    UI -- "HTTP / JSON & multipart/form-data" --> API
    API --> Parser
    API --> Scorer
    API --> Jobs
    Scorer --> Keywords
    Jobs --> JobScorer

    Scorer <--> Gemini
    API <--> Firestore
    API <--> Razorpay
    Jobs <--> JSearch
    Jobs <--> SerpApi
```

---

## Project Directory Structure

```text
AI-CareerLens/
├── .gitignore                        # Root ignore rules (secrets, node_modules, .vercel, uploads, binaries)
├── README.md                         # Project documentation
├── backend/
│   ├── .gitignore                    # Ignores .vercel
│   ├── package.json                  # Backend dependencies & scripts (ESM)
│   ├── package-lock.json
│   ├── vercel.json                   # Vercel @vercel/node serverless routing
│   ├── server.js                     # Express app, routes, Firebase, Razorpay & Multer setup
│   ├── parser.js                     # PDF/DOCX text extraction & ATS format checks
│   ├── scorer.js                     # Gemini 2.5 Flash scorer, autofill, auto-tailor & rule fallback
│   ├── keywords.js                   # 30-role keyword dictionary & action verb list
│   ├── jobs.js                       # Parallel JSearch + SerpApi fetcher, filter & deduplicator
│   ├── jobScorer.js                  # Resume-to-job tech keyword match scorer
│   ├── .env                          # [Gitignored] Backend secrets & API keys
│   ├── firebase-service-account.json # [Gitignored] Firebase Admin private key
│   └── uploads/                      # [Gitignored] Local uploads directory (runtime uses memoryStorage)
└── frontend/
    ├── .gitignore                    # Vite ignore rules + .vercel
    ├── .oxlintrc.json                # Oxlint configuration
    ├── index.html                    # Entry HTML, SEO/OpenGraph tags, Razorpay Checkout script
    ├── package.json                  # Frontend dependencies & scripts
    ├── package-lock.json
    ├── vite.config.js                # React + Tailwind v4 plugins, /api proxy -> localhost:5000
    ├── README.md                     # Default Vite template note
    ├── public/
    │   ├── favicon.svg
    │   ├── icons.svg
    │   ├── logo.png                  # Brand logo / favicon / OG image
    │   ├── robots.txt                # Search crawler rules
    │   └── sitemap.xml               # Canonical sitemap (aicareerlens.in)
    ├── src/
    │   ├── main.jsx                  # React root wrapped with ClerkProvider
    │   ├── App.jsx                   # Landing page, scanner, insights, templates, jobs, pricing & modals
    │   ├── App.css
    │   ├── index.css
    │   └── assets/
    │       ├── hero.png
    │       ├── react.svg
    │       └── vite.svg
    └── .env.local                    # [Gitignored] VITE_CLERK_PUBLISHABLE_KEY
```

---

## Core Workflows & Diagrams

### Resume Analysis Pipeline

```mermaid
sequenceDiagram
    actor User
    participant FE as Frontend (App.jsx)
    participant API as Express (/api/analyze)
    participant DB as Firestore (users)
    participant Parser as parser.js
    participant Scorer as scorer.js (Gemini / Rules)
    participant Jobs as jobs.js (JSearch + SerpApi)

    User->>FE: Upload PDF/DOCX + role + location + optional JD
    FE->>API: POST /api/analyze (multipart/form-data)

    alt Authenticated userId & Firestore connected
        API->>DB: GET users/{userId}
        alt plan != 'Pro' and scanCount >= 3
            API-->>FE: 403 { error: "limit_reached" }
            FE-->>User: Show Upgrade to Pro modal
        else Allowed
            API->>DB: Increment scanCount (if Free)
        end
    end

    API->>Parser: parseResumeBuffer(buffer, mimeType)
    Parser-->>API: { text, formatChecks }

    API->>Scorer: scoreResume(text, formatChecks, targetRole, jobDescription)
    Scorer-->>API: { overallScore, metrics, breakdown, strengths, weaknesses, missingKeywords, suggestions, aiBullets }

    API->>Jobs: getRecommendedJobs(text, targetRole, location)
    par Parallel Job Fetch
        Jobs->>Jobs: fetchJSearchJobs()
        Jobs->>Jobs: fetchSerpApiJobs()
    end
    Jobs-->>API: Top 15 scored & deduplicated jobs

    API-->>FE: 200 { success, filename, analysis, jobs, resumeText }
    FE-->>User: Render Insights, Templates & Jobs tabs
```

---

### Hybrid AI + Rule-Based Scoring Flow

```mermaid
flowchart TD
    Start(["scoreResume(text, formatChecks, targetRole, jobDescription)"])
    CheckKey{"GEMINI_API_KEY configured?"}
    CallGemini["Call Gemini 2.5 Flash<br/>(temperature: 0, structured JSON prompt)"]
    ParseJSON["Strip markdown fences & JSON.parse()"]
    Success{"Valid JSON?"}
    ReturnAI(["Return AI Analysis JSON"])

    RuleEngine["Run Offline Rule-Based Scorer"]
    R1["Parsing Compatibility (25%)<br/>Tables -20, Columns -15, Images -15, Footer Contact -15"]
    R2["Keyword Match (25%)<br/>JD keywords or ROLE_KEYWORDS dictionary"]
    R3["Section Structure (15%)<br/>Summary, Experience, Education, Skills (25 pts each)"]
    R4["Formatting & Readability (15%)<br/>Pronoun penalty, action verbs, >50-word blocks"]
    R5["Length Appropriateness (10%)<br/>Fresher <= 1 page; Experienced <= 2 pages"]
    R6["Quantification (10%)<br/>Numeric/percentage impact metrics"]
    ReturnRules(["Return Weighted Overall Score + Feedback"])

    Start --> CheckKey
    CheckKey -- Yes --> CallGemini --> ParseJSON --> Success
    Success -- Yes --> ReturnAI
    Success -- "No (error / fallback)" --> RuleEngine
    CheckKey -- No --> RuleEngine

    RuleEngine --> R1 & R2 & R3 & R4 & R5 & R6 --> ReturnRules
```

---

### Rule-Based ATS Scoring Weights

When running the deterministic fallback engine (`runRuleBasedScorer` in `backend/scorer.js`), the overall score is calculated as:

$$\text{Overall Score} = \text{round}(0.25 \cdot P + 0.25 \cdot K + 0.15 \cdot S + 0.15 \cdot F + 0.10 \cdot L + 0.10 \cdot Q)$$

```mermaid
xychart-beta
    title "Rule-Based ATS Scoring Weights (%)"
    x-axis ["Parsing (P)", "Keywords (K)", "Sections (S)", "Formatting (F)", "Length (L)", "Quantification (Q)"]
    y-axis "Weight (%)" 0 --> 30
    bar [25, 25, 15, 15, 10, 10]
```

| Factor | Weight | How It Is Evaluated |
| --- | :---: | --- |
| **Parsing Compatibility (`P`)** | **25%** | Starts at 100; subtracts for tables (`-20`), columns (`-15`), images (`-15`), and footer contact info (`-15`). |
| **Keyword Match (`K`)** | **25%** | Percentage of target role keywords (or extracted JD keywords) matched with word-boundary regex. |
| **Section Structure (`S`)** | **15%** | 25 points each for detecting `Summary`, `Experience`, `Education`, and `Skills`. |
| **Formatting & Readability (`F`)** | **15%** | Penalizes first-person pronouns (`I`, `my`, `we`, etc.), fewer than 3 action verbs, and paragraphs > 50 words. |
| **Length Appropriateness (`L`)** | **10%** | Detects fresher/student vs experienced; expects `<= 1` page for freshers (else 60) and `<= 2` pages for experienced (else 70). |
| **Quantification (`Q`)** | **10%** | Counts positive numeric/percentage metrics (`>=5`: 100, `>=3`: 80, `>=1`: 50, `0`: 20). |

---

### Live Job Aggregation & Matching Pipeline

```mermaid
flowchart LR
    Req(["getRecommendedJobs(resumeText, role, location)"])
    JS["JSearch API<br/>(RapidAPI, num_pages=2)"]
    SA["SerpApi<br/>(Google Jobs, gl=in)"]
    Filter["Platform Filter<br/>(LinkedIn, Indeed, Apna, Internshala)"]
    Dedup["Deduplicate by applyUrl<br/>(JavaScript Map)"]
    Score["jobScorer.js: calculateMatch()<br/>(30 core tech keywords + jitter, clamped 30–99%)"]
    Sort["Sort descending & take top 15"]
    Res(["Return Matched Jobs Array"])

    Req --> JS & SA
    JS --> Filter
    SA --> Filter
    Filter --> Dedup --> Score --> Sort --> Res
```

---

### Authentication, Scan Limits & Payment Flow

```mermaid
sequenceDiagram
    actor User
    participant FE as Frontend (App.jsx)
    participant Clerk as Clerk Auth
    participant API as Backend (server.js)
    participant Rzp as Razorpay
    participant DB as Firestore (users)

    User->>FE: Sign in via Clerk
    FE->>Clerk: Authenticate session
    Clerk-->>FE: User object (user.id, email)
    FE->>API: GET /api/user-plan?userId=...&email=...
    API->>DB: Fetch/initialize user doc & check proExpiryDate
    DB-->>API: { plan, username, scanCount }
    API-->>FE: Return current plan & quota

    User->>FE: Click "Upgrade to Pro" (₹49)
    FE->>API: POST /api/create-order
    API->>Rzp: orders.create({ amount: 4900, currency: "INR" })
    Rzp-->>API: Order object (order.id)
    API-->>FE: { success: true, order }

    FE->>Rzp: Open Razorpay Checkout modal
    User->>Rzp: Complete payment
    Rzp-->>FE: { razorpay_order_id, razorpay_payment_id, razorpay_signature }

    FE->>API: POST /api/verify-payment (+ userId)
    API->>API: Verify HMAC-SHA256 signature with RAZORPAY_KEY_SECRET
    alt Signature valid
        API->>DB: Set plan = 'Pro', proExpiryDate = now + 1 month
        API-->>FE: 200 { success: true }
        FE-->>User: Unlock all Pro features
    else Invalid signature
        API-->>FE: 400 { success: false }
    end
```

---

### Firestore Data Model

```mermaid
erDiagram
    USERS {
        string userId PK "Clerk User ID (document ID)"
        string email "User email address"
        string username UK "Unique chosen handle"
        string plan "'Free' | 'Pro'"
        int scanCount "Cumulative free scans (max 3)"
        string proExpiryDate "ISO 8601 timestamp (+1 month on payment)"
        string lastSeen "ISO 8601 timestamp on initial creation"
    }
```

---

## REST API Reference

Base URL (local): `http://localhost:5000`

| Method | Endpoint | Request Body / Query | Description | Status Codes |
| --- | --- | --- | --- | --- |
| `POST` | `/api/analyze` | `multipart/form-data`: `resume` (PDF/DOCX, max 5 MB), `targetRole`, `location`, `jobDescription`, `userId` | Parses resume, enforces free scan limit (3), runs ATS analysis, and fetches top 15 matched jobs. | `200`, `400`, `403` (`limit_reached`), `500` |
| `POST` | `/api/jobs` | JSON: `{ resumeText, targetRole, location }` | Refetches and scores live jobs (e.g., when changing location filter). | `200`, `400`, `500` |
| `POST` | `/api/autofill` | JSON: `{ resumeText, templateContent }` | Uses Gemini to fill a resume template with user details (basic placeholder fallback if unavailable). | `200`, `400`, `500` |
| `POST` | `/api/auto-tailor` | JSON: `{ resumeText, targetRole, jobDescription }` | Uses Gemini to rewrite and optimize the full resume for a specific job description. | `200`, `400`, `500` |
| `POST` | `/api/create-order` | None | Creates a Razorpay order for `4900` paise (`₹49 INR`). | `200`, `500` |
| `POST` | `/api/verify-payment` | JSON: `{ razorpay_order_id, razorpay_payment_id, razorpay_signature, userId }` | Verifies HMAC-SHA256 signature and upgrades the user to `Pro` for 1 month in Firestore. | `200`, `400` |
| `GET` | `/api/user-plan` | Query: `userId` (required), `email` (optional) | Fetches or creates user doc, validates Pro expiration, and returns `{ plan, username, scanCount }`. | `200`, `400`, `500` |
| `POST` | `/api/set-username` | JSON: `{ userId, username }` | Saves a unique username in Firestore; returns suggestions on collision. | `200`, `400`, `409`, `500` |

---

## Supported Target Roles (30)

Built-in keyword dictionaries in `backend/keywords.js` cover:

| Domain | Roles |
| --- | --- |
| **Engineering & IT** | Software Engineer, Web Developer, DevOps Engineer, Cloud Architect, QA Engineer, Cyber Security Analyst, System Administrator, Database Administrator, Technical Support Engineer |
| **Data & Product** | Data Analyst, Data Scientist, Product Manager, Business Analyst, UX Designer, Project Manager |
| **Business, Sales & Ops** | Marketing Manager, Content Writer, Sales Executive, HR Manager, Recruiting Coordinator, Financial Analyst, Operations Manager, Customer Success Manager |
| **Healthcare** | Registered Nurse, Medical Assistant, Pharmacist, Healthcare Administrator, Physical Therapist, Medical Technologist, Physician Assistant |

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
| --- | :---: | --- |
| `PORT` | No | Server port (defaults to `5000`). |
| `GEMINI_API_KEY` | Recommended | Google Gemini API key (`gemini-2.5-flash`). Without it, scoring uses the offline rule-based engine; auto-tailor requires it. |
| `RAZORPAY_KEY_ID` | Yes (payments) | Razorpay Key ID for order creation. |
| `RAZORPAY_KEY_SECRET` | Yes (payments) | Razorpay Key Secret for order creation and HMAC-SHA256 verification. |
| `JSEARCH_RAPIDAPI_KEY` | Optional | RapidAPI key for JSearch live job aggregation. |
| `SERPAPI_API_KEY` | Optional | SerpApi key for Google Jobs live job aggregation. |

Additionally, place your Firebase Admin credentials at `backend/firebase-service-account.json` (gitignored) to enable Firestore user/plan/scan tracking.

### Frontend (`frontend/.env.local`)

| Variable | Required | Description |
| --- | :---: | --- |
| `VITE_CLERK_PUBLISHABLE_KEY` | Yes | Clerk publishable key (app throws an error on boot if missing). |
| `VITE_API_URL` | No | Production backend base URL (defaults to `http://localhost:5000`). |

---

## Local Development Setup

### Prerequisites

- **Node.js** v18+ and **npm**
- **Clerk** account & publishable key
- **Google Gemini** API key (optional for rule-based fallback, required for AI features)
- **Firebase** service account JSON (optional; if absent, backend runs with plan persistence disabled)
- **Razorpay** test/live keys (for payment checkout)
- **JSearch / SerpApi** keys (for live job results)

### 1. Clone the Repository

```bash
git clone https://github.com/gk-girishkumar/AI-CareerLens.git
cd AI-CareerLens
```

### 2. Configure & Start Backend

```bash
cd backend
npm install
# Create backend/.env with the variables listed above
# Place firebase-service-account.json in backend/
npm run dev   # starts nodemon on http://localhost:5000
```

### 3. Configure & Start Frontend

In a second terminal:

```bash
cd frontend
npm install
# Create frontend/.env.local with VITE_CLERK_PUBLISHABLE_KEY=...
npm run dev   # starts Vite dev server (proxies /api -> http://localhost:5000)
```

### 4. Useful Scripts

| Directory | Command | Action |
| --- | --- | --- |
| `backend/` | `npm start` | Run Express server with `node server.js` |
| `backend/` | `npm run dev` | Run Express server with `nodemon` auto-reload |
| `frontend/` | `npm run dev` | Start Vite dev server with HMR |
| `frontend/` | `npm run build` | Build production bundle into `frontend/dist/` |
| `frontend/` | `npm run lint` | Run Oxlint checks |
| `frontend/` | `npm run preview` | Preview production build locally |

---

## Deployment (Vercel)

- **Live Production URL:** [https://www.aicareerlens.in/](https://www.aicareerlens.in/)

The repository is structured for independent Vercel deployments of both apps:

- **Backend (`/backend`)** — Uses [`backend/vercel.json`](backend/vercel.json) with `@vercel/node`, routing `/(.*)` to `server.js`. Configure all backend environment variables in your Vercel project settings.
- **Frontend (`/frontend`)** — Standard Vite SPA build (`npm run build` -> `dist/`). Set `VITE_CLERK_PUBLISHABLE_KEY` and `VITE_API_URL` (pointing to your deployed backend URL) in Vercel project settings.

---

## Security & Privacy

- **Zero Long-Term File Storage** — Uploaded resumes are handled exclusively in RAM via `multer.memoryStorage()` (5 MB max, `.pdf` / `.docx` only) and discarded after analysis.
- **Server-Side Payment Verification** — Upgrades are only applied after verifying the Razorpay HMAC-SHA256 signature on the backend using `RAZORPAY_KEY_SECRET`.
- **Secrets Excluded from Git** — The root [`.gitignore`](.gitignore) excludes `.env*`, `*.local`, `firebase-service-account.json` (`*service-account*.json`), `.vercel/`, `node_modules/`, `uploads/`, and local tunnel binaries (`*.exe`).
- **Hardening Recommendation** — Move the client-side Razorpay Key ID out of `frontend/src/App.jsx` into a `VITE_RAZORPAY_KEY_ID` environment variable, and load Firebase credentials from environment variables in serverless deployments where committing `firebase-service-account.json` is not possible.
