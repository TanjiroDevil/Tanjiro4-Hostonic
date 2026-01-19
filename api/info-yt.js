// api/yt.js
import axios from 'axios';

/**
 * Scraper Logic Class - Tanjiro Engine
 * يقوم بمعالجة الطلبات لموقع Vidssave بناءً على ترويسات الصور المرفقة
 */
class VidssaveScraper {
    static TARGET_URL = 'https://api.vidssave.com/api/contentsite_api/media/parse';
    
    // البيانات المستخرجة من الصورة (Body & Headers)
    static CONFIG = {
        auth: '20250901majwIqo',
        domain: 'api-ak.vidssave.com',
        origin_param: 'cache',
        headers: {
            'Host': 'api.vidssave.com',
            'Accept': '*/*',
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36',
            'X-Requested-With': 'mark.via.gp',
            'Origin': 'https://vidssave.com',
            'Referer': 'https://vidssave.com/',
            'Sec-Fetch-Site': 'same-site',
            'Sec-Fetch-Mode': 'cors',
            'Sec-Fetch-Dest': 'empty',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
        }
    };

    /**
     * تنفيذ طلب السكراب واستخراج البيانات
     * @param {string} videoUrl رابط فيديو يوتيوب
     */
    async fetchVideoData(videoUrl) {
        try {
            // تجهيز الجسم (Body) بنفس التنسيق المطلوب x-www-form-urlencoded
            const params = new URLSearchParams();
            params.append('auth', VidssaveScraper.CONFIG.auth);
            params.append('domain', VidssaveScraper.CONFIG.domain);
            params.append('origin', VidssaveScraper.CONFIG.origin_param);
            params.append('link', videoUrl);

            const response = await axios.post(VidssaveScraper.TARGET_URL, params.toString(), {
                headers: VidssaveScraper.CONFIG.headers,
                timeout: 10000 // 10 ثواني كحد أقصى لتجنب تعليق الدالة
            });

            return response.data;
        } catch (error) {
            throw new Error(error.response?.data?.message || 'Failed to fetch data from target server');
        }
    }
}

/**
 * Serverless Function Handler
 */
export default async function handler(req, res) {
    // 1. إعداد ترويسات CORS والترويسة المخصصة
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader(
        'Access-Control-Allow-Headers',
        'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
    );
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    // التعامل مع طلبات OPTIONS (Preflight)
    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    // 2. استخراج المدخلات من Query أو Body
    const { link } = { ...req.query, ...req.body };

    // 3. واجهة معلومات بسيطة عند عدم توفر مدخلات
    if (!link) {
        return res.status(200).send(JSON.stringify({
            status: 'online',
            engine: 'Tanjiro-Engine v1.0',
            usage: 'Send POST/GET with ?link=[YOUTUBE_URL]',
            endpoint: '/api/yt'
        }, null, 4));
    }

    // 4. تنفيذ السكراب ومعالجة الأخطاء
    try {
        const scraper = new VidssaveScraper();
        const data = await scraper.fetchVideoData(link);

        // إرجاع النتيجة بتنسيق JSON مرتب
        return res.status(200).send(JSON.stringify(data, null, 4));

    } catch (error) {
        return res.status(500).send(JSON.stringify({
            status: 0,
            error: 'Scraping Failed',
            message: error.message,
            timestamp: new Date().toISOString()
        }, null, 4));
    }
}
