# HAQ Custom Scheme Import Format

You can add or update Central, State, or Union Territory welfare schemes without editing any frontend components or matching logic.

## Option A: Drop-in JSON Array (`*.json`)
Place any `.json` file inside `data-imports/custom/` containing an array of scheme objects (partial or full `Scheme` shape — missing fields are normalized automatically by the ingestion script):

```json
[
  {
    "id": "state-custom-scheme-slug",
    "name": "Example State Farmers Assistance Scheme",
    "level": "State / UT Government",
    "applicableStates": ["Tamil Nadu"],
    "implementingDepartment": "Department of Agriculture",
    "category": "Agriculture & Farmers",
    "benefit": "Financial assistance of ₹5,000 per season.",
    "benefitAmount": "₹5,000/season",
    "eligibilitySummary": "Small farmers holding up to 5 acres in Tamil Nadu.",
    "officialPortalUrl": "https://www.tn.gov.in/",
    "sourceReferences": ["Official State Portal Notification"],
    "verificationStatus": "Verified against official source",
    "lastVerifiedDate": "2026-12-01",
    "lifecycleStatus": "Active"
  }
]
```

## Option B: Drop-in CSV (`*.csv`)
Place any UTF-8 `.csv` file inside `data-imports/custom/` with columns:
`name,slug,level,state,department,category,benefit,eligibility,exclusions,documents,applicationMethod,officialUrl,sourceReference,verificationStatus`

## Running Ingestion
```bash
npm run ingest
```
This rebuilds `src/data/schemes-catalogue.json.gz` (tracked), `src/data/schemes-catalogue.json` (local untracked copy), and `src/data/catalogue-meta.json` automatically.
