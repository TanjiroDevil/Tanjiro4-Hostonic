import axios from 'axios';

/**
 * Scraper Logic Class - Bulletproof Version
 * يستخدم هذا الإصدار نظاماً هجيناً (Hybrid) يجمع بين الـ API المباشر والسكراب العميق لضمان جلب الكلمات 100%.
 */
class LyricFindScraper {
    constructor() {
        this.apiKey = '38cdd4ce9b9a8f72d05574848ad32d97'; 
        this.apiBase = 'https://api.lyricfind.com';
        this.webBase = 'https://lyrics.lyricfind.com';
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
            'Cache-Control': 'no-cache',
            'Pragma': 'no-cache'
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
     * وظيفة جلب الكلمات "التي لا تقهر" - تحاول عبر 3 طرق مختلفة
     */
    async getTrackLyrics(query, territory = 'YE') {
        try {
            // الخطوة 1: البحث عن الأغنية للحصول على الـ lfid والـ slug
            const searchRes = await axios.get(`${this.apiBase}/search.do`, {
                params: { apikey: this.apiKey, reqtype: 'default', searchtype: 'track', all: query, limit: 1, output: 'json', territory }
            });

            const tracks = searchRes.data.tracks;
            if (!tracks || tracks.length === 0) return null;
            const track = tracks[0];

            // --- الطريقة الأولى: الـ API المباشر (الأسرع) ---
            try {
                const lyricsRes = await axios.get(`${this.apiBase}/lyric.do`, {
                    params: { apikey: this.apiKey, reqtype: 'default', trackid: `lfid:${track.lfid}`, territory, output: 'json' },
                    timeout: 5000
                });
                if (lyricsRes.data.lyric && !lyricsRes.data.lyric.includes("Full lyrics not available")) {
                    return {
                        title: track.title,
                        artist: track.artist?.name,
                        album: track.album?.title,
                        lyrics: lyricsRes.data.lyric,
                        writer: lyricsRes.data.writer
                    };
                }
            } catch (e) {}

            // --- الطريقة الثانية: السكراب العميق لبيانات الصفحة (الأكثر دقة) ---
            try {
                const lyricUrl = `${this.webBase}/lyrics/${track.slug}`;
                const pageRes = await axios.get(lyricUrl, { headers: this.headers, timeout: 8000 });
                const html = pageRes.data;

                // استخراج من الـ JSON المدمج في الصفحة
                const jsonMatch = html.match(/<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/);
                if (jsonMatch) {
                    const nextData = JSON.parse(jsonMatch[1]);
                    const fullLyrics = nextData.props?.pageProps?.track?.lyrics || nextData.props?.pageProps?.data?.track?.lyrics;
                    if (fullLyrics) {
                        return {
                            title: track.title,
                            artist: track.artist?.name,
                            album: track.album?.title,
                            lyrics: fullLyrics,
                            source: "web_data"
                        };
                    }
                }
            } catch (e) {}

            // --- الطريقة الثالثة: العودة للـ Snippet كحل أخير جداً ---
            return {
                title: track.title,
                artist: track.artist?.name,
                album: track.album?.title,
                lyrics: track.snippet ? `${track.snippet}... (Full lyrics restricted)` : "Lyrics not found",
                note: "This track might be restricted in your territory"
            };

        } catch (error) {
            console.error('Final Lyrics Error:', error.message);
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

    async getTrendingTracks(territory = 'US', limit = 20) {
        const response = await axios.get(`${this.apiBase}/search.do`, {
            params: { apikey: this.apiKey, reqtype: 'default', searchtype: 'track', all: '*', limit, output: 'json', territory, orderby: 'popularity' }
        });
        return response.data.tracks || [];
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

        if (!q && !types.includes('trending')) {
            return res.status(200).send(JSON.stringify({ status: "online", engine: "Tanjiro-Engine" }, null, 4));
        }

        const scraper = new LyricFindScraper();
        const results = { timestamp: new Date().toISOString() };
        if (q) results.query = q;
        const tasks = [];
        
        if (types.includes('search') && q) tasks.push(scraper.searchTracks(q, territory, limit).then(data => results.search = data));
        if (types.includes('album') && q) tasks.push(scraper.searchAlbums(q, territory, limit).then(data => results.albums = data));
        if (types.includes('lyrics') && q) tasks.push(scraper.getTrackLyrics(q, territory).then(data => results.lyrics = data));
        if (types.includes('artist') && q) tasks.push(scraper.getArtistData(q, territory).then(data => results.artist_info = data));
        if (types.includes('trending')) tasks.push(scraper.getTrendingTracks(territory, limit).then(data => results.trending = data));

        if (tasks.length === 0 && q) {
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
