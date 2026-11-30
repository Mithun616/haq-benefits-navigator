# HAQ — Voice-First Government Benefits Navigator for India

> **"Find the government support you may be eligible for."**

**HAQ** is an accessible, voice-first welfare scheme navigator created for Indian citizens — particularly **elderly citizens, low-income families, rural and semi-urban residents, first-generation smartphone users, and individuals with limited digital literacy**.

The interface uses an **extremely minimal, high-contrast black-and-white design** with an accessible **Senior Citizen View** toggle, and operates with standard browser Web Speech APIs alongside optional **Google Gemini** and **xAI Grok** server-side integrations with a 100% resilient local rule-based fallback.

---

## 🚀 Quick Setup & Local Execution

The application runs locally without requiring live government database credentials or paid subscriptions:

```bash
# 1. Install dependencies
npm install

# 2. Run local development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser (preferably Google Chrome or Edge for the standard Web Speech API).

---

## 🔑 Environment Variables & AI Fallback Architecture

Copy `.env.example` to `.env` to configure AI assistants:

```bash
cp .env.example .env
```

```env
# Optional AI API keys:
GEMINI_API_KEY=your_gemini_api_key
GROK_API_KEY=your_grok_api_key
```

### Resilient Fallback (Works without API Keys):
- **Never Hardcoded**: Keys are read strictly on the server (`/api/gemini/*` and `/api/grok`) and never exposed to the client.
- **Graceful Fallback**: If either key is missing or invalid, the app functions completely using its built-in rule-based multilingual extractor (`src/lib/extractor.ts`), deterministic eligibility matcher (`src/lib/matcher.ts`), and action plan roadmap generator.
- **Non-Blocking Notice**: When an API key is not configured, a subtle header notice states:
  > *“AI assistance is limited because an API key is not configured.”*
- **AI Guidance Label**: When responses are synthesized by Gemini or Grok, they are labeled:
  > *“AI-generated guidance (Gemini / Grok)”*

---

## 👴 Senior Citizen View

A dedicated **Senior Citizen View** toggle is available on the home screen and remains accessible from every screen via the top navigation bar.

When enabled:
- **Enlarged Typography**: Base font sizes increase significantly for readability.
- **Taller Touch Targets**: Buttons, inputs, and interactive chips expand to 56px+ heights.
- **High-Contrast Styling**: Pure black text on white backgrounds with bold black borders.
- **Simplified Labels**: Clutter and unnecessary text are hidden.
- **Super-Sized Mic Button**: Expands from 112px to 160px with bold status indicators.
- **Persistent State**: The user's preference is saved in `localStorage` across page visits.

---

## 🌟 The Complete Voice-to-Action-Plan Flow

```text
[ 1. Voice Input ]
  • High-contrast microphone button with listening, processing, failed, and denied states
  • Web Speech API (window.SpeechRecognition || window.webkitSpeechRecognition)
  • Multilingual: English (en-IN), Hindi (hi-IN), and conversational Hinglish
  • Preset test scenarios for one-click evaluation without microphone hardware
  • Text-input fallback
        ↓
[ 2. Detail Extraction ]
  • Secure server route (/api/gemini/extract) parses natural speech into structured fields:
    Age, State/Location, Income Level, Beneficiary Type, Disability, Existing Benefits, Support Needed
  • Transparent fallback to local rule-based extractor
        ↓
[ 3. Detail Confirmation ]
  • Full speech transcript displayed
  • Extracted fields in clear labeled cards
  • Single essential follow-up question if critical details are missing (e.g. age, state, pension status)
  • "Confirm details", "Edit details", and "Speak again" controls
        ↓
[ 4. Rule-Based Scheme Matching ]
  • Transparent criteria scoring against 8 curated welfare schemes
  • Top 2–3 most relevant schemes shown
  • Clear match reasons ("Age matches 60+", "Location matches Uttar Pradesh", "No prior pension")
  • Match statuses: "Likely eligible", "May be eligible", "More information needed"
  • Never claims guaranteed eligibility
        ↓
[ 5. Scheme Result Cards ]
  • Scheme name, category badge, benefit summary, eligibility criteria, required documents
  • Quick actions: "Show documents", "Explain eligibility", "Download plan", "Ask question"
        ↓
[ 6. Personalised Action Plan & Downloadable Summary ]
  • Immediate next action highlighted
  • Interactive document checklist with checkboxes
  • Step-by-step roadmap with realistic timelines
  • Application routes (Online portal and nearest Common Service Centre / Gram Panchayat)
  • Download official high-contrast PDF (via jsPDF) and Download/Copy Text docket
  • Prominent civic disclaimer
        ↓
[ 7. AI Voice & Text Follow-Up Assistant ]
  • Ask follow-up questions by voice or text
  • Switch between Gemini (Primary AI) and Grok (Secondary AI for simplified explanations)
  • Text-to-Speech (TTS) narration aloud via browser speechSynthesis
```

---

## 🏛️ Curated Welfare Schemes Database (`src/data/schemes.json`)

Includes 8 real Indian public welfare schemes:
1. **Indira Gandhi National Old Age Pension Scheme (IGNOAPS)** — Old-age pension for 60+ BPL citizens
2. **Ayushman Bharat - PM-JAY** — ₹5,00,000 cashless health insurance per family per year
3. **Pradhan Mantri Awas Yojana - Gramin (PMAY-G)** — Housing assistance for pucca house construction
4. **Indira Gandhi National Disability Pension Scheme (IGNDPS)** — Monthly pension for 40%+ disability
5. **Indira Gandhi National Widow Pension Scheme (IGNWPS)** — Pension for widows aged 40–79
6. **Pradhan Mantri Garib Kalyan Anna Yojana (PMGKAY / NFSA)** — Free monthly rations (wheat/rice)
7. **Mahatma Gandhi National Rural Employment Guarantee Act (MGNREGS)** — 100 days guaranteed wage employment
8. **Post-Matric Scholarship Scheme** — Higher education fee reimbursement for low-income students

---

## 🔒 Privacy & Civic Ethics

- **No Permanent Storage**: Personal voice recordings and extracted details remain in the browser session.
- **Minimum Context**: API calls only send the minimal text necessary to answer the question.
- **No Direct Portal Submission**: HAQ does not submit forms or claim authority on behalf of government agencies.

---

## ⚠️ Mandatory Civic Disclaimer

> **“This is guidance only. Final eligibility and approval are decided by the official government department.”**
