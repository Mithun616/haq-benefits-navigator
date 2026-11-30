import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { question, scheme, profile, language } = await req.json();

    const apiKey = process.env.GROK_API_KEY;
    if (!apiKey || apiKey === 'your_grok_api_key') {
      return NextResponse.json({
        usedFallback: true,
        notice: 'AI assistance is limited because an API key is not configured.'
      });
    }

    const schemeContext = scheme
      ? `Scheme: ${scheme.name} (${scheme.category})
Benefit: ${scheme.benefit}
Eligibility: ${scheme.eligibilitySummary}
Documents: ${scheme.requiredDocuments.map((d: any) => d.name).join(', ')}
Portal: ${scheme.officialPortalUrl}`
      : 'No specific scheme selected.';

    const systemPrompt = `You are HAQ Secondary Welfare Assistant powered by Grok.
Your role is to explain complex terms simply, answer questions about the selected scheme, and point out what documents or details may still be missing.
Context:
${schemeContext}
Applicant: Age ${profile?.age ?? 'unspecified'}, State ${profile?.state ?? 'unspecified'}, Income ${profile?.incomeLevel ?? 'unspecified'}.

STRICT RULES:
1. Ground your answers ONLY in the scheme context provided above.
2. Never invent benefits, fake numbers, or non-existent government links.
3. Keep your response short, calm, and high-clarity (2-3 sentences max).
4. Respect language: ${language || 'en'}.
5. If unsure, explicitly say that official verification at the government department is required.`;

    const response = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'grok-2-latest',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: question }
        ],
        temperature: 0.2,
        max_tokens: 300
      })
    });

    if (!response.ok) {
      console.warn('Grok API request failed, falling back to local responder.');
      return NextResponse.json({ usedFallback: true });
    }

    const data = await response.json();
    const answer = data?.choices?.[0]?.message?.content?.trim() || '';

    return NextResponse.json({
      usedFallback: false,
      answer,
      isAiGenerated: true,
      aiProvider: 'Grok'
    });
  } catch (error: any) {
    console.warn('Grok error:', error?.message);
    return NextResponse.json({ usedFallback: true });
  }
}
