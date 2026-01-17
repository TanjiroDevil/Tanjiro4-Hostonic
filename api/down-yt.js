import axios from 'axios';

/**
 * Tanjiro-Engine: YouTube Scraper Logic (Dynamic Version)
 * Optimized to handle dynamic timestamps and session headers from Zeemo.to
 */
class YouTubeScraper {
    constructor() {
        this.convertUrl = 'https://zeemo.to/api/convert';
        
        // Base headers from your request3.txt
        this.baseHeaders = {
            'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.192 Mobile Safari/537.36',
            'Accept': 'application/json, text/plain, */*',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            'X-Requested-With': 'mark.via.gp',
            'Origin': 'https://zeemo.to',
            'Referer': 'https://zeemo.to/ar/',
            // These tokens might need periodic manual updates if they expire
            'X-XSRF-TOKEN': 'eyJpdiI6IktwanBUcGs1N21RTytORHprYnlNamc9PSIsInZhbHVlIjoiRWJJU2lmcnlYV3RZTGVpbzR0SnVWOWZkc1NvVkxnQnQ3MDNpTExpYSszYjlnV09SWC90SW5ab1lwTUhlVlRZSEdvbGlOZ2lVUERFOHIyRVdYQU5CbGg5a2tVMkV0NUUzbDFvSlk3Umxrb0NmU09RZ1VyMXlvTEx2anZ4QnkxUjQiLCJtYWMiOiI2YjBlMDU2OTEyMDkxOTQyNjQ3NjMyNWRmMzg1NTYyMzIzMjdjOWFlZjk0YzcyMDkzM2M1NzVjMjhmMDJjMWQ3IiwidGFnIjoiIn0=',
            'Cookie': 'XSRF-TOKEN=eyJpdiI6IktwanBUcGs1N21RTytORHprYnlNamc9PSIsInZhbHVlIjoiRWJJU2lmcnlYV3RZTGVpbzR0SnVWOWZkc1NvVkxnQnQ3MDNpTExpYSszYjlnV09SWC90SW5ab1lwTUhlVlRZSEdvbGlOZ2lVUERFOHIyRVdYQU5CbGg5a2tVMkV0NUUzbDFvSlk3Umxrb0NmU09RZ1VyMXlvTEx2anZ4QnkxUjQiLCJtYWMiOiI2YjBlMDU2OTEyMDkxOTQyNjQ3NjMyNWRmMzg1NTYyMzIzMjdjOWFlZjk0YzcyMDkzM2M1NzVjMjhmMDJjMWQ3IiwidGFnIjoiIn0%3D; zeemo_to_session=eyJpdiI6IkxBSGpYRjh5LzdPYnprdmFNRjFybnc9PSIsInZhbHVlIjoiNlNQQlRvTFdpVXEzcW9XcHVVZUh3NkdjZDF4YnJGbjA2dkpmd1hCSnl1b21veFZnTXYzU3lERDIrOUF4SjlNZUV6NUlOSHBsRklCR2VLSW4wd2R6SmlQR043REg0U1NKai9uYlRqRWxXUGJhTjlUWWxmVEgvdWF2bDRSVTVHYVoiLCJtYWMiOiJhYWNkN2MwOWY1MWI4NjlmYmMyYzA5MzQwYjNkYWQ4NWUwYzFiMDliZTM4MWY3MjlhNjI4YjEzODE5ZGRjZjYxIiwidGFnIjoiIn0%3D'
        };
    }

    /**
     * Generate dynamic payload based on current time
     */
    async fetchFromZeemo(youtubeUrl) {
        try {
            const now = Date.now();
            // Dynamically calculating timestamps to match the pattern in your request
            const params = new URLSearchParams({
                sf_url: youtubeUrl,
                ts: now.toString(),
                _ts: (now - 200000).toString(), // Simulating the gap found in your request
                _tsc: '0',
                _s: '4eed1f4be9b9e3c3e16c1c464b4ca9c68075cf2fc008fe1dcf54b48fc843427a' // This signature is the most sensitive part
            });

            const response = await axios.post(this.convertUrl, params.toString(), {
                headers: this.baseHeaders,
                timeout: 25000
            });

            // If Zeemo returns success: false, we capture their specific message
            if (!response.data || response.data.status !== 'success') {
                const zeemoMsg = response.data?.message || 'Unknown Zeemo Error';
                throw new Error(`Zeemo rejected request: ${zeemoMsg}`);
            }

            return response.data;
        } catch (error) {
            if (error.response) {
                throw new Error(`HTTP ${error.response.status}: ${JSON.stringify(error.response.data)}`);
            }
            throw new Error(error.message);
        }
    }

    async getMetadata(url) {
        const data = await this.fetchFromZeemo(url);
        return {
            title: data.meta?.title || 'YouTube Video',
            thumbnail: data.meta?.thumbnail || '',
            duration: data.meta?.duration || '',
            formats: {
                video: (data.url || []).filter(f => f.type === 'video'),
                audio: (data.url || []).filter(f => f.type === 'audio')
            }
        };
    }

    async getDownload(url, quality, type) {
        const data = await this.fetchFromZeemo(url);
        let selected;

        if (type === 'audio') {
            selected = (data.url || []).find(f => f.type === 'audio');
        } else {
            // Match quality (e.g., "720") or fallback to first video
            selected = (data.url || []).find(f => f.quality && f.quality.includes(quality)) || (data.url || []).find(f => f.type === 'video');
        }

        if (!selected) throw new Error('Requested format/quality not found');

        return {
            title: data.meta?.title,
            downloadUrl: selected.url,
            quality: selected.quality || selected.subname,
            size: selected.size,
            ext: selected.ext
        };
    }
}

export default async function handler(req, res) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    const inputs = { ...req.query, ...req.body };
    const { url, quality, type } = inputs;
    const scraper = new YouTubeScraper();

    try {
        if (!url) {
            return res.status(200).end(JSON.stringify({
                status: true,
                engine: "Tanjiro-Engine",
                usage: { metadata: "?url=[LINK]", download: "?url=[LINK]&quality=[720]&type=[video|audio]" }
            }, null, 4));
        }

        if (quality || type) {
            const result = await scraper.getDownload(url, quality, type);
            return res.status(200).end(JSON.stringify({ status: true, data: result }, null, 4));
        } else {
            const metadata = await scraper.getMetadata(url);
            return res.status(200).end(JSON.stringify({ status: true, data: metadata }, null, 4));
        }
    } catch (error) {
        return res.status(500).end(JSON.stringify({
            status: false,
            error: "Scraper Failure",
            message: error.message,
            debug_hint: "If 'Zeemo rejected request' appears, the _s token or Cookies in the code have expired and need to be refreshed from a new browser session."
        }, null, 4));
    }
}
