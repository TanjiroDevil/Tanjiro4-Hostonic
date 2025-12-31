import axios from 'axios';

/**
 * Scraper Logic Class
 * تنظم هذه الفئة جميع عمليات السكراب والطلبات الخارجية لضمان نظافة الكود.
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
     * تحويل الصور إلى Base64 لتجنب مشاكل Vercel
     */
    async imageToBase64(url) {
        try {
            const response = await axios.get(url, { responseType: 'arraybuffer' });
            const buffer = Buffer.from(response.data, 'binary');
            const mimeType = response.headers['content-type'];
            return `data:${mimeType};base64,${buffer.toString('base64')}`;
        } catch (error) {
            return url; // العودة للرابط الأصلي في حال الفشل
        }
    }

    /**
     * البحث عن الألبومات (Request 1)
     */
    async searchAlbums(query, territory = 'YE', limit = 25) {
        const response = await axios.get(`${this.baseUrl}/search`, {
            params: {
                reqtype: 'default',
                territory,
                searchtype: 'album',
                all: query,
                limit,
                output: 'json'
            },
            headers: this.headers
        });
        return response.data;
    }

    /**
     * جلب بيانات الفنان (Request 2)
     */
    async getArtistData(artistSlug, territory = 'YE') {
        const response = await axios.get(`${this.baseUrl}/metadata`, {
            params: {
                reqtype: 'artistdata',
                artistid: `slug:${artistSlug}`,
                territory,
                output: 'json',
                limit: 1,
                offset: 0
            },
            headers: this.headers
        });
        return response.data;
    }

    /**
     * البحث عن المسارات/الأغاني (Request 3)
     */
    async searchTracks(query, territory = 'YE', limit = 25) {
        const response = await axios.get(`${this.baseUrl}/search`, {
            params: {
                reqtype: 'default',
                territory,
                searchtype: 'track',
                all: query,
                alltracks: 'no',
                limit,
                output: 'json'
            },
            headers: this.headers
        });
        return response.data;
    }

    /**
     * تجميع كافة البيانات في رد واحد احترافي
     */
    async getFullScrap(query, territory = 'YE') {
        const [albumsData, tracksData] = await Promise.all([
            this.searchAlbums(query, territory),
            this.searchTracks(query, territory)
        ]);

        let artistData = null;
        if (albumsData.albums && albumsData.albums.length > 0) {
            const artistSlug = albumsData.albums[0].artists[0].slug;
            artistData = await this.getArtistData(artistSlug, territory);
        }

        return {
            query,
            timestamp: new Date().toISOString(),
            artist: artistData ? artistData.artist : null,
            albums: albumsData.albums || [],
            tracks: tracksData.tracks || []
        };
    }
}

/**
 * Vercel Serverless Function Handler
 */
export default async function handler(req, res) {
    // إعداد ترويسات CORS و X-Powered-By
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    try {
        // دمج المدخلات من query و body
        const inputs = { ...req.query, ...req.body };
        const { q, territory } = inputs;

        // واجهة المعلومات البسيطة عند عدم وجود مدخلات
        if (!q) {
            return res.status(200).send(JSON.stringify({
                status: "online",
                message: "Welcome to LyricFind Professional Scraper API",
                engine: "Tanjiro-Engine",
                usage: {
                    endpoint: "/api/search/lyrics",
                    parameters: {
                        q: "Search query (e.g. Alan Walker)",
                        territory: "Country code (default: YE)"
                    },
                    example: "/api/search/lyrics?q=Alan Walker"
                }
            }, null, 4));
        }

        const scraper = new LyricFindScraper();
        const data = await scraper.getFullScrap(q, territory || 'YE');

        // معالجة الصور وتحويلها لـ Base64 إذا طلب المستخدم ذلك (اختياري لزيادة الاستقرار)
        if (inputs.base64 === 'true') {
            if (data.artist && data.artist.images) {
                data.artist.images = await Promise.all(data.artist.images.map(async img => ({
                    ...img,
                    base64: await scraper.imageToBase64(img.url)
                })));
            }
        }

        return res.status(200).send(JSON.stringify({
            success: true,
            data
        }, null, 4));

    } catch (error) {
        console.error('Scraper Error:', error.message);
        return res.status(error.response?.status || 500).send(JSON.stringify({
            success: false,
            error: "Failed to fetch data from target source",
            details: error.message,
            code: error.response?.status || 500
        }, null, 4));
    }
}
