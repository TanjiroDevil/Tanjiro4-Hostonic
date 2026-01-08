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
            .replace(/\[?\d{1,2}:\d{2}(?:[:.]\d{1,3})?\]?/g, '') 
            .replace(/<\/?[^>]+(>|$)/g, '') 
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
                timeout: 20000 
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
                thumbnail: song.albumArtUrl || null
            };
        } catch (error) {
            throw new Error(error.message);
        }
    }
}

// 2. API Handler (Vercel Entry Point)
export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    const scraper = new LyricsScraper();
    
    // دعم q و query من الرابط أو من الـ body
    const inputs = { ...req.query, ...req.body };
    const searchQuery = inputs.q || inputs.query;

    if (!searchQuery) {
        return res.status(200).send(JSON.stringify({
            status: "active",
            engine: "Tanjiro-Engine",
            usage: {
                endpoint: "/api/search/lyrics",
                parameters: ["q", "query"],
                example: "/api/search/lyrics?q=Perfect Ed Sheeran"
            }
        }, null, 4));
    }

    try {
        const data = await scraper.fetchLyrics(searchQuery);
        
        return res.status(200).send(JSON.stringify({
            creator: "Tanjiro",
            results: data
        }, null, 4));

    } catch (error) {
        return res.status(500).send(JSON.stringify({
            status: false,
            error: "Scraper Error",
            message: error.message
        }, null, 4));
    }
}
