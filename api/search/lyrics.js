import axios from 'axios';

/**
 * Scraper Logic Class
 * Handles all the scraping operations for AZLyrics
 */
class AZLyricsScraper {
    constructor() {
        this.baseUrl = 'https://www.azlyrics.com';
        this.axiosInstance = axios.create({
            timeout: 15000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9',
            }
        });
    }

    /**
     * Search for songs based on a query
     * @param {string} query 
     */
    async search(query) {
        try {
            const searchUrl = `${this.baseUrl}/search/?q=${encodeURIComponent(query)}`;
            const response = await this.axiosInstance.get(searchUrl);
            const html = response.data;

            const results = [];
            
            /**
             * Improved Regex:
             * 1. Matches the link: href="(...)"
             * 2. Matches the title inside <b>"..."</b>
             * 3. Optionally matches feat.
             * 4. Matches the artist inside the last <b>...</b>
             */
            const songRegex = /<td class="text-left visitedlyr">\s*<a href="([^"]+)"[^>]*>.*?<b>"([^"]+)"<\/b>(?:\s*feat\.\s*([^<]+))?<\/span>\s*-\s*<b>([^<]+)<\/b><\/a>/gs;
            
            let match;
            while ((match = songRegex.exec(html)) !== null) {
                results.push({
                    url: match[1].startsWith('http') ? match[1] : `${this.baseUrl}${match[1]}`,
                    title: this.cleanText(match[2]),
                    featured: match[3] ? this.cleanText(match[3]) : null,
                    artist: this.cleanText(match[4]),
                });
            }

            return results;
        } catch (error) {
            throw new Error(`Search failed: ${error.message}`);
        }
    }

    /**
     * Get lyrics from a specific AZLyrics URL
     * @param {string} url 
     */
    async getLyrics(url) {
        try {
            const response = await this.axiosInstance.get(url);
            const html = response.data;

            // Extract Artist and Song Name from scripts
            const artistMatch = html.match(/ArtistNameNc\s*=\s*"([^"]+)";/) || html.match(/ArtistName\s*=\s*"([^"]+)";/);
            const songMatch = html.match(/SongNameNc\s*=\s*"([^"]+)";/) || html.match(/SongName\s*=\s*"([^"]+)";/);
            
            const artist = artistMatch ? artistMatch[1] : '';
            const song = songMatch ? songMatch[1] : '';

            // Extract Lyrics using the specific comment markers
            const lyricsParts = html.split(/<!-- Usage of azlyrics\.com content by any third-party lyrics provider is prohibited by our licensing agreement\. Sorry about that\. -->/);
            
            if (lyricsParts.length < 2) {
                throw new Error("Could not find lyrics container");
            }

            let lyricsHtml = lyricsParts[1].split(/<\/div>/)[0];
            
            // Clean HTML tags and entities
            let lyrics = lyricsHtml
                .replace(/<br>/g, '\n')
                .replace(/<[^>]*>/g, '')
                .replace(/&quot;/g, '"')
                .replace(/&amp;/g, '&')
                .trim();

            // Extract Album Info
            const albumMatch = html.match(/album:\s*<b>"([^"]+)"<\/b>\s*\((\d{4})\)/);
            const albumImageMatch = html.match(/class="album-image"\s*src="([^"]+)"/);
            
            let albumImageBase64 = null;
            if (albumImageMatch) {
                const imageUrl = albumImageMatch[1].startsWith('http') ? albumImageMatch[1] : `${this.baseUrl}${albumImageMatch[1]}`;
                albumImageBase64 = await this.fetchImageAsBase64(imageUrl);
            }

            return {
                artist,
                song,
                lyrics,
                album: albumMatch ? albumMatch[1] : null,
                year: albumMatch ? albumMatch[2] : null,
                image: albumImageBase64
            };
        } catch (error) {
            throw new Error(`Lyrics extraction failed: ${error.message}`);
        }
    }

    /**
     * Fetch image and convert to Base64
     */
    async fetchImageAsBase64(url) {
        try {
            const response = await this.axiosInstance.get(url, { responseType: 'arraybuffer' });
            const contentType = response.headers['content-type'];
            const base64 = Buffer.from(response.data, 'binary').toString('base64');
            return `data:${contentType};base64,${base64}`;
        } catch (error) {
            return null;
        }
    }

    /**
     * Helper to clean HTML entities from text
     */
    cleanText(text) {
        return text
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .trim();
    }
}

/**
 * Main API Handler
 */
export default async function handler(req, res) {
    // Set Headers
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    const inputs = { ...req.query, ...req.body };
    const { q, url } = inputs;

    const scraper = new AZLyricsScraper();

    try {
        // 1. Info Page
        if (!q && !url) {
            return res.status(200).end(JSON.stringify({
                status: "online",
                engine: "Tanjiro-Engine",
                usage: {
                    search: "/api/search/lyrics?q=song+name",
                    details: "/api/search/lyrics?url=azlyrics_url"
                },
                message: "Welcome to AZLyrics Professional Scraper API"
            }, null, 4));
        }

        // 2. Lyrics Extraction
        if (url) {
            if (!url.includes('azlyrics.com/lyrics/')) {
                return res.status(400).end(JSON.stringify({ error: "Invalid AZLyrics URL" }, null, 4));
            }
            const data = await scraper.getLyrics(url);
            return res.status(200).end(JSON.stringify({ success: true, data }, null, 4));
        }

        // 3. Search Query
        if (q) {
            const results = await scraper.search(q);
            return res.status(200).end(JSON.stringify({ 
                success: true, 
                count: results.length,
                results 
            }, null, 4));
        }

    } catch (error) {
        return res.status(500).end(JSON.stringify({
            success: false,
            error: error.message,
            message: "An error occurred. The target site might be blocking the request or the structure has changed."
        }, null, 4));
    }
}
