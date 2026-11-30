import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { scheme, profile, language } = await req.json();

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your_gemini_api_key') {
      return NextResponse.json({
        usedFallback: true,
        notice: 'AI assistance is limited because an API key is not configured.'
      });
    }

    const systemPrompt = `You are an expert civic action plan generator for HAQ.
Given the verified scheme record and applicant profile, generate a refined, step-by-step application plan.
Return a valid JSON object matching:
{
  "immediateNextAction": "A specific action for the citizen today or tomorrow",
  "orderedSteps": [
    { "stepNumber": 1, "title": "...", "description": "...", "timeline": "Day 1" },
    { "stepNumber": 2, "title": "...", "description": "...", "timeline": "Days 2-4" },
    { "stepNumber": 3, "title": "...", "description": "...", "timeline": "Days 5-7" },
    { "stepNumber": 4, "title": "...", "description": "...", "timeline": "2-4 Weeks" }
  ],
  "warnings": ["Warning 1", "Warning 2"]
}
STRICT: Rely only on the scheme record. Do not invent links or extra requirements. Return ONLY JSON.`;

    const userPrompt = `Scheme: ${scheme.name}
Benefit: ${scheme.benefit}
Application Method: ${scheme.applicationMethod}
Applicant: Age ${profile.age}, State ${profile.state}, Income ${profile.incomeLevel}
Language: ${language}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            { role: 'user', parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }
          ],
          generationConfig: { temperature: 0.1, maxOutputTokens: 600 }
        })
      }
    );

    if (!response.ok) {
      return NextResponse.json({ usedFallback: true });
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
    const cleanJson = rawText.replace(/^```json\s*/, '').replace(/```$/, '').trim();
    const parsed = JSON.parse(cleanJson);

    return NextResponse.json({
      usedFallback: false,
      planRefinements: parsed,
      isAiGenerated: true
    });
  } catch (error: any) {
    console.warn('Gemini Plan error:', error?.message);
    return NextResponse.json({ usedFallback: true });
  }
}
