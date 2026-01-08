import axios from 'axios';

// 1. Scraper Logic Class (بدون تغيير)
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
            if (!results || !Array.isArray(results) || results.length === 0) throw new Error(`No lyrics found`);
            const song = results[0];
            const rawLyrics = song.plainLyrics || song.syncedLyrics || song.lyrics || null;
            const cleaned = this.cleanLyrics(rawLyrics);
            if (!cleaned) throw new Error("Lyrics unavailable.");
            return {
                status: true,
                title: song.trackName,
                artist: song.artistName,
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
    
    // استخراج الاستعلام (Query) بطريقة تدعم req.url (Netlify V2) أو req.query (Vercel)
    let searchQuery;
    if (req.query) {
        searchQuery = req.query.q || req.query.query;
    } else if (req.url) {
        const url = new URL(req.url, `http://${req.headers?.host || 'localhost'}`);
        searchQuery = url.searchParams.get('q') || url.searchParams.get('query');
    }

    const commonHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'X-Powered-By': 'Tanjiro-Engine',
        'Content-Type': 'application/json'
    };

    // دالة الاستجابة الموحدة
    const sendResponse = (statusCode, payload) => {
        const bodyString = JSON.stringify(payload, null, 4);

        // إذا كنا في Vercel/Node.js التقليدي
        if (res && typeof res.status === 'function' && typeof res.setHeader === 'function') {
            Object.entries(commonHeaders).forEach(([k, v]) => res.setHeader(k, v));
            return res.status(statusCode).send(bodyString);
        }

        // إذا كنا في Netlify Functions V2 (توقع كائن Response)
        return new Response(bodyString, {
            status: statusCode,
            headers: commonHeaders
        });
    };

    if (!searchQuery) {
        return sendResponse(200, {
            status: "active",
            usage: { example: "/api/search/lyrics?q=Perfect" }
        });
    }

    try {
        const data = await scraper.fetchLyrics(searchQuery);
        return sendResponse(200, { creator: "Tanjiro", results: data });
    } catch (error) {
        return sendResponse(500, { status: false, message: error.message });
    }
}
