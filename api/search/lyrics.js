import axios from 'axios';

/**
 * Scraper Logic Class
 * تم التحديث لدعم 4 أنواع من البيانات: search, album, lyrics, artist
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
     * تحويل الصور إلى Base64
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
     * 1. البحث عن الأغاني (search)
     */
    async searchTracks(query, territory = 'YE', limit = 25) {
        const response = await axios.get(`${this.baseUrl}/search`, {
            params: { reqtype: 'default', territory, searchtype: 'track', all: query, alltracks: 'no', limit, output: 'json' },
            headers: this.headers
        });
        return response.data.tracks || [];
    }

    /**
     * 2. البحث عن الألبومات (album)
     */
    async searchAlbums(query, territory = 'YE', limit = 25) {
        const response = await axios.get(`${this.baseUrl}/search`, {
            params: { reqtype: 'default', territory, searchtype: 'album', all: query, limit, output: 'json' },
            headers: this.headers
        });
        return response.data.albums || [];
    }

    /**
     * 3. جلب كلمات الأغنية (lyrics)
     * تقوم بالبحث عن الأغنية أولاً ثم جلب بياناتها بما فيها الكلمات
     */
    async getTrackLyrics(query, territory = 'YE') {
        const searchRes = await axios.get(`${this.baseUrl}/search`, {
            params: { reqtype: 'default', territory, searchtype: 'track', all: query, limit: 1, output: 'json' },
            headers: this.headers
        });

        const tracks = searchRes.data.tracks;
        if (!tracks || tracks.length === 0) return null;

        const trackSlug = tracks[0].slug;
        const response = await axios.get(`${this.baseUrl}/metadata`, {
            params: { reqtype: 'trackdata', trackid: `slug:${trackSlug}`, territory, output: 'json' },
            headers: this.headers
        });

        const trackData = response.data.track;
        return trackData ? {
            title: trackData.title,
            artist: trackData.artist?.name,
            album: trackData.album?.title,
            lyrics: trackData.lyrics, // الكلمات النصية
            snippet: trackData.snippet
        } : null;
    }

    /**
     * 4. جلب بيانات الفنان الشاملة (artist)
     */
    async getArtistData(query, territory = 'YE') {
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
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    try {
        const inputs = { ...req.query, ...req.body };
        const { q, territory = 'YE', limit = 25 } = inputs;

        let types = inputs.type || [];
        if (!Array.isArray(types)) types = [types];

        if (!q) {
            return res.status(200).send(JSON.stringify({
                status: "online",
                engine: "Tanjiro-Engine",
                usage: {
                    endpoint: "/api/search/lyrics",
                    params: { q: "query", type: "search | album | lyrics | artist", territory: "YE", limit: "25" },
                    examples: [
                        "/api/search/lyrics?q=Alan Walker&type=search",
                        "/api/search/lyrics?q=Faded&type=lyrics",
                        "/api/search/lyrics?q=Alan Walker&type=artist"
                    ]
                }
            }, null, 4));
        }

        const scraper = new LyricFindScraper();
        const results = { query: q, timestamp: new Date().toISOString() };
        const tasks = [];
        
        if (types.includes('search')) {
            tasks.push(scraper.searchTracks(q, territory, limit).then(data => results.search = data));
        }
        if (types.includes('album')) {
            tasks.push(scraper.searchAlbums(q, territory, limit).then(data => results.albums = data));
        }
        if (types.includes('lyrics')) {
            tasks.push(scraper.getTrackLyrics(q, territory).then(data => results.lyrics = data));
        }
        if (types.includes('artist')) {
            tasks.push(scraper.getArtistData(q, territory).then(data => results.artist_info = data));
        }

        // الافتراضي: جلب الكل
        if (tasks.length === 0) {
            tasks.push(scraper.searchTracks(q, territory, limit).then(data => results.search = data));
            tasks.push(scraper.searchAlbums(q, territory, limit).then(data => results.albums = data));
            tasks.push(scraper.getTrackLyrics(q, territory).then(data => results.lyrics = data));
            tasks.push(scraper.getArtistData(q, territory).then(data => results.artist_info = data));
        }

        await Promise.all(tasks);

        // معالجة الصور لـ Base64 في بيانات الفنان إذا طلب المستخدم
        if (inputs.base64 === 'true' && results.artist_info?.images) {
            results.artist_info.images = await Promise.all(
                results.artist_info.images.map(async img => ({
                    ...img,
                    base64: await scraper.imageToBase64(img.url)
                }))
            );
        }

        return res.status(200).send(JSON.stringify({ success: true, results }, null, 4));

    } catch (error) {
        return res.status(500).send(JSON.stringify({
            success: false,
            error: "Internal Server Error",
            details: error.message
        }, null, 4));
    }
}
