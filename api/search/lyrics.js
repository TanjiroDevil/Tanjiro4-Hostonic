import axios from 'axios';

/**
 * Scraper Logic Class
 * تم تحسين وظيفة جلب الكلمات لضمان استخراجها بشكل صحيح من الرد.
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

    async searchTracks(query, territory = 'YE', limit = 25) {
        const response = await axios.get(`${this.baseUrl}/search`, {
            params: { reqtype: 'default', territory, searchtype: 'track', all: query, alltracks: 'no', limit, output: 'json' },
            headers: this.headers
        });
        return response.data.tracks || [];
    }

    async searchAlbums(query, territory = 'YE', limit = 25) {
        const response = await axios.get(`${this.baseUrl}/search`, {
            params: { reqtype: 'default', territory, searchtype: 'album', all: query, limit, output: 'json' },
            headers: this.headers
        });
        return response.data.albums || [];
    }

    /**
     * إصلاح جلب الكلمات: تم تعديل الـ reqtype والـ params لضمان جلب الكلمات النصية.
     */
    async getTrackLyrics(query, territory = 'YE') {
        try {
            // 1. البحث عن الأغنية للحصول على الـ slug أو الـ lfid
            const searchRes = await axios.get(`${this.baseUrl}/search`, {
                params: { reqtype: 'default', territory, searchtype: 'track', all: query, limit: 1, output: 'json' },
                headers: this.headers
            });

            const tracks = searchRes.data.tracks;
            if (!tracks || tracks.length === 0) return null;

            const track = tracks[0];
            const trackSlug = track.slug;

            // 2. جلب البيانات التفصيلية (Metadata) مع الكلمات
            // ملاحظة: الموقع أحياناً يستخدم 'trackdata' وأحياناً يحتاج 'lyrics' مباشرة
            const response = await axios.get(`${this.baseUrl}/metadata`, {
                params: { 
                    reqtype: 'trackdata', 
                    trackid: `slug:${trackSlug}`, 
                    territory, 
                    output: 'json',
                    useragent: this.headers['User-Agent'] // إضافة الـ useragent كـ param أيضاً لزيادة الاستقرار
                },
                headers: this.headers
            });

            const trackData = response.data.track;
            
            // إذا لم تكن الكلمات موجودة في trackData، نحاول البحث عنها في أماكن أخرى في الرد
            let lyricsContent = trackData?.lyrics || response.data.lyrics || null;

            // إذا كانت الكلمات لا تزال null، قد تكون موجودة في snippet كحل أخير أو الرد يحتاج طلب مختلف
            if (!lyricsContent && track.snippet) {
                lyricsContent = track.snippet + "... (Full lyrics not available in metadata)";
            }

            return {
                title: trackData?.title || track.title,
                artist: trackData?.artist?.name || track.artist?.name,
                album: trackData?.album?.title || track.album?.title,
                lyrics: lyricsContent,
                instrumental: trackData?.instrumental || track.instrumental,
                lyricfind_url: trackData?.lyricfind_url || track.lyricfind_url
            };
        } catch (error) {
            console.error('Lyrics Fetch Error:', error.message);
            return null;
        }
    }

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
                    params: { q: "query", type: "search | album | lyrics | artist" }
                }
            }, null, 4));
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
            results.artist_info.images = await Promise.all(
                results.artist_info.images.map(async img => ({
                    ...img,
                    base64: await scraper.imageToBase64(img.url)
                }))
            );
        }

        return res.status(200).send(JSON.stringify({ success: true, results }, null, 4));

    } catch (error) {
        return res.status(500).send(JSON.stringify({ success: false, error: "Internal Server Error", details: error.message }, null, 4));
    }
}
