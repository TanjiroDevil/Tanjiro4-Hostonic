import axios from 'axios';

/**
 * Scraper Logic Class
 * Handles all the scraping operations for AZLyrics
 */
class AZLyricsScraper {
    constructor() {
        this.baseUrl = 'https://www.azlyrics.com';
        this.axiosInstance = axios.create({
            timeout: 10000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.34 Mobile Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9',
                'Cache-Control': 'no-cache',
                'Pragma': 'no-cache'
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
            // Regex to find song results in the table
            const songRegex = /<td class="text-left visitedlyr">\s*<a href="(https:\/\/www\.azlyrics\.com\/lyrics\/[^"]+)"[^>]*>\d+\.\s*<span><b>"([^"]+)"<\/b>(?:\s*feat\.\s*([^<]+))?<\/span>\s*-\s*<b>([^<]+)<\/b><\/a>/g;
            
            let match;
            while ((match = songRegex.exec(html)) !== null) {
                results.push({
                    url: match[1],
                    title: match[2],
                    featured: match[3] ? match[3].trim() : null,
                    artist: match[4],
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

            // Extract Artist and Song Name
            const titleMatch = html.match(/ArtistNameNc\s*=\s*"([^"]+)";/);
            const songMatch = html.match(/SongNameNc\s*=\s*"([^"]+)";/);
            
            const artist = titleMatch ? titleMatch[1] : '';
            const song = songMatch ? songMatch[1] : '';

            // Extract Lyrics
            // AZLyrics lyrics are usually inside a div without a class, following a specific comment
            const lyricsParts = html.split(/<!-- Usage of azlyrics\.com content by any third-party lyrics provider is prohibited by our licensing agreement\. Sorry about that\. -->/);
            
            if (lyricsParts.length < 2) {
                throw new Error("Could not find lyrics container");
            }

            let lyricsHtml = lyricsParts[1].split(/<\/div>/)[0];
            
            // Clean HTML tags
            let lyrics = lyricsHtml
                .replace(/<br>/g, '\n')
                .replace(/<[^>]*>/g, '')
                .trim();

            // Extract Album Info if available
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
     * Fetch image and convert to Base64 to avoid Vercel form-data issues
     * @param {string} url 
     */
    async fetchImageAsBase64(url) {
        try {
            const response = await this.axiosInstance.get(url, { responseType: 'arraybuffer' });
            const contentType = response.headers['content-type'];
            const base64 = Buffer.from(response.data, 'binary').toString('base64');
            return `data:${contentType};base64,${base64}`;
        } catch (error) {
            console.error('Image fetch failed:', error.message);
            return null;
        }
    }
}

/**
 * Main API Handler
 */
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
    const { q, url } = inputs;

    const scraper = new AZLyricsScraper();

    try {
        // 1. Show info page if no inputs provided
        if (!q && !url) {
            return res.status(200).send(JSON.stringify({
                status: "online",
                engine: "Tanjiro-Engine",
                usage: {
                    search: "/api/search/lyrics?q=song+name",
                    details: "/api/search/lyrics?url=azlyrics_url"
                },
                message: "Welcome to AZLyrics Professional Scraper API"
            }, null, 4));
        }

        // 2. Handle Lyrics Extraction by URL
        if (url) {
            if (!url.includes('azlyrics.com/lyrics/')) {
                return res.status(400).send(JSON.stringify({ error: "Invalid AZLyrics URL" }, null, 4));
            }
            const data = await scraper.getLyrics(url);
            return res.status(200).send(JSON.stringify({ success: true, data }, null, 4));
        }

        // 3. Handle Search Query
        if (q) {
            const results = await scraper.search(q);
            return res.status(200).send(JSON.stringify({ success: true, results }, null, 4));
        }

    } catch (error) {
        // Smart Error Handling
        return res.status(500).send(JSON.stringify({
            success: false,
            error: error.message,
            message: "An error occurred while processing your request. The target site might be down or blocking the request."
        }, null, 4));
    }
}
