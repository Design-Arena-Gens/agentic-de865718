'use client';

import { useState, useEffect } from 'react';

interface VideoLog {
  id: string;
  title: string;
  timestamp: string;
  status: 'success' | 'failed' | 'pending';
  videoId?: string;
}

export default function Home() {
  const [logs, setLogs] = useState<VideoLog[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [message, setMessage] = useState('');
  const [isConfigured, setIsConfigured] = useState(false);

  useEffect(() => {
    fetchLogs();
    checkConfiguration();
  }, []);

  const checkConfiguration = async () => {
    try {
      const res = await fetch('/api/check-config');
      const data = await res.json();
      setIsConfigured(data.configured);
    } catch (error) {
      console.error('Failed to check configuration:', error);
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await fetch('/api/logs');
      const data = await res.json();
      setLogs(data.logs || []);
    } catch (error) {
      console.error('Failed to fetch logs:', error);
    }
  };

  const createAndPost = async () => {
    setIsCreating(true);
    setMessage('');

    try {
      const res = await fetch('/api/create-video', {
        method: 'POST',
      });

      const data = await res.json();

      if (res.ok) {
        setMessage(`✅ Video created and posted successfully! Video ID: ${data.videoId}`);
        fetchLogs();
      } else {
        setMessage(`❌ Error: ${data.error}`);
      }
    } catch (error) {
      setMessage(`❌ Failed to create video: ${error}`);
    } finally {
      setIsCreating(false);
    }
  };

  const triggerScheduler = async () => {
    try {
      const res = await fetch('/api/cron', {
        method: 'POST',
      });

      const data = await res.json();
      setMessage(data.message || 'Scheduler triggered');
      fetchLogs();
    } catch (error) {
      setMessage(`❌ Failed to trigger scheduler: ${error}`);
    }
  };

  return (
    <main className="min-h-screen p-8 bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8 mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">🎬 YouTube Shorts Agent</h1>
          <p className="text-gray-300 mb-6">Automated daily YouTube Shorts creation and posting</p>

          {!isConfigured && (
            <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-4 mb-6">
              <h3 className="text-yellow-300 font-semibold mb-2">⚠️ Configuration Required</h3>
              <p className="text-yellow-200 text-sm mb-3">
                Set up these environment variables in Vercel:
              </p>
              <ul className="text-yellow-200 text-sm space-y-1 list-disc list-inside">
                <li><code>OPENAI_API_KEY</code> - OpenAI API key for content generation</li>
                <li><code>YOUTUBE_CLIENT_ID</code> - YouTube API OAuth client ID</li>
                <li><code>YOUTUBE_CLIENT_SECRET</code> - YouTube API OAuth client secret</li>
                <li><code>YOUTUBE_REFRESH_TOKEN</code> - YouTube API refresh token</li>
              </ul>
            </div>
          )}

          <div className="flex gap-4 mb-6">
            <button
              onClick={createAndPost}
              disabled={isCreating || !isConfigured}
              className="flex-1 bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 disabled:from-gray-500 disabled:to-gray-600 text-white font-semibold py-3 px-6 rounded-lg transition-all shadow-lg"
            >
              {isCreating ? '⏳ Creating...' : '🚀 Create & Post Now'}
            </button>

            <button
              onClick={triggerScheduler}
              disabled={!isConfigured}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:from-gray-500 disabled:to-gray-600 text-white font-semibold py-3 px-6 rounded-lg transition-all shadow-lg"
            >
              ⏰ Test Scheduler
            </button>
          </div>

          {message && (
            <div className={`p-4 rounded-lg mb-6 ${
              message.startsWith('✅')
                ? 'bg-green-500/20 border border-green-500/50 text-green-200'
                : 'bg-red-500/20 border border-red-500/50 text-red-200'
            }`}>
              {message}
            </div>
          )}

          <div className="bg-black/30 rounded-lg p-4">
            <h2 className="text-xl font-semibold text-white mb-2">📊 How it Works</h2>
            <ul className="text-gray-300 space-y-2 text-sm">
              <li>✨ Generates unique video ideas using AI</li>
              <li>🎨 Creates engaging vertical video content (1080x1920)</li>
              <li>📤 Automatically uploads to YouTube as Shorts</li>
              <li>⏰ Runs daily via Vercel Cron (configured separately)</li>
              <li>📝 Tracks all uploads in the log below</li>
            </ul>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8">
          <h2 className="text-2xl font-bold text-white mb-4">📜 Upload History</h2>

          {logs.length === 0 ? (
            <p className="text-gray-400 text-center py-8">No videos created yet. Click "Create & Post Now" to get started!</p>
          ) : (
            <div className="space-y-3">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="bg-black/30 rounded-lg p-4 flex items-center justify-between hover:bg-black/40 transition-all"
                >
                  <div className="flex-1">
                    <h3 className="text-white font-semibold">{log.title}</h3>
                    <p className="text-gray-400 text-sm">{new Date(log.timestamp).toLocaleString()}</p>
                    {log.videoId && (
                      <a
                        href={`https://youtube.com/shorts/${log.videoId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:text-blue-300 text-sm"
                      >
                        🔗 View on YouTube
                      </a>
                    )}
                  </div>
                  <div>
                    {log.status === 'success' && <span className="text-green-400 text-2xl">✅</span>}
                    {log.status === 'failed' && <span className="text-red-400 text-2xl">❌</span>}
                    {log.status === 'pending' && <span className="text-yellow-400 text-2xl">⏳</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
