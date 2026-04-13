import axios from 'axios';

/**
 * PSPScraper Class - التنظيم المنطقي للسكرابر
 * صمم بواسطة Tanjiro-Engine
 */
class PSPScraper {
    constructor() {
        this.baseUrl = 'https://cdromance.org';
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
            'X-Requested-With': 'mark.via.gp',
            'Sec-Fetch-Dest': 'document',
            'Sec-Fetch-Mode': 'navigate',
            'Sec-Fetch-Site': 'none',
            'Upgrade-Insecure-Requests': '1'
        };
    }

    /**
     * وظيفة البحث عن الألعاب
     * @param {string} query - اسم اللعبة
     */
    async searchGames(query) {
        try {
            const response = await axios.get(`${this.baseUrl}/`, {
                params: { s: query, platform: 'psp' },
                headers: this.headers,
                timeout: 10000 // تجنب تعليق Vercel
            });

            const html = response.data;
            const results = [];

            // استخراج النتائج باستخدام Regex لضمان السرعة في بيئة Serverless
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
        } catch (error) {
            throw new Error(`فشل البحث: الموقع المستهدف قد يكون غير متاح أو قام بتغيير هيكليته.`);
        }
    }

    /**
     * استخراج تفاصيل اللعبة ورابط التحميل
     * @param {string} gameUrl - رابط صفحة اللعبة
     */
    async getGameDetails(gameUrl) {
        try {
            const response = await axios.get(gameUrl, { 
                headers: this.headers,
                timeout: 10000 
            });
            const html = response.data;

            // استخراج الوصف والصورة الأساسية
            const titleMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
            const descMatch = html.match(/<div class="entry-content">[\s\S]*?<p>([\s\S]*?)<\/p>/);
            const imgMatch = html.match(/<div class="post-thumbnail">[\s\S]*?src="([^"]+)"/);
            
            // استخراج رابط التحميل (محاكاة الطلب الثاني من ملف request (2).txt)
            // ملاحظة: الرابط في الموقع غالباً ما يكون مشفراً بـ Key يتغير، سنحاول استخراجه
            const dlMatch = html.match(/href="(https:\/\/dl[^"]+download\.php\?[^"]+)"/);

            let base64Img = null;
            if (imgMatch && imgMatch[1]) {
                try {
                    const imgRes = await axios.get(imgMatch[1], { responseType: 'arraybuffer' });
                    base64Img = `data:image/jpeg;base64,${Buffer.from(imgRes.data).toString('base64')}`;
                } catch (e) { base64Img = imgMatch[1]; }
            }

            return {
                success: true,
                data: {
                    title: titleMatch ? titleMatch[1].trim() : "Unknown",
                    description: descMatch ? descMatch[1].replace(/<[^>]*>?/gm, '').trim() : "No description",
                    image: base64Img,
                    downloadUrl: dlMatch ? dlMatch[1] : "Download link not found"
                }
            };
        } catch (error) {
            throw new Error(`فشل استخراج البيانات: ${error.message}`);
        }
    }
}

const scraper = new PSPScraper();

/**
 * Vercel Handler
 */
export default async function handler(req, res) {
    // إعدادات CORS و Header المحرك
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    const inputs = { ...req.query, ...req.body };
    const { q, url } = inputs;

    try {
        if (!q && !url) {
            return res.status(200).send(JSON.stringify({
                status: "online",
                engine: "Tanjiro-Engine",
                author: "Tanjiro",
                endpoints: {
                    search: "/api/pspdl?q={game_name}",
                    details: "/api/pspdl?url={game_page_url}"
                }
            }, null, 4));
        }

        let result;
        if (q) {
            result = await scraper.searchGames(q);
        } else if (url) {
            result = await scraper.getGameDetails(url);
        }

        return res.status(200).send(JSON.stringify(result, null, 4));

    } catch (error) {
        return res.status(500).send(JSON.stringify({
            success: false,
            message: error.message,
            developer_note: "تأكد من صحة الرابط أو المحاولة لاحقاً"
        }, null, 4));
    }
}
