import { NextRequest, NextResponse } from 'next/server';
import { callGemini } from '../../../../lib/geminiClient';
import { extractProfileFromText, detectAndApplyCorrection } from '../../../../lib/extractor';
import { UserProfile, SupportedLanguage } from '../../../../lib/types';

export async function POST(req: NextRequest) {
  try {
    const { transcript, language, previousProfile } = await req.json();

    if (!transcript || typeof transcript !== 'string') {
      return NextResponse.json({ error: 'Transcript is required' }, { status: 400 });
    }

    const lang: SupportedLanguage = language || 'en';

    // 1. Try Gemini extraction with grounding and multi-category awareness
    const systemInstruction = `You are the NLU detail extraction and conversational context engine for HAQ, an Indian government welfare benefits navigator.
Your job is to analyze the user's speech transcript and extract structured profile attributes without inventing or assuming facts.
Also check if the user is making a correction to a previously stated detail (e.g., "Actually my father is 72, not 68" or "Change my state to Bihar").

Return a valid JSON object strictly matching this schema:
{
  "age": number | null,
  "state": string | null (e.g. "Tamil Nadu", "Uttar Pradesh", "Bihar", "Rajasthan", "Maharashtra", "West Bengal", "Delhi"),
  "district": string | null,
  "incomeLevel": "bpl" | "low" | "moderate" | "high" | "none" | null,
  "familySituation": "father" | "mother" | "widow" | "elderly" | "student" | "farmer" | "family" | "individual" | "street_vendor" | "artisan" | "disabled" | null,
  "disabilityStatus": boolean | null,
  "disabilityPercentage": number | null,
  "occupation": string | null,
  "employmentStatus": "employed" | "unemployed" | "self_employed" | "student" | "retired" | "homemaker" | null,
  "studentStatus": boolean | null,
  "educationLevel": string | null (e.g. "10th", "12th", "Engineering", "College", "ITI"),
  "isFarmer": boolean | null,
  "isStreetVendor": boolean | null,
  "isWidow": boolean | null,
  "rationCardType": "antyodaya_aay" | "bpl" | "apl" | "none" | null,
  "housingType": "kutcha" | "pucca" | "homeless" | "rented" | null,
  "landHolding": string | null (e.g. "small farmer 2 acres", "landless", "none"),
  "casteCategory": "sc" | "st" | "obc" | "mbc" | "minority" | "ews" | "general" | null,
  "existingBenefits": string[],
  "documentsAvailable": string[],
  "supportType": "pension" | "healthcare" | "housing" | "ration" | "employment" | "scholarship" | "disability" | "agriculture" | "skill_training" | "women_empowerment" | "micro_business" | "msme" | "fisheries" | "animal_husbandry" | "labour" | "sanitation" | "transport" | "disaster_relief" | "insurance" | "general" | null,
  "secondarySupportTypes": string[],
  "gender": "male" | "female" | "other" | null,
  "isRural": boolean | null,
  "detectedCorrections": string[],
  "intentNotes": string
}
STRICT: Output ONLY raw JSON. No markdown backticks or commentary.`;

    const userPrompt = `Language: ${lang}
Previous Profile: ${previousProfile ? JSON.stringify(previousProfile) : 'None'}
New User Transcript: "${transcript}"`;

    const geminiRes = await callGemini(userPrompt, systemInstruction, {
      jsonMode: true,
      temperature: 0.1,
      maxOutputTokens: 800
    });

    if (geminiRes && geminiRes.text) {
      try {
        const cleanJson = geminiRes.text.replace(/^```json\s*/, '').replace(/```$/, '').trim();
        const parsed = JSON.parse(cleanJson);

        // Merge with previous profile if corrections or cumulative context
        let merged: UserProfile = {
          age: typeof parsed.age === 'number' ? parsed.age : previousProfile?.age ?? null,
          state: parsed.state || previousProfile?.state || null,
          district: parsed.district || previousProfile?.district || null,
          incomeLevel: parsed.incomeLevel || previousProfile?.incomeLevel || null,
          familySituation: parsed.familySituation || previousProfile?.familySituation || null,
          disabilityStatus: typeof parsed.disabilityStatus === 'boolean' ? parsed.disabilityStatus : previousProfile?.disabilityStatus ?? null,
          disabilityPercentage: parsed.disabilityPercentage ?? previousProfile?.disabilityPercentage ?? null,
          existingBenefits: Array.from(new Set([...(previousProfile?.existingBenefits || []), ...(parsed.existingBenefits || [])])),
          documentsAvailable: Array.from(new Set([...(previousProfile?.documentsAvailable || []), ...(parsed.documentsAvailable || [])])),
          supportType: parsed.supportType || previousProfile?.supportType || null,
          secondarySupportTypes: Array.isArray(parsed.secondarySupportTypes)
            ? Array.from(new Set([...(previousProfile?.secondarySupportTypes || []), ...parsed.secondarySupportTypes]))
            : previousProfile?.secondarySupportTypes || [],
          gender: parsed.gender || previousProfile?.gender || null,
          isRural: typeof parsed.isRural === 'boolean' ? parsed.isRural : previousProfile?.isRural ?? null,
          occupation: parsed.occupation || previousProfile?.occupation || null,
          employmentStatus: parsed.employmentStatus || previousProfile?.employmentStatus || null,
          studentStatus: typeof parsed.studentStatus === 'boolean' ? parsed.studentStatus : previousProfile?.studentStatus ?? null,
          educationLevel: parsed.educationLevel || previousProfile?.educationLevel || null,
          isFarmer: typeof parsed.isFarmer === 'boolean' ? parsed.isFarmer : previousProfile?.isFarmer ?? null,
          isStreetVendor: typeof parsed.isStreetVendor === 'boolean' ? parsed.isStreetVendor : previousProfile?.isStreetVendor ?? null,
          isWidow: typeof parsed.isWidow === 'boolean' ? parsed.isWidow : previousProfile?.isWidow ?? null,
          rationCardType: parsed.rationCardType || previousProfile?.rationCardType || null,
          housingType: parsed.housingType || previousProfile?.housingType || null,
          landHolding: parsed.landHolding || previousProfile?.landHolding || null,
          casteCategory: parsed.casteCategory || previousProfile?.casteCategory || null,
          rawTranscript: transcript,
          language: lang,
          isAiGenerated: true,
          correctionsHistory: parsed.detectedCorrections || []
        };

        return NextResponse.json({
          usedFallback: false,
          profile: merged,
          isAiGenerated: true,
          aiModel: geminiRes.model,
          corrections: parsed.detectedCorrections || []
        });
      } catch (err: any) {
        console.warn('Failed to parse Gemini JSON output:', err?.message);
      }
    }

    // 2. Resilient local rule-based extraction fallback
    const local = extractProfileFromText(transcript, lang, previousProfile);
    local.isAiGenerated = false;

    // Check for local correction detection
    const correctionResult = detectAndApplyCorrection(transcript, previousProfile || local);

    return NextResponse.json({
      usedFallback: true,
      profile: correctionResult.profile,
      isAiGenerated: false,
      corrections: correctionResult.detectedCorrection ? [correctionResult.detectedCorrection] : []
    });
  } catch (error: any) {
    console.warn('Extraction route fatal error:', error?.message);
    const local = extractProfileFromText('', 'en');
    return NextResponse.json({ usedFallback: true, profile: local });
  }
}
