import axios from "axios";

/**
 * PSPScraper Logic - Tanjiro-Engine
 * محاكاة كاملة لطلبات cURL الناجحة
 */
class PSPScraper {
    constructor() {
        this.baseUrl = 'https://cdromance.org';
        // الترويسات كما وردت في الـ cURL تماماً
        this.commonHeaders = {
            'Host': 'cdromance.org',
            'Connection': 'keep-alive',
            'sec-ch-ua': '"Chromium";v="146", "Not-A.Brand";v="24"',
            'sec-ch-ua-mobile': '?0',
            'sec-ch-ua-platform': '"Windows"',
            'Upgrade-Insecure-Requests': '1',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
            'dnt': '1',
            'X-Requested-With': 'mark.via.gp',
            'Sec-Fetch-Site': 'none',
            'Sec-Fetch-Mode': 'navigate',
            'Sec-Fetch-User': '?1',
            'Sec-Fetch-Dest': 'document',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
            'Cookie': 'theme=light; PHPSESSID=c845e6a83c4e6d375a6cfc10990c14d6; downloaded-27515=1; downloaded-279245=1; downloaded-7867=1; downloaded-171967=1'
        };
    }

    async searchGames(query) {
        try {
            const searchUrl = `${this.baseUrl}/?s=${encodeURIComponent(query)}&platform=psp`;
            const response = await axios.get(searchUrl, {
                headers: {
                    ...this.commonHeaders,
                    'Referer': `https://cdromance.org/?s=${encodeURIComponent(query)}&platform=psp&sorted=`
                },
                timeout: 15000
            });

            const html = response.data;
            const results = [];
            
            // Regex مرن لاستخراج البيانات من الهيكل المحدث للموقع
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
        } catch (e) {
            throw new Error(`Search failed: ${e.message}`);
        }
    }

    async getGameDetails(gameUrl) {
        try {
            const response = await axios.get(gameUrl, {
                headers: {
                    ...this.commonHeaders,
                    'Referer': 'https://cdromance.org/'
                },
                timeout: 15000
            });

            const html = response.data;
            const title = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1]?.replace(/<[^>]*>?/gm, '').trim() || "Unknown";
            const imgUrl = (html.match(/<div class="post-thumbnail">[\s\S]*?src="([^"]+)"/) || [])[1];
            
            // استخراج رابط التحميل والـ Key من الصفحة (محاكاة cURL 2)
            const dlMatch = html.match(/href="(https:\/\/dl[^"]+download\.php\?[^"]+)"/i);

            let base64Img = imgUrl;
            if (imgUrl && imgUrl.startsWith('http')) {
                try {
                    const imgRes = await axios.get(imgUrl, { responseType: 'arraybuffer' });
                    base64Img = `data:image/jpeg;base64,${Buffer.from(imgRes.data).toString('base64')}`;
                } catch (e) { /* fallback */ }
            }

            return {
                success: true,
                data: {
                    title,
                    image: base64Img,
                    downloadUrl: dlMatch ? dlMatch[1] : "Download link not found"
                }
            };
        } catch (e) {
            throw new Error(`Details failed: ${e.message}`);
        }
    }
}

const scraper = new PSPScraper();

/**
 * دالة الـ Handler المتوافقة (Vercel & Netlify)
 * ممنوع تعديل هذا الهيكل لضمان الاستقرار
 */
export default async function handler(req, res) {
    const urlObj = new URL(req.url, `http://${req.headers?.host || 'localhost'}`);
    const q = req.query?.q || urlObj.searchParams.get('q');
    const gameUrl = req.query?.url || urlObj.searchParams.get('url');

    const commonHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'X-Powered-By': 'Tanjiro-Engine',
        'Content-Type': 'application/json; charset=utf-8'
    };

    const sendResponse = (status, data) => {
        const body = JSON.stringify(data, null, 4);
        if (res && typeof res.setHeader === 'function') {
            try {
                Object.entries(commonHeaders).forEach(([k, v]) => res.setHeader(k, v));
                return res.status(status).send(body);
            } catch (e) { }
        }
        return new Response(body, { status, headers: commonHeaders });
    };

    try {
        if (!q && !gameUrl) {
            return sendResponse(200, {
                status: "Active",
                engine: "Tanjiro-Engine",
                usage: { search: "?q=naruto", details: "?url=link" }
            });
        }

        const result = q ? await scraper.searchGames(q) : await scraper.getGameDetails(gameUrl);
        return sendResponse(200, result);

    } catch (error) {
        return sendResponse(500, { success: false, error: error.message });
    }
}
