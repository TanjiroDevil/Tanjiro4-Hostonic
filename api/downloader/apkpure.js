import axios from 'axios';

/**
 * Scraper Logic Class
 * تنظم هذه الفئة منطق السكراب لضمان النظافة والقابلية للتطوير.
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
     * البحث عن التطبيقات
     */
    async search(query) {
        try {
            const url = `${this.baseUrl}/search?q=${encodeURIComponent(query)}`;
            const response = await axios.get(url, { headers: this.headers });
            const html = response.data;

            // استخراج النتائج باستخدام Regex (لتجنب الاعتماد على مكتبات ثقيلة في Vercel)
            const results = [];
            const itemRegex = /<li class=" ">[\s\S]*?<a class="dd " href="([^"]+)"[\s\S]*?<img[\s\S]*?src="([^"]+)"[\s\S]*?alt="([^"]+)"[\s\S]*?<p class="p1">([\s\S]*?)<\/p>[\s\S]*?<p class="p2">([\s\S]*?)<\/p>/g;
            
            let match;
            while ((match = itemRegex.exec(html)) !== null) {
                const link = match[1].startsWith('http') ? match[1] : this.baseUrl + match[1];
                const packageId = link.split('/').pop();
                results.push({
                    title: match[4].trim(),
                    developer: match[5].trim(),
                    icon: match[2],
                    link: link,
                    packageId: packageId
                });
            }

            return results;
        } catch (error) {
            throw new Error(`Search failed: ${error.message}`);
        }
    }

    /**
     * الحصول على رابط التحميل المباشر
     */
    async getDownloadLink(packageId, type = 'APK') {
        try {
            const url = `${this.downloadBaseUrl}/b/${type}/${packageId}?version=latest`;
            const response = await axios.get(url, {
                headers: this.headers,
                maxRedirects: 0,
                validateStatus: (status) => status >= 200 && status < 400
            });

            if (response.status === 302 && response.headers.location) {
                return response.headers.location;
            }

            // إذا لم يكن هناك تحويل مباشر، نحاول استخراج الرابط من محتوى الصفحة
            const html = response.data;
            const linkMatch = /<a href="([^"]+)">Found<\/a>/.exec(html);
            if (linkMatch) {
                return linkMatch[1].replace(/&amp;/g, '&');
            }

            throw new Error('Download link not found');
        } catch (error) {
            if (error.response && error.response.status === 302) {
                return error.response.headers.location;
            }
            throw new Error(`Download link retrieval failed: ${error.message}`);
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

    // دمج المدخلات من query و body
    const inputs = { ...req.query, ...req.body };
    const { q, packageId, type } = inputs;

    const scraper = new APKPureScraper();

    try {
        // واجهة المعلومات عند عدم وجود مدخلات
        if (!q && !packageId) {
            return res.status(200).send(JSON.stringify({
                status: "active",
                engine: "Tanjiro-Engine",
                usage: {
                    search: "/api/search/lyrics?q=app_name",
                    download: "/api/search/lyrics?packageId=com.example&type=APK|XAPK"
                },
                author: "Manus AI"
            }, null, 4));
        }

        let data;
        if (q) {
            // تنفيذ البحث
            data = await scraper.search(q);
        } else if (packageId) {
            // جلب رابط التحميل
            const downloadUrl = await scraper.getDownloadLink(packageId, type || 'APK');
            data = { packageId, type: type || 'APK', downloadUrl };
        }

        // مخرجات JSON مرتبة
        return res.status(200).send(JSON.stringify({
            success: true,
            timestamp: new Date().toISOString(),
            data: data
        }, null, 4));

    } catch (error) {
        // معالجة أخطاء ذكية
        return res.status(500).send(JSON.stringify({
            success: false,
            error: error.message,
            hint: "Please check the target site status or your inputs."
        }, null, 4));
    }
}
