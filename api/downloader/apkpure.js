import axios from 'axios';

/**
 * Scraper Logic Class - Ultimate Anti-Block Edition
 * يستخدم هذا الإصدار ترويسات كاملة مستخرجة من طلبات حقيقية لتجاوز حماية Cloudflare.
 */
class APKPureScraper {
    constructor() {
        this.baseUrl = 'https://apkpure.com';
        this.mUrl = 'https://m.apkpure.com';
        this.downloadBaseUrl = 'https://d.apkpure.com';
        
        // ترويسات مطابقة تماماً لطلب الأندرويد الناجح الذي أرسلته
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.34 Mobile Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
            'Accept-Encoding': 'gzip, deflate, br, zstd',
            'sec-ch-ua': '"Android WebView";v="143", "Chromium";v="143", "Not A(Brand";v="24"',
            'sec-ch-ua-mobile': '?1',
            'sec-ch-ua-platform': '"Android"',
            'X-Requested-With': 'mark.via.gp',
            'Sec-Fetch-Site': 'none',
            'Sec-Fetch-Mode': 'navigate',
            'Sec-Fetch-User': '?1',
            'Sec-Fetch-Dest': 'document',
            'dnt': '1',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1'
        };
    }

    /**
     * البحث المتقدم
     */
    async search(query) {
        try {
            // محاولة البحث عبر الرابط المباشر لنسخة الموبايل
            const url = `${this.mUrl}/de/search?q=${encodeURIComponent(query)}`;
            
            const response = await axios.get(url, { 
                headers: this.headers,
                timeout: 10000,
                validateStatus: false
            });

            // إذا استمر الحظر 403، نحاول البحث عبر رابط بديل
            if (response.status === 403) {
                const altUrl = `${this.baseUrl}/de/search?q=${encodeURIComponent(query)}`;
                const altResponse = await axios.get(altUrl, { headers: this.headers, timeout: 10000, validateStatus: false });
                if (altResponse.status === 200) return this.parseHtml(altResponse.data);
                throw new Error(`Access Denied (403). Cloudflare is blocking Vercel IP.`);
            }

            if (response.status !== 200) {
                throw new Error(`Site returned status ${response.status}`);
            }

            return this.parseHtml(response.data);
        } catch (error) {
            throw error;
        }
    }

    /**
     * تحليل HTML واستخراج البيانات
     */
    parseHtml(html) {
        const results = [];
        // Regex متطور لاستخراج البيانات
        const itemRegex = /<a class="dd " href="([^"]+)"[\s\S]*?<img[\s\S]*?src="([^"]+)"[\s\S]*?alt="([^"]+)"[\s\S]*?<p class="p1">([\s\S]*?)<\/p>[\s\S]*?<p class="p2">([\s\S]*?)<\/p>/g;
        
        let match;
        let count = 0;
        while ((match = itemRegex.exec(html)) !== null && count < 15) {
            const link = match[1].startsWith('http') ? match[1] : `https://apkpure.com${match[1]}`;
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
    }
}

/**
 * Vercel Serverless Function Handler
 */
export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    if (req.method === 'OPTIONS') return res.status(200).end();

    try {
        const inputs = { ...req.query, ...req.body };
        const query = inputs.q || inputs.search;

        if (!query) {
            return res.status(200).send(JSON.stringify({
                status: "online",
                engine: "Tanjiro-Engine",
                usage: "/api/search/lyrics?q=Chess"
            }, null, 4));
        }

        const scraper = new APKPureScraper();
        const data = await scraper.search(query);

        return res.status(200).send(JSON.stringify({
            success: true,
            results: data
        }, null, 4));

    } catch (error) {
        return res.status(500).send(JSON.stringify({
            success: false,
            error: error.message
        }, null, 4));
    }
}
