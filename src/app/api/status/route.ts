import { NextResponse } from 'next/server';

export async function GET() {
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key');
  const grokConfigured = Boolean(process.env.GROK_API_KEY && process.env.GROK_API_KEY !== 'your_grok_api_key');

  return NextResponse.json({
    geminiConfigured,
    grokConfigured,
    notice: !geminiConfigured ? 'AI assistance is limited because an API key is not configured.' : null
  });
}
