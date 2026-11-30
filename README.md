# HAQ — Complete Voice-First Government Benefits Navigator for India

> **"Your benefits. Your voice. Your rights."**

**HAQ** is a voice-first government welfare benefits navigator tailored for Indian citizens. It empowers **elderly citizens, low-income families, rural and semi-urban residents, first-generation smartphone users, and individuals with limited digital literacy** to discover public welfare schemes, understand eligibility in simple language, collect necessary documents, and receive personalized application guidance through natural multilingual conversations.

---

## 🎨 Visual Identity & Design System

HAQ features an **accessible, modern, trustworthy Indian civic-tech visual system**:
- **Predominantly White Surface**: Clean, calm, approachable white backgrounds with soft grey secondary surfaces (`#F8FAFC`, `#F1F5F9`) and subtle borders (`#E2E8F0`).
- **Refined Typography**: Deep navy (`#0F294A`) and dark charcoal (`#1E293B`) headers and body text for readability.
- **Civic Accents**: Restrained teal (`#0D9488`), emerald (`#059669`), and sapphire blue accents for status indicators, confidence badges, and primary actions.
- **Card-Based Progressive Disclosure**: Rounded cards (`rounded-3xl`), soft elevation shadows (`shadow-card`), generous touch targets (48px–56px+), and accessible spacing.
- **Responsive Layout**: Wide two-column desktop hero featuring the voice interaction alongside an illustrative guidance panel, stacking into a clean mobile layout.

---

## 🚀 Quick Setup & Local Execution

The application runs locally without requiring live government database credentials or paid subscriptions:

```bash
# 1. Navigate to the repository
cd haq-benefits-navigator

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser (preferably Google Chrome or Edge for the standard Web Speech API).

---

## 🔑 Environment Variables & AI Architecture

Configure optional server-side AI keys in `.env` (copy from `.env.example`):

```bash
cp .env.example .env
```

```env
# Optional server-side API keys:
GEMINI_API_KEY=your_gemini_api_key
GROK_API_KEY=your_grok_api_key
```

### Server-Side Security & Resilient Fallback:
- **Never Hardcoded or Exposed**: Keys are kept strictly on the server (`/api/gemini/*` and `/api/grok`) and are never exposed to the client bundle.
- **100% Functional Fallback**: If keys are omitted or unavailable, HAQ operates with its local rule-based extractor (`src/lib/extractor.ts`), deterministic eligibility matcher (`src/lib/matcher.ts`), and grounded civic FAQ engine (`src/lib/faqHelper.ts`).
- **No Clutter Banners**: There is no permanent technical error banner displayed on the main interface. If external AI services are not configured, the app operates in local knowledge mode.
- **AI Attribution Badge**: When responses are synthesized by Gemini or Grok, they are labeled:
  > *“AI-generated guidance (Gemini / Grok)”*

---

## 👴 Senior Citizen View

A prominent **Senior Citizen View** toggle is available on the home screen and remains accessible on every screen via the sticky header.

When enabled:
- **Enlarged Typography**: Scales base font size to `1.25rem`–`2.5rem`.
- **Taller Touch Targets**: Buttons, inputs, and dropdowns expand to 56px+ heights.
- **Enlarged Microphone Button**: Expands from 112px to 160px with bold status indicators.
- **Simplified Content**: Reduces on-screen clutter to focus on key actions.
- **Persistent State**: Persisted in `localStorage` (`haq_senior_view`) so settings remain active across visits.

---

## 🎙️ Conversational Voice Workflow (7 Primary States)

The interactive microphone supports 7 distinct states:
1. **Idle**: Tactile primary button ready for speech input.
2. **Recording / Listening**: Dynamic waveform animation responsive to real-time audio volume levels.
3. **Processing**: Animated feedback while speech is interpreted.
4. **Transcript Ready**: Transcript preview with options to edit text or re-record.
5. **Confirmation Required**: Displays extracted details before matching schemes.
6. **Responding**: Audio feedback when browser speech synthesis reads guidance aloud.
7. **Error / Retry**: Graceful error handling with permission instructions and manual text input fallback.

### Supported Languages:
- **English (`en-IN`)**: Indian English accent and phrasing.
- **Hindi (`hi-IN`)**: Natural Devanagari Hindi speech recognition.
- **Hinglish**: Conversational mixed Hindi-English speech (e.g. *"Mere papa 68 saal ke hain, hum Uttar Pradesh mein rehte hain..."*).

---

## 🌟 The Complete User Journey

```text
[ 1. Home Screen ]
  • Two-column desktop hero with prominent microphone button
  • Speaker button to read instructions aloud
  • Language selector (English, Hindi, Hinglish) and Senior Citizen View toggle
  • Text-input alternative for typing without a microphone
  • One-click sample queries for instant testing
        ↓
[ 2. Natural Information Gathering ]
  • Captures age, state, income, beneficiary type, disability, existing benefits, and documents available
  • Real-time speech transcript with inline editing and re-recording
        ↓
[ 3. Transparent Detail Confirmation ]
  • Displays extracted fields in clean cards with manual edit controls
  • Asks one essential follow-up question if critical details are missing
  • User confirms details before scheme matching begins
        ↓
[ 4. Deterministic Scheme Matching ]
  • Evaluates confirmed profile against 8 curated welfare schemes
  • Displays top 2–3 relevant schemes
  • Shows match status: "Likely eligible", "May be eligible", or "More information needed"
  • Transparent match reasons ("Age matches 60+", "Location matches Uttar Pradesh", "No prior pension")
  • Never claims guaranteed eligibility
        ↓
[ 5. Scheme Results & Quick Actions ]
  • Scheme cards with benefit summaries, required documents, application routes, and official links
  • Save scheme bookmarking feature
  • Quick actions: "Show documents", "Explain eligibility", "Download plan", "Ask HAQ about this scheme"
        ↓
[ 6. Personalised Action Plan ]
  • Interactive document checklist (mark documents as collected)
  • Step-by-step application roadmap with realistic timelines
  • Online portal and local offline centers (CSC / Gram Panchayat / Block Development Office)
  • Highlighted immediate next action
  • Download official PDF (jsPDF) or launch the browser Print View (window.print())
        ↓
[ 7. Follow-Up AI & Voice Assistance ]
  • Ask follow-up questions by voice or text
  • Dual AI: Gemini for detailed roadmap guidance, Grok for simplified terms
  • Contextual answers for "What documents do I need?", "Where should I apply?", "Can I apply offline?", and "What is the next step?"
  • Text-to-Speech (TTS) narration aloud via browser speechSynthesis
```

---

## 🏛️ Curated Welfare Schemes Database (`src/data/schemes.json`)

Includes 8 real Indian public welfare schemes:
1. **Indira Gandhi National Old Age Pension Scheme (IGNOAPS)** — Monthly pension for 60+ BPL citizens
2. **Ayushman Bharat - PM-JAY** — ₹5,00,000 cashless health insurance cover per family per year
3. **Pradhan Mantri Awas Yojana - Gramin (PMAY-G)** — Housing grant (₹1,20,000–₹1,30,000) for pucca house construction
4. **Indira Gandhi National Disability Pension Scheme (IGNDPS)** — Monthly pension for citizens with 40%+ benchmark disability
5. **Indira Gandhi National Widow Pension Scheme (IGNWPS)** — Monthly pension support for destitute widows aged 40–79
6. **Pradhan Mantri Garib Kalyan Anna Yojana (PMGKAY / NFSA)** — Free monthly rations (wheat/rice) for ration card holders
7. **Mahatma Gandhi National Rural Employment Guarantee Scheme (MGNREGS)** — Legal guarantee of 100 days of unskilled wage work
8. **Post-Matric Scholarship Scheme** — Tuition and maintenance assistance for low-income students

---

## ⚠️ Mandatory Civic Disclaimer

Displayed on every scheme result card, action plan modal, and downloadable document:

> **“This is guidance only. Final eligibility and approval are decided by the official government department.”**
