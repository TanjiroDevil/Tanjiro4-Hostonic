// api/yt.js
import axios from 'axios';

/**
 * Logic Class: VidssaveScraper
 * يعتمد كلياً على البيانات المستخرجة من request1.txt لضمان الاستقرار
 */
class VidssaveScraper {
    static TARGET_URL = 'https://api.vidssave.com/api/contentsite_api/media/parse';

    [span_2](start_span)// الترويسات والبيانات الثابتة المستخرجة من طلبك الناجح[span_2](end_span)
    static ENGINE_CONFIG = {
        auth: '20250901majwlqo',
        domain: 'api-ak.vidssave.com',
        origin: 'cache',
        headers: {
            'Host': 'api.vidssave.com',
            'Connection': 'keep-alive',
            'sec-ch-ua-platform': '"Windows"',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36',
            'sec-ch-ua': '"Chromium";v="143", "Not A(Brand";v="24"',
            'Content-Type': 'application/x-www-form-urlencoded',
            'sec-ch-ua-mobile': '?0',
            'Accept': '*/*',
            'Origin': 'https://vidssave.com',
            'X-Requested-With': 'mark.via.gp',
            'Sec-Fetch-Site': 'same-site',
            'Sec-Fetch-Mode': 'cors',
            'Sec-Fetch-Dest': 'empty',
            'Referer': 'https://vidssave.com/',
            'Accept-Encoding': 'gzip, deflate, br, zstd',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7'
        }
    };

    /**
     * تنفيذ جلب البيانات
     * @param {string} videoLink رابط الفيديو المطلوب معالجته
     */
    async execute(videoLink) {
        try {
            [span_3](start_span)// بناء جسم الطلب يدوياً لضمان مطابقة الـ Content-Length[span_3](end_span)
            const body = `auth=${VidssaveScraper.ENGINE_CONFIG.auth}` +
                         `&domain=${VidssaveScraper.ENGINE_CONFIG.domain}` +
                         `&origin=${VidssaveScraper.ENGINE_CONFIG.origin}` +
                         `&link=${encodeURIComponent(videoLink)}`;

            const response = await axios.post(VidssaveScraper.TARGET_URL, body, {
                headers: VidssaveScraper.ENGINE_CONFIG.headers,
                timeout: 12000 // مهلة استجابة كافية لبيئة Serverless
            });

            return response.data;
        } catch (error) {
            // معالجة ذكية للأخطاء تمنع الانهيار
            const errorMsg = error.response?.data?.msg || error.message;
            throw new Error(`Scraper Error: ${errorMsg}`);
        }
    }
}

/**
 * Main Handler (Vercel/Netlify Ready)
 */
export default async function handler(req, res) {
    // إعداد ترويسات الاستجابة الاحترافية
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    // دعم طلبات الـ Preflight
    if (req.method === 'OPTIONS') return res.status(200).end();

    // استقبال البيانات من query أو body
    const { link } = { ...req.query, ...req.body };

    // واجهة المعلومات البسيطة
    if (!link) {
        return res.status(200).send(JSON.stringify({
            status: "active",
            engine: "Tanjiro-Engine",
            instruction: "Please provide a 'link' parameter.",
            endpoint: "/api/yt"
        }, null, 4));
    }

    try {
        const scraper = new VidssaveScraper();
        const result = await scraper.execute(link);

        // طباعة كامل بيانات الـ Response كما طلبت
        return res.status(200).send(JSON.stringify(result, null, 4));

    } catch (err) {
        return res.status(500).send(JSON.stringify({
            status: 0,
            success: false,
            error: "Internal Processing Error",
            details: err.message
        }, null, 4));
    }
}
