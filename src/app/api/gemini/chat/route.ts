import { NextRequest, NextResponse } from 'next/server';
import { callGemini } from '../../../../lib/geminiClient';
import { answerUserQuestion } from '../../../../lib/faqHelper';
import { searchFullCatalogue } from '../../../../lib/catalogue';
import { Scheme, UserProfile, SupportedLanguage } from '../../../../lib/types';

export async function POST(req: NextRequest) {
  try {
    const { question, scheme, allSchemes, profile, language, conversationHistory } = await req.json();

    if (!question || typeof question !== 'string') {
      return NextResponse.json({ error: 'Question is required' }, { status: 400 });
    }

    const lang: SupportedLanguage = language || 'en';

    // Dynamic RAG retrieval over the 2,000+ catalogue using query + profile (never dumps entire catalogue!)
    let retrievedSchemes: Scheme[] = Array.isArray(allSchemes) ? [...allSchemes] : [];
    if (profile) {
      try {
        const searchRes = searchFullCatalogue(profile as UserProfile, {
          query: question,
          limit: 4
        });
        const existingIds = new Set(retrievedSchemes.map((s) => s.id));
        for (const m of searchRes.matches) {
          if (!existingIds.has(m.scheme.id) && retrievedSchemes.length < 7) {
            retrievedSchemes.push(m.scheme);
            existingIds.add(m.scheme.id);
          }
        }
      } catch {
        // Ignore retrieval errors and use client allSchemes
      }
    }

    // Cap context strictly at max 6 relevant scheme records
    const groundedSchemes = retrievedSchemes.slice(0, 6);

    // Build grounded context
    const activeSchemeContext = scheme
      ? `Active Focused Scheme:
Name: ${scheme.name} (${scheme.category})
Level: ${scheme.level} | States: ${(scheme.applicableStates || scheme.criteria?.applicableStates || ['All India']).join(', ')}
Verification Status: ${scheme.verificationStatus || 'Unverified'} (Last checked: ${scheme.lastVerifiedDate || scheme.lastUpdated || 'Unknown'})
Benefit: ${scheme.benefit}
Eligibility: ${scheme.eligibilitySummary}
Known Exclusions: ${(scheme.exclusions || []).join('; ') || 'None listed'}
Required Documents: ${scheme.requiredDocuments?.map((d: any) => `${d.name} (${d.mandatory ? 'Mandatory' : 'Optional'})`).join(', ')}
Application Method: ${scheme.applicationMethod}
Official Portal: ${scheme.officialPortalUrl}
Sources: ${(scheme.sourceReferences || [scheme.sourceLink]).filter(Boolean).join(', ')}`
      : 'No single scheme currently selected.';

    const matchedSchemesSummary = groundedSchemes.length > 0
      ? `Retrieved Relevant Schemes (Top ${groundedSchemes.length}):
${groundedSchemes
  .map(
    (s: Scheme, i: number) =>
      `Scheme #${i + 1}: ${s.name} [${s.level} | ${s.category} | Status: ${s.verificationStatus || 'Partially verified'}] - Benefit: ${s.benefit} - Eligibility: ${s.eligibilitySummary} - Portal: ${s.officialPortalUrl}`
  )
  .join('\n')}`
      : 'No matching scheme records retrieved.';

    const profileSummary = profile
      ? `Applicant Profile:
Age: ${profile.age ?? 'Not specified'}, State: ${profile.state ?? 'Not specified'}, District: ${profile.district ?? 'Not specified'}, Income: ${profile.incomeLevel ?? 'Not specified'}, Situation: ${profile.familySituation ?? 'Not specified'}, Occupation: ${profile.occupation ?? 'Not specified'}, Student: ${profile.studentStatus ? 'Yes' : 'No'}, Farmer: ${profile.isFarmer ? 'Yes' : 'No'}, Street Vendor: ${profile.isStreetVendor ? 'Yes' : 'No'}, Disability: ${profile.disabilityStatus ? 'Yes' : 'No'}, Existing Benefits: ${profile.existingBenefits?.join(', ') || 'None'}`
      : 'Profile: None.';

    const historySummary = Array.isArray(conversationHistory) && conversationHistory.length > 0
      ? `Recent Conversation Context:
${conversationHistory.slice(-4).map((m: any) => `${m.sender.toUpperCase()}: "${m.text}"`).join('\n')}`
      : '';

    const systemInstruction = `You are HAQ Welfare Assistant, a supportive, honest Indian civic tech benefits guide.
You are helping an Indian citizen navigate government welfare schemes.

CONTEXT FROM VERIFIED SCHEME DATABASE:
${activeSchemeContext}

${matchedSchemesSummary}

${profileSummary}
${historySummary}

STRICT GROUNDING & BEHAVIOR RULES:
1. Ground answers strictly in the verified scheme facts above. Never invent benefits, non-existent links, or promises of guaranteed approval.
2. If the user refers to "the first scheme", "the second scheme", or "the other scheme", identify which scheme they mean from the numbered list above.
3. If the user asks for more schemes or whether other schemes exist, explain the other relevant schemes from the matched list above.
4. If the user provides a correction (e.g. "Actually, my father is 72, not 68"), acknowledge the correction clearly and explain how that affects eligibility.
5. If something is unknown or not in the database, honestly say that it requires verification at the official portal (${scheme?.officialPortalUrl || 'myScheme.gov.in'}) or local CSC Kendra / Gram Panchayat.
6. Respond warmly, concisely (2-4 clear sentences), and respectfully in the requested language: ${lang}.
7. Do not use technical jargon. Speak simply for elderly or rural citizens.`;

    const userPrompt = `User Query: "${question}"`;

    const geminiRes = await callGemini(userPrompt, systemInstruction, {
      temperature: 0.2,
      maxOutputTokens: 500
    });

    if (geminiRes && geminiRes.text) {
      return NextResponse.json({
        usedFallback: false,
        answer: geminiRes.text,
        isAiGenerated: true,
        aiProvider: 'Gemini',
        model: geminiRes.model
      });
    }

    // Local deterministic fallback grounded in retrieved records
    const local = answerUserQuestion(question, scheme, profile, lang, groundedSchemes);
    return NextResponse.json({
      usedFallback: true,
      answer: local.answer || local.answerEn,
      isAiGenerated: false,
      aiProvider: 'Local'
    });
  } catch (error: any) {
    console.warn('Gemini Chat route error:', error?.message);
    const local = answerUserQuestion('', null, null as any, 'en');
    return NextResponse.json({
      usedFallback: true,
      answer: local.answer || local.answerEn,
      isAiGenerated: false,
      aiProvider: 'Local'
    });
  }
}
