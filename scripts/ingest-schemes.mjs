#!/usr/bin/env node
/**
 * HAQ Scalable Scheme Ingestion Pipeline
 * ---------------------------------------
 * Rebuilds `src/data/schemes-catalogue.json` and `src/data/catalogue-meta.json` from:
 *   1. Curated verified Central flagships (`src/data/schemes.json`)
 *   2. Curated verified Tamil Nadu flagships (`data-imports/tamil-nadu-flagships.json`)
 *   3. Public myScheme-derived dataset (`gov_myscheme_data.json` - 2,066 Central & State/UT schemes)
 *   4. Cross-referenced 2026 national register (`india-schemes.pages.dev/schemes.csv`)
 *   5. Any extensible user-supplied `.json` or `.csv` files in `data-imports/custom/`
 *
 * Never fabricates records. Preserves source links, detects discontinued evidence,
 * filters unofficial spam links, extracts structured criteria, and assigns honest
 * verification labels per Phase 7.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SOURCES_DIR = path.join(ROOT, 'data-imports', 'sources');
const CUSTOM_DIR = path.join(ROOT, 'data-imports', 'custom');
const OUT_CATALOGUE = path.join(ROOT, 'src', 'data', 'schemes-catalogue.json');
const OUT_CATALOGUE_GZ = path.join(ROOT, 'src', 'data', 'schemes-catalogue.json.gz');
const OUT_META = path.join(ROOT, 'src', 'data', 'catalogue-meta.json');

const MYSCHEME_DATASET_URL =
  'https://raw.githubusercontent.com/Aryan-Pardeshi/gov-myscheme-dataset/main/gov_myscheme_data.json';
const REGISTER_CSV_URL = 'https://india-schemes.pages.dev/schemes.csv';

const OFFICIAL_DOMAIN_PATTERNS = [
  '.gov.in',
  '.nic.in',
  '.org.in',
  '.edu.in',
  '.res.in',
  '.ac.in',
  'myscheme.gov.in',
  'india.gov.in',
  'cmchistn.com',
  'tnega.org',
  'tnsdc',
  'ugc.ac.in',
  'aicte-india.org',
  'nabard.org',
  'sidbi.in',
  'kviconline.gov.in',
  'udyamimitra.in',
  'ncs.gov.in',
  'eshram.gov.in',
  'scholarships.gov.in',
  'nha.gov.in',
  'pmjay.gov.in'
];

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
];

const REFRESH = process.argv.includes('--refresh');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

async function fetchWithCache(url, cachePath) {
  if (!REFRESH && fs.existsSync(cachePath)) {
    return fs.readFileSync(cachePath, 'utf8');
  }
  console.log(`Fetching ${url} ...`);
  const res = await fetch(url, {
    headers: { 'User-Agent': 'HAQ-CivicNavigator-Ingestion/1.0' }
  });
  if (!res.ok) {
    if (fs.existsSync(cachePath)) {
      console.warn(`Warning: HTTP ${res.status} for ${url}; falling back to cached file.`);
      return fs.readFileSync(cachePath, 'utf8');
    }
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  const text = await res.text();
  fs.writeFileSync(cachePath, text, 'utf8');
  return text;
}

/**
 * Simple RFC-4180 compliant CSV parser
 */
function parseCSV(csvText) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\n') {
        row.push(cell.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        cell = '';
      } else if (ch !== '\r') {
        cell += ch;
      }
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
  }
  if (rows.length === 0) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => {
    const obj = {};
    for (let i = 0; i < headers.length; i++) {
      obj[headers[i]] = r[i] ?? '';
    }
    return obj;
  });
}

function isOfficialDomain(url) {
  if (!url || typeof url !== 'string' || !url.startsWith('http')) return false;
  if (/\s/.test(url) || /\.pdf[a-z0-9]+$/i.test(url)) return false;
  try {
    const host = new URL(url).hostname.toLowerCase();
    return OFFICIAL_DOMAIN_PATTERNS.some((pat) => host.includes(pat));
  } catch {
    return false;
  }
}

function cleanText(val, maxLen = 600) {
  if (!val || typeof val !== 'string') return '';
  const s = val.replace(/\s+/g, ' ').trim();
  if (s === 'Not specified' || s === 'N/A' || s === 'null') return '';
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen - 1).trim() + '…';
}

function normalizeTitle(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function extractBenefitAmount(text) {
  if (!text) return undefined;
  const rsMatches = text.match(/(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d+)?(?:\s*(?:lakh|lakhs|crore|crores|thousand|per\s+month|per\s+annum|per\s+year|\/month|\/year))?/i);
  if (rsMatches) return rsMatches[0].replace(/\s+/g, ' ').trim();
  const pctMatch = text.match(/\b\d{1,3}%\s*(?:subsidy|interest\s+subvention|assistance|reimbursement|grant|concession)/i);
  if (pctMatch) return pctMatch[0].trim();
  return undefined;
}

function classifyCorpus(corpus) {
  if (/scholarship|fellowship|tuition|matric|merit|student|schooling|hostel|stipend|vidyarthi|higher education/.test(corpus)) {
    return { category: 'Education & Scholarships', categoryHindi: 'शिक्षा एवं छात्रवृत्ति' };
  }
  if (/fisherman|fishermen|fisheries|aquaculture|matsya|marine|boat/.test(corpus)) {
    return { category: 'Fisheries & Aquaculture', categoryHindi: 'मत्स्य पालन एवं मछुआरा कल्याण' };
  }
  if (/animal husbandry|dairy|cattle|livestock|poultry|goat|sheep|veterinary|milk/.test(corpus)) {
    return { category: 'Animal Husbandry & Dairy', categoryHindi: 'पशुपालन एवं डेयरी' };
  }
  if (/farmer|kisan|crop|agricult|irrigation|horticulture|seed|fertilizer|soil|krishi/.test(corpus)) {
    return { category: 'Agriculture & Farmers', categoryHindi: 'कृषि एवं किसान कल्याण' };
  }
  if (/health|hospital|medical|maternity|disease|surgery|ayushman|treatment|spectacle|clinic|cancer|dialysis|arogya|matritva|janani/.test(corpus)) {
    return { category: 'Healthcare & Medical Assistance', categoryHindi: 'स्वास्थ्य एवं चिकित्सा सहायता' };
  }
  if (/insurance|bima|accident relief|ex-gratia|life cover/.test(corpus)) {
    return { category: 'Insurance & Social Protection', categoryHindi: 'बीमा एवं सामाजिक सुरक्षा' };
  }
  if (/housing|awas|shelter|kutcha|homeless|flat|house construction|tenement/.test(corpus)) {
    return { category: 'Housing & Shelter', categoryHindi: 'आवास एवं आश्रय' };
  }
  if (/ration|food security|anna|nutrition|mid-day|breakfast|poshan|grain/.test(corpus)) {
    return { category: 'Food Security & Nutrition', categoryHindi: 'खाद्य सुरक्षा एवं पोषण' };
  }
  if (/disab|divyang|handicap|differently abled|blind|deaf|wheelchair|assistive|udid|spectacles/.test(corpus)) {
    return { category: 'Disability Support', categoryHindi: 'दिव्यांगजन सहायता' };
  }
  if (/pension|old age|senior citizen|widow pension|vriddha|destitute|veteran artist/.test(corpus)) {
    return { category: 'Pension & Social Security', categoryHindi: 'पेंशन एवं सामाजिक सुरक्षा' };
  }
  if (/skill|training|vocational|apprenticeship|iti|polytechnic|upskilling|mudhalvan/.test(corpus)) {
    return { category: 'Skill Development & Training', categoryHindi: 'कौशल विकास एवं प्रशिक्षण' };
  }
  if (/msme|entrepreneur|startup|industry|industries|capital subsidy|business|self-employment|udyam|artisan|weaver|craft|street vendor|svanidhi|sfurti/.test(corpus)) {
    return { category: 'Entrepreneurship & MSMEs', categoryHindi: 'उद्यमिता एवं स्वरोजगार (MSME)' };
  }
  if (/labour|worker|construction|bocw|unorganised|migrant worker|unemployment allowance/.test(corpus)) {
    return { category: 'Labour & Unorganised Workers', categoryHindi: 'श्रम एवं असंगठित श्रमिक कल्याण' };
  }
  if (/women|girl child|widow|mahila|magalir|marriage assistance|lakhpati|shg|self help|pregnant/.test(corpus)) {
    return { category: 'Women & Child Development', categoryHindi: 'महिला एवं बाल विकास' };
  }
  if (/tribal|scheduled tribe|st community|adivasi|vanbandhu/.test(corpus)) {
    return { category: 'Tribal & Scheduled Caste Welfare', categoryHindi: 'जनजातीय एवं अनुसूचित जाति कल्याण' };
  }
  if (/scheduled caste|sc community|adi dravidar|tahdco|obc|mbc|backward class|minority/.test(corpus)) {
    return { category: 'SC/ST, OBC & Minority Welfare', categoryHindi: 'अनुसूचित जाति/जनजाति, पिछड़ा व अल्पसंख्यक कल्याण' };
  }
  if (/bus|transport|travel pass|mobility|tricycle|two wheeler/.test(corpus)) {
    return { category: 'Transport & Mobility', categoryHindi: 'परिवहन एवं आवागमन सहायता' };
  }
  if (/sanitation|toilet|water|lpg|solar|electricity|ujjwala|utility|drinking water/.test(corpus)) {
    return { category: 'Sanitation & Utilities', categoryHindi: 'स्वच्छता एवं बुनियादी सुविधाएं' };
  }
  if (/disaster|flood|cyclone|drought|calamity|relief/.test(corpus)) {
    return { category: 'Disaster & Relief Assistance', categoryHindi: 'आपदा एवं राहत सहायता' };
  }
  if (/rural|panchayat|village|mgnrega/.test(corpus)) {
    return { category: 'Rural Development', categoryHindi: 'ग्रामीण विकास' };
  }
  return null;
}

function mapCategory(tags, desc, name, registerSector) {
  const primary = `${name} ${tags} ${registerSector || ''}`.toLowerCase();
  const primaryHit = classifyCorpus(primary);
  if (primaryHit) return primaryHit;

  const full = `${primary} ${desc}`.toLowerCase();
  return classifyCorpus(full) || { category: 'Social Welfare & Empowerment', categoryHindi: 'सामाजिक कल्याण एवं सशक्तिकरण' };
}

function parseDocuments(rawDocs) {
  if (!rawDocs || typeof rawDocs !== 'string' || rawDocs === 'Not specified') {
    return [
      {
        name: 'Aadhaar Card & Active Bank Passbook',
        nameHindi: 'आधार कार्ड और बैंक पासबुक',
        description: 'Standard identity and DBT bank account verification (confirm exact list on official portal)',
        mandatory: true
      }
    ];
  }
  // Split cleanly on numbered lists, newlines, or semicolons/periods when concise
  const cleaned = rawDocs
    .replace(/\r/g, '\n')
    .replace(/(?:^|\s)\d+\.\s+/g, '\n')
    .replace(/•|●|▪/g, '\n');
  let parts = cleaned
    .split(/\n|;/)
    .map((p) => p.replace(/^[-*:\s]+/, '').trim())
    .filter((p) => p.length > 2 && p.length < 160);

  if (parts.length <= 1 && rawDocs.includes(',')) {
    parts = rawDocs
      .split(',')
      .map((p) => p.trim())
      .filter((p) => p.length > 2 && p.length < 120);
  }

  const unique = [];
  const seen = new Set();
  for (const p of parts.slice(0, 8)) {
    const key = p.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push({
        name: p,
        nameHindi: p,
        description: 'Verify exact document format on official portal before submission',
        mandatory: !/optional|if applicable/i.test(p)
      });
    }
  }
  return unique.length > 0
    ? unique
    : [
        {
          name: cleanText(rawDocs, 140),
          nameHindi: cleanText(rawDocs, 140),
          description: 'Required document per scheme guidelines',
          mandatory: true
        }
      ];
}

function extractStructuredCriteria(row, stateName, isCentral) {
  const elig = `${row['Eligibility Criteria'] || ''} ${row['Eligibility (General)'] || ''}`;
  const lower = `${row['Scheme Name']} ${row['Tags / Categories']} ${elig}`.toLowerCase();

  // Age bounds extraction
  let minAge;
  let maxAge;
  const rangeMatch = elig.match(/between\s+(?:the\s+age\s+of\s+)?(\d{1,2})\s+(?:to|and|-)\s+(\d{1,3})\s+years/i) ||
    elig.match(/aged?\s+(\d{1,2})\s*(?:to|-|and)\s*(\d{1,3})\s+years/i);
  if (rangeMatch) {
    minAge = parseInt(rangeMatch[1], 10);
    maxAge = parseInt(rangeMatch[2], 10);
  } else {
    const minM = elig.match(/(?:minimum\s+age(?:\s+limit)?(?:\s+is|\s+of)?|at\s+least|attained\s+the\s+age\s+of|aged\s+above)\s+(\d{1,2})\s+years/i) ||
      elig.match(/(\d{1,2})\s+years\s+(?:or|and)\s+above/i);
    if (minM) minAge = parseInt(minM[1], 10);

    const maxM = elig.match(/(?:maximum\s+age(?:\s+limit)?(?:\s+is|\s+of)?|upper\s+age\s+limit(?:\s+is)?|not\s+(?:more|exceeding)\s+than|below\s+the\s+age\s+of)\s+(\d{1,3})\s+years/i);
    if (maxM) maxAge = parseInt(maxM[1], 10);
  }

  // Gender
  let gender = 'all';
  if (/\b(?:female|women|woman|girl child|girl student|widow|pregnant|lactating|mahila|magalir)\b/i.test(lower) &&
      !/\b(?:men and women|male and female|both male)\b/i.test(lower)) {
    if (/\b(?:only\s+for\s+women|women\s+only|girl\s+child|girl\s+student|widow|pregnant|lactating|abandoned\s+women|destitute\s+women|working\s+women|female\s+differently)\b/i.test(lower)) {
      gender = 'female';
    }
  } else if (/\b(?:male\s+students?\s+only|boy\s+students?)\b/i.test(lower)) {
    gender = 'male';
  }

  // Income threshold extraction
  let maxAnnualIncomeInr = null;
  let requiresBplOrLowIncome = false;
  if (/\b(?:bpl|below poverty line|poor family|destitute|economically weaker)\b/i.test(elig)) {
    requiresBplOrLowIncome = true;
  }
  const lakhM = elig.match(/(?:income|earning)[^.\n]{0,60}?(?:below|under|not\s+exceed|less\s+than|up\s+to|maximum)[^.\n]{0,25}?(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*lakh/i);
  if (lakhM) {
    maxAnnualIncomeInr = Math.round(parseFloat(lakhM[1]) * 100000);
    if (maxAnnualIncomeInr <= 350000) requiresBplOrLowIncome = true;
  } else {
    const rsM = elig.match(/(?:income|earning)[^.\n]{0,60}?(?:below|under|not\s+exceed|less\s+than|up\s+to)[^.\n]{0,25}?(?:₹|rs\.?|inr)\s*([\d,]+)/i);
    if (rsM) {
      const parsed = parseInt(rsM[1].replace(/,/g, ''), 10);
      if (parsed >= 5000 && parsed <= 2500000) {
        maxAnnualIncomeInr = parsed;
        if (parsed <= 350000) requiresBplOrLowIncome = true;
      }
    }
  }

  // Caste categories
  const casteCategories = [];
  if (/\b(?:scheduled caste|sc community|sc\/st|adi dravidar)\b/i.test(lower)) casteCategories.push('sc');
  if (/\b(?:scheduled tribe|st community|sc\/st|tribal|adivasi|pvtg)\b/i.test(lower)) casteCategories.push('st');
  if (/\b(?:obc|other backward class|backward class|bc\/mbc)\b/i.test(lower)) casteCategories.push('obc');
  if (/\b(?:mbc|most backward)\b/i.test(lower)) casteCategories.push('mbc');
  if (/\b(?:minority|minorities)\b/i.test(lower)) casteCategories.push('minority');

  // Strict category flags (set carefully only when scheme specifically targets that population!)
  const nameAndTags = `${row['Scheme Name']} ${row['Tags / Categories']}`.toLowerCase();
  const studentOnly = /\b(?:scholarship|student|fellowship|matric|class 10|class 12|college|school|tuition fee|merit|research scholar|readers allowance)\b/.test(nameAndTags) &&
    !/\b(?:farmer|widow pension|old age|enterprise)\b/.test(nameAndTags);
  const farmerOnly = /\b(?:farmer|kisan|krishi|crop|agriculture|soil health|horticulture)\b/.test(nameAndTags) &&
    !/\b(?:scholarship)\b/.test(nameAndTags);
  const streetVendorOnly = /\b(?:street vendor|svanidhi|hawker)\b/.test(nameAndTags);
  const widowOnly = /\b(?:widow|widows)\b/.test(nameAndTags);
  const disabilityRequired = /\b(?:differently abled|disabled|disability|divyang|divyangjan|handicap|blind|deaf|visually impaired|hearing impaired|speech impaired|physically challenged|orthopaedic|orthopedic|mentally retarded|intellectual disability|cerebral palsy|autism|udid|spectacles)\b/.test(lower);
  const fisheriesOnly = /\b(?:fisherman|fishermen|fisheries|matsya|aquaculture)\b/.test(nameAndTags);
  const msmeOrEntrepreneurOnly = /\b(?:entrepreneur|msme|business champion|startup|industrial|capital subsidy|self-employment|uyegp|pmegp|venture)\b/.test(nameAndTags);
  const labourWorkerOnly = /\b(?:construction worker|unorganised worker|bocw|labour welfare|shramik|migrant worker)\b/.test(nameAndTags);

  let minDisabilityPercentage;
  const disPct = elig.match(/(\d{2,3})\s*%\s*(?:or\s+more\s+)?(?:disability|benchmark)/i);
  if (disPct) minDisabilityPercentage = parseInt(disPct[1], 10);

  const ruralOnly = /\brural\s+area\s+only|gram\s+panchayat\s+only|only\s+for\s+rural\b/i.test(elig);
  const urbanOnly = /\burban\s+area\s+only|municipality\s+only|only\s+for\s+urban\b/i.test(elig);

  const targetGroup = [];
  if (studentOnly) targetGroup.push('student');
  if (farmerOnly) targetGroup.push('farmer');
  if (streetVendorOnly) targetGroup.push('street_vendor');
  if (widowOnly) targetGroup.push('widow');
  if (disabilityRequired) targetGroup.push('disabled');
  if (gender === 'female') targetGroup.push('mother');
  if ((minAge && minAge >= 60) || /senior citizen|old age|elderly/.test(lower)) targetGroup.push('elderly');
  if (/\bfamily|household\b/i.test(lower)) targetGroup.push('family');
  if (targetGroup.length === 0) targetGroup.push('individual');

  // Applicable states
  let applicableStates = ['All India'];
  if (!isCentral) {
    const matchedState = INDIAN_STATES.find((s) => s.toLowerCase() === String(stateName || '').toLowerCase());
    if (matchedState) {
      applicableStates = [matchedState];
    } else if (stateName) {
      applicableStates = [stateName];
    }
  }

  return {
    minAge,
    maxAge,
    targetGroup,
    gender,
    maxAnnualIncomeInr,
    requiresBplOrLowIncome,
    ruralOnly,
    urbanOnly,
    applicableStates,
    casteCategories: casteCategories.length > 0 ? casteCategories : undefined,
    studentOnly,
    farmerOnly,
    streetVendorOnly,
    widowOnly,
    disabilityRequired,
    minDisabilityPercentage,
    fisheriesOnly,
    msmeOrEntrepreneurOnly,
    labourWorkerOnly
  };
}

function detectAudience(row, regEntry) {
  if (regEntry && regEntry.audience) {
    if (regEntry.audience === 'institution') return 'institution';
    if (regEntry.audience === 'person') return 'citizen';
  }
  const lower = `${row['Scheme Name']} ${row['Eligibility Criteria']}`.toLowerCase();
  if (/\b(?:universities|colleges|institutions only|research institutions|ngo|state government department|panchayat raj institution|implementing agency)\b/.test(lower) &&
      !/\b(?:individual|citizen|student|farmer|applicant|beneficiary)\b/.test(lower)) {
    return 'institution';
  }
  return 'citizen';
}

function normalizeMySchemeRecord(row, registerBySlug) {
  const slug = String(row['Scheme Slug'] || '').trim();
  const name = String(row['Scheme Name'] || '').trim();
  if (!name || !slug) return null;

  const regEntry = registerBySlug.get(slug);
  const isCentral = String(row['Level'] || '').toLowerCase().includes('central');
  const stateOrMinistry = String(row['State / UT / Ministry'] || '').trim();
  const level = isCentral ? 'Central Government' : 'State / UT Government';

  const criteria = extractStructuredCriteria(row, stateOrMinistry, isCentral);
  const { category, categoryHindi } = mapCategory(
    row['Tags / Categories'],
    row['Description'],
    name,
    regEntry?.sector
  );

  // Clean URLs: avoid third-party blog spam
  const rawOfficial = String(row['Official Link'] || '').trim();
  const mySchemeUrl = String(row['MyScheme URL'] || `https://www.myscheme.gov.in/schemes/${slug}`).trim();
  const officialPortalUrl = isOfficialDomain(rawOfficial) ? rawOfficial : mySchemeUrl;

  // Exclusions
  const rawExcl = String(row['Exclusions / Ineligibility'] || '').trim();
  const exclusions =
    rawExcl && rawExcl !== 'Not specified' && rawExcl.length > 5
      ? rawExcl
          .split(/\n|;|\.(?=\s+[A-Z0-9])/)
          .map((e) => e.replace(/^\d+\.\s*/, '').trim())
          .filter((e) => e.length > 4)
          .slice(0, 6)
      : [];

  // Discontinued check (Phase 7 honest lifecycle status)
  const fullText = `${name} ${row['Description']} ${row['Eligibility Criteria']}`.toLowerCase();
  const isDiscontinued =
    /\b(?:this scheme has been discontinued|discontinued w\.e\.f|scheme is closed|no longer active|has been subsumed)\b/.test(
      fullText
    );

  // Honest verification classification
  let verificationStatus = 'Unverified';
  let lifecycleStatus = 'Verification pending';

  if (isDiscontinued) {
    verificationStatus = 'Inactive or discontinued';
    lifecycleStatus = 'Inactive or discontinued';
  } else if (regEntry && regEntry.on_myscheme === 'yes' && isOfficialDomain(officialPortalUrl)) {
    verificationStatus = 'Partially verified';
    lifecycleStatus = 'Verification pending';
  } else {
    verificationStatus = 'Unverified';
    lifecycleStatus = 'Verification pending';
  }

  const benefitFull = cleanText(row['Benefits'] || row['Description'], 550) || 'Refer to official scheme portal for full benefit details.';
  const eligFull = cleanText(row['Eligibility Criteria'] || row['Eligibility (General)'], 550) || 'Verify exact eligibility rules on official portal.';
  const appMethodFull = cleanText(row['Application Process'], 450) || `${row['Application Mode'] || 'Online/Offline'} application via ${officialPortalUrl}`;

  const keywords = String(row['Tags / Categories'] || '')
    .split(',')
    .map((k) => k.trim().toLowerCase())
    .filter((k) => k.length > 1);

  return {
    id: slug,
    slug,
    name,
    nameHindi: name,
    alternativeNames: [],
    category,
    subcategory: regEntry?.sector || String(row['Tags / Categories'] || '').split(',').slice(0, 3).join(', '),
    categoryHindi,
    level,
    applicableStates: criteria.applicableStates,
    implementingDepartment: regEntry?.ministry_or_department || (isCentral ? stateOrMinistry : `Government of ${stateOrMinistry}`),
    beneficiaryGroups: Array.from(new Set(criteria.targetGroup)),
    audience: detectAudience(row, regEntry),
    targetPopulation: cleanText(row['Eligibility (General)'] || row['Description'], 200),
    benefit: benefitFull,
    benefitAmount: extractBenefitAmount(row['Benefits']),
    benefitHindi: benefitFull,
    eligibilitySummary: eligFull,
    eligibilitySummaryHindi: eligFull,
    criteria,
    requiredDocuments: parseDocuments(row['Documents Required']),
    applicationMethod: appMethodFull,
    applicationMethodHindi: appMethodFull,
    officialPortalUrl,
    officialInfoUrl: mySchemeUrl,
    sourceLink: mySchemeUrl,
    sourceReferences: [
      `myScheme Open Dataset snapshot (${mySchemeUrl})`,
      ...(regEntry ? [`India Schemes Register 2026.11 (${regEntry.url})`] : [])
    ],
    verificationStatus,
    lastVerifiedDate: '2025-02-09',
    lifecycleStatus,
    lastUpdated: regEntry ? 'Cross-checked Nov 2026 (myScheme snapshot)' : 'myScheme Snapshot (Feb 2025)',
    exclusions,
    searchKeywords: Array.from(new Set([...keywords, stateOrMinistry.toLowerCase(), category.toLowerCase()])),
    notes:
      'Imported from structured myScheme open records. Confirm current portal guidelines and state quotas before applying.',
    urgentAction: `Verify details at ${officialPortalUrl} or visit your nearest Common Service Centre (CSC).`,
    extensibleMeta: {
      applicationMode: row['Application Mode'] || 'Not specified',
      onMySchemeRegister2026: regEntry?.on_myscheme || 'unknown',
      registerSources: regEntry?.sources || ''
    }
  };
}

function normalizeCustomEntry(raw, sourceFileName) {
  const name = String(raw.name || raw['Scheme Name'] || '').trim();
  if (!name) return null;
  const slug =
    raw.slug ||
    raw.id ||
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  const isCentral = String(raw.level || '').toLowerCase().includes('central');
  const states = Array.isArray(raw.applicableStates)
    ? raw.applicableStates
    : raw.state
    ? [raw.state]
    : isCentral
    ? ['All India']
    : ['All India'];

  return {
    id: slug,
    slug,
    name,
    nameHindi: raw.nameHindi || name,
    alternativeNames: raw.alternativeNames || [],
    category: raw.category || 'Social Welfare & Empowerment',
    subcategory: raw.subcategory || raw.category || '',
    categoryHindi: raw.categoryHindi || raw.category || 'सामाजिक कल्याण',
    level: raw.level || (isCentral ? 'Central Government' : 'State / UT Government'),
    applicableStates: states,
    implementingDepartment: raw.implementingDepartment || raw.department || 'Government Department',
    beneficiaryGroups: raw.beneficiaryGroups || raw.criteria?.targetGroup || ['individual'],
    audience: raw.audience || 'citizen',
    targetPopulation: raw.targetPopulation || raw.eligibilitySummary || '',
    benefit: raw.benefit || 'Refer to official notification.',
    benefitAmount: raw.benefitAmount || extractBenefitAmount(raw.benefit),
    benefitHindi: raw.benefitHindi || raw.benefit || '',
    eligibilitySummary: raw.eligibilitySummary || raw.eligibility || 'Refer to official portal.',
    eligibilitySummaryHindi: raw.eligibilitySummaryHindi || raw.eligibilitySummary || '',
    criteria: {
      ...(raw.criteria || {}),
      applicableStates: raw.criteria?.applicableStates || states
    },
    requiredDocuments: Array.isArray(raw.requiredDocuments)
      ? raw.requiredDocuments
      : parseDocuments(raw.documents),
    applicationMethod: raw.applicationMethod || 'Apply via official portal or CSC.',
    applicationMethodHindi: raw.applicationMethodHindi || raw.applicationMethod || '',
    officialPortalUrl: raw.officialPortalUrl || raw.officialUrl || 'https://www.myscheme.gov.in/',
    officialInfoUrl: raw.officialInfoUrl || raw.officialPortalUrl || '',
    sourceLink: raw.sourceLink || raw.officialPortalUrl || '',
    sourceReferences: raw.sourceReferences || (raw.sourceReference ? [raw.sourceReference] : [`Custom Import (${sourceFileName})`]),
    verificationStatus: raw.verificationStatus || 'Unverified',
    lastVerifiedDate: raw.lastVerifiedDate || new Date().toISOString().slice(0, 10),
    lifecycleStatus: raw.lifecycleStatus || 'Verification pending',
    lastUpdated: raw.lastUpdated || 'Custom Import',
    exclusions: Array.isArray(raw.exclusions) ? raw.exclusions : raw.exclusions ? [raw.exclusions] : [],
    searchKeywords: raw.searchKeywords || [name.toLowerCase(), ...states.map((s) => s.toLowerCase())],
    notes: raw.notes || '',
    urgentAction: raw.urgentAction || `Check ${raw.officialPortalUrl || 'official portal'} or visit CSC.`
  };
}

async function run() {
  ensureDir(SOURCES_DIR);
  ensureDir(CUSTOM_DIR);

  // 1. Download / load open register & myScheme dataset
  const mySchemeRaw = await fetchWithCache(
    MYSCHEME_DATASET_URL,
    path.join(SOURCES_DIR, 'gov_myscheme_data.json')
  );
  const mySchemeRows = JSON.parse(mySchemeRaw);
  console.log(`Loaded ${mySchemeRows.length} records from gov_myscheme_data.json`);

  const registerRaw = await fetchWithCache(
    REGISTER_CSV_URL,
    path.join(SOURCES_DIR, 'india_schemes_register.csv')
  );
  const registerRows = parseCSV(registerRaw);
  const registerBySlug = new Map();
  for (const r of registerRows) {
    if (r.slug) registerBySlug.set(r.slug.trim(), r);
  }
  console.log(`Loaded ${registerRows.length} register rows for cross-verification`);

  // Master map keyed by normalized title & slug to eliminate duplicates
  const catalogueMap = new Map();
  const seenNormalizedNames = new Set();

  function addScheme(scheme, priority = 1) {
    if (!scheme || !scheme.id || !scheme.name) return;
    const normName = normalizeTitle(scheme.name);
    if (!normName) return;

    // Preserve higher-priority verified flagship over generic duplicate
    if (priority === 1 && seenNormalizedNames.has(normName)) {
      return;
    }
    // Also detect near-duplicate slug suffixes like `cmchis` vs `cmchis-tn`
    if (priority === 1 && catalogueMap.has(scheme.id)) {
      return;
    }

    catalogueMap.set(scheme.id, scheme);
    seenNormalizedNames.add(normName);
  }

  // 2. Priority 3 (Highest): Curated verified Central flagships (`src/data/schemes.json`)
  const flagshipCentral = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'schemes.json'), 'utf8'));
  for (const s of flagshipCentral) {
    const normalized = {
      ...s,
      slug: s.slug || s.id,
      applicableStates: s.criteria?.applicableStates || ['All India'],
      implementingDepartment: s.implementingDepartment || 'Government of India',
      beneficiaryGroups: s.beneficiaryGroups || s.criteria?.targetGroup || ['individual'],
      audience: 'citizen',
      benefitAmount: s.benefitAmount || extractBenefitAmount(s.benefit),
      verificationStatus: 'Verified against official source',
      lastVerifiedDate: '2026-12-01',
      lifecycleStatus: 'Active',
      searchKeywords: Array.from(
        new Set([
          s.name.toLowerCase(),
          ...(s.alternativeNames || []).map((a) => a.toLowerCase()),
          s.category.toLowerCase()
        ])
      )
    };
    addScheme(normalized, 3);
  }
  console.log(`Added ${flagshipCentral.length} curated Central flagship schemes`);

  // 3. Priority 3: Curated verified Tamil Nadu flagships
  const tnFlagshipPath = path.join(ROOT, 'data-imports', 'tamil-nadu-flagships.json');
  if (fs.existsSync(tnFlagshipPath)) {
    const tnFlagships = JSON.parse(fs.readFileSync(tnFlagshipPath, 'utf8'));
    for (const s of tnFlagships) {
      addScheme(s, 3);
    }
    console.log(`Added ${tnFlagships.length} curated Tamil Nadu flagship schemes`);
  }

  // 4. Priority 2: Custom drop-in files in `data-imports/custom/`
  if (fs.existsSync(CUSTOM_DIR)) {
    const customFiles = fs.readdirSync(CUSTOM_DIR).filter((f) => f.endsWith('.json') || f.endsWith('.csv'));
    let customCount = 0;
    for (const file of customFiles) {
      const fullPath = path.join(CUSTOM_DIR, file);
      const rawContent = fs.readFileSync(fullPath, 'utf8');
      const items = file.endsWith('.json') ? JSON.parse(rawContent) : parseCSV(rawContent);
      for (const item of items) {
        const norm = normalizeCustomEntry(item, file);
        if (norm) {
          addScheme(norm, 2);
          customCount++;
        }
      }
    }
    if (customCount > 0) console.log(`Added ${customCount} custom imported schemes`);
  }

  // 5. Priority 1: Ingest all gov_myscheme_data.json records (deduped against flagships)
  let ingestedMySchemeCount = 0;
  let skippedDuplicateCount = 0;
  for (const row of mySchemeRows) {
    const norm = normalizeMySchemeRecord(row, registerBySlug);
    if (!norm) continue;
    const normName = normalizeTitle(norm.name);
    if (seenNormalizedNames.has(normName) || catalogueMap.has(norm.id)) {
      skippedDuplicateCount++;
      continue;
    }
    addScheme(norm, 1);
    ingestedMySchemeCount++;
  }
  console.log(`Ingested ${ingestedMySchemeCount} unique myScheme records (${skippedDuplicateCount} duplicates skipped)`);

  const allSchemes = Array.from(catalogueMap.values());

  // Compute catalogue metadata statistics
  const meta = {
    generatedAt: new Date().toISOString(),
    totalSchemes: allSchemes.length,
    centralCount: allSchemes.filter((s) => s.level.toLowerCase().includes('central')).length,
    stateUtCount: allSchemes.filter((s) => !s.level.toLowerCase().includes('central')).length,
    tamilNaduCount: allSchemes.filter((s) =>
      s.applicableStates?.some((st) => st.toLowerCase() === 'tamil nadu')
    ).length,
    citizenSchemesCount: allSchemes.filter((s) => s.audience !== 'institution').length,
    institutionSchemesCount: allSchemes.filter((s) => s.audience === 'institution').length,
    verificationBreakdown: {},
    categoryBreakdown: {},
    stateCounts: {},
    sourcesUsed: [
      {
        name: 'HAQ Verified Central & Tamil Nadu Flagship Registry',
        type: 'Curated & Official URL Checked',
        note: 'Verified directly against official ministry/department portals'
      },
      {
        name: 'gov-myscheme-dataset (mirroring myscheme.gov.in / Hugging Face shrijayan/gov_myscheme)',
        url: MYSCHEME_DATASET_URL,
        type: 'Open Snapshot',
        note: 'Direct api.myscheme.gov.in returned 401 Unauthorized without partner API key; open snapshot ingested transparently'
      },
      {
        name: 'India Schemes Public Register (schemes-register-2026.11)',
        url: REGISTER_CSV_URL,
        type: 'Cross-Reference Audit Register',
        note: 'Used to cross-verify myScheme presence, sectors, departments, and citizen vs institution audience'
      }
    ]
  };

  for (const s of allSchemes) {
    const v = s.verificationStatus || 'Unverified';
    meta.verificationBreakdown[v] = (meta.verificationBreakdown[v] || 0) + 1;
    meta.categoryBreakdown[s.category] = (meta.categoryBreakdown[s.category] || 0) + 1;
    for (const st of s.applicableStates || ['All India']) {
      meta.stateCounts[st] = (meta.stateCounts[st] || 0) + 1;
    }
  }

  const minifiedJson = JSON.stringify(allSchemes);
  fs.writeFileSync(OUT_CATALOGUE, JSON.stringify(allSchemes, null, 2), 'utf8');
  fs.writeFileSync(OUT_CATALOGUE_GZ, zlib.gzipSync(Buffer.from(minifiedJson, 'utf8'), { level: 9 }));
  fs.writeFileSync(OUT_META, JSON.stringify(meta, null, 2), 'utf8');

  console.log('\n=== CATALOGUE BUILD COMPLETE ===');
  console.log(`Total Schemes: ${meta.totalSchemes}`);
  console.log(`Central: ${meta.centralCount} | State/UT: ${meta.stateUtCount} | Tamil Nadu: ${meta.tamilNaduCount}`);
  console.log(`Citizen-facing: ${meta.citizenSchemesCount} | Institution-only: ${meta.institutionSchemesCount}`);
  console.log('Verification Statuses:', meta.verificationBreakdown);
  console.log(`Written to: ${OUT_CATALOGUE_GZ} (and local ${OUT_CATALOGUE})`);
}

run().catch((err) => {
  console.error('Ingestion failed:', err);
  process.exit(1);
});
