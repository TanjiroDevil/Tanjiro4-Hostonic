import axios from 'axios';

/**
 * Scraper Logic Class
 * تم تحديث الفئة لتدعم جلب البيانات بشكل منفصل أو مدمج بناءً على النوع المطلوب.
 */
class LyricFindScraper {
    constructor() {
        this.baseUrl = 'https://lyrics.lyricfind.com/api/v1';
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.34 Mobile Safari/537.36',
            'Accept': 'application/json, text/plain, */*',
            'X-Requested-With': 'mark.via.gp',
            'Referer': 'https://lyrics.lyricfind.com/',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7'
        };
    }

    /**
     * تحويل الصور إلى Base64 (اختياري)
     */
    async imageToBase64(url) {
        try {
            const response = await axios.get(url, { responseType: 'arraybuffer' });
            const buffer = Buffer.from(response.data, 'binary');
            const mimeType = response.headers['content-type'];
            return `data:${mimeType};base64,${buffer.toString('base64')}`;
        } catch (error) {
            return url;
        }
    }

    /**
     * البحث عن الأغاني (Search)
     */
    async searchTracks(query, territory = 'YE', limit = 25) {
        const response = await axios.get(`${this.baseUrl}/search`, {
            params: { reqtype: 'default', territory, searchtype: 'track', all: query, alltracks: 'no', limit, output: 'json' },
            headers: this.headers
        });
        return response.data.tracks || [];
    }

    /**
     * البحث عن الألبومات (Album)
     */
    async searchAlbums(query, territory = 'YE', limit = 25) {
        const response = await axios.get(`${this.baseUrl}/search`, {
            params: { reqtype: 'default', territory, searchtype: 'album', all: query, limit, output: 'json' },
            headers: this.headers
        });
        return response.data.albums || [];
    }

    /**
     * جلب بيانات الفنان والكلمات (Lyrics/Artist Data)
     */
    async getArtistMetadata(query, territory = 'YE') {
        // أولاً نحتاج الـ slug الخاص بالفنان من خلال بحث سريع
        const searchRes = await axios.get(`${this.baseUrl}/search`, {
            params: { reqtype: 'default', territory, searchtype: 'album', all: query, limit: 1, output: 'json' },
            headers: this.headers
        });
        
        const albums = searchRes.data.albums;
        if (!albums || albums.length === 0) return null;

        const artistSlug = albums[0].artists[0].slug;
        const response = await axios.get(`${this.baseUrl}/metadata`, {
            params: { reqtype: 'artistdata', artistid: `slug:${artistSlug}`, territory, output: 'json', limit: 1, offset: 0 },
            headers: this.headers
        });
        return response.data.artist || null;
    }
}

/**
 * Vercel Serverless Function Handler
 */
export default async function handler(req, res) {
    // إعداد الترويسات
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    try {
        const inputs = { ...req.query, ...req.body };
        const { q, territory = 'YE', limit = 25 } = inputs;

        // معالجة الـ type ليدعم القيمة الواحدة أو المصفوفة (في حال تكرار الـ parameter)
        let types = inputs.type || [];
        if (!Array.isArray(types)) types = [types];

        // واجهة المعلومات
        if (!q) {
            return res.status(200).send(JSON.stringify({
                status: "online",
                engine: "Tanjiro-Engine",
                usage: {
                    endpoint: "/api/search/lyrics",
                    params: { q: "query", type: "search | album | lyrics", territory: "YE", limit: "25" },
                    examples: [
                        "/api/search/lyrics?q=Alan Walker&type=search",
                        "/api/search/lyrics?q=Alan Walker&type=search&type=album"
                    ]
                }
            }, null, 4));
        }

        const scraper = new LyricFindScraper();
        const results = {
            query: q,
            timestamp: new Date().toISOString()
        };

        // تنفيذ الطلبات بناءً على الـ types المطلوبة بشكل متوازي للسرعة
        const tasks = [];
        
        if (types.includes('search')) {
            tasks.push(scraper.searchTracks(q, territory, limit).then(data => results.search = data));
        }
        if (types.includes('album')) {
            tasks.push(scraper.searchAlbums(q, territory, limit).then(data => results.albums = data));
        }
        if (types.includes('lyrics')) {
            tasks.push(scraper.getArtistMetadata(q, territory).then(data => results.artist_info = data));
        }

        // إذا لم يتم تحديد type، نقوم بجلب الكل افتراضياً
        if (tasks.length === 0) {
            tasks.push(scraper.searchTracks(q, territory, limit).then(data => results.search = data));
            tasks.push(scraper.searchAlbums(q, territory, limit).then(data => results.albums = data));
            tasks.push(scraper.getArtistMetadata(q, territory).then(data => results.artist_info = data));
        }

        await Promise.all(tasks);

        // معالجة الصور لـ Base64 إذا طلب المستخدم
        if (inputs.base64 === 'true' && results.artist_info?.images) {
            results.artist_info.images = await Promise.all(
                results.artist_info.images.map(async img => ({
                    ...img,
                    base64: await scraper.imageToBase64(img.url)
                }))
            );
        }

        return res.status(200).send(JSON.stringify({
            success: true,
            results
        }, null, 4));

    } catch (error) {
        return res.status(500).send(JSON.stringify({
            success: false,
            error: "Internal Server Error",
            details: error.message
        }, null, 4));
    }
}
