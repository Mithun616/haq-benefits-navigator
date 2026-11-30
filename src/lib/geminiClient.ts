// Dedicated resilient Gemini API client for HAQ
export interface GeminiResponse {
  text: string;
  model: string;
}

export async function callGemini(
  prompt: string,
  systemInstruction?: string,
  options: {
    temperature?: number;
    maxOutputTokens?: number;
    jsonMode?: boolean;
  } = {}
): Promise<GeminiResponse | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key' || apiKey === 'your_gemini_api_key_here') {
    return null;
  }

  // Preferred models in priority order based on verified availability
  const models = [
    'gemini-3.5-flash-lite',
    'gemini-3.8-flash',
    'gemini-2.5-flash',
    'gemini-flash-latest'
  ];

  const contents: any[] = [];
  if (systemInstruction) {
    contents.push({
      role: 'user',
      parts: [{ text: `[SYSTEM INSTRUCTION]\n${systemInstruction}\n\n[USER INPUT]\n${prompt}` }]
    });
  } else {
    contents.push({
      role: 'user',
      parts: [{ text: prompt }]
    });
  }

  const generationConfig: any = {
    temperature: options.temperature ?? 0.2,
    maxOutputTokens: options.maxOutputTokens ?? 700
  };

  if (options.jsonMode) {
    generationConfig.responseMimeType = 'application/json';
  }

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents, generationConfig }),
        // Abort after 8s so we don't stall user requests
        signal: AbortSignal.timeout(8000)
      });

      if (!res.ok) {
        console.warn(`Gemini (${model}) returned HTTP ${res.status}, trying fallback model...`);
        continue;
      }

      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';

      if (text) {
        return { text, model };
      }
    } catch (err: any) {
      console.warn(`Gemini (${model}) error:`, err?.message || err);
      // Try next model in loop
    }
  }

  return null;
}
