import axios from 'axios';

/**
 * Tanjiro-Engine: Professional Lyrics Scraper API (Ultra-Bypass Version)
 * Using exact headers and cookies from user-provided requests
 */

class GeniusScraper {
    constructor() {
        this.baseUrl = 'https://genius.com';
        
        // Exact headers from request1.txt and request2.txt
        this.commonHeaders = {
            'Host': 'genius.com',
            'Connection': 'keep-alive',
            'sec-ch-ua-platform': '"Android"',
            'X-Requested-With': 'XMLHttpRequest',
            'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.34 Mobile Safari/537.36',
            'Accept': 'application/json, text/plain, */*',
            'sec-ch-ua': '"Android WebView";v="143", "Chromium";v="143", "Not A(Brand";v="24"',
            'sec-ch-ua-mobile': '?1',
            'Sec-Fetch-Site': 'same-origin',
            'Sec-Fetch-Mode': 'cors',
            'Sec-Fetch-Dest': 'empty',
            'Referer': 'https://genius.com/search/embed',
            'Accept-Encoding': 'gzip, deflate, br, zstd',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
            // Cookies extracted from your provided request files
            'Cookie': '_genius_ab_test_cohort=32; _cfuvid=6JNGueQy6x2JREV.O4dR8yTEDo4FPK8H1vW.9lOpIJQ-1767285685631-0.0.1.1-604800000; _genius_ab_test_tonefuse_cohort=21; genius_outbrain_rollout_percentage=62; genius_first_impression=1767285727139; ana_session_id=e3de9a58-2959-4034-897c-8c909f7c5602; mp_77967c52dc38186cc1aadebdd19e2a82_mixpanel=%7B%22distinct_id%22%3A%20%22%24device%3A19b7a702d5eb598-0b6d2ebbc9a9bb8-1e274410-46500-19b7a702d5eb599%22%2C%22%24device_id%22%3A%20%2219b7a702d5eb598-0b6d2ebbc9a9bb8-1e274410-46500-19b7a702d5eb599%22%2C%22%24initial_referrer%22%3A%20%22%24direct%22%2C%22%24initial_referring_domain%22%3A%20%22%24direct%22%2C%22__mps%22%3A%20%7B%7D%2C%22__mpso%22%3A%20%7B%7D%2C%22__mpus%22%3A%20%7B%7D%2C%22__mpa%22%3A%20%7B%7D%2C%22__mpu%22%3A%20%7B%7D%2C%22__mpr%22%3A%20%5B%5D%2C%22__mpap%22%3A%20%5B%5D%2C%22AMP%22%3A%20false%2C%22genius_platform%22%3A%20%22web%22%2C%22user_agent%22%3A%20%22Mozilla%2F5.0%20(Linux%3B%20Android%2012%3B%20V2029%20Build%2FSP1A.210812.003)%20AppleWebKit%2F537.36%20(KHTML%2C%20like%20Gecko)%20Chrome%2F143.0.7499.34%20Mobile%20Safari%2F537.36%22%2C%22assembly_uid%22%3A%20%228dd3212e-0234-4354-824e-e1a1c9037ce0%22%7D; csuuidSekindo=6956a3f0b6cbf; _lr_retry_request=true; _lr_env_src_ats=false; _csrf_token=lZySaZ4uojc0DazAcV9RMa15Regz4F9ZD4HaqLQAdu0%3D; flash=%7B%7D; _rapgenius_session=BAh7B0kiD3Nlc3Npb25faWQGOgZFVEkiJThiODEyYjNmMjA1ZDg3MDIyNjVmY2I4MWEzZmM1YThjBjsAVEkiEF9jc3JmX3Rva2VuBjsARkkiMWxaeVNhWjR1b2pjMERhekFjVjlSTWExNVJlZ3o0RjlaRDRIYXFMUUFkdTA9BjsARg%3D%3D--a32c11e264b23beb1c78590be95f82200fbbe273; _ab_tests_identifier=945b85a6-39e2-4143-b332-d28f613cbdfb'
        };
    }

    /**
     * Convert image URL to Base64
     */
    async imageToBase64(url) {
        if (!url || !url.startsWith('http')) return url;
        try {
            const response = await axios.get(url, { 
                responseType: 'arraybuffer',
                timeout: 5000,
                headers: { 'User-Agent': this.commonHeaders['User-Agent'] }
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
            const response = await axios.get(`${this.baseUrl}/api/search/multi`, {
                params: { q: query },
                headers: this.commonHeaders,
                timeout: 15000
            });

            const sections = response.data.response.sections;
            const songSection = sections.find(s => s.type === 'song');
            
            if (!songSection || !songSection.hits.length) {
                return [];
            }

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
            console.error('Search Error:', error.response?.status);
            throw new Error(`Search failed: ${error.response?.status === 403 ? 'Access Denied (403) - Cloudflare blocked the request. Try updating cookies.' : error.message}`);
        }
    }

    /**
     * Extract lyrics
     */
    async getLyrics(url) {
        try {
            const response = await axios.get(url, {
                headers: {
                    ...this.commonHeaders,
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
                    'Sec-Fetch-Dest': 'document',
                    'Sec-Fetch-Mode': 'navigate',
                    'Sec-Fetch-User': '?1',
                    'Upgrade-Insecure-Requests': '1'
                },
                timeout: 15000
            });

            const html = response.data;
            
            // Extract lyrics using data-lyrics-container
            const lyricsMatch = html.match(/<div[^>]*data-lyrics-container="true"[^>]*>([\s\S]*?)<\/div>/g);
            
            if (!lyricsMatch) {
                const fallbackMatch = html.match(/<div class="lyrics">([\s\S]*?)<\/div>/);
                if (fallbackMatch) {
                    return fallbackMatch[1].replace(/<[^>]*>/g, '').trim();
                }
                return "Lyrics not found.";
            }

            let lyrics = lyricsMatch
                .map(part => {
                    return part
                        .replace(/<br\s*\/?>/gi, '\n')
                        .replace(/<\/p>/gi, '\n\n')
                        .replace(/<[^>]*>/g, '')
                })
                .join('\n')
                .replace(/&quot;/g, '"')
                .replace(/&amp;/g, '&')
                .replace(/&lt;/g, '<')
                .replace(/&gt;/g, '>')
                .replace(/\n{3,}/g, '\n\n')
                .trim();

            return lyrics;
        } catch (error) {
            throw new Error(`Lyrics extraction failed: ${error.message}`);
        }
    }
}

export default async function handler(req, res) {
    // Force JSON Content-Type
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    
    // Set CORS Headers
    res.setHeader('Access-Control-Allow-Credentials', 'true');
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
