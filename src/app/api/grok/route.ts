import { NextRequest, NextResponse } from 'next/server';
import { callGemini } from '../../../lib/geminiClient';
import { answerUserQuestion } from '../../../lib/faqHelper';

export async function POST(req: NextRequest) {
  try {
    const { question, scheme, allSchemes, profile, language } = await req.json();

    const apiKey = process.env.GROK_API_KEY;
    const isPlaceholder = !apiKey || apiKey === 'your_grok_api_key' || apiKey === 'your_xai_grok_api_key_here';

    if (!isPlaceholder) {
      try {
        const schemeContext = scheme
          ? `Scheme: ${scheme.name} (${scheme.category})
Benefit: ${scheme.benefit}
Eligibility: ${scheme.eligibilitySummary}
Documents: ${scheme.requiredDocuments?.map((d: any) => d.name).join(', ')}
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
          }),
          signal: AbortSignal.timeout(5000)
        });

        if (response.ok) {
          const data = await response.json();
          const answer = data?.choices?.[0]?.message?.content?.trim();
          if (answer) {
            return NextResponse.json({
              usedFallback: false,
              answer,
              isAiGenerated: true,
              aiProvider: 'Grok'
            });
          }
        }
      } catch (err: any) {
        console.warn('Grok call failed or timed out:', err?.message);
      }
    }

    // Secondary fallback: Try Gemini if available
    const geminiFallback = await callGemini(
      `User Question: "${question}"`,
      `You are HAQ Assistant answering a question about Indian welfare schemes. Scheme: ${scheme ? scheme.name : 'General'}. Language: ${language || 'en'}. Keep answer under 3 sentences.`
    );

    if (geminiFallback && geminiFallback.text) {
      return NextResponse.json({
        usedFallback: false,
        answer: geminiFallback.text,
        isAiGenerated: true,
        aiProvider: 'Gemini (Grok Fallback)'
      });
    }

    // Final fallback: Local rule-based engine
    const local = answerUserQuestion(question, scheme, profile, language || 'en');
    return NextResponse.json({
      usedFallback: true,
      answer: local.answer || local.answerEn,
      isAiGenerated: false,
      aiProvider: 'Local',
      notice: 'xAI Grok service unavailable; answered via verified local civic engine.'
    });
  } catch (error: any) {
    console.warn('Grok route error:', error?.message);
    const local = answerUserQuestion('', null, null as any, 'en');
    return NextResponse.json({
      usedFallback: true,
      answer: local.answer || local.answerEn,
      isAiGenerated: false,
      aiProvider: 'Local'
    });
  }
}
