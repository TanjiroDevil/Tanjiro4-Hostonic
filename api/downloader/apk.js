import axios from 'axios';

/**
 * Scraper Logic Class
 * منظمة لضمان النظافة والقابلية للتطوير
 */
class APKComboScraper {
    constructor() {
        this.baseUrl = 'https://apkcombo.com';
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.34 Mobile Safari/537.36',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
            'Origin': 'https://apkcombo.com',
            'Referer': 'https://apkcombo.com/',
            'X-Requested-With': 'mark.via.gp'
        };
    }

    /**
     * البحث عن التطبيقات بناءً على كلمة مفتاحية
     */
    async search(query) {
        try {
            const searchUrl = `${this.baseUrl}/de/search/${encodeURIComponent(query)}`;
            
            // محاكاة الطلب الموجود في request1.txt
            // ملاحظة: الموقع قد يتطلب POST مع بيانات معينة أو GET بسيط
            // بناءً على request1، هو POST مع نتائج من uptodown (اختياري غالباً)
            const response = await axios.post(searchUrl, {
                q: query,
                results: [] // يمكن تركه فارغاً أو محاكاته
            }, {
                headers: {
                    ...this.headers,
                    'Content-Type': 'application/json'
                }
            });

            return this.parseSearchResults(response.data);
        } catch (error) {
            throw new Error(`Search failed: ${error.message}`);
        }
    }

    /**
     * تحليل نتائج البحث من HTML
     */
    parseSearchResults(html) {
        const results = [];
        // تحسين Regex ليكون أكثر مرونة مع تغييرات HTML البسيطة
        const itemRegex = /<a class="l_item" href="([^"]+)"[^>]*>[\s\S]*?<img[^>]*src="([^"]+)"[^>]*>[\s\S]*?<span class="name">([^<]+)<\/span>[\s\S]*?<span class="author">([^<]+)<\/span>[\s\S]*?<span class="description"><span>([^<]+)<\/span>[\s\S]*?<span>([^<]+)<\/span>[\s\S]*?<span class="ltr">([^<]+)<\/span>/g;
        
        let match;
        while ((match = itemRegex.exec(html)) !== null) {
            results.push({
                url: this.baseUrl + match[1],
                id: match[1].split('/').filter(Boolean).pop(),
                title: match[3].trim(),
                author: match[4].trim(),
                icon: match[2],
                stats: {
                    downloads: match[5].trim(),
                    rating: match[6].trim(),
                    size: match[7].trim()
                }
            });
        }
        return results;
    }

    /**
     * جلب روابط التحميل المباشرة
     * بناءً على تحليل هيكلية APKCombo
     */
    async getDownloadLinks(appUrl) {
        try {
            // الخطوة 1: الذهاب لصفحة التحميل
            const downloadPageUrl = appUrl.endsWith('/') ? `${appUrl}download/apk` : `${appUrl}/download/apk`;
            const response = await axios.get(downloadPageUrl, { headers: this.headers });
            
            // الخطوة 2: استخراج رابط الـ APK المباشر
            // APKCombo يستخدم روابط من نوع R2 أو Google Play
            const dlRegex = /href="(https:\/\/apks\.[^"]+)"/g;
            const matches = [...response.data.matchAll(dlRegex)];
            
            return matches.map(m => m[1]);
        } catch (error) {
            throw new Error(`Failed to fetch download links: ${error.message}`);
        }
    }

    /**
     * تحويل الصور إلى Base64 لتجنب مشاكل Vercel
     */
    async toBase64(url) {
        try {
            const response = await axios.get(url, { responseType: 'arraybuffer' });
            const buffer = Buffer.from(response.data, 'binary');
            return `data:${response.headers['content-type']};base64,${buffer.toString('base64')}`;
        } catch (e) {
            return url; // العودة للرابط الأصلي في حال الفشل
        }
    }
}

/**
 * Vercel Serverless Function Handler
 */
export default async function handler(req, res) {
    // ترويسات CORS كاملة
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    // دمج المدخلات من query و body
    const inputs = { ...req.query, ...req.body };
    const { q, action } = inputs;

    // واجهة المعلومات عند طلب الرابط بدون مدخلات
    if (!q && !action) {
        return res.status(200).send(JSON.stringify({
            status: true,
            message: "APKDL API is Running",
            engine: "Tanjiro-Engine",
            usage: {
                search: "/api/search/apkdl?q=chess",
                details: "/api/search/apkdl?action=details&link=URL"
            },
            author: "Manus AI"
        }, null, 4));
    }

    const scraper = new APKComboScraper();

    try {
        let data;
        if (action === 'download' || action === 'details') {
            const link = inputs.link || inputs.url;
            if (!link) throw new Error("Parameter 'link' is required for download action");
            
            const downloadLinks = await scraper.getDownloadLinks(link);
            data = {
                app_url: link,
                download_links: downloadLinks
            };
        } else {
            // البحث الافتراضي
            data = await scraper.search(q);
        }

        // رد JSON مرتب
        res.status(200).send(JSON.stringify({
            status: true,
            creator: "Tanjiro-Engine",
            results: data
        }, null, 4));

    } catch (error) {
        // نظام معالجة أخطاء ذكي
        res.status(500).send(JSON.stringify({
            status: false,
            error: "Internal Server Error",
            message: error.message,
            tip: "Check if the target site is down or your query is invalid"
        }, null, 4));
    }
}
