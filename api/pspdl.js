import axios from "axios";

/**
 * PSPScraper Logic - Tanjiro-Engine
 */
class PSPScraper {
    constructor() {
        this.baseUrl = 'https://cdromance.org';
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36',
            'X-Requested-With': 'mark.via.gp',
            'Accept-Language': 'en-US,en;q=0.9',
        };
    }

    async searchGames(query) {
        try {
            const response = await axios.get(`${this.baseUrl}/`, {
                params: { s: query, platform: 'psp' },
                headers: this.headers,
                timeout: 8000
            });
            const html = response.data;
            const results = [];
            const itemRegex = /<div class="results-item">[\s\S]*?<a href="(https:\/\/cdromance\.org\/psp\/[^"]+)"[\s\S]*?src="([^"]+)"[\s\S]*?class="results-title">([^<]+)<\/h2>/g;
            
            let match;
            while ((match = itemRegex.exec(html)) !== null) {
                results.push({
                    title: match[3].trim(),
                    url: match[1],
                    thumbnail: match[2]
                });
            }
            return { success: true, count: results.length, results };
        } catch (e) { throw new Error("فشل الوصول للموقع المستهدف أثناء البحث."); }
    }

    async getGameDetails(gameUrl) {
        try {
            const response = await axios.get(gameUrl, { headers: this.headers, timeout: 8000 });
            const html = response.data;

            const title = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1]?.trim() || "Unknown";
            const description = (html.match(/<div class="entry-content">[\s\S]*?<p>([\s\S]*?)<\/p>/) || [])[1]?.replace(/<[^>]*>?/gm, '').trim() || "";
            const imgUrl = (html.match(/<div class="post-thumbnail">[\s\S]*?src="([^"]+)"/) || [])[1];
            
            // استخراج رابط التحميل بناءً على الهيكلية في request (2).txt
            const dlMatch = html.match(/href="(https:\/\/dl[^"]+download\.php\?[^"]+)"/);

            let base64Img = imgUrl;
            if (imgUrl) {
                try {
                    const imgRes = await axios.get(imgUrl, { responseType: 'arraybuffer' });
                    base64Img = `data:image/jpeg;base64,${Buffer.from(imgRes.data).toString('base64')}`;
                } catch (e) { /* fallback to original url */ }
            }

            return {
                success: true,
                data: {
                    title,
                    description,
                    image: base64Img,
                    downloadUrl: dlMatch ? dlMatch[1] : "Download link not found"
                }
            };
        } catch (e) { throw new Error("فشل استخراج بيانات اللعبة."); }
    }
}

const scraper = new PSPScraper();

/**
 * التوافقية الشاملة لـ Vercel و Netlify
 */
export default async function handler(req, res) {
    // 1. معالجة المدخلات (QueryParams & Body)
    let queryParams = {};
    if (req.query) {
        queryParams = req.query;
    } else if (req.url) {
        try {
            const urlObj = new URL(req.url, `http://${req.headers?.host || 'localhost'}`);
            queryParams = Object.fromEntries(urlObj.searchParams.entries());
        } catch (e) { queryParams = {}; }
    }

    let body = {};
    if (req.body) {
        try {
            body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
        } catch (e) { body = {}; }
    }

    const q = queryParams.q || body.q;
    const url = queryParams.url || body.url;

    // 2. إعدادات الترويسات (Headers)
    const commonHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'X-Powered-By': 'Tanjiro-Engine',
        'Content-Type': 'application/json; charset=utf-8'
    };

    // 3. دالة الاستجابة الموحدة (Universal Response)
    const sendResponse = (statusCode, payload) => {
        const bodyString = JSON.stringify(payload, null, 4);
        if (res && typeof res.status === 'function' && typeof res.send === 'function') {
            // نظام Vercel / Express
            Object.entries(commonHeaders).forEach(([k, v]) => res.setHeader(k, v));
            return res.status(statusCode).send(bodyString);
        }
        // نظام Netlify Edge / Standard Web API
        return new Response(bodyString, { 
            status: statusCode, 
            headers: commonHeaders 
        });
    };

    // 4. معالجة الطلب
    if (!q && !url) {
        return sendResponse(200, {
            status: "online",
            engine: "Tanjiro-Engine",
            usage: {
                search: "?q=naruto",
                details: "?url=GAME_URL"
            }
        });
    }

    try {
        let result;
        if (q) {
            result = await scraper.searchGames(q);
        } else if (url) {
            result = await scraper.getGameDetails(url);
        }
        return sendResponse(200, result);
    } catch (error) {
        return sendResponse(500, { success: false, error: error.message });
    }
}
