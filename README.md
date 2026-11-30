# HAQ — Complete Voice-First Government Benefits Navigator for India

> **"Your benefits. Your voice. Your rights."**

**HAQ** is a voice-first government welfare benefits navigator designed for Indian citizens. It empowers **elderly citizens, low-income families, rural and semi-urban residents, first-generation smartphone users, and individuals with limited digital literacy** to discover public welfare schemes, understand eligibility in plain language, organize required documents, and receive step-by-step application roadmaps through natural multilingual conversations.

---

## 📑 Table of Contents

- [Architectural Overview](#-architectural-overview)
- [Docker & Container Setup (Recommended Evaluation Method)](#-docker--container-setup-recommended-for-evaluation)
  - [Prerequisites](#prerequisites)
  - [Quick Start in 3 Commands](#quick-start-in-3-commands)
  - [Container Management Commands](#container-management-commands)
  - [How Docker Runs HAQ (Container Architecture)](#how-docker-runs-haq-container-architecture)
- [Alternative: Running Locally with Node.js & npm](#-alternative-running-locally-with-nodejs--npm)
- [Configuration & Environment Variables](#-configuration--environment-variables)
  - [Zero-Config Offline Fallback](#zero-config-resilient-offline-fallback)
  - [Enabling Optional Cloud AI (Gemini & Grok)](#enabling-optional-cloud-ai-gemini--grok)
- [The Complete 7-Step User Journey](#-the-complete-7-step-user-journey)
- [Senior Citizen View](#-senior-citizen-view)
- [Conversational Voice Engine (Web Speech API)](#-conversational-voice-engine-web-speech-api)
- [Curated Welfare Schemes Dataset](#-curated-welfare-schemes-dataset)
- [Troubleshooting & FAQ](#-troubleshooting--faq)
- [Mandatory Civic Disclaimer](#-mandatory-civic-disclaimer)

---

## 🏛️ Architectural Overview

HAQ is engineered as a unified, full-stack Next.js application:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       HAQ APPLICATION (Next.js 14)                         │
├────────────────────────────────────────┬────────────────────────────────────┤
│  Frontend Client (Browser)             │  Backend Server (Node.js API)     │
│  ─────────────────────────             │  ────────────────────────────     │
│  • React 18 & Next.js App Router       │  • Route Handlers (/api/*)         │
│  • Web Speech API (Voice Input & TTS)  │  • Status Check (/api/status)      │
│  • Web Audio API (Realtime Waveform)   │  • Secure Gemini Route Handler     │
│  • Senior Citizen View (CSS + Storage) │  • Secure Grok Route Handler       │
│  • Client-Side PDF Generation (jsPDF)  │  • Local NLP Extractor (Fallback)  │
│  • Browser Print View (@media print)   │  • Rule-Based Matcher (Fallback)   │
│  • Tailwind CSS Civic Design System    │  • Curated Schemes (schemes.json)  │
└────────────────────────────────────────┴────────────────────────────────────┘
```

- **Frontend**: Clean Indian civic-tech visual design (predominantly white surface, deep navy typography, soft slate secondary surfaces, restrained teal/emerald accents).
- **Backend API Routes**: Server-side proxy endpoints (`/api/gemini/extract`, `/api/gemini/chat`, `/api/gemini/plan`, `/api/grok`, `/api/status`) protect external credentials and automatically fall back to local rule-based algorithms if keys are omitted.
- **Portability**: Packaged into a minimal, self-contained standalone container image using Alpine Linux and Docker Compose.

---

## 🐳 Docker & Container Setup (Recommended for Evaluation)

Using Docker Compose is the easiest and most reliable way to evaluate HAQ. It packages the Next.js frontend, backend API routes, static data, and Node.js runtime into an isolated, production-grade container.

### Prerequisites

Ensure you have the following installed on your machine:
- **Docker Desktop** (for Windows / macOS) or **Docker Engine 20.10+** (for Linux)
- **Docker Compose v2+** (included with modern Docker Desktop and `docker compose`)

Verify your installation:
```bash
docker --version
docker compose version
```

### Quick Start in 3 Commands

1. **Clone the repository and enter the directory**:
   ```bash
   git clone https://github.com/Mithun616/haq-benefits-navigator.git
   cd haq-benefits-navigator
   ```

2. **(Optional) Configure environment variables**:
   HAQ works 100% out-of-the-box without API keys. If you wish to test with live Gemini or Grok models:
   ```bash
   # On macOS / Linux:
   cp .env.example .env

   # On Windows (PowerShell):
   Copy-Item .env.example .env
   ```
   Edit `.env` and add your keys (see [Configuration](#-configuration--environment-variables)).

3. **Build and launch the container**:
   ```bash
   docker compose up --build
   ```

4. **Access the application**:
   Open **[http://localhost:3000](http://localhost:3000)** in your browser (preferably Google Chrome or Edge for the standard Web Speech API).

---

### Container Management Commands

| Action | Command | Description |
|---|---|---|
| **Start in background (detached)** | `docker compose up -d` | Runs the container in the background, freeing your terminal |
| **View live logs** | `docker compose logs -f` | Streams real-time server and request logs |
| **Stop container** | `docker compose down` | Gracefully stops and removes container instances |
| **Rebuild from scratch** | `docker compose build --no-cache` | Rebuilds the image without cached layers |
| **Check container health** | `docker compose ps` | Displays container status and healthcheck result |

---

### How Docker Runs HAQ (Container Architecture)

The included `Dockerfile` implements a secure, **multi-stage build**:

1. **Stage 1 (`base`)**: Starts from `node:20-alpine` (minimal, secure Linux image) and installs `libc6-compat`.
2. **Stage 2 (`deps`)**: Copies `package.json` and `package-lock.json` and runs `npm ci` for deterministic, clean dependency installation.
3. **Stage 3 (`builder`)**: Compiles the TypeScript source code and Tailwind CSS, executing `next build` with Next.js `output: 'standalone'`. This automatically traces all required dependencies and builds an optimized, minimal `server.js` output.
4. **Stage 4 (`runner`)**: 
   - Creates an unprivileged system user (`nextjs:nodejs`, UID/GID 1001) for strict container security.
   - Copies only the standalone build output, static chunks (`.next/static`), and public assets (`public/`).
   - Runs an automatic `HEALTHCHECK` using Node's native HTTP fetch against `/api/status`.
   - Exposes port `3000` on `0.0.0.0` and executes `node server.js`.

---

## 💻 Alternative: Running Locally with Node.js & npm

If you prefer running directly on your host machine without Docker:

### Prerequisites
- **Node.js**: v18.17.0+ or v20.x
- **npm**: v9.x or v10.x

### Steps:
```bash
# 1. Enter the repository
cd haq-benefits-navigator

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** (or `http://localhost:3001` if port 3000 is occupied).

For a production-mode local build:
```bash
npm run build
npm start
```

---

## 🔑 Configuration & Environment Variables

HAQ provides a `.env.example` file with documented configuration settings:

```env
# =====================================================================
# HAQ — Environment Configuration
# =====================================================================
# HAQ is designed to run 100% offline out-of-the-box without any API keys.
# If these variables are omitted or empty, HAQ automatically activates its
# built-in local rule-based engine for speech extraction, scheme matching,
# action plan generation, and grounded Q&A.
#
# (Optional) Provide API keys to enable cloud LLM features:
GEMINI_API_KEY=your_gemini_api_key_here
GROK_API_KEY=your_grok_api_key_here

# Container port configuration (default: 3000)
PORT=3000
```

### Zero-Config Resilient Offline Fallback

Unlike apps that crash when API keys are absent:
- **No API Keys Required for Full Demo**: If `GEMINI_API_KEY` and `GROK_API_KEY` are not set, HAQ automatically uses:
  - `src/lib/extractor.ts`: Local multilingual pattern extractor (handles English, Hindi, and Hinglish).
  - `src/lib/matcher.ts`: Deterministic eligibility matching engine.
  - `src/lib/faqHelper.ts`: Scheme-grounded FAQ knowledge responder.
- **No Intrusive Error Banners**: The main interface remains clean, calm, and trustworthy.
- **Client Security**: API keys are accessed exclusively inside server-side Route Handlers (`src/app/api/*`) via `process.env`. They are never passed to or exposed in the client-side JavaScript bundle.

---

## 🌟 The Complete 7-Step User Journey

HAQ demonstrates a complete, uninterrupted end-to-end journey:

```text
[ 1. Voice or Text Input ]
   • Prominent microphone with dynamic audio waveform scaling
   • Language toggle: English, Hindi, Hinglish
   • One-click sample situations (e.g., 68-year-old widow in UP)
        ↓
[ 2. Detail Extraction ]
   • NLP parses: Age, State, Income Tier, Family Situation, Disability, Benefits, Documents
   • Real-time speech transcript box with inline text editing and re-recording
        ↓
[ 3. Transparent Confirmation ]
   • Clean editable cards for extracted profile fields
   • Single targeted follow-up question if critical details are missing
        ↓
[ 4. Deterministic Scheme Matching ]
   • Evaluates profile against 8 curated Indian welfare schemes
   • Strictly displays the top 2–3 most relevant schemes
   • Displays match reasons ("Why you match") and verification points ("Things to confirm")
        ↓
[ 5. Scheme Result Cards ]
   • Benefit summaries in plain language, required documents, official links
   • Bookmark / save scheme for later review
   • One-click action plan generator
        ↓
[ 6. Personalized Action Plan ]
   • Interactive document checklist with toggle checkboxes
   • Step-by-step roadmap with realistic timelines
   • Nearest physical office (Gram Panchayat / Block Office / CSC) and official portal link
   • Download official PDF (jsPDF) or launch print view (window.print())
        ↓
[ 7. Grounded Follow-Up Q&A ]
   • Ask questions by voice or text
   • Grounded strictly in the selected scheme dataset
   • Text-to-speech audio narration
```

---

## 👴 Senior Citizen View

Designed specifically for elderly citizens and first-generation smartphone users:
- **Toggle Button**: Always available on the home hero card and sticky header.
- **Large Typography**: Scales text from `1.25rem` up to `2.5rem`.
- **Large Touch Targets**: 56px+ button heights with high-contrast borders and generous spacing.
- **160px Giant Microphone Button**: Tactile, easy-to-tap interface with prominent status text.
- **Persistent State**: Saved in browser `localStorage` (`haq_senior_view`) so preference persists across reloads.

---

## 🎙️ Conversational Voice Engine (Web Speech API)

HAQ connects directly to the browser's standard Web Speech Recognition API:

- **Supported Languages**:
  - `en-IN` (Indian English)
  - `hi-IN` (Devanagari Hindi)
  - Hinglish (Mixed conversational syntax)
- **Visual State Machine**:
  - `idle`: Ready to speak.
  - `listening`: Dynamic concentric ripple animation scaled to real microphone volume via Web Audio API.
  - `processing`: Interpreting speech into text.
  - `transcript_ready`: Completed capture with edit and re-record options.
  - `confirming`: Reviewing extracted profile details.
  - `responding`: Speaking guidance aloud.
  - `denied`: Helpful prompt explaining how to enable microphone permissions.
  - `unsupported`: Graceful fallback notice guiding user to text input.

---

## 🏛️ Curated Welfare Schemes Dataset

HAQ includes 8 verified Indian welfare schemes in `src/data/schemes.json`:

1. **IGNOAPS** (Indira Gandhi National Old Age Pension Scheme) — Monthly pension for citizens aged 60+ living below poverty line.
2. **Ayushman Bharat (PM-JAY)** — ₹5,00,000 cashless health cover per family per year for secondary/tertiary care.
3. **PMAY-G** (Pradhan Mantri Awas Yojana - Gramin) — Housing grant of ₹1,20,000–₹1,30,000 for constructing a permanent home.
4. **IGNDPS** (Indira Gandhi National Disability Pension Scheme) — Monthly pension for adults with 40%+ benchmark disability.
5. **IGNWPS** (Indira Gandhi National Widow Pension Scheme) — Monthly financial support for destitute widows aged 40–79.
6. **PMGKAY** (Pradhan Mantri Garib Kalyan Anna Yojana / NFSA) — Free 5kg monthly foodgrains per beneficiary.
7. **MGNREGS** (Mahatma Gandhi National Rural Employment Guarantee) — Guaranteed 100 days of wage employment in rural areas.
8. **Post-Matric Scholarship Scheme** — Tuition and maintenance allowance for SC, ST, and OBC students.

---

## 🔧 Troubleshooting & FAQ

### 1. Port 3000 is already in use
If another application is using port 3000, you can map the container to any available host port (e.g., 3005) in `docker-compose.yml`:
```yaml
ports:
  - "3005:3000"
```
Then visit `http://localhost:3005`.

### 2. Microphone does not record in browser
- **Browser Compatibility**: The Web Speech API is supported natively in **Google Chrome**, **Microsoft Edge**, **Brave**, and **Safari**.
- **Localhost Permission**: Browsers allow microphone access on `localhost` without requiring HTTPS. Ensure you click **"Allow"** when the browser asks for microphone permission.
- **Text Alternative**: If using a browser without microphone support, click the **"Type your situation"** button on the home screen.

### 3. Checking Container Health & Logs
To verify that the Next.js container is healthy and responding to requests:
```bash
docker compose ps
docker compose logs -f haq-app
```
You can also verify the status API endpoint in your browser: `http://localhost:3000/api/status`.

### 4. Clearing Docker cache for a clean rebuild
```bash
docker compose down --volumes --remove-orphans
docker compose build --no-cache
docker compose up
```

---

## ⚠️ Mandatory Civic Disclaimer

Displayed prominently on every scheme card, action plan, and downloadable PDF:

> **“This is guidance only. Final eligibility and approval are decided by the official government department.”**
