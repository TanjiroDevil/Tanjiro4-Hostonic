import axios from "axios";

class PSPScraper {
    constructor() {
        this.baseUrl = 'https://cdromance.org';
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
            'Referer': 'https://cdromance.org/'
        };
    }

    async searchGames(query) {
        try {
            const response = await axios.get(`${this.baseUrl}/`, {
                params: { s: query, platform: 'psp' },
                headers: this.headers,
                timeout: 10000
            });
            const html = response.data;
            const results = [];
            
            // Regex مرن جداً لاصطياد الروابط والعناوين حتى لو تغير ترتيب الخصائص
            const regex = /<a href="(https:\/\/cdromance\.org\/psp\/[^"]+)"[^>]*>.*?<img.*?src="([^"]+)".*?class="results-title">([^<]+)/gs;
            let match;
            while ((match = regex.exec(html)) !== null) {
                results.push({
                    title: match[3].trim(),
                    url: match[1],
                    thumbnail: match[2]
                });
            }
            return { success: true, count: results.length, results };
        } catch (e) { throw new Error("Search failed"); }
    }

    async getGameDetails(gameUrl) {
        try {
            const response = await axios.get(gameUrl, { headers: this.headers, timeout: 10000 });
            const html = response.data;
            const title = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1]?.replace(/<[^>]*>?/gm, '').trim() || "Unknown";
            const imgUrl = (html.match(/<div class="post-thumbnail">[\s\S]*?src="([^"]+)"/) || [])[1];
            const dlMatch = html.match(/href="(https:\/\/dl[^"]+download\.php\?[^"]+)"/i);

            let base64Img = imgUrl;
            if (imgUrl && imgUrl.startsWith('http')) {
                try {
                    const imgRes = await axios.get(imgUrl, { responseType: 'arraybuffer' });
                    base64Img = `data:image/jpeg;base64,${Buffer.from(imgRes.data).toString('base64')}`;
                } catch (e) { /* keep original url */ }
            }

            return {
                success: true,
                data: { title, image: base64Img, downloadUrl: dlMatch ? dlMatch[1] : "Not found" }
            };
        } catch (e) { throw new Error("Details failed"); }
    }
}

const scraper = new PSPScraper();

export default async function handler(req, res) {
    // 1. استخراج آمن للباراميترات (Vercel vs Netlify)
    const urlObj = new URL(req.url, `http://${req.headers?.host || 'localhost'}`);
    const q = req.query?.q || urlObj.searchParams.get('q');
    const gameUrl = req.query?.url || urlObj.searchParams.get('url');

    const commonHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json; charset=utf-8',
        'X-Powered-By': 'Tanjiro-Engine'
    };

    // 2. دالة استجابة "مضادة للرصاص"
    const sendResponse = (status, data) => {
        const body = JSON.stringify(data, null, 4);
        
        // إذا كنا في بيئة تدعم res.status و res.setHeader (مثل Vercel)
        if (res && typeof res.setHeader === 'function') {
            try {
                Object.entries(commonHeaders).forEach(([k, v]) => res.setHeader(k, v));
                return res.status(status).send(body);
            } catch (e) { /* fallback to Response */ }
        }

        // إذا كنا في بيئة Netlify Functions الحديثة
        return new Response(body, { status, headers: commonHeaders });
    };

    try {
        if (!q && !gameUrl) {
            return sendResponse(200, { 
                status: "Ready", 
                engine: "Tanjiro-Engine", 
                usage: { search: "?q=name", details: "?url=link" } 
            });
        }

        const result = q ? await scraper.searchGames(q) : await scraper.getGameDetails(gameUrl);
        return sendResponse(200, result);

    } catch (error) {
        return sendResponse(500, { success: false, error: error.message });
    }
}
