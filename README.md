# HAQ

**Helping Access to Government Benefits**  
*Making government welfare accessible to everyone, in their own language.*

[![Next.js 14](https://img.shields.io/badge/Next.js-14.2-0F2F64?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-0D9488?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-DD2C00?style=flat-square&logo=firebase&logoColor=white)](https://firebase.google.com/)

HAQ is a multilingual, voice-first Indian civic-technology web application that helps citizens discover potentially eligible Central and State/UT government welfare schemes, understand eligibility requirements and exclusions in plain language, organize required documents, and follow step-by-step application plans.

Built specifically for **elderly citizens, low-income households, rural and semi-urban residents, first-generation smartphone users, students, farmers, street vendors, widows, and persons with disabilities**, HAQ combines a deterministic eligibility matching engine over **2,035 indexed schemes** with browser-native voice interaction across **12 Indian languages**, accessible Senior Citizen scaling, optional grounded AI assistance, offline fallback execution, and Firebase-backed personal scheme history.

> **Civic Disclaimer:** HAQ is an independent information and benefits navigation tool, not a government authority or official portal. Compatibility results are informational estimates based on available scheme criteria; final eligibility verification and benefit approval remain exclusively with the implementing Central or State Government department.

---

## Table of Contents

- [1. Problem Statement](#1-problem-statement)
- [2. Proposed Solution](#2-proposed-solution)
- [3. Key Features](#3-key-features)
- [4. Supported Languages & Scheme Coverage](#4-supported-languages--scheme-coverage)
- [5. System Architecture](#5-system-architecture)
- [6. Technology Stack](#6-technology-stack)
- [7. Installation and Local Setup](#7-installation-and-local-setup)
- [8. Docker Deployment](#8-docker-deployment)
- [9. Firebase Authentication & User Data](#9-firebase-authentication--user-data)
- [10. AI & Eligibility Methodology](#10-ai--eligibility-methodology)
- [11. Screenshots and Demonstrations](#11-screenshots-and-demonstrations)
- [12. Project Structure](#12-project-structure)
- [13. Testing and Verification](#13-testing-and-verification)
- [14. Privacy, Limitations & Responsible AI](#14-privacy-limitations--responsible-ai)
- [15. Future Roadmap](#15-future-roadmap)
- [16. Contribution, License & Contact](#16-contribution-license--contact)

---

## 1. Problem Statement

India operates hundreds of Central and thousands of State/UT welfare programs spanning healthcare, pensions, education, agriculture, housing, food security, livelihoods, and disability support. Despite substantial public spending, eligible citizens routinely miss benefits due to structural access barriers:

1. **Fragmented Scheme Discovery:** Welfare programs are scattered across dozens of central ministry portals, state department websites, and offline circulars, making it difficult for a citizen to know which programs apply simultaneously to their household.
2. **Complex Bureaucratic Language:** Eligibility rules, income ceilings, social category reservations, and exclusion clauses are written in dense administrative terminology.
3. **Language Barriers:** Most government forms and guidelines prioritize English or a single state administrative language, excluding speakers of regional Indian languages.
4. **Digital Literacy & Accessibility Gaps:** Senior citizens, persons with disabilities, and first-generation smartphone users often struggle with small fonts, multi-page forms, and unguided portals.
5. **Lack of Actionable Guidance:** Even after finding a scheme name, citizens frequently do not know which documents are mandatory, whether an Aadhaar-seeded bank account (DBT) is required, which local office (CSC, e-Sevai, Gram Panchayat, Tehsil) handles offline verification, or how to track their preparation.

---

## 2. Proposed Solution

HAQ bridges the gap between scheme availability and citizen understanding through one focused, guided end-to-end journey:

```text
1. Voice or Text Input (in 12 Indian languages, no preset scripts required)
        │
        ▼
2. Context & Multi-Need Extraction (Gemini API with deterministic local fallback)
        │
        ▼
3. Transparent Detail Confirmation + Context-Aware Follow-Up Clarification
        │
        ▼
4. Server-Side Retrieval, Hard Exclusions & Ranked Matching (2,035 schemes)
        │
        ▼
5. Scheme Cards with Benefits, Exclusions, Verification Status & Missing Info
        │
        ▼
6. Grounded Follow-Up Q&A + Live Profile Correction ("Actually age is 72, not 68")
        │
        ▼
7. Personalized Document Checklist + Action Roadmap + PDF / Text Export + Cloud History
```

Rather than exposing raw database tables or generating ungrounded chatbot replies, HAQ extracts structured citizen attributes, asks only missing domain-relevant questions (never asking college scholarship questions to a farmer or pension questions to an engineering student), applies deterministic exclusion filters, and grounds every explanation in retrieved scheme records and official portal URLs.

---

## 3. Key Features

### AI-Powered Intelligence & Retrieval
- **Arbitrary Natural-Language Understanding:** Processes free-form voice or text descriptions for diverse real-world situations (students, farmers, street vendors, widows, unemployed youth, fishermen, elderly citizens, persons with disabilities, low-income families) rather than relying on hardcoded demo cards.
- **Simultaneous Multi-Need Extraction:** Detects primary and secondary welfare needs in a single utterance (for example, a farmer living in a kutcha house receives both agricultural and housing schemes).
- **Live Conversational Corrections:** Automatically recognizes mid-session updates (e.g., *"Actually my father is 72, not 68"* or *"Change state to Bihar"*) and recalculates matching schemes in real time.
- **RAG-Grounded Assistant:** Retrieves only the top matching scheme records (capped at 6 schemes per prompt) for Google Gemini or xAI Grok Q&A, preventing hallucinated scheme names, benefits, or fake links.
- **Personalized Action Plans & Checklists:** Compares user-stated available documents against mandatory scheme requirements and generates a 4-stage execution roadmap with local office touchpoints and client-side PDF (`jsPDF`), plain text (`.txt`), clipboard, and print exports.

### Multilingual Accessibility
- **12 Supported Indian Languages:** Full selector, native-script UI navigation, sample prompts, and flagship scheme translations across English, Hindi, Tamil, Telugu, Malayalam, Kannada, Bengali, Marathi, Gujarati, Punjabi, Odia, and Urdu.
- **Right-to-Left (RTL) Support:** Automatically sets `document.documentElement.dir = 'rtl'` and `rtl-mode` styling when Urdu is selected, verified across both the home navigator and user dashboard.
- **Browser Voice Input & Narration:** Uses the Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) with regional `*-IN` locales, real-time Web Audio API waveform scaling, inline transcript editing, and `speechSynthesis` text-to-speech playback.

### Welfare Scheme Discovery & Verification
- **2,035-Scheme Searchable Catalogue:** Server-side index combining curated verified Central & Tamil Nadu flagship schemes with normalized open myScheme records across 35 States/UTs.
- **Deterministic Eligibility & Hard Exclusions:** Excludes schemes from mismatched states, genders, rural/urban rules, age brackets, social categories, strict occupational prerequisites, inactive/discontinued entries, and institution-only grants.
- **Level Filtering & Progressive Loading:** Lets users filter between **All Levels**, **Central Govt**, and their **State / UT**, refine by keyword, and load paginated batches without duplicate scheme titles.
- **Explicit Verification Metadata:** Labels every record honestly as `Verified against official source`, `Partially verified`, `Unverified`, `Outdated`, or `Inactive or discontinued`, and displays known exclusions alongside source links.

### Personalized Accounts & Guest Continuity
- **Firebase Authentication:** Supports Google Sign-In, Email/Password registration and login, password reset, persistent local sessions, and clear error handling.
- **Cloud Firestore Personal Dashboard (`/dashboard`):** Stores and syncs **Saved Schemes**, **Recently Viewed Schemes** (deduplicated per scheme with view count and timestamp), **My Application Plans** (preserving every generated plan with editable document checkboxes and application progress statuses), and **Search History**.
- **Full Guest Access & Safe Migration:** Requires zero login for scheme discovery, voice input, PDF downloads, or local history tracking; when a guest later signs in, HAQ detects browser history and offers a timestamp-safe import that prevents duplicate bookmarks and never overwrites newer cloud records.

### Senior Citizen & Mobile-First Accessibility
- **Senior Citizen View:** Persistent one-tap toggle in the header and hero card scaling typography (`1.25rem`–`2.5rem`), padding, and button touch targets (`56px+`), paired with a `160px` primary microphone button (`src/app/globals.css`, `src/lib/useSeniorMode.ts`).
- **Mobile-First High-Contrast Design:** White-first civic palette (`#0F2F64` deep navy and teal accents), clear stepper navigation, loading skeletons, and keyboard-accessible controls.

---

## 4. Supported Languages & Scheme Coverage

### Supported Languages (Verified in `src/lib/i18n/languages.ts`)

| # | Language | Native Script | Locale | Layout | UI & Flagship Translation | Web Speech Locale |
|---|---|---|---|---|---|---|
| 1 | English | English | `en` | LTR | Complete (`en.ts`) | `en-IN` |
| 2 | Hindi | हिन्दी | `hi` | LTR | Complete (`hi.ts`) | `hi-IN` |
| 3 | Tamil | தமிழ் | `ta` | LTR | Complete (`ta.ts`) | `ta-IN` |
| 4 | Telugu | తెలుగు | `te` | LTR | Complete (`te.ts`) | `te-IN` |
| 5 | Malayalam | മലയാളം | `ml` | LTR | Complete (`ml.ts`) | `ml-IN` |
| 6 | Kannada | ಕನ್ನಡ | `kn` | LTR | Complete (`kn.ts`) | `kn-IN` |
| 7 | Bengali | বাংলা | `bn` | LTR | Complete (`bn.ts`) | `bn-IN` |
| 8 | Marathi | मराठी | `mr` | LTR | Complete (`mr.ts`) | `mr-IN` |
| 9 | Gujarati | ગુજરાતી | `gu` | LTR | Complete (`gu.ts`) | `gu-IN` |
| 10 | Punjabi | ਪੰਜਾਬੀ | `pa` | LTR | Complete (`pa.ts`) | `pa-IN` |
| 11 | Odia | ଓଡ଼ିଆ | `or` | LTR | Complete (`or.ts`) | `or-IN` |
| 12 | Urdu | اردو | `ur` | **RTL** | Complete (`ur.ts`) | `ur-IN` |

*Localization Note:* Core navigation, microphone prompts, confirmation labels, results cards, and flagship scheme summaries are translated across all 12 languages. Bulk-ingested myScheme entries (`schemes-catalogue.json.gz`), Auth Modal labels, and User Dashboard tabs currently display English labels (while honoring Urdu `dir="rtl"` layout mirroring and AI responses in the selected language when online).

### Scheme Catalogue Coverage (Verified in `src/data/catalogue-meta.json`)

The server-side catalogue (`src/data/schemes-catalogue.json.gz`) currently indexes **2,035 deduplicated schemes**:

| Metric | Verified Count | Notes |
|---|---:|---|
| **Total Indexed Schemes** | **2,035** | Deduplicated (`58` near-duplicate records skipped during ingestion) |
| **Central Government Schemes** | **529** | `All India` applicability across central ministries |
| **State / UT Government Schemes** | **1,506** | Spanning 35 Indian States & Union Territories |
| **Tamil Nadu Schemes** | **113** | 8 verified Tamil Nadu flagships + 105 state department schemes |
| **Citizen-Facing Schemes** | **1,808** | Shown in standard citizen discovery |
| **Institution-Only Grants** | **227** | University/research/institutional schemes filtered out by default |
| **Verified against official source** | **27** | 19 Central flagships (`schemes.json`) + 8 Tamil Nadu flagships (`tamil-nadu-flagships.json`) |
| **Partially verified** | **1,850** | Ingested from `gov_myscheme_data.json` and cross-checked with `schemes-register-2026.11` (`on_myscheme=yes`) |
| **Unverified** | **158** | Present in Feb 2025 myScheme snapshot without Nov 2026 register cross-confirmation |

*Coverage Scope Honesty:* Direct unauthenticated bulk API access to `api.myscheme.gov.in` returned `HTTP 401 Unauthorized` without partner API Setu credentials. Rather than fabricating records or bypassing authentication, HAQ combines curated official flagship registries with structured public open-data snapshots (`gov-myscheme-dataset` and `india-schemes.pages.dev`) and preserves original `myscheme.gov.in` / `.gov.in` reference URLs on every record.

---

## 5. System Architecture

HAQ uses a unified Next.js 14 App Router architecture keeping the compressed 2,035-scheme server catalogue (`schemes-catalogue.json.gz`, 1.55 MiB compressed / 13.51 MiB uncompressed) and external LLM keys strictly on the server while keeping browser bundles responsive and offline-capable.

```mermaid
flowchart LR
    Citizen["Citizen (Voice / Text / Senior View)"] --> UI["HAQ Frontend (Next.js App Router + Tailwind)"]
    UI --> LangVoice["12-Language i18n & Web Speech API (ASR / TTS)"]
    UI --> GuestLocal["Guest Local Storage (haq_guest_history_v1)"]
    UI --> API["Next.js Server API Layer (/api/*)"]

    API --> Extract["/api/gemini/extract\n(Gemini + extractor.ts Fallback)"]
    Extract --> Confirm["Confirmation & Smart Follow-Up"]
    Confirm --> MatchAPI["/api/schemes/match & /api/schemes/search"]

    MatchAPI --> Catalogue["Server Cache (catalogue.ts)\n2,035 Schemes (schemes-catalogue.json.gz)"]
    MatchAPI --> Matcher["Deterministic Filter & Ranking Engine\n(matcher.ts)"]
    Matcher --> Results["Ranked Scheme Results & Action Plans"]

    Results --> ChatAPI["/api/gemini/chat & /api/grok\n(RAG max 6 schemes + faqHelper.ts)"]
    Results --> PlanAPI["/api/gemini/plan & jsPDF Export"]
    Results --> AuthProvider["AuthProvider & Firebase Client SDK"]
    GuestLocal -. "Safe Import on Login" .-> AuthProvider
    AuthProvider --> FirebaseAuth["Firebase Authentication\n(Google + Email/Password)"]
    AuthProvider --> Firestore["Cloud Firestore\n(users/{uid}/*)"]
```

### Component Roles & Fallback Behavior
- **Frontend Client (`src/app/page.tsx`, `src/app/dashboard/page.tsx`, `src/components/*`):** Manages multi-step voice/text onboarding, confirmation chips, progressive scheme cards, interactive checklists, PDF export (`jsPDF`), and Firebase Auth/Dashboard views.
- **Context Extraction (`src/app/api/gemini/extract` & `src/lib/extractor.ts`):** Uses Gemini JSON mode (`gemini-3.5-flash-lite` primary with fallback model chain) to extract structured profile fields and simultaneous needs; falls back seamlessly to local multilingual pattern matching if API keys are missing or unreachable.
- **Scheme Retrieval & Matching (`src/lib/catalogue.ts`, `src/lib/matcher.ts`, `/api/schemes/match`):** Decompresses `schemes-catalogue.json.gz` once into server memory, runs deterministic exclusion checks and multi-need scoring in milliseconds, and automatically falls back on the client to the bundled 19 flagship schemes (`src/data/schemes.json`) if the match endpoint is offline.
- **Grounded AI Explanation (`src/app/api/gemini/chat`, `src/app/api/gemini/plan`, `src/app/api/grok`):** Accepts only retrieved schemes (capped at 6) plus user profile context; falls back from Grok → Gemini → deterministic `src/lib/faqHelper.ts`.
- **Ingestion Pipeline (`scripts/ingest-schemes.mjs`):** Normalizes Central flagships, Tamil Nadu flagships, `gov_myscheme_data.json`, `india_schemes_register.csv`, and drop-in files under `data-imports/custom/` into `src/data/schemes-catalogue.json.gz` (plus a gitignored local `schemes-catalogue.json`) and `src/data/catalogue-meta.json`.

---

## 6. Technology Stack

| Layer | Verified Technologies in Codebase |
|---|---|
| **Frontend** | Next.js `^14.2.18` (App Router), React `^18.3.1`, TypeScript `^5.6.3`, Tailwind CSS `^3.4.15`, `lucide-react`, `clsx`, `tailwind-merge` |
| **Backend & APIs** | Next.js Route Handlers (`/api/schemes/*`, `/api/gemini/*`, `/api/grok`, `/api/status`), Node.js `fs` in-memory catalogue cache |
| **AI & Matching** | Google Gemini REST API (`gemini-3.5-flash-lite` primary, fallback chain in `geminiClient.ts`), optional xAI Grok API (`grok-2-latest`), deterministic rule-based extractor (`extractor.ts`), eligibility matcher (`matcher.ts`), local FAQ engine (`faqHelper.ts`) |
| **Database & Auth** | Firebase Modular SDK (`firebase`) — Firebase Authentication (Google + Email/Password), Cloud Firestore, `localStorage` guest persistence |
| **Accessibility & Export** | Browser Web Speech API (`SpeechRecognition` & `speechSynthesis`), Web Audio API microphone waveform, Senior Citizen CSS scaling, Urdu RTL layout, client-side PDF generation (`jspdf`) |
| **DevOps & Tooling** | Docker multi-stage `Dockerfile` (`node:20-alpine`), `docker-compose.yml`, `tsx` test runner (`npm test`), PostCSS, ESLint (`npm run lint`) |

---

## 7. Installation and Local Setup

### Prerequisites
- **Node.js**: v18.17.0+ or v20+ (verified locally with Node v24.15.0)
- **npm**: v9+ or v10+
- **Git**

### Step 1: Clone and Install Dependencies

```bash
git clone https://github.com/Mithun616/haq-benefits-navigator.git
cd haq-benefits-navigator
npm install
```

### Step 2: Configure Environment Variables (Optional)

HAQ runs out-of-the-box for scheme discovery, voice input, matching, checklists, PDF export, and local guest history **without any API keys**. To enable cloud AI (Gemini / Grok) or Firebase user accounts, copy `.env.example` to `.env.local` in the project root:

```bash
# macOS / Linux
cp .env.example .env.local

# Windows (PowerShell)
Copy-Item .env.example .env.local
```

Edit `.env.local` with your own credentials (placeholders below):

```env
# Optional: Server-side AI integrations (falls back to local rule-based engine if omitted)
GEMINI_API_KEY=your_gemini_api_key_here
GROK_API_KEY=your_grok_api_key_here

# Optional: Firebase Web SDK configuration (required for Google/Email sign-in & Firestore dashboard)
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=your_measurement_id

# Optional server port
PORT=3000
```

> **Note on Integrations:**
> - **Offline / No-Key Mode:** Omitting `GEMINI_API_KEY` and `GROK_API_KEY` automatically activates HAQ's local pattern extractor (`extractor.ts`), deterministic matcher (`matcher.ts`), and local Q&A (`faqHelper.ts`). Omitting Firebase variables keeps all features functional in Guest Mode using browser `localStorage`.
> - **Firebase Setup:** In [Firebase Console](https://console.firebase.google.com/), create a Web App to obtain the `NEXT_PUBLIC_FIREBASE_*` values, enable **Email/Password** and **Google** providers under **Authentication → Sign-in method**, add `localhost` under **Authorized domains**, and publish [firestore.rules](firestore.rules) under **Firestore Database → Rules**.
> - **Gemini / Grok Setup:** `GEMINI_API_KEY` and `GROK_API_KEY` are read exclusively by server-side Next.js API routes (`process.env`) and are never exposed to the browser bundle.

### Step 3: Run Development or Production Server

```bash
# Start local development server (http://localhost:3000)
npm run dev

# Or run tests, rebuild production bundle, and start production server
npm test
npm run build
npm start
```

You can also refresh or rebuild the 2,035-scheme catalogue from `data-imports/` sources:

```bash
npm run ingest
```

---

## 8. Docker Deployment

HAQ includes a multi-stage `Dockerfile` (`node:20-alpine` with standalone Next.js output and unprivileged user `nextjs`) and `docker-compose.yml`:

```bash
# Build and launch container on http://localhost:3000
docker compose up --build

# Or run detached / inspect logs
docker compose up -d
docker compose logs -f
```

*Note:* The checked-in `docker-compose.yml` passes `GEMINI_API_KEY` and `GROK_API_KEY` environment variables at runtime. Because `NEXT_PUBLIC_FIREBASE_*` variables are inlined during `next build`, pass them as Docker build arguments or configure `.env.local` prior to building if Firebase Auth is needed inside a container.

---

## 9. Firebase Authentication & User Data

When `NEXT_PUBLIC_FIREBASE_*` variables are configured:

- **Supported Login Methods:** Google OAuth popup (`signInWithGoogle`), Email/Password registration (`registerWithEmailPassword`), Email/Password sign-in (`loginWithEmailPassword`), password reset email (`sendPasswordReset`), and sign-out (`logoutFirebaseUser`).
- **Firestore Schema:**
  - `users/{uid}`: `uid`, `displayName`, `email`, `photoURL`, `preferredLanguage`, `createdAt`, `lastLoginAt`, `updatedAt`.
  - `users/{uid}/recentSchemes/{schemeId}`: Deduplicated per `schemeId`; repeated views update `viewedAt` (`serverTimestamp()`) and increment `viewCount` (queried ordered descending, limit 50).
  - `users/{uid}/savedSchemes/{schemeId}`: Deduplicated bookmarks storing scheme ID and display snapshot so saved items remain accessible across devices.
  - `users/{uid}/applicationPlans/{planId}`: Each generated plan receives a unique `planId` (`{schemeId}_{timestamp}_{rand}`), preserving older plans while letting users update `applicationStatus` and interactive document checklists.
  - `users/{uid}/searchHistory/{searchId}`: Stores sanitized search summaries (`matchedSchemeIds`, `matchedSchemeNames`, `totalMatched`, `searchedAt`).
- **User Isolation & Privacy:** Both client payload scrubbing (`sanitizePublicSummaryText`) and [firestore.rules](firestore.rules) isolate reads/writes strictly to `request.auth.uid == uid` and reject Aadhaar, bank account, IFSC, PAN, or password keys.
- **Guest Access & Migration:** Guest users have full access to scheme matching, PDF exports, voice input, and local history (`haq_guest_history_v1`). Upon signing in, HAQ prompts the user to import local activity (`migrateGuestHistoryToFirestore`), adding only non-duplicate bookmarks/plans and newer recent views, and clearing local storage only after Firestore confirms writes.
- **Rule Deployment Reminder:** [firestore.rules](firestore.rules) is provided in the repository and must be published manually in the Firebase Console (`Firestore Database → Rules → Publish`).

---

## 10. AI & Eligibility Methodology

HAQ follows a transparent, deterministic-first matching pipeline:

1. **Voice / Text Capture:** Citizen describes their age, state, livelihood, housing, health, education, or family needs.
2. **Structured Extraction:** `api/gemini/extract` (or `extractProfileFromText`) extracts fields (`age`, `state`, `incomeLevel`, `gender`, `isRural`, `studentStatus`, `isFarmer`, `isStreetVendor`, `isWidow`, `disabilityStatus`, `casteCategory`, `supportType`, `secondarySupportTypes`).
3. **Missing-Detail Detection:** `getSmartFollowUpQuestion` asks one domain-appropriate clarification question (such as social category for students or landholding for farmers) without repeating already supplied fields.
4. **Criteria Filtering & Ranking (`searchAndMatchSchemes`):**
   - Excludes `Inactive or discontinued` schemes and `institution`-only entries.
   - Applies hard exclusions for mismatched state residency, gender, rural/urban rules, age bounds, declared social categories, and specialized occupational gates.
   - Scores domain alignment across simultaneous needs, natural-language query keywords, state priority, and source verification tier.
5. **Defensible Status Labels:** Rather than guaranteeing benefits, HAQ categorizes each result as:
   - `Likely compatible with available criteria`: Core demographic, domain, and location checks pass without known exclusions.
   - `Potential match`: Target category matches, with secondary conditions requiring local confirmation.
   - `More information needed`: Essential criteria (such as income or community certificate) remain unconfirmed.
   - `Not matched based on available information`: Excluded by known criteria.
6. **Grounded Explanations & Checklists:** AI Q&A and Action Plans explain only retrieved scheme attributes, highlight missing documents (`Have` vs `Need`), list known exclusions, and link directly to official portals.

---

## 11. Screenshots and Demonstrations

No static screenshot image files are currently committed in the repository, and no public production deployment URL is published yet.

If you are adding evaluation screenshots to this repository:
1. Create a `docs/screenshots/` directory at the repository root.
2. Place sanitized `.png` screenshots (avoiding any personal credentials or real sensitive data) such as:
   - `docs/screenshots/home-voice-hero.png` — Home voice/text entry with 12-language selector and Senior Citizen View toggle
   - `docs/screenshots/detail-confirmation.png` — Extracted profile review and smart follow-up question
   - `docs/screenshots/scheme-results.png` — Ranked Central and State scheme cards with verification badges and pagination
   - `docs/screenshots/action-plan-pdf.png` — Personalized document checklist, progress tracker, and roadmap modal
   - `docs/screenshots/user-dashboard.png` — Authenticated Dashboard showing Saved Schemes, Recently Viewed, and Application Plans
3. Reference them in this section using relative Markdown image links (`![Caption](docs/screenshots/filename.png)`).

---

## 12. Project Structure

```text
haq-benefits-navigator/
├── data-imports/
│   ├── tamil-nadu-flagships.json      # 8 verified Tamil Nadu flagship schemes
│   └── custom/README.md               # Drop-in JSON/CSV import format guide
├── public/
│   └── icon.svg                       # Application icon
├── scripts/
│   └── ingest-schemes.mjs             # Multi-source scheme ingestion & normalization pipeline
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── gemini/chat/route.ts   # RAG-grounded Gemini Q&A route
│   │   │   ├── gemini/extract/route.ts# Structured NLU extraction + fallback
│   │   │   ├── gemini/plan/route.ts   # AI action plan refinement + fallback
│   │   │   ├── grok/route.ts          # Optional xAI Grok route + Gemini/local fallback
│   │   │   ├── schemes/match/route.ts # Server-side 2,035-scheme matching & pagination
│   │   │   ├── schemes/search/route.ts# Catalogue search & scheme lookup by ID
│   │   │   └── status/route.ts        # AI provider configuration check endpoint
│   │   ├── dashboard/page.tsx         # Authenticated & Guest User Dashboard route
│   │   ├── globals.css                # Tailwind utilities, Senior View, RTL & print CSS
│   │   ├── layout.tsx                 # Root layout with Translation & Auth providers
│   │   └── page.tsx                   # Main 3-step Voice/Text Benefits Navigator
│   ├── components/
│   │   ├── ActionPlanModal.tsx        # Interactive checklist, progress tracker & PDF export
│   │   ├── AuthModal.tsx              # Google & Email/Password Login / Register / Reset modal
│   │   ├── AuthProvider.tsx           # Auth state, Firestore sync & guest migration context
│   │   ├── DetailConfirmation.tsx     # Editable profile confirmation + smart follow-up card
│   │   ├── FollowUpChat.tsx           # Voice/text follow-up assistant with scheme resolution
│   │   ├── Footer.tsx                 # Civic disclaimer & clear conversation footer
│   │   ├── GlobalAccountOverlays.tsx  # Auth modal, toast notifications & guest import prompt
│   │   ├── Header.tsx                 # Navigation, Senior View, Language selector & Profile menu
│   │   ├── HomeHero.tsx               # Voice-first hero surface, text fallback & demo scenarios
│   │   ├── LanguageSelector.tsx       # 12-language native-script selector
│   │   ├── SchemeCard.tsx             # Match/verification badges, exclusions & quick actions
│   │   ├── UserDashboard.tsx          # Profile, Saved, Recently Viewed, Plans & Activity views
│   │   └── VoiceMicButton.tsx         # Accessible waveform microphone button
│   ├── data/
│   │   ├── catalogue-meta.json        # Precomputed scheme counts & source attribution
│   │   ├── schemes-catalogue.json.gz  # Compressed 2,035-scheme server catalogue
│   │   └── schemes.json               # 19 curated Central flagship schemes (offline fallback)
│   └── lib/
│       ├── firebase/
│       │   ├── auth.ts                # Auth SDK wrappers & error mapping
│       │   ├── config.ts              # Singleton Firebase client configuration
│       │   └── firestore.ts           # Firestore repository & PII redaction helpers
│       ├── i18n/
│       │   ├── languages.ts           # Metadata for 12 supported Indian languages
│       │   ├── schemeTranslations.ts  # Localized flagship scheme & document dictionaries
│       │   ├── translations/          # Modular translation bundles (en, hi, ta, te, ml, kn, bn, mr, gu, pa, or, ur)
│       │   ├── types.ts               # Translation schema interfaces
│       │   └── useTranslation.tsx     # TranslationProvider + document lang/dir RTL sync
│       ├── catalogue.ts               # Server-side cached loader for schemes-catalogue.json.gz
│       ├── extractor.ts               # Pattern extractor, correction parser & smart follow-ups
│       ├── faqHelper.ts               # Deterministic offline scheme Q&A across 12 languages
│       ├── geminiClient.ts            # Resilient Gemini REST client with timeout & fallbacks
│       ├── guestStorage.ts            # Local guest persistence & Firestore migration logic
│       ├── matcher.ts                 # Criteria filter, ranking engine & action plan builder
│       ├── pdfGenerator.ts            # Client-side PDF & plain text plan generator (jsPDF)
│       ├── types.ts                   # Core domain, matcher, scheme & account TypeScript types
│       ├── useSeniorMode.ts           # Senior Citizen View persistent state hook
│       └── useSpeechRecognition.ts    # Web Speech API recognition + synthesis hook
├── tests/
│   ├── test-accounts-and-guest.ts     # Auth errors, privacy scrubbing & guest persistence tests
│   ├── test-dynamic-navigator.ts      # Extraction, corrections, chat resolution & plan tests
│   └── test-large-catalogue.ts        # 2,035-scheme search, Tamil Nadu, multi-need & pagination tests
├── .env.example                       # Sanitized environment template
├── .dockerignore
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── firestore.rules                    # Owner-only Firestore security rules
├── next.config.mjs
├── package.json
└── tailwind.config.ts
```

---

## 13. Testing and Verification

### Automated Test Suites (`npm test`)

Running `npm test` executes three TypeScript test suites via `tsx`:

| Suite | Scope Covered | Verified Result |
|---|---|---|
| [tests/test-dynamic-navigator.ts](tests/test-dynamic-navigator.ts) | Dynamic extraction (student, farmer, vendor, widow), non-redundant follow-ups, real-time corrections, multi-turn chat resolution, document checklist & roadmap | **7/7 tests passed** |
| [tests/test-large-catalogue.ts](tests/test-large-catalogue.ts) | 2,035-scheme loading, Central/State & Tamil Nadu matching, state isolation, multi-need matching, unseen categories (fisheries, MSME), duplicate-free pagination, inactive filtering, offline fallback | **9/9 tests passed** |
| [tests/test-accounts-and-guest.ts](tests/test-accounts-and-guest.ts) | Auth error mapping, Aadhaar/bank pattern redaction, recent view deduplication (`viewCount`), bookmark toggles, non-overwriting multi-plan creation, progress updates, guest storage lifecycle | **3/3 test groups passed** |

### Production Build & Browser QA Verified
- **Next.js Production Build (`npm run build`):** Verified exit code `0` across all 11 routes (`/`, `/dashboard`, `/_not-found`, and all 7 API route handlers).
- **Live Browser Verification (`http://localhost:3001`):** Verified Auth Modal tabs (`Sign In`, `Register`, `Reset`), live Firebase Auth error feedback on invalid credentials, guest bookmarking, eligibility expansion tracking, Action Plan progress updates, `/dashboard` persistence across browser reloads, and Urdu RTL (`dir="rtl"`) mirroring.

### Known Untested Areas
- **Firebase Emulator Security Rules Tests:** `firestore.rules` has not yet been tested against the local Firebase Emulator Suite (`firebase-tools` was not installed and local Java 1.8 does not meet the Java 11+ emulator prerequisite).
- **Live Google OAuth & Cross-Device Cloud Sync:** Interactive Google sign-in, live Email/Password user creation, password reset emails, and cross-browser Firestore synchronization require manual verification in a browser after enabling providers and publishing security rules in the Firebase Console.

---

## 14. Privacy, Limitations & Responsible AI

- **Minimal Data Collection:** HAQ does not ask for or store Aadhaar numbers, bank account numbers, IFSC codes, PAN numbers, or sensitive KYC files. `sanitizePublicSummaryText` scrubs Aadhaar-like 12-digit and account-like digit sequences before writing search summaries to Firestore, and `firestore.rules` blocks sensitive key names.
- **No Approval Guarantees:** Matching relies on available criteria and heuristic extraction; official eligibility depends on authentic government verification (such as SECC records, ration card status, UDID boards, and revenue land records).
- **Verification Freshness & Offline Caveats:** Only the 27 curated flagship entries are cross-checked directly against live ministry/department portals. The remaining 2,008 records come from an archived open myScheme snapshot (cross-referenced with the Nov 2026 public register). **Offline mode cannot automatically guarantee current government deadlines, benefit amounts, or portal changes** unless `npm run ingest` or custom imports update the local catalogue.
- **Internet Requirements:** Speech recognition (browser-dependent), Gemini/Grok cloud explanations, and Firebase Authentication/Firestore require active internet connectivity. Core scheme matching (over bundled flagships), checklists, PDF generation, and basic Q&A remain functional offline.

---

## 15. Future Roadmap

The following capabilities are planned for future iterations and are **not yet implemented**:

- Automated periodic verification checks against official `.gov.in` / API Setu endpoints (once partner credentials are granted).
- Full 12-language UI dictionary coverage for the User Dashboard, Auth Modal, and bulk-ingested state scheme summaries.
- Expanded verified state-level flagship registries beyond Central schemes and Tamil Nadu (e.g., Maharashtra, Uttar Pradesh, Bihar, Karnataka, West Bengal).
- Screen-reader (NVDA / TalkBack) and WCAG AAA contrast audit across all modals and tables.
- Interactive Firestore Emulator CI test suite in GitHub Actions.

---

## 16. Contribution, License & Contact

### Contributing
Contributions that improve accessibility, add verified Central or State/UT schemes, or expand native-language translations are welcome:
1. Fork [https://github.com/Mithun616/haq-benefits-navigator](https://github.com/Mithun616/haq-benefits-navigator).
2. To contribute scheme data without altering app logic, follow [data-imports/custom/README.md](data-imports/custom/README.md) and run `npm run ingest`.
3. Verify changes with `npm test` and `npm run build` before opening a Pull Request. Never commit `.env.local`, API keys, or credentials.

### License
No `LICENSE` file is currently present in this repository. All rights remain with the repository owner until an explicit open-source license file is added.

### Maintainer
- **GitHub:** [@Mithun616](https://github.com/Mithun616)
- **Repository:** [https://github.com/Mithun616/haq-benefits-navigator](https://github.com/Mithun616/haq-benefits-navigator)
