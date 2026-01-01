import axios from 'axios';

// 1. Scraper Logic Class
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
            .replace(/\[?\d{1,2}:\d{2}(?:[:.]\d{1,3})?\]?/g, '') // إزالة التوقيت [00:00.00]
            .replace(/<\/?[^>]+(>|$)/g, '') // إزالة HTML tags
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
                timeout: 8000 // تجنب تعليق الدالة في Vercel
            });

            const results = response.data;

            if (!results || !Array.isArray(results) || results.length === 0) {
                throw new Error(`No lyrics found for: ${query}`);
            }

            const song = results[0];
            const rawLyrics = song.plainLyrics || song.syncedLyrics || song.lyrics || null;
            const cleaned = this.cleanLyrics(rawLyrics);

            if (!cleaned) {
                throw new Error("Lyrics content is empty or unavailable.");
            }

            return {
                status: true,
                title: song.trackName,
                artist: song.artistName,
                album: song.albumName,
                duration: song.duration,
                lyrics: cleaned,
                thumbnail: song.albumArtUrl || null // إذا وجد رابط صورة
            };
        } catch (error) {
            throw new Error(error.message);
        }
    }
}

// 2. API Handler (Vercel Entry Point)
export default async function handler(req, res) {
    // إعداد ترويسات CORS و Engine Info
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    const scraper = new LyricsScraper();
    
    // قبول البيانات من query أو body
    const { query } = { ...req.query, ...req.body };

    // واجهة المعلومات عند طلب الرابط بدون مدخلات
    if (!query) {
        return res.status(200).send(JSON.stringify({
            status: "active",
            engine: "Tanjiro-Engine",
            usage: {
                endpoint: "/api/search/lyrics",
                parameters: { query: "string (song name or artist)" },
                example: "/api/search/lyrics?query=Perfect Ed Sheeran"
            }
        }, null, 4));
    }

    try {
        const data = await scraper.fetchLyrics(query);
        
        // رد JSON مرتب
        return res.status(200).send(JSON.stringify({
            creator: "Tanjiro",
            results: data
        }, null, 4));

    } catch (error) {
        // نظام معالجة الأخطاء الذكي
        return res.status(500).send(JSON.stringify({
            status: false,
            error: "Scraper Error",
            message: error.message,
            suggestion: "Check if the song name is correct or try again later."
        }, null, 4));
    }
}
