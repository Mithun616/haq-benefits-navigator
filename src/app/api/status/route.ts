import { NextResponse } from 'next/server';

export async function GET() {
  const geminiKey = process.env.GEMINI_API_KEY;
  const grokKey = process.env.GROK_API_KEY;

  const geminiConfigured = Boolean(
    geminiKey &&
    geminiKey !== 'your_gemini_api_key' &&
    geminiKey !== 'your_gemini_api_key_here'
  );

  const grokConfigured = Boolean(
    grokKey &&
    grokKey !== 'your_grok_api_key' &&
    grokKey !== 'your_xai_grok_api_key_here'
  );

  return NextResponse.json({
    geminiConfigured,
    grokConfigured,
    timestamp: new Date().toISOString()
  });
}
