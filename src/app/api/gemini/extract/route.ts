import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { transcript, language } = await req.json();

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your_gemini_api_key') {
      return NextResponse.json({
        usedFallback: true,
        notice: 'AI assistance is limited because an API key is not configured.'
      });
    }

    const systemPrompt = `You are the NLU detail extraction engine for HAQ, an Indian government welfare benefits navigator.
Extract details ONLY from the user's transcript. Do NOT invent or assume facts.
Return a valid JSON object strictly matching this schema:
{
  "age": number or null,
  "state": string or null (e.g. "Uttar Pradesh", "Bihar", "Rajasthan", "Delhi"),
  "incomeLevel": "bpl" | "low" | "moderate" | "high" | null,
  "familySituation": "father" | "mother" | "widow" | "elderly" | "student" | "farmer" | "family" | null,
  "disabilityStatus": boolean or null,
  "existingBenefits": string[],
  "supportType": "pension" | "healthcare" | "housing" | "ration" | "employment" | "scholarship" | "disability" | "general" | null,
  "gender": "male" | "female" | null,
  "confidenceNotes": string
}
Do not include any markdown fences or commentary. Return ONLY the raw JSON object.`;

    const userPrompt = `Language: ${language || 'en'}\nTranscript: "${transcript}"`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }]
            }
          ],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 600
          }
        })
      }
    );

    if (!response.ok) {
      console.warn('Gemini API request failed, falling back to local rule-based parser.');
      return NextResponse.json({ usedFallback: true });
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';

    // Clean JSON markdown fences if present
    const cleanJson = rawText.replace(/^```json\s*/, '').replace(/```$/, '').trim();
    const parsed = JSON.parse(cleanJson);

    return NextResponse.json({
      usedFallback: false,
      profile: parsed,
      isAiGenerated: true
    });
  } catch (error: any) {
    console.warn('Gemini extraction error:', error?.message);
    return NextResponse.json({ usedFallback: true });
  }
}
