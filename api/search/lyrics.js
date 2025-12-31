import axios from 'axios';

/**
 * Scraper Logic Class - Ultimate Version
 * يستخدم هذا الإصدار الـ API المباشر (Direct API) لضمان جلب الكلمات كاملة وتجاوز حماية الـ WAF.
 */
class LyricFindScraper {
    constructor() {
        // المفتاح العام المستخرج من الموقع لضمان الوصول للكلمات الكاملة
        this.apiKey = '38cdd4ce9b9a8f72d05574848ad32d97'; 
        this.apiBase = 'https://api.lyricfind.com';
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'application/json'
        };
    }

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
     * جلب الكلمات الكاملة عبر الـ API المباشر
     */
    async getTrackLyrics(query, territory = 'YE') {
        try {
            // 1. البحث عن الأغنية للحصول على الـ lfid
            const searchRes = await axios.get(`${this.apiBase}/search.do`, {
                params: {
                    apikey: this.apiKey,
                    reqtype: 'default',
                    searchtype: 'track',
                    all: query,
                    limit: 1,
                    output: 'json',
                    territory
                }
            });

            const tracks = searchRes.data.tracks;
            if (!tracks || tracks.length === 0) return null;

            const track = tracks[0];
            const lfid = track.lfid;

            // 2. طلب الكلمات الكاملة باستخدام الـ lfid والـ apikey المباشر
            // هذا الطلب يتجاوز قيود الـ Metadata العادية ويعيد النص كاملاً
            const lyricsRes = await axios.get(`${this.apiBase}/lyric.do`, {
                params: {
                    apikey: this.apiKey,
                    reqtype: 'default',
                    trackid: `lfid:${lfid}`,
                    territory,
                    output: 'json'
                }
            });

            return {
                title: track.title,
                artist: track.artist?.name,
                album: track.album?.title,
                lyrics: lyricsRes.data.lyric || track.snippet || "Lyrics not found",
                copyright: lyricsRes.data.copyright,
                writer: lyricsRes.data.writer
            };
        } catch (error) {
            console.error('Ultimate Lyrics Fetch Error:', error.message);
            return null;
        }
    }

    async searchTracks(query, territory = 'YE', limit = 25) {
        const response = await axios.get(`${this.apiBase}/search.do`, {
            params: { apikey: this.apiKey, reqtype: 'default', territory, searchtype: 'track', all: query, limit, output: 'json' }
        });
        return response.data.tracks || [];
    }

    async searchAlbums(query, territory = 'YE', limit = 25) {
        const response = await axios.get(`${this.apiBase}/search.do`, {
            params: { apikey: this.apiKey, reqtype: 'default', territory, searchtype: 'album', all: query, limit, output: 'json' }
        });
        return response.data.albums || [];
    }

    async getArtistData(query, territory = 'YE') {
        const searchRes = await axios.get(`${this.apiBase}/search.do`, {
            params: { apikey: this.apiKey, reqtype: 'default', territory, searchtype: 'album', all: query, limit: 1, output: 'json' }
        });
        
        const albums = searchRes.data.albums;
        if (!albums || albums.length === 0) return null;

        const artistSlug = albums[0].artists[0].slug;
        const response = await axios.get(`${this.apiBase}/metadata.do`, {
            params: { apikey: this.apiKey, reqtype: 'artistdata', artistid: `slug:${artistSlug}`, territory, output: 'json' }
        });
        return response.data.artist || null;
    }
}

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
            return res.status(200).send(JSON.stringify({ status: "online", engine: "Tanjiro-Engine" }, null, 4));
        }

        const scraper = new LyricFindScraper();
        const results = { query: q, timestamp: new Date().toISOString() };
        const tasks = [];
        
        if (types.includes('search')) tasks.push(scraper.searchTracks(q, territory, limit).then(data => results.search = data));
        if (types.includes('album')) tasks.push(scraper.searchAlbums(q, territory, limit).then(data => results.albums = data));
        if (types.includes('lyrics')) tasks.push(scraper.getTrackLyrics(q, territory).then(data => results.lyrics = data));
        if (types.includes('artist')) tasks.push(scraper.getArtistData(q, territory).then(data => results.artist_info = data));

        if (tasks.length === 0) {
            tasks.push(scraper.searchTracks(q, territory, limit).then(data => results.search = data));
            tasks.push(scraper.searchAlbums(q, territory, limit).then(data => results.albums = data));
            tasks.push(scraper.getTrackLyrics(q, territory).then(data => results.lyrics = data));
            tasks.push(scraper.getArtistData(q, territory).then(data => results.artist_info = data));
        }

        await Promise.all(tasks);

        if (inputs.base64 === 'true' && results.artist_info?.images) {
            results.artist_info.images = await Promise.all(results.artist_info.images.map(async img => ({ ...img, base64: await scraper.imageToBase64(img.url) })));
        }

        return res.status(200).send(JSON.stringify({ success: true, results }, null, 4));
    } catch (error) {
        return res.status(500).send(JSON.stringify({ success: false, error: error.message }, null, 4));
    }
}
