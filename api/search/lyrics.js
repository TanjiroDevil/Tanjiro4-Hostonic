import axios from 'axios';

/**
 * Tanjiro-Engine: Professional Lyrics Scraper API (Fixed Version)
 * Designed for Vercel Serverless Functions
 */

class GeniusScraper {
    constructor() {
        this.baseUrl = 'https://genius.com';
        // Updated headers to better mimic a real browser and avoid 403
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'application/json, text/plain, */*',
            'Accept-Language': 'en-US,en;q=0.9',
            'Sec-Fetch-Dest': 'empty',
            'Sec-Fetch-Mode:': 'cors',
            'Sec-Fetch-Site': 'same-origin',
            'X-Requested-With': 'XMLHttpRequest',
            'Referer': 'https://genius.com/'
        };
    }

    /**
     * Convert image URL to Base64
     */
    async imageToBase64(url) {
        if (!url) return null;
        try {
            const response = await axios.get(url, { 
                responseType: 'arraybuffer',
                timeout: 5000,
                headers: { 'User-Agent': this.headers['User-Agent'] }
            });
            const buffer = Buffer.from(response.data, 'binary');
            const mimeType = response.headers['content-type'] || 'image/jpeg';
            return `data:${mimeType};base64,${buffer.toString('base64')}`;
        } catch (error) {
            return url; 
        }
    }

    /**
     * Search for songs
     */
    async search(query) {
        try {
            // Using the search endpoint from request1.txt
            const response = await axios.get(`${this.baseUrl}/api/search/multi`, {
                params: { q: query },
                headers: this.headers,
                timeout: 10000
            });

            const sections = response.data.response.sections;
            const songSection = sections.find(s => s.type === 'song');
            
            if (!songSection || !songSection.hits.length) {
                return [];
            }

            // Limit to top 5 results for performance
            const hits = songSection.hits.slice(0, 5);

            const results = await Promise.all(hits.map(async (hit) => {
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
            console.error('Search Error:', error.response?.status, error.message);
            throw new Error(`Search failed: ${error.response?.status === 403 ? 'Access Denied (403) - Genius blocked the request' : error.message}`);
        }
    }

    /**
     * Extract lyrics
     */
    async getLyrics(url) {
        try {
            const response = await axios.get(url, {
                headers: {
                    ...this.headers,
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
                    'Sec-Fetch-Dest': 'document',
                    'Sec-Fetch-Mode': 'navigate'
                },
                timeout: 10000
            });

            const html = response.data;
            
            // Improved regex to find lyrics containers
            const lyricsMatch = html.match(/<div[^>]*data-lyrics-container="true"[^>]*>([\s\S]*?)<\/div>/g);
            
            if (!lyricsMatch) {
                // Fallback for older Genius layouts
                const fallbackMatch = html.match(/<div class="lyrics">([\s\S]*?)<\/div>/);
                if (fallbackMatch) {
                    return fallbackMatch[1].replace(/<[^>]*>/g, '').trim();
                }
                return "Lyrics not found. The song might be instrumental or the page structure has changed.";
            }

            let lyrics = lyricsMatch
                .map(part => {
                    return part
                        .replace(/<br\s*\/?>/gi, '\n') // Convert <br> to newlines
                        .replace(/<\/p>/gi, '\n\n')    // Convert </p> to double newlines
                        .replace(/<[^>]*>/g, '')       // Strip all other tags
                })
                .join('\n')
                .replace(/&quot;/g, '"')
                .replace(/&amp;/g, '&')
                .replace(/\n{3,}/g, '\n\n')
                .trim();

            return lyrics;
        } catch (error) {
            throw new Error(`Lyrics extraction failed: ${error.message}`);
        }
    }
}

export default async function handler(req, res) {
    // 1. Force JSON Content-Type
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    
    // 2. Set CORS Headers
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
    res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Content-Type');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    const inputs = { ...req.query, ...req.body };
    const { q, url, action } = inputs;

    const scraper = new GeniusScraper();

    try {
        if (!q && !url && !action) {
            const welcome = {
                status: "online",
                engine: "Tanjiro-Engine",
                usage: {
                    search: "/api/search/lyrics?q=song+name",
                    lyrics: "/api/search/lyrics?url=genius_song_url",
                    full: "/api/search/lyrics?action=full&q=song+name"
                }
            };
            return res.status(200).end(JSON.stringify(welcome, null, 4));
        }

        let result;

        if (action === 'full' && q) {
            const searchResults = await scraper.search(q);
            if (searchResults && searchResults.length > 0) {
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

        // 3. Use .end() with JSON.stringify to ensure raw JSON output
        return res.status(200).end(JSON.stringify({
            success: true,
            timestamp: new Date().toISOString(),
            data: result
        }, null, 4));

    } catch (error) {
        return res.status(500).end(JSON.stringify({
            success: false,
            error: error.message
        }, null, 4));
    }
}
