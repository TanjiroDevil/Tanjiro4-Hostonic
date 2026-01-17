import axios from 'axios';

/**
 * Tanjiro-Engine: YouTube Scraper Logic (Professional Version)
 * Strictly following the provided Request/Response data for Zeemo.to
 */
class YouTubeScraper {
    constructor() {
        this.convertUrl = 'https://zeemo.to/api/convert';
        
        // Headers extracted exactly from request3.txt
        this.commonHeaders = {
            'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.192 Mobile Safari/537.36',
            'Accept': 'application/json, text/plain, */*',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
            'Accept-Encoding': 'gzip, deflate, br, zstd',
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            'X-XSRF-TOKEN': 'eyJpdiI6IktwanBUcGs1N21RTytORHprYnlNamc9PSIsInZhbHVlIjoiRWJJU2lmcnlYV3RZTGVpbzR0SnVWOWZkc1NvVkxnQnQ3MDNpTExpYSszYjlnV09SWC90SW5ab1lwTUhlVlRZSEdvbGlOZ2lVUERFOHIyRVdYQU5CbGg5a2tVMkV0NUUzbDFvSlk3Umxrb0NmU09RZ1VyMXlvTEx2anZ4QnkxUjQiLCJtYWMiOiI2YjBlMDU2OTEyMDkxOTQyNjQ3NjMyNWRmMzg1NTYyMzIzMjdjOWFlZjk0YzcyMDkzM2M1NzVjMjhmMDJjMWQ3IiwidGFnIjoiIn0=',
            'X-Requested-With': 'mark.via.gp',
            'Origin': 'https://zeemo.to',
            'Sec-Fetch-Site': 'same-origin',
            'Sec-Fetch-Mode': 'cors',
            'Sec-Fetch-Dest': 'empty',
            'Referer': 'https://zeemo.to/ar/',
            'Cookie': 'XSRF-TOKEN=eyJpdiI6IktwanBUcGs1N21RTytORHprYnlNamc9PSIsInZhbHVlIjoiRWJJU2lmcnlYV3RZTGVpbzR0SnVWOWZkc1NvVkxnQnQ3MDNpTExpYSszYjlnV09SWC90SW5ab1lwTUhlVlRZSEdvbGlOZ2lVUERFOHIyRVdYQU5CbGg5a2tVMkV0NUUzbDFvSlk3Umxrb0NmU09RZ1VyMXlvTEx2anZ4QnkxUjQiLCJtYWMiOiI2YjBlMDU2OTEyMDkxOTQyNjQ3NjMyNWRmMzg1NTYyMzIzMjdjOWFlZjk0YzcyMDkzM2M1NzVjMjhmMDJjMWQ3IiwidGFnIjoiIn0%3D; zeemo_to_session=eyJpdiI6IkxBSGpYRjh5LzdPYnprdmFNRjFybnc9PSIsInZhbHVlIjoiNlNQQlRvTFdpVXEzcW9XcHVVZUh3NkdjZDF4YnJGbjA2dkpmd1hCSnl1b21veFZnTXYzU3lERDIrOUF4SjlNZUV6NUlOSHBsRklCR2VLSW4wd2R6SmlQR043REg0U1NKai9uYlRqRWxXUGJhTjlUWWxmVEgvdWF2bDRSVTVHYVoiLCJtYWMiOiJhYWNkN2MwOWY1MWI4NjlmYmMyYzA5MzQwYjNkYWQ4NWUwYzFiMDliZTM4MWY3MjlhNjI4YjEzODE5ZGRjZjYxIiwidGFnIjoiIn0%3D'
        };
    }

    /**
     * Fetch metadata using the exact payload structure from request3.txt
     */
    async fetchFromZeemo(youtubeUrl) {
        try {
            // Payload parameters exactly as provided in request3.txt
            const params = new URLSearchParams({
                sf_url: youtubeUrl,
                ts: '1768667300634',
                _ts: '1768469103614',
                _tsc: '0',
                _s: '4eed1f4be9b9e3c3e16c1c464b4ca9c68075cf2fc008fe1dcf54b48fc843427a'
            });

            const response = await axios.post(this.convertUrl, params.toString(), {
                headers: this.commonHeaders,
                timeout: 20000
            });

            if (!response.data || response.data.status !== 'success') {
                throw new Error(response.data?.message || 'Zeemo conversion failed');
            }

            return response.data;
        } catch (error) {
            throw new Error(`Zeemo Error: ${error.message}`);
        }
    }

    /**
     * Logic to handle metadata request
     */
    async getMetadata(url) {
        const data = await this.fetchFromZeemo(url);
        return {
            title: data.meta?.title || 'Unknown',
            thumbnail: data.meta?.thumbnail || '',
            duration: data.meta?.duration || '',
            formats: {
                video: (data.url || []).filter(f => f.type === 'video' || f.ext === 'mp4'),
                audio: (data.url || []).filter(f => f.type === 'audio' || f.ext === 'mp3' || f.ext === 'm4a')
            }
        };
    }

    /**
     * Logic to handle download link request
     */
    async getDownload(url, quality, type) {
        const data = await this.fetchFromZeemo(url);
        let selected;

        if (type === 'audio') {
            selected = (data.url || []).find(f => f.type === 'audio' || f.ext === 'mp3');
        } else {
            selected = (data.url || []).find(f => f.quality === quality) || (data.url || []).find(f => f.type === 'video');
        }

        if (!selected) throw new Error('Requested format not found');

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
 * Vercel/Netlify Handler
 */
export default async function handler(req, res) {
    // Professional Headers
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
                info: "YouTube Downloader API",
                usage: {
                    info: "?url=[LINK]",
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
