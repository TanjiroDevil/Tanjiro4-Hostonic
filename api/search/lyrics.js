import axios from 'axios';

/**
 * Scraper Logic Class - Ultra Robust Version
 */
class AZLyricsScraper {
    constructor() {
        this.baseUrl = 'https://www.azlyrics.com';
        this.axiosInstance = axios.create({
            timeout: 15000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9',
                'Referer': 'https://www.azlyrics.com/',
            }
        });
    }

    /**
     * Robust Search using string splitting and minimal regex
     */
    async search(query) {
        try {
            const searchUrl = `${this.baseUrl}/search/?q=${encodeURIComponent(query)}`;
            const response = await this.axiosInstance.get(searchUrl);
            const html = response.data;

            // Check if we are being blocked or got a different page
            if (html.includes('id="cf--wrapper"') || html.includes('captcha')) {
                throw new Error("Blocked by Cloudflare/Captcha. Try again later or use a proxy.");
            }

            const results = [];
            
            // Split by the table rows to isolate each result
            const rows = html.split('<td class="text-left visitedlyr">');
            
            // Skip the first part as it's before the first result
            for (let i = 1; i < rows.length; i++) {
                const row = rows[i].split('</td>')[0]; // Get content until end of cell
                
                try {
                    const urlMatch = row.match(/href="([^"]+)"/);
                    const titleMatch = row.match(/<b>"([^"]+)"<\/b>/);
                    const artistMatch = row.match(/- <b>([^<]+)<\/b>/);
                    const featMatch = row.match(/feat\.\s*([^<]+)<\/span>/);

                    if (urlMatch && titleMatch && artistMatch) {
                        results.push({
                            url: urlMatch[1].startsWith('http') ? urlMatch[1] : `${this.baseUrl}${urlMatch[1]}`,
                            title: this.cleanText(titleMatch[1]),
                            featured: featMatch ? this.cleanText(featMatch[1]) : null,
                            artist: this.cleanText(artistMatch[1]),
                        });
                    }
                } catch (e) {
                    continue; // Skip malformed rows
                }
            }

            return { results, debug: { htmlLength: html.length, rowsFound: rows.length - 1 } };
        } catch (error) {
            throw new Error(`Search failed: ${error.message}`);
        }
    }

    /**
     * Robust Lyrics Extraction
     */
    async getLyrics(url) {
        try {
            const response = await this.axiosInstance.get(url);
            const html = response.data;

            // Extract Artist/Song from title or scripts
            const titleTag = html.match(/<title>([^<]+)<\/title>/);
            let artist = '', song = '';
            
            if (titleTag) {
                const parts = titleTag[1].split(' - ');
                artist = parts[0] ? parts[0].trim() : '';
                song = parts[1] ? parts[1].replace('Lyrics | AZLyrics.com', '').trim() : '';
            }

            // Fallback to scripts if title fails
            if (!artist) {
                const artistMatch = html.match(/ArtistNameNc\s*=\s*"([^"]+)";/);
                if (artistMatch) artist = artistMatch[1];
            }

            // Extract Lyrics using the most stable marker
            const marker = '<!-- Usage of azlyrics.com content by any third-party lyrics provider is prohibited by our licensing agreement. Sorry about that. -->';
            const parts = html.split(marker);
            
            if (parts.length < 2) {
                throw new Error("Lyrics marker not found. The site structure might have changed.");
            }

            let lyricsHtml = parts[1].split('</div>')[0];
            let lyrics = lyricsHtml
                .replace(/<br>/g, '\n')
                .replace(/<[^>]*>/g, '')
                .replace(/&quot;/g, '"')
                .replace(/&amp;/g, '&')
                .trim();

            // Album Info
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
                album: albumMatch ? this.cleanText(albumMatch[1]) : null,
                year: albumMatch ? albumMatch[2] : null,
                image: albumImageBase64
            };
        } catch (error) {
            throw new Error(`Lyrics extraction failed: ${error.message}`);
        }
    }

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

    cleanText(text) {
        if (!text) return text;
        return text
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/\s+/g, ' ')
            .trim();
    }
}

/**
 * Main API Handler
 */
export default async function handler(req, res) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') return res.status(200).end();

    const inputs = { ...req.query, ...req.body };
    const { q, url } = inputs;
    const scraper = new AZLyricsScraper();

    try {
        if (!q && !url) {
            return res.status(200).end(JSON.stringify({
                status: "online",
                engine: "Tanjiro-Engine",
                info: "AZLyrics Professional Scraper"
            }, null, 4));
        }

        if (url) {
            const data = await scraper.getLyrics(url);
            return res.status(200).end(JSON.stringify({ success: true, data }, null, 4));
        }

        if (q) {
            const { results, debug } = await scraper.search(q);
            return res.status(200).end(JSON.stringify({ 
                success: true, 
                count: results.length,
                results,
                _debug: debug // Helpful to see what's happening
            }, null, 4));
        }
    } catch (error) {
        return res.status(500).end(JSON.stringify({
            success: false,
            error: error.message
        }, null, 4));
    }
}
