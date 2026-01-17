import axios from 'axios';

/**
 * Tanjiro-Engine: YouTube Scraper Logic (cURL-Perfect Version)
 * This version is a direct translation of the successful cURL command provided by the user.
 */
class YouTubeScraper {
    constructor() {
        this.apiUrl = 'https://zeemo.to/api/convert';
        
        // Headers exactly as they appear in the successful cURL
        this.headers = {
            'Host': 'zeemo.to',
            'Connection': 'keep-alive',
            'sec-ch-ua-platform': '"Android"',
            'X-XSRF-TOKEN': 'eyJpdiI6IktwanBUcGs1N21RTytORHprYnlNamc9PSIsInZhbHVlIjoiRWJJU2lmcnlYV3RZTGVpbzR0SnVWOWZkc1NvVkxnQnQ3MDNpTExpYSszYjlnV09SWC90SW5ab1lwTUhlVlRZSEdvbGlOZ2lVUERFOHIyRVdYQU5CbGg5a2tVMkV0NUUzbDFvSlk3Umxrb0NmU09RZ1VyMXlvTEx2anZ4QnkxUjQiLCJtYWMiOiI2YjBlMDU2OTEyMDkxOTQyNjQ3NjMyNWRmMzg1NTYyMzIzMjdjOWFlZjk0YzcyMDkzM2M1NzVjMjhmMDJjMWQ3IiwidGFnIjoiIn0=',
            'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.192 Mobile Safari/537.36',
            'Accept': 'application/json, text/plain, */*',
            'sec-ch-ua': '"Android WebView";v="143", "Chromium";v="143", "Not A(Brand";v="24"',
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            'sec-ch-ua-mobile': '?1',
            'Origin': 'https://zeemo.to',
            'X-Requested-With': 'mark.via.gp',
            'Sec-Fetch-Site': 'same-origin',
            'Sec-Fetch-Mode': 'cors',
            'Sec-Fetch-Dest': 'empty',
            'Referer': 'https://zeemo.to/ar/',
            'Accept-Encoding': 'gzip, deflate, br, zstd',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
            'Cookie': 'XSRF-TOKEN=eyJpdiI6IktwanBUcGs1N21RTytORHprYnlNamc9PSIsInZhbHVlIjoiRWJJU2lmcnlYV3RZTGVpbzR0SnVWOWZkc1NvVkxnQnQ3MDNpTExpYSszYjlnV09SWC90SW5ab1lwTUhlVlRZSEdvbGlOZ2lVUERFOHIyRVdYQU5CbGg5a2tVMkV0NUUzbDFvSlk3Umxrb0NmU09RZ1VyMXlvTEx2anZ4QnkxUjQiLCJtYWMiOiI2YjBlMDU2OTEyMDkxOTQyNjQ3NjMyNWRmMzg1NTYyMzIzMjdjOWFlZjk0YzcyMDkzM2M1NzVjMjhmMDJjMWQ3IiwidGFnIjoiIn0%3D; zeemo_to_session=eyJpdiI6IkxBSGpYRjh5LzdPYnprdmFNRjFybnc9PSIsInZhbHVlIjoiNlNQQlRvTFdpVXEzcW9XcHVVZUh3NkdjZDF4YnJGbjA2dkpmd1hCSnl1b21veFZnTXYzU3lERDIrOUF4SjlNZUV6NUlOSHBsRklCR2VLSW4wd2R6SmlQR043REg0U1NKai9uYlRqRWxXUGJhTjlUWWxmVEgvdWF2bDRSVTVHYVoiLCJtYWMiOiJhYWNkN2MwOWY1MWI4NjlmYmMyYzA5MzQwYjNkYWQ4NWUwYzFiMDliZTM4MWY3MjlhNjI4YjEzODE5ZGRjZjYxIiwidGFnIjoiIn0%3D'
        };
    }

    /**
     * Core request logic using the exact parameters from the cURL
     */
    async requestZeemo(youtubeUrl) {
        try {
            // Using the exact static parameters from your cURL
            const body = new URLSearchParams({
                sf_url: youtubeUrl,
                ts: '1768667300634',
                _ts: '1768469103614',
                _tsc: '0',
                _s: '4eed1f4be9b9e3c3e16c1c464b4ca9c68075cf2fc008fe1dcf54b48fc843427a'
            });

            const response = await axios.post(this.apiUrl, body.toString(), {
                headers: this.headers,
                timeout: 30000,
                decompress: true // Matches --compressed in cURL
            });

            if (!response.data || response.data.status !== 'success') {
                throw new Error(response.data?.message || 'Zeemo API returned an unsuccessful status');
            }

            return response.data;
        } catch (error) {
            if (error.response) {
                throw new Error(`Zeemo Error (${error.response.status}): ${JSON.stringify(error.response.data)}`);
            }
            throw new Error(`Network/Request Error: ${error.message}`);
        }
    }

    async getMetadata(url) {
        const data = await this.requestZeemo(url);
        return {
            title: data.meta?.title || 'YouTube Video',
            thumbnail: data.meta?.thumbnail || '',
            duration: data.meta?.duration || '',
            formats: {
                video: (data.url || []).filter(f => f.type === 'video' || f.ext === 'mp4'),
                audio: (data.url || []).filter(f => f.type === 'audio' || f.ext === 'mp3' || f.ext === 'm4a')
            }
        };
    }

    async getDownload(url, quality, type) {
        const data = await this.requestZeemo(url);
        let selected;

        if (type === 'audio') {
            selected = (data.url || []).find(f => f.type === 'audio' || f.ext === 'mp3');
        } else {
            // Find specific quality or fallback to first video
            selected = (data.url || []).find(f => f.quality && f.quality.includes(quality)) || (data.url || []).find(f => f.type === 'video');
        }

        if (!selected) throw new Error('Requested format or quality not found');

        return {
            title: data.meta?.title,
            downloadUrl: selected.url,
            quality: selected.quality || selected.subname,
            size: selected.size,
            ext: selected.ext
        };
    }
}

/**
 * Vercel/Netlify Serverless Handler
 */
export default async function handler(req, res) {
    // Force JSON response and CORS
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Requested-With');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') return res.status(200).end();

    const inputs = { ...req.query, ...req.body };
    const { url, quality, type } = inputs;
    const scraper = new YouTubeScraper();

    try {
        if (!url) {
            return res.status(200).end(JSON.stringify({
                status: true,
                engine: "Tanjiro-Engine",
                message: "YouTube Downloader API is Ready",
                usage: {
                    metadata: "?url=[LINK]",
                    download: "?url=[LINK]&quality=[720]&type=[video|audio]"
                }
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
            message: error.message
        }, null, 4));
    }
}
