import React from 'react';
import { Download, Zap, Gamepad2, Image, Search, Wrench, Copy, ExternalLink, ChevronRight } from 'lucide-react';
import { SectionBackground } from '../components/SectionBackground';

const apiCategories = [
  {
    id: 'downloader',
    name: 'Downloader',
    icon: Download,
    description: 'Download and extract content from various sources with ease',
    endpoints: [
      { name: 'Instagram Posts', method: 'GET', path: '/api/download/instagram' },
      { name: 'TikTok Videos', method: 'GET', path: '/api/download/tiktok' },
      { name: 'YouTube Videos', method: 'GET', path: '/api/download/youtube' },
      { name: 'Twitter Media', method: 'GET', path: '/api/download/twitter' },
    ]
  },
  {
    id: 'ai',
    name: 'AI',
    icon: Zap,
    description: 'Leverage advanced AI models for intelligent processing',
    endpoints: [
      { name: 'Chat Completion', method: 'POST', path: '/api/ai/chat' },
      { name: 'Image Analysis', method: 'POST', path: '/api/ai/analyze-image' },
      { name: 'Text Generation', method: 'POST', path: '/api/ai/generate' },
      { name: 'Sentiment Analysis', method: 'POST', path: '/api/ai/sentiment' },
    ]
  },
  {
    id: 'games',
    name: 'Games',
    icon: Gamepad2,
    description: 'Game data, statistics, and integration endpoints',
    endpoints: [
      { name: 'Game Info', method: 'GET', path: '/api/games/info' },
      { name: 'Leaderboard', method: 'GET', path: '/api/games/leaderboard' },
      { name: 'Player Stats', method: 'GET', path: '/api/games/player-stats' },
      { name: 'Match History', method: 'GET', path: '/api/games/matches' },
    ]
  },
  {
    id: 'images',
    name: 'Images',
    icon: Image,
    description: 'Image processing, transformation, and enhancement tools',
    endpoints: [
      { name: 'Image Resize', method: 'POST', path: '/api/images/resize' },
      { name: 'Image Filter', method: 'POST', path: '/api/images/filter' },
      { name: 'Image Compress', method: 'POST', path: '/api/images/compress' },
      { name: 'Image OCR', method: 'POST', path: '/api/images/ocr' },
    ]
  },
  {
    id: 'search',
    name: 'Search',
    icon: Search,
    description: 'Powerful search and information retrieval APIs',
    endpoints: [
      { name: 'Web Search', method: 'GET', path: '/api/search/web' },
      { name: 'Image Search', method: 'GET', path: '/api/search/images' },
      { name: 'Video Search', method: 'GET', path: '/api/search/videos' },
      { name: 'News Search', method: 'GET', path: '/api/search/news' },
    ]
  },
  {
    id: 'tools',
    name: 'Tools',
    icon: Wrench,
    description: 'Utility and conversion tools for common tasks',
    endpoints: [
      { name: 'Unit Converter', method: 'GET', path: '/api/tools/convert' },
      { name: 'QR Code Generator', method: 'POST', path: '/api/tools/qr-code' },
      { name: 'URL Shortener', method: 'POST', path: '/api/tools/shorten-url' },
      { name: 'Base64 Encoder', method: 'POST', path: '/api/tools/encode' },
    ]
  },
];

interface CopiedState {
  [key: string]: boolean;
}

export function APIsPage() {
  const [copiedStates, setCopiedStates] = React.useState<CopiedState>({});

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedStates(prev => ({ ...prev, [id]: true }));
    setTimeout(() => {
      setCopiedStates(prev => ({ ...prev, [id]: false }));
    }, 2000);
  };

  return (
    <>
      {/* Hero Section */}
      <header className="container mx-auto px-4 py-20 text-center relative overflow-hidden">
        <SectionBackground />
        <div className="relative z-10">
          <div className="flex items-center justify-center mb-6">
            <Zap className="h-10 w-10 text-blue-500" />
            <h1 className="text-4xl font-bold text-white ml-3">TanjiroDev APIs</h1>
          </div>
          <h2 className="text-5xl font-bold text-white mb-6">
            Welcome to TanjiroDev APIs
          </h2>
          <p className="text-xl text-gray-300 mb-8 max-w-3xl mx-auto leading-relaxed">
            Powerful, developer-friendly APIs for downloaders, AI, games, images, search, and utility tools.
            Integrate seamlessly and scale your applications with ease.
          </p>
          <a
            href="https://wa.me/967772350066"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-blue-700 transition-colors"
          >
            Get API Key <ChevronRight className="h-5 w-5" />
          </a>
        </div>
      </header>

      {/* API Categories Grid */}
      <section className="container mx-auto px-4 py-16 relative overflow-hidden">
        <SectionBackground />
        <div className="relative z-10 grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {apiCategories.map((category) => {
            const IconComponent = category.icon;
            return (
              <div
                key={category.id}
                className="bg-gray-800/40 backdrop-blur-sm rounded-xl shadow-lg border border-gray-700/50 hover:border-blue-500/50 transition-all duration-300 overflow-hidden group"
              >
                {/* Category Header */}
                <div className="p-6 border-b border-gray-700/30 bg-gradient-to-r from-gray-800/20 to-transparent">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="bg-blue-500/20 p-2 rounded-lg group-hover:bg-blue-500/30 transition-colors">
                      <IconComponent className="h-6 w-6 text-blue-500" />
                    </div>
                    <h3 className="text-2xl font-bold text-white">{category.name}</h3>
                  </div>
                  <p className="text-gray-400 text-sm">{category.description}</p>
                </div>

                {/* Endpoints */}
                <div className="p-6 space-y-3">
                  {category.endpoints.map((endpoint, idx) => {
                    const endpointId = `${category.id}-${idx}`;
                    const methodColors: { [key: string]: string } = {
                      'GET': 'bg-green-500/20 text-green-400',
                      'POST': 'bg-blue-500/20 text-blue-400',
                      'PUT': 'bg-yellow-500/20 text-yellow-400',
                      'DELETE': 'bg-red-500/20 text-red-400',
                    };

                    return (
                      <div
                        key={idx}
                        className="bg-gray-900/50 rounded-lg p-3 border border-gray-700/30 hover:border-blue-500/30 transition-all group/item"
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <span className={`${methodColors[endpoint.method]} px-2 py-1 rounded text-xs font-mono font-bold whitespace-nowrap`}>
                              {endpoint.method}
                            </span>
                            <span className="text-gray-300 text-sm truncate">{endpoint.name}</span>
                          </div>
                          <button
                            onClick={() => copyToClipboard(endpoint.path, endpointId)}
                            className="text-gray-500 hover:text-blue-400 transition-colors opacity-0 group-hover/item:opacity-100"
                            title="Copy endpoint"
                          >
                            {copiedStates[endpointId] ? (
                              <span className="text-xs text-green-400">Copied!</span>
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                        <code className="text-gray-400 text-xs font-mono block truncate bg-gray-950/50 px-2 py-1 rounded">
                          {endpoint.path}
                        </code>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Code Example Section */}
      <section className="container mx-auto px-4 py-16 relative overflow-hidden">
        <SectionBackground />
        <div className="relative z-10">
          <h2 className="text-4xl font-bold text-white text-center mb-12">Quick Start Guide</h2>

          <div className="grid md:grid-cols-2 gap-8">
            {/* JavaScript Example */}
            <div className="bg-gray-800/40 backdrop-blur-sm rounded-xl border border-gray-700/50 overflow-hidden">
              <div className="bg-gray-900/50 px-6 py-4 border-b border-gray-700/30 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
                <span className="text-gray-400 text-sm font-mono">javascript</span>
              </div>
              <div className="p-6">
                <pre className="text-gray-300 text-sm overflow-x-auto font-mono leading-relaxed">
                  <code>{`const apiKey = 'your-api-key';

fetch('/api/download/instagram', {
  method: 'GET',
  headers: {
    'Authorization': \`Bearer \${apiKey}\`,
    'Content-Type': 'application/json'
  },
  params: {
    url: 'instagram-post-url'
  }
})
.then(res => res.json())
.then(data => console.log(data))`}</code>
                </pre>
              </div>
            </div>

            {/* Python Example */}
            <div className="bg-gray-800/40 backdrop-blur-sm rounded-xl border border-gray-700/50 overflow-hidden">
              <div className="bg-gray-900/50 px-6 py-4 border-b border-gray-700/30 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                <span className="text-gray-400 text-sm font-mono">python</span>
              </div>
              <div className="p-6">
                <pre className="text-gray-300 text-sm overflow-x-auto font-mono leading-relaxed">
                  <code>{`import requests

api_key = 'your-api-key'
headers = {
    'Authorization': f'Bearer {api_key}',
    'Content-Type': 'application/json'
}

response = requests.get(
    '/api/download/instagram',
    headers=headers,
    params={'url': 'instagram-post-url'}
)

print(response.json())`}</code>
                </pre>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Authentication Section */}
      <section className="container mx-auto px-4 py-16 relative overflow-hidden">
        <SectionBackground />
        <div className="relative z-10 bg-gray-800/40 backdrop-blur-sm rounded-xl border border-gray-700/50 p-8">
          <h2 className="text-3xl font-bold text-white mb-6">Authentication</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div>
              <h3 className="text-lg font-semibold text-blue-400 mb-3 font-mono">Headers</h3>
              <div className="bg-gray-900/50 rounded-lg p-4 text-sm">
                <code className="text-gray-300 font-mono">
                  Authorization: Bearer YOUR_API_KEY
                </code>
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-blue-400 mb-3 font-mono">Rate Limits</h3>
              <ul className="text-gray-300 space-y-1 text-sm">
                <li>• 1000 requests/hour</li>
                <li>• 10000 requests/day</li>
                <li>• Burst: 100 req/min</li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-blue-400 mb-3 font-mono">Status Codes</h3>
              <ul className="text-gray-300 space-y-1 text-sm">
                <li>• 200 - Success</li>
                <li>• 401 - Unauthorized</li>
                <li>• 429 - Rate limited</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-16 relative overflow-hidden">
        <SectionBackground />
        <div className="relative z-10 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">Ready to Get Started?</h2>
          <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
            Join thousands of developers using TanjiroDev APIs to power their applications.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="https://wa.me/967772350066"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-blue-600 text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-blue-700 transition-colors"
            >
              Request API Access <ExternalLink className="h-5 w-5" />
            </a>
            <a
              href="#"
              className="inline-flex items-center gap-2 border border-blue-500 text-blue-400 px-8 py-3 rounded-lg text-lg font-semibold hover:bg-blue-500/10 transition-colors"
            >
              View Documentation <ExternalLink className="h-5 w-5" />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
