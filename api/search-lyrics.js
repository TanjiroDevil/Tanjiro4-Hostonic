import axios from 'axios';

// 1. Scraper Logic Class (يبقى كما هو بدون تغيير)
class LyricsScraper {
    constructor() {
        this.baseUrl = 'https://lrclib.net/api/search';
        this.headers = {
            'x-user-agent': 'LRCLIB Web Client (https://github.com/tranxuanthang/lrclib)',
            'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',
            'accept': 'application/json',
            'lrclib-client': 'LRCLIB Web Client',
            'Sec-Fetch-Site': 'same-origin',
        };
    }

    cleanLyrics(raw) {
        if (!raw) return null;
        return String(raw)
            .replace(/\[?\d{1,2}:\d{2}(?:[:.]\d{1,3})?\]?/g, '') 
            .replace(/<\/?[^>]+(>|$)/g, '') 
            .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
            .replace(/\r/g, '')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
    }

    async fetchLyrics(query) {
        try {
            const response = await axios.get(this.baseUrl, {
                params: { q: query },
                headers: this.headers,
                timeout: 20000 
            });

            const results = response.data;
            if (!results || !Array.isArray(results) || results.length === 0) {
                throw new Error(`No lyrics found for: ${query}`);
            }

            const song = results[0];
            const rawLyrics = song.plainLyrics || song.syncedLyrics || song.lyrics || null;
            const cleaned = this.cleanLyrics(rawLyrics);

            if (!cleaned) throw new Error("Lyrics content is empty or unavailable.");

            return {
                status: true,
                title: song.trackName,
                artist: song.artistName,
                album: song.albumName,
                duration: song.duration,
                lyrics: cleaned,
                thumbnail: song.albumArtUrl || null
            };
        } catch (error) {
            throw new Error(error.message);
        }
    }
}

// 2. Universal API Handler
export default async function handler(req, res) {
    const scraper = new LyricsScraper();
    
    // توحيد استقبال البيانات (Netlify قد يرسل الجسم كـ String)
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const inputs = { ...req.query, ...body };
    const searchQuery = inputs.q || inputs.query;

    // تعريف الترويسات (Headers) المشتركة
    const commonHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'X-Powered-By': 'Tanjiro-Engine',
        'Content-Type': 'application/json'
    };

    // وظيفة مساعدة لإرسال الاستجابة بناءً على المنصة
    const sendResponse = (statusCode, payload) => {
        const bodyString = JSON.stringify(payload, null, 4);
        
        // التحقق: هل نحن في بيئة Vercel/Express؟
        if (res && typeof res.status === 'function') {
            Object.entries(commonHeaders).forEach(([key, value]) => res.setHeader(key, value));
            return res.status(statusCode).send(bodyString);
        }

        // نحن في بيئة Netlify/Lambda
        return {
            statusCode: statusCode,
            headers: commonHeaders,
            body: bodyString
        };
    };

    if (!searchQuery) {
        return sendResponse(200, {
            status: "active",
            engine: "Tanjiro-Engine",
            usage: {
                endpoint: "/api/search/lyrics",
                parameters: ["q", "query"],
                example: "/api/search/lyrics?q=Perfect Ed Sheeran"
            }
        });
    }

    try {
        const data = await scraper.fetchLyrics(searchQuery);
        return sendResponse(200, {
            creator: "Tanjiro",
            results: data
        });
    } catch (error) {
        return sendResponse(500, {
            status: false,
            error: "Scraper Error",
            message: error.message
        });
    }
}
