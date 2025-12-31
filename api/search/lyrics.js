import axios from 'axios';

class LyricFindEngine {
    constructor() {
        this.apiBase = 'https://lyrics.lyricfind.com/api/v1';
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
            'Accept': 'application/json, text/plain, */*',
            'Referer': 'https://lyrics.lyricfind.com/',
            'X-Requested-With': 'mark.via.gp'
        };
    }

    // محرك البحث لجلب قائمة الأغاني
    async searchTracks(query) {
        try {
            const response = await axios.get(`${this.apiBase}/search`, {
                params: {
                    reqtype: 'default',
                    territory: 'YE',
                    searchtype: 'track', // تم استخراجه من طلبك الثالث
                    all: query,
                    limit: 10,
                    output: 'json'
                },
                headers: this.headers
            });
            return response.data.tracks || [];
        } catch (error) {
            throw new Error(`Search Error: ${error.message}`);
        }
    }

    // جلب كلمات الأغنية بناءً على الـ Slug أو الـ ID
    async getLyrics(trackSlug) {
        try {
            // موقع LyricFind غالباً يدمج الكلمات في طلب الـ Metadata أو صفحة العرض
            // بناءً على الرابط في طلبك: https://lyrics.lyricfind.com/lyrics/track-slug
            const response = await axios.get(`${this.apiBase}/metadata`, {
                params: {
                    reqtype: 'lyrics',
                    trackid: `slug:${trackSlug}`,
                    territory: 'YE',
                    output: 'json'
                },
                headers: this.headers
            });
            return response.data;
        } catch (error) {
            throw new Error(`Lyrics Fetch Error: ${error.message}`);
        }
    }
}

export default async function handler(req, res) {
    // ترويسات CORS والاحترافية
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    const engine = new LyricFindEngine();
    const queryData = { ...req.query, ...req.body };
    const { q, type } = queryData;

    // واجهة المعلومات البسيطة
    if (!q) {
        return res.status(200).send(JSON.stringify({
            status: "Online",
            engine: "Tanjiro-Engine",
            endpoints: {
                search: "/api/lyrics?q=اسم الاغنية",
                details: "/api/lyrics?q=slug-name&type=lyrics"
            }
        }, null, 4));
    }

    try {
        let result;
        if (type === 'lyrics') {
            // إذا طلب الكلمات مباشرة باستخدام الـ slug
            result = await engine.getLyrics(q);
        } else {
            // البحث الافتراضي
            const tracks = await engine.searchTracks(q);
            result = {
                total: tracks.length,
                results: tracks.map(t => ({
                    title: t.title,
                    artist: t.artist.name,
                    slug: t.slug, // سنستخدم هذا لجلب الكلمات لاحقاً
                    snippet: t.snippet,
                    image: `https://lyrics.lyricfind.com/${t.album?.coverArt}`
                }))
            };
        }

        res.status(200).send(JSON.stringify({ success: true, data: result }, null, 4));
    } catch (error) {
        res.status(500).send(JSON.stringify({ success: false, error: error.message }, null, 4));
    }
}
