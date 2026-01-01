import axios from 'axios';

/**
 * Tanjiro-Engine: Professional Lyrics Scraper API
 * Designed for Vercel Serverless Functions
 */

class GeniusScraper {
    constructor() {
        this.baseUrl = 'https://genius.com';
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.34 Mobile Safari/537.36',
            'Accept': 'application/json, text/plain, */*',
            'X-Requested-With': 'XMLHttpRequest',
            'Referer': 'https://genius.com/search/embed'
        };
    }

    /**
     * Convert image URL to Base64 to avoid form-data issues in Vercel
     */
    async imageToBase64(url) {
        try {
            const response = await axios.get(url, { responseType: 'arraybuffer' });
            const buffer = Buffer.from(response.data, 'binary');
            const mimeType = response.headers['content-type'];
            return `data:${mimeType};base64,${buffer.toString('base64')}`;
        } catch (error) {
            return url; // Return original URL if conversion fails
        }
    }

    /**
     * Search for songs using Genius API
     */
    async search(query) {
        try {
            const response = await axios.get(`${this.baseUrl}/api/search/multi`, {
                params: { q: query },
                headers: this.headers
            });

            const sections = response.data.response.sections;
            const songSection = sections.find(s => s.type === 'song');
            
            if (!songSection || !songSection.hits.length) {
                return [];
            }

            const results = await Promise.all(songSection.hits.map(async (hit) => {
                const song = hit.result;
                return {
                    id: song.id,
                    title: song.title,
                    full_title: song.full_title,
                    artist: song.primary_artist.name,
                    url: song.url,
                    image: await this.imageToBase64(song.song_art_image_thumbnail_url),
                    release_date: song.release_date_for_display
                };
            }));

            return results;
        } catch (error) {
            throw new Error(`Search failed: ${error.message}`);
        }
    }

    /**
     * Extract lyrics from a song page
     */
    async getLyrics(url) {
        try {
            const response = await axios.get(url, {
                headers: {
                    ...this.headers,
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
                }
            });

            const html = response.data;
            
            // Basic extraction logic using regex for lyrics containers
            // Genius often uses data-lyrics-container="true"
            const lyricsMatch = html.match(/<div[^>]*data-lyrics-container="true"[^>]*>([\s\S]*?)<\/div>/g);
            
            if (!lyricsMatch) {
                return "Lyrics not found or protected.";
            }

            let lyrics = lyricsMatch
                .map(part => part.replace(/<[^>]*>/g, '\n')) // Remove HTML tags
                .join('\n')
                .replace(/\n{3,}/g, '\n\n') // Clean up extra newlines
                .trim();

            return lyrics;
        } catch (error) {
            throw new Error(`Lyrics extraction failed: ${error.message}`);
        }
    }
}

export default async function handler(req, res) {
    // Set CORS Headers
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    // Merge query and body inputs
    const inputs = { ...req.query, ...req.body };
    const { q, url, action } = inputs;

    const scraper = new GeniusScraper();

    try {
        // Welcome/Info Page
        if (!q && !url && !action) {
            return res.status(200).send(JSON.stringify({
                status: "online",
                engine: "Tanjiro-Engine",
                usage: {
                    search: "/api/search/lyrics?q=song+name",
                    lyrics: "/api/search/lyrics?url=genius_song_url",
                    full: "/api/search/lyrics?action=full&q=song+name"
                },
                author: "Manus AI"
            }, null, 4));
        }

        let result;

        if (action === 'full' && q) {
            const searchResults = await scraper.search(q);
            if (searchResults.length > 0) {
                const lyrics = await scraper.getLyrics(searchResults[0].url);
                result = { ...searchResults[0], lyrics };
            } else {
                result = { message: "No results found" };
            }
        } else if (q) {
            result = await scraper.search(q);
        } else if (url) {
            result = { lyrics: await scraper.getLyrics(url) };
        }

        res.status(200).send(JSON.stringify({
            success: true,
            timestamp: new Date().toISOString(),
            data: result
        }, null, 4));

    } catch (error) {
        res.status(500).send(JSON.stringify({
            success: false,
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        }, null, 4));
    }
}
