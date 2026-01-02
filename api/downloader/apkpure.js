import axios from 'axios';

/**
 * Scraper Logic Class - Vercel Optimized
 * تم إصلاح كافة الأخطاء البرمجية التي تسبب الانهيار في بيئة Serverless.
 */
class APKPureScraper {
    constructor() {
        this.baseUrl = 'https://apkpure.com';
        this.mUrl = 'https://m.apkpure.com';
        this.downloadBaseUrl = 'https://d.apkpure.com';
        
        // ترويسات ثابتة ومتوافقة مع Node.js (تمت إزالة 'document' وأي مراجع للمتصفح)
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.34 Mobile Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
            'X-Requested-With': 'mark.via.gp',
            'Cache-Control': 'no-cache',
            'Pragma': 'no-cache'
        };
    }

    /**
     * البحث المتقدم
     */
    async search(query) {
        try {
            // استخدام الرابط المباشر للبحث
            const url = `${this.mUrl}/de/search?q=${encodeURIComponent(query)}`;
            
            const response = await axios.get(url, { 
                headers: this.headers,
                timeout: 8000,
                validateStatus: false // لمنع الانهيار عند حدوث خطأ HTTP
            });

            if (response.status !== 200) {
                throw new Error(`Site returned status ${response.status}`);
            }

            const html = response.data;
            const results = [];

            // Regex مرن لاستخراج البيانات من نسخة الموبايل
            // يبحث عن الرابط، الصورة، العنوان، والمطور
            const itemRegex = /<a class="dd " href="([^"]+)"[\s\S]*?<img[\s\S]*?src="([^"]+)"[\s\S]*?alt="([^"]+)"[\s\S]*?<p class="p1">([\s\S]*?)<\/p>[\s\S]*?<p class="p2">([\s\S]*?)<\/p>/g;
            
            let match;
            let count = 0;
            while ((match = itemRegex.exec(html)) !== null && count < 12) {
                const rawLink = match[1];
                const link = rawLink.startsWith('http') ? rawLink : `https://apkpure.com${rawLink}`;
                const packageId = link.split('/').pop();
                
                results.push({
                    name: match[4].replace(/<[^>]*>?/gm, '').trim(),
                    developer: match[5].trim(),
                    icon: match[2],
                    package: packageId,
                    link: link,
                    download: {
                        apk: `${this.downloadBaseUrl}/b/APK/${packageId}?version=latest`,
                        xapk: `${this.downloadBaseUrl}/b/XAPK/${packageId}?version=latest`
                    }
                });
                count++;
            }

            return results;
        } catch (error) {
            console.error('Scraping Error:', error.message);
            throw error;
        }
    }
}

/**
 * Vercel Serverless Function Handler
 */
export default async function handler(req, res) {
    // ترويسات CORS الأساسية
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    try {
        const inputs = { ...req.query, ...req.body };
        const query = inputs.q || inputs.search;

        if (!query) {
            return res.status(200).send(JSON.stringify({
                status: "online",
                engine: "Tanjiro-Engine",
                usage: "/api/search/lyrics?q=Chess",
                author: "Manus AI"
            }, null, 4));
        }

        const scraper = new APKPureScraper();
        const data = await scraper.search(query);

        return res.status(200).send(JSON.stringify({
            success: true,
            results: data
        }, null, 4));

    } catch (error) {
        // منع الانهيار وإرجاع رسالة خطأ واضحة
        return res.status(500).send(JSON.stringify({
            success: false,
            error: "Internal Server Error",
            message: error.message
        }, null, 4));
    }
}
