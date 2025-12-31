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

    // 1. البحث عن أغاني (Tracks) أو ألبومات (Albums)
    async search(query, searchType = 'track') {
        try {
            const response = await axios.get(`${this.apiBase}/search`, {
                params: {
                    reqtype: 'default',
                    territory: 'YE',
                    searchtype: searchType, // 'track' أو 'album'
                    all: query,
                    limit: 25,
                    output: 'json'
                },
                headers: this.headers
            });
            return response.data;
        } catch (error) {
            throw new Error(`Search Error: ${error.message}`);
        }
    }

    // 2. جلب الكلمات (Lyrics) - التعديل الجوهري هنا
    async getLyrics(slug) {
        try {
            const response = await axios.get(`${this.apiBase}/metadata`, {
                params: {
                    reqtype: 'default', // الموقع يستخدم default لجلب البيانات الأساسية ومنها الكلمات
                    trackid: `slug:${slug}`,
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

    // 3. جلب بيانات الفنان (Artist Info)
    async getArtist(slug) {
        try {
            const response = await axios.get(`${this.apiBase}/metadata`, {
                params: {
                    reqtype: 'artistdata',
                    artistid: `slug:${slug}`,
                    territory: 'YE',
                    output: 'json'
                },
                headers: this.headers
            });
            return response.data;
        } catch (error) {
            throw new Error(`Artist Fetch Error: ${error.message}`);
        }
    }
}

export default async function handler(req, res) {
    // ترويسات الاستجابة الاحترافية
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    const engine = new LyricFindEngine();
    const data = { ...req.query, ...req.body };
    const { q, type } = data;

    // واجهة ترحيبية وتعليمات الاستخدام
    if (!q) {
        return res.status(200).send(JSON.stringify({
            status: "active",
            engine: "Tanjiro-Engine",
            usage: {
                search_track: "/api/lyrics?q=name&type=search",
                search_album: "/api/lyrics?q=name&type=album",
                get_lyrics: "/api/lyrics?q=track-slug&type=lyrics",
                get_artist: "/api/lyrics?q=artist-slug&type=artist"
            }
        }, null, 4));
    }

    try {
        let result;

        switch (type) {
            case 'search':
                result = await engine.search(q, 'track');
                break;
            case 'album':
                result = await engine.search(q, 'album');
                break;
            case 'lyrics':
                result = await engine.getLyrics(q);
                break;
            case 'artist':
                result = await engine.getArtist(q);
                break;
            default:
                result = await engine.search(q, 'track'); // الافتراضي بحث أغاني
        }

        res.status(200).send(JSON.stringify({
            success: true,
            timestamp: Date.now(),
            data: result
        }, null, 4));

    } catch (error) {
        res.status(500).send(JSON.stringify({
            success: false,
            error: error.message
        }, null, 4));
    }
}
