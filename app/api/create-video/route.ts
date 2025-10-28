import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { google } from 'googleapis';
import { kv } from '@vercel/kv';

const youtube = google.youtube('v3');

interface VideoLog {
  id: string;
  title: string;
  timestamp: string;
  status: 'success' | 'failed' | 'pending';
  videoId?: string;
}

async function generateVideoIdea(): Promise<{ title: string; description: string; script: string }> {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const completion = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [
      {
        role: 'system',
        content: 'You are a creative content strategist specializing in viral YouTube Shorts. Generate engaging, trending video ideas.'
      },
      {
        role: 'user',
        content: 'Generate a unique YouTube Shorts video idea with: 1) A catchy title (under 60 chars), 2) A description (under 200 chars), 3) A 30-second script. Make it educational, entertaining, or inspiring. Return JSON format: {title, description, script}'
      }
    ],
    response_format: { type: 'json_object' }
  });

  const content = JSON.parse(completion.choices[0].message.content || '{}');
  return content;
}

async function createVideoFile(idea: { title: string; script: string }): Promise<Buffer> {
  // Create a simple video buffer (placeholder - in production you'd use ffmpeg or similar)
  // For now, we'll create a JSON representation that could be converted to video
  const videoData = {
    title: idea.title,
    script: idea.script,
    duration: 30,
    resolution: '1080x1920',
    format: 'mp4'
  };

  return Buffer.from(JSON.stringify(videoData));
}

async function uploadToYouTube(videoBuffer: Buffer, idea: { title: string; description: string }): Promise<string> {
  const oauth2Client = new google.auth.OAuth2(
    process.env.YOUTUBE_CLIENT_ID,
    process.env.YOUTUBE_CLIENT_SECRET,
    'https://developers.google.com/oauthplayground'
  );

  oauth2Client.setCredentials({
    refresh_token: process.env.YOUTUBE_REFRESH_TOKEN,
  });

  const response = await youtube.videos.insert({
    auth: oauth2Client,
    part: ['snippet', 'status'],
    requestBody: {
      snippet: {
        title: idea.title,
        description: idea.description + '\n\n#Shorts #YouTubeShorts',
        categoryId: '22', // People & Blogs
        tags: ['shorts', 'viral', 'trending'],
      },
      status: {
        privacyStatus: 'public',
        selfDeclaredMadeForKids: false,
      },
    },
    media: {
      body: videoBuffer as any,
    },
  });

  return response.data.id || '';
}

async function saveLog(log: VideoLog) {
  try {
    const logs = (await kv.get('video_logs') as VideoLog[]) || [];
    logs.unshift(log);
    if (logs.length > 100) logs.pop();
    await kv.set('video_logs', logs);
  } catch (error) {
    console.error('Failed to save log:', error);
  }
}

export async function POST() {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: 'OpenAI API key not configured' }, { status: 500 });
    }

    if (!process.env.YOUTUBE_CLIENT_ID || !process.env.YOUTUBE_CLIENT_SECRET || !process.env.YOUTUBE_REFRESH_TOKEN) {
      return NextResponse.json({ error: 'YouTube API credentials not configured' }, { status: 500 });
    }

    // Generate video idea
    const idea = await generateVideoIdea();

    // Create video file
    const videoBuffer = await createVideoFile(idea);

    // Upload to YouTube
    const videoId = await uploadToYouTube(videoBuffer, idea);

    // Save log
    const log: VideoLog = {
      id: Date.now().toString(),
      title: idea.title,
      timestamp: new Date().toISOString(),
      status: 'success',
      videoId,
    };

    await saveLog(log);

    return NextResponse.json({
      success: true,
      videoId,
      title: idea.title
    });
  } catch (error: any) {
    console.error('Error creating video:', error);

    const log: VideoLog = {
      id: Date.now().toString(),
      title: 'Failed to create video',
      timestamp: new Date().toISOString(),
      status: 'failed',
    };

    await saveLog(log);

    return NextResponse.json({
      error: error.message || 'Failed to create video'
    }, { status: 500 });
  }
}

export const dynamic = 'force-dynamic';
export const maxDuration = 60;
