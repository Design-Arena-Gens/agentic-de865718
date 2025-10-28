import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    // Verify cron secret if configured
    const authHeader = request.headers.get('authorization');
    if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Trigger video creation
    const baseUrl = process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:3000';

    const response = await fetch(`${baseUrl}/api/create-video`, {
      method: 'POST',
    });

    const data = await response.json();

    if (response.ok) {
      return NextResponse.json({
        success: true,
        message: 'Daily video created successfully',
        data
      });
    } else {
      return NextResponse.json({
        success: false,
        message: 'Failed to create daily video',
        error: data.error
      }, { status: 500 });
    }
  } catch (error: any) {
    console.error('Cron error:', error);
    return NextResponse.json({
      success: false,
      message: 'Cron job failed',
      error: error.message
    }, { status: 500 });
  }
}

export const dynamic = 'force-dynamic';
