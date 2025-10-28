import { NextResponse } from 'next/server';

export async function GET() {
  const configured = !!(
    process.env.OPENAI_API_KEY &&
    process.env.YOUTUBE_CLIENT_ID &&
    process.env.YOUTUBE_CLIENT_SECRET &&
    process.env.YOUTUBE_REFRESH_TOKEN
  );

  return NextResponse.json({ configured });
}
