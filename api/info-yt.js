// api/yt.js
import axios from 'axios';

class VidssaveScraper {
    static TARGET_URL = 'https://api.vidssave.com/api/contentsite_api/media/parse';

    [span_0](start_span)// الإعدادات مأخوذة حرفياً من ملف request1.txt[span_0](end_span)
    static CONFIG = {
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

    async fetch(videoUrl) {
        try {
            // بناء الـ Body يدوياً كسلسلة نصية (String) لتجنب parse error
            [span_1](start_span)// تأكدنا من ترتيب البارامترات كما في الملف المرفق[span_1](end_span)
            const rawBody = `auth=${VidssaveScraper.CONFIG.auth}` +
                            `&domain=${VidssaveScraper.CONFIG.domain}` +
                            `&origin=${VidssaveScraper.CONFIG.origin}` + 
                            `&link=${encodeURIComponent(videoUrl)}`;

            const response = await axios.post(VidssaveScraper.TARGET_URL, rawBody, {
                headers: VidssaveScraper.CONFIG.headers,
                // منع axios من محاولة تحويل الجسم تلقائياً
                transformRequest: [(data) => data] 
            });

            return response.data;
        } catch (error) {
            throw new Error(error.response?.data?.msg || error.message);
        }
    }
}

export default async function handler(req, res) {
    // ترويسات الاستجابة المطلوبة
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    if (req.method === 'OPTIONS') return res.status(200).end();

    const { link } = { ...req.query, ...req.body };

    if (!link) {
        return res.status(200).send(JSON.stringify({
            status: "online",
            msg: "Please provide a video link"
        }, null, 4));
    }

    try {
        const scraper = new VidssaveScraper();
        const result = await scraper.fetch(link);

        [span_2](start_span)// طباعة كامل بيانات الـ Response كما في الصورة[span_2](end_span)
        return res.status(200).send(JSON.stringify(result, null, 4));

    } catch (err) {
        return res.status(500).send(JSON.stringify({
            status: 0,
            msg: "Internal Error",
            details: err.message
        }, null, 4));
    }
}
