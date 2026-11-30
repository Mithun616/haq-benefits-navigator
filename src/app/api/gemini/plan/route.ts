import { NextRequest, NextResponse } from 'next/server';
import { callGemini } from '../../../../lib/geminiClient';
import { SupportedLanguage } from '../../../../lib/types';

export async function POST(req: NextRequest) {
  try {
    const { scheme, profile, language } = await req.json();

    if (!scheme || !profile) {
      return NextResponse.json({ error: 'Scheme and Profile are required' }, { status: 400 });
    }

    const lang: SupportedLanguage = language || 'en';

    const systemInstruction = `You are an expert Indian civic tech action-plan generator for HAQ.
Given the verified government scheme and the applicant's specific profile, generate a highly practical, tailored application roadmap.

Return a valid JSON object strictly matching this schema:
{
  "immediateNextAction": "A single specific, actionable step for the citizen to take in the next 24-48 hours",
  "orderedSteps": [
    {
      "stepNumber": 1,
      "title": "Short title",
      "description": "Specific action referencing the citizen's documents and nearest government touchpoint (CSC, Panchayat, BDO, or Portal)",
      "timeline": "Day 1-2"
    },
    {
      "stepNumber": 2,
      "title": "Short title",
      "description": "Verification / e-KYC or submission step",
      "timeline": "Days 3-5"
    },
    {
      "stepNumber": 3,
      "title": "Short title",
      "description": "Acknowledgement tracking or inspection step",
      "timeline": "Days 6-10"
    },
    {
      "stepNumber": 4,
      "title": "Short title",
      "description": "Benefit disbursal / card issuance verification via DBT",
      "timeline": "2-4 Weeks"
    }
  ],
  "warnings": [
    "Warning 1 regarding official eligibility rules or scams",
    "Warning 2 regarding banking / Aadhaar seeding"
  ]
}

STRICT: Grounded strictly in the scheme record. Do not invent links or paid requirements. Return ONLY raw JSON.`;

    const userPrompt = `Language: ${lang}
Scheme: ${scheme.name} (${scheme.category})
Benefit: ${scheme.benefit}
Application Method: ${scheme.applicationMethod}
Official Portal: ${scheme.officialPortalUrl}
Applicant: Age ${profile.age ?? 'Not specified'}, State ${profile.state ?? 'Not specified'}, District ${profile.district ?? 'Not specified'}, Income ${profile.incomeLevel ?? 'Not specified'}, Situation: ${profile.familySituation ?? 'Not specified'}, Student: ${profile.studentStatus ? 'Yes' : 'No'}, Farmer: ${profile.isFarmer ? 'Yes' : 'No'}, Disability: ${profile.disabilityStatus ? 'Yes' : 'No'}
Available Documents: ${profile.documentsAvailable?.join(', ') || 'None stated'}`;

    const geminiRes = await callGemini(userPrompt, systemInstruction, {
      jsonMode: true,
      temperature: 0.1,
      maxOutputTokens: 800
    });

    if (geminiRes && geminiRes.text) {
      try {
        const cleanJson = geminiRes.text.replace(/^```json\s*/, '').replace(/```$/, '').trim();
        const parsed = JSON.parse(cleanJson);

        return NextResponse.json({
          usedFallback: false,
          planRefinements: parsed,
          isAiGenerated: true,
          aiProvider: 'Gemini',
          model: geminiRes.model
        });
      } catch (err: any) {
        console.warn('Failed to parse Gemini Plan JSON:', err?.message);
      }
    }

    return NextResponse.json({ usedFallback: true });
  } catch (error: any) {
    console.warn('Gemini Plan route error:', error?.message);
    return NextResponse.json({ usedFallback: true });
  }
}
