import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { question, scheme, profile, language } = await req.json();

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your_gemini_api_key') {
      return NextResponse.json({
        usedFallback: true,
        notice: 'AI assistance is limited because an API key is not configured.'
      });
    }

    const schemeContext = scheme
      ? `Target Scheme: ${scheme.name} (${scheme.category})
Benefit: ${scheme.benefit}
Eligibility: ${scheme.eligibilitySummary}
Required Documents: ${scheme.requiredDocuments.map((d: any) => `${d.name} (${d.mandatory ? 'Mandatory' : 'Optional'})`).join(', ')}
Application Method: ${scheme.applicationMethod}
Official Portal: ${scheme.officialPortalUrl}
Notes: ${scheme.notes || 'None'}`
      : 'No specific scheme selected.';

    const profileContext = profile
      ? `Applicant Profile: Age ${profile.age ?? 'unspecified'}, State: ${profile.state ?? 'unspecified'}, Income: ${profile.incomeLevel ?? 'unspecified'}, Existing Benefits: ${profile.existingBenefits?.join(', ') || 'None'}`
      : 'Profile: Not confirmed.';

    const systemPrompt = `You are HAQ Welfare Assistant, a supportive, honest Indian civic guide.
Context:
${schemeContext}

${profileContext}

STRICT INSTRUCTIONS:
1. Rely ONLY on the verified scheme record above. Never invent schemes, extra financial amounts, or links.
2. If the user asks something not in the scheme record, politely state that this information is not in the official prototype record and advise them to verify at ${scheme?.officialPortalUrl || 'their local Gram Panchayat / CSC Kendra'}.
3. If the user asks something completely unrelated to Indian welfare, respond: "I can help you find government schemes. Please tell me about your age, location, income, or the support you need."
4. Keep your answer concise (2-4 clear sentences), respectful, and easy to understand for elderly or first-generation digital citizens.
5. Answer in the requested language: ${language || 'en'} (if Hindi, use clear simple Devanagari Hindi; if Hinglish, use conversational Romanized Hindi; if English, use simple Indian English).`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemPrompt}\n\nUser Question: "${question}"` }]
            }
          ],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 350
          }
        })
      }
    );

    if (!response.ok) {
      console.warn('Gemini Chat failed, falling back to local rule-based answer.');
      return NextResponse.json({ usedFallback: true });
    }

    const data = await response.json();
    const answer = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';

    return NextResponse.json({
      usedFallback: false,
      answer,
      isAiGenerated: true,
      aiProvider: 'Gemini'
    });
  } catch (error: any) {
    console.warn('Gemini Chat error:', error?.message);
    return NextResponse.json({ usedFallback: true });
  }
}
