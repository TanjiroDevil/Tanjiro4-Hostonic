import axios from 'axios';

/**
 * Scraper Logic Class
 * تم التحديث لاستخراج الكلمات الكاملة مباشرة من صفحة الويب لضمان الدقة 100%.
 */
class LyricFindScraper {
    constructor() {
        this.baseUrl = 'https://lyrics.lyricfind.com/api/v1';
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'application/json, text/plain, */*',
            'X-Requested-With': 'mark.via.gp',
            'Referer': 'https://lyrics.lyricfind.com/',
            'Accept-Language': 'en-US,en;q=0.9'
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
     * استخراج الكلمات الكاملة عبر السكراب المباشر لصفحة الويب
     */
    async getTrackLyrics(query, territory = 'YE') {
        try {
            // 1. البحث عن الأغنية للحصول على الرابط
            const searchRes = await axios.get(`${this.baseUrl}/search`, {
                params: { reqtype: 'default', territory, searchtype: 'track', all: query, limit: 1, output: 'json' },
                headers: this.headers
            });

            const tracks = searchRes.data.tracks;
            if (!tracks || tracks.length === 0) return null;

            const track = tracks[0];
            const lyricUrl = track.lyricfind_url || `https://lyrics.lyricfind.com/lyrics/${track.slug}`;

            // 2. جلب صفحة الويب الخاصة بالكلمات
            const pageRes = await axios.get(lyricUrl, {
                headers: { ...this.headers, 'Accept': 'text/html' }
            });

            const html = pageRes.data;

            // 3. استخراج الكلمات باستخدام Regex (لضمان السرعة وعدم الحاجة لمكتبات ثقيلة مثل cheerio)
            // نبحث عن المحتوى داخل كلاسات الكلمات المشهورة في الموقع
            let fullLyrics = "";
            
            // محاولة استخراج الكلمات من الـ JSON المدمج في الصفحة (Next.js data)
            const jsonMatch = html.match(/<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/);
            if (jsonMatch) {
                try {
                    const nextData = JSON.parse(jsonMatch[1]);
                    const trackData = nextData.props?.pageProps?.track || nextData.props?.pageProps?.data?.track;
                    if (trackData && trackData.lyrics) {
                        fullLyrics = trackData.lyrics;
                    }
                } catch (e) {}
            }

            // إذا فشل الـ JSON، نحاول استخراجها من الـ HTML مباشرة
            if (!fullLyrics) {
                const lyricsMatch = html.match(/<div class="[^"]*lyrics[^"]*">(.*?)<\/div>/s);
                if (lyricsMatch) {
                    fullLyrics = lyricsMatch[1].replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '').trim();
                }
            }

            return {
                title: track.title,
                artist: track.artist?.name,
                album: track.album?.title,
                lyrics: fullLyrics || track.snippet || "Lyrics found but could not be parsed fully.",
                lyricfind_url: lyricUrl
            };
        } catch (error) {
            console.error('Full Lyrics Fetch Error:', error.message);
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
