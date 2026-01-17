import axios from 'axios';

/**
 * Tanjiro-Engine: YouTube Scraper Logic (Updated)
 * Optimized for Vercel & Netlify Serverless Functions
 */
class YouTubeScraper {
    constructor() {
        this.baseUrl = 'https://zeemo.to/api/convert';
        // Updated headers to be more realistic and include session simulation
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.192 Mobile Safari/537.36',
            'Accept': 'application/json, text/plain, */*',
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            'X-Requested-With': 'mark.via.gp',
            'Origin': 'https://zeemo.to',
            'Referer': 'https://zeemo.to/ar/',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7'
        };
    }

    /**
     * Fetch video metadata and available qualities
     */
    async getMetadata(url) {
        try {
            const timestamp = Date.now();
            
            // Note: Zeemo often requires a valid session or CSRF. 
            // We will try to send the request with the parameters found in your request3.
            const payload = new URLSearchParams({
                sf_url: url,
                ts: timestamp,
                _ts: timestamp - 5000,
                _tsc: 0,
                _s: '4eed1f4be9b9e3c3e16c1c464b4ca9c68075cf2fc008fe1dcf54b48fc843427a' 
            });

            const response = await axios.post(this.baseUrl, payload.toString(), { 
                headers: this.headers,
                timeout: 15000 // 15 seconds timeout
            });
            
            // Check if response is valid JSON and has success status
            if (!response.data || (response.data.status !== 'success' && !response.data.url)) {
                const msg = response.data?.message || 'Target site returned an invalid response';
                throw new Error(msg);
            }

            return {
                title: response.data.meta?.title || 'YouTube Video',
                thumbnail: response.data.meta?.thumbnail || '',
                duration: response.data.meta?.duration || '',
                source: url,
                formats: {
                    video: (response.data.url || []).filter(f => f.type === 'video' || f.ext === 'mp4'),
                    audio: (response.data.url || []).filter(f => f.type === 'audio' || f.ext === 'mp3' || f.ext === 'm4a')
                }
            };
        } catch (error) {
            if (error.response) {
                throw new Error(`Zeemo API Error: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
            }
            throw new Error(`Metadata Fetch Failed: ${error.message}`);
        }
    }

    async getDownloadLink(url, quality, type) {
        const metadata = await this.getMetadata(url);
        let selectedFormat;

        if (type === 'audio') {
            selectedFormat = metadata.formats.audio[0];
        } else {
            // Try to find exact quality, otherwise take the best available
            selectedFormat = metadata.formats.video.find(f => f.quality.includes(quality)) || metadata.formats.video[0];
        }

        if (!selectedFormat || !selectedFormat.url) {
            throw new Error('Requested quality or type not found in the available formats');
        }

        return {
            title: metadata.title,
            thumbnail: metadata.thumbnail,
            downloadUrl: selectedFormat.url,
            quality: selectedFormat.quality || selectedFormat.subname,
            size: selectedFormat.size || 'Unknown',
            ext: selectedFormat.ext
        };
    }
}

/**
 * Main API Handler
 */
export default async function handler(req, res) {
    // Set Headers for JSON and CORS
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    const inputs = { ...req.query, ...req.body };
    const { url, quality, type } = inputs;
    const scraper = new YouTubeScraper();

    try {
        if (!url) {
            return res.status(200).end(JSON.stringify({
                status: true,
                engine: "Tanjiro-Engine",
                message: "YouTube Downloader API is Active",
                usage: {
                    metadata: "?url=[YOUTUBE_URL]",
                    download: "?url=[YOUTUBE_URL]&quality=[720|480]&type=[video|audio]"
                }
            }, null, 4));
        }

        if (quality || type) {
            const result = await scraper.getDownloadLink(url, quality, type);
            return res.status(200).end(JSON.stringify({
                status: true,
                data: result
            }, null, 4));
        } else {
            const metadata = await scraper.getMetadata(url);
            return res.status(200).end(JSON.stringify({
                status: true,
                data: metadata
            }, null, 4));
        }

    } catch (error) {
        return res.status(500).end(JSON.stringify({
            status: false,
            error: "Scraper Failure",
            message: error.message,
            hint: "The target site might have updated its security or the URL is invalid."
        }, null, 4));
    }
}
