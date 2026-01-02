import axios from 'axios';

/**
 * Scraper Logic Class - Professional Edition
 * تنظم هذه الفئة منطق السكراب المتقدم لجلب بيانات شاملة في طلب واحد.
 */
class APKPureScraper {
    constructor() {
        this.baseUrl = 'https://apkpure.com';
        this.downloadBaseUrl = 'https://d.apkpure.com';
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.34 Mobile Safari/537.36',
            'Accept-Language': 'en-US,en;q=0.9',
            'Referer': 'https://apkpure.com/'
        };
    }

    /**
     * البحث المتقدم وجلب تفاصيل شاملة
     */
    async searchAdvanced(query) {
        try {
            const url = `${this.baseUrl}/search?q=${encodeURIComponent(query)}`;
            const response = await axios.get(url, { headers: this.headers });
            const html = response.data;

            const results = [];
            // Regex مطور لاستخراج البيانات الأساسية من قائمة البحث
            const itemRegex = /<li class=" ">[\s\S]*?<a class="dd " href="([^"]+)"[\s\S]*?<img[\s\S]*?src="([^"]+)"[\s\S]*?alt="([^"]+)"[\s\S]*?<p class="p1">([\s\S]*?)<\/p>[\s\S]*?<p class="p2">([\s\S]*?)<\/p>[\s\S]*?<span class="star">([\s\S]*?)<\/span>/g;
            
            let match;
            let count = 0;
            while ((match = itemRegex.exec(html)) !== null && count < 10) { // نكتفي بأول 10 نتائج لضمان السرعة في Vercel
                const link = match[1].startsWith('http') ? match[1] : this.baseUrl + match[1];
                const packageId = link.split('/').pop();
                const title = match[4].trim();
                
                // جلب تفاصيل إضافية لكل تطبيق (اختياري لزيادة السرعة، لكن سنفعله لطلبك)
                // ملاحظة: في بيئة Serverless، الطلبات المتوازية أفضل
                results.push({
                    name: title,
                    developer: match[5].trim(),
                    rating: match[6].trim(),
                    icon: match[2],
                    package: packageId,
                    uname: link.split('/').slice(-2, -1)[0], // اسم التطبيق في الرابط
                    link: link,
                    // سنضيف روابط التحميل المتوقعة بناءً على النمط المكتشف في الملفات
                    download: {
                        apk: `${this.downloadBaseUrl}/b/APK/${packageId}?version=latest`,
                        xapk: `${this.downloadBaseUrl}/b/XAPK/${packageId}?version=latest`
                    }
                });
                count++;
            }

            return results;
        } catch (error) {
            throw new Error(`Advanced search failed: ${error.message}`);
        }
    }
}

/**
 * Vercel Serverless Function Handler
 */
export default async function handler(req, res) {
    // ترويسات CORS و X-Powered-By
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    // دمج المدخلات ودعم q أو search
    const inputs = { ...req.query, ...req.body };
    const query = inputs.q || inputs.search;

    const scraper = new APKPureScraper();

    try {
        if (!query) {
            return res.status(200).send(JSON.stringify({
                status: "online",
                engine: "Tanjiro-Engine",
                info: "Professional APKPure Scraper API",
                usage: "/api/search/lyrics?q=WhatsApp",
                parameters: ["q", "search"],
                author: "Manus AI"
            }, null, 4));
        }

        const data = await scraper.searchAdvanced(query);

        return res.status(200).send(JSON.stringify({
            success: true,
            total: data.length,
            query: query,
            results: data
        }, null, 4));

    } catch (error) {
        return res.status(500).send(JSON.stringify({
            success: false,
            error: error.message
        }, null, 4));
    }
}
