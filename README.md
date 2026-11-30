# HAQ - Voice-First Welfare Benefits Navigator for India

> **"Find the government support you may be eligible for."**

**HAQ** (हक़ / Rights & Entitlements) is a voice-first government benefits navigator tailored for Indian citizens. It is specifically designed to help **elderly citizens, low-income families, rural and semi-urban residents, first-generation smartphone users, and individuals with limited digital literacy** discover public welfare schemes they may qualify for.

---

## 🌟 The Complete End-to-End User Journey

HAQ demonstrates one complete, frictionless civic journey:

```text
[ Voice Input ]
       ↓
[ Transcript & Multilingual Detail Extraction ] (Age, Location, Income, Beneficiary, Disability, Benefits)
       ↓
[ Transparent User Confirmation ] (One-tap corrections & single essential follow-up question)
       ↓
[ Rule-Based Scheme Matching ] (Transparent scoring: Likely eligible, May be eligible, More info needed)
       ↓
[ Scheme Results Cards ] (Category badges, match reasons, missing details, official links)
       ↓
[ Personalised Document Checklist & Action Plan ] (Step-by-step roadmap, required certificates, CSC routes)
       ↓
[ Downloadable Official PDF & Text Summary ] (Client-side jsPDF docket with official civic disclaimer)
       ↓
[ Follow-Up Conversational Q&A ] (Offline answers for "Where to apply", "What documents", "Apply offline")
```

---

## 🚀 Quick Local Setup (No Secret API Keys Required)

HAQ runs entirely locally and client-side without any third-party paid AI or cloud keys:

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser (preferably Google Chrome or Edge for the standard Web Speech API).

---

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript 5 (Strict Mode)
- **Styling**: Tailwind CSS with custom Indian Civic Tech palette (Trust Navy `#0F2F64`, Emerald Success `#15803D`, Amber Alert `#D97706`)
- **Icons**: Lucide React
- **Voice Recognition**: Browser Web Speech API (`window.SpeechRecognition || window.webkitSpeechRecognition`)
- **Speech Synthesis (TTS)**: Native browser `window.speechSynthesis` for spoken guidance
- **PDF Generation**: `jspdf` for client-side printable action plans and document checklists
- **Dataset**: Curated local dataset in `src/data/schemes.json`

---

## 🌐 Multilingual Voice Support

HAQ supports speech in three language modes:
1. **English (Indian English `en-IN`)**:
   > *"My father is 68 years old. We live in Uttar Pradesh. His income is low and he does not receive a pension."*
2. **Hinglish (Code-switched Hindi + English)**:
   > *"Mere papa 68 saal ke hain, hum Uttar Pradesh mein rehte hain, income kam hai, aur unhe pension nahi mil raha."*
3. **Hindi (हिन्दी `hi-IN`)**:
   > *"मेरे पिताजी की उम्र 68 वर्ष है। हम उत्तर प्रदेश में रहते हैं। उनकी आय बहुत कम है और उन्हें कोई पेंशन नहीं मिलती है।"*

Users can toggle languages anytime via the top bar or use the built-in text-input fallback if microphone permissions are denied or unavailable.

---

## 📂 Curated Schemes Dataset (`src/data/schemes.json`)

HAQ includes 8 realistic Indian welfare schemes across essential citizen categories:

1. **Indira Gandhi National Old Age Pension Scheme (IGNOAPS)** - Old-age pension for 60+ BPL citizens
2. **Ayushman Bharat - PM-JAY** - Cashless health cover up to ₹5,00,000 per family per year
3. **Pradhan Mantri Awas Yojana - Gramin (PMAY-G)** - Financial assistance for pucca house construction
4. **Indira Gandhi National Disability Pension Scheme (IGNDPS)** - Disability pension for 40%+ benchmark disability
5. **Indira Gandhi National Widow Pension Scheme (IGNWPS)** - Pension support for widows aged 40–79
6. **Pradhan Mantri Garib Kalyan Anna Yojana (PMGKAY / NFSA)** - Free monthly rations (5kg/person or 35kg/family)
7. **Mahatma Gandhi National Rural Employment Guarantee Act (MGNREGA)** - 100 days guaranteed rural employment
8. **Post-Matric Scholarship Scheme** - Higher education tuition and maintenance assistance

---

## 🔒 Privacy & Civic Trust

- **No Data Retention**: All profile details remain ephemeral in the local browser state. Nothing is sent to third-party tracking servers or stored permanently.
- **Clear & Reset**: Users can clear their conversation and start over anytime with one click.
- **Transparent Matching**: Every scheme result explicitly shows **why it matched** and what conditions apply. It **never claims guaranteed eligibility**.

---

## ⚠️ Civic Guidance Disclaimer

> **IMPORTANT**: This application is guidance only. Final eligibility, documentation verification, and application approval are decided exclusively by the respective official government department and designated competent authorities. HAQ does not charge any fees, issue official cards, or claim access to confidential state databases.
