// api/yt.js
import axios from 'axios';

class VidssaveScraper {
    static TARGET_URL = 'https://api.vidssave.com/api/contentsite_api/media/parse';
    
    static CONFIG = {
        // تأكد أن هذا الكود ما زال يعمل في موقعهم الأصلي حالياً
        auth: '20250901majwIqo', 
        domain: 'api-ak.vidssave.com',
        origin_val: 'cache',
        headers: {
            'Host': 'api.vidssave.com',
            'Connection': 'keep-alive',
            'Accept': '*/*',
            'X-Requested-With': 'mark.via.gp',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36',
            'Content-Type': 'application/x-www-form-urlencoded',
            'Origin': 'https://vidssave.com',
            'Referer': 'https://vidssave.com/',
            'Sec-Fetch-Site': 'same-site',
            'Sec-Fetch-Mode': 'cors',
            'Sec-Fetch-Dest': 'empty',
            'Accept-Encoding': 'gzip, deflate, br, zstd',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
            // ترويسات متصفح كروم الإضافية (مهمة جداً لتجاوز الحماية)
            'sec-ch-ua': '"Chromium";v="116", "Not)A;Brand";v="24"',
            'sec-ch-ua-platform': '"Windows"',
            'sec-ch-ua-mobile': '?0'
        }
    };

    async fetchVideoData(videoUrl) {
        try {
            // بناء جسم الطلب كنص خام (Raw String) تماماً كما في تطبيق HTTP Request
            const rawBody = `auth=${VidssaveScraper.CONFIG.auth}&domain=${VidssaveScraper.CONFIG.domain}&origin=${VidssaveScraper.CONFIG.origin_val}&link=${encodeURIComponent(videoUrl)}`;

            const response = await axios.post(VidssaveScraper.TARGET_URL, rawBody, {
                headers: VidssaveScraper.CONFIG.headers,
                timeout: 15000 
            });

            return response.data;
        } catch (error) {
            // إذا أرجع السيرفر خطأ 403 أو ما شابه
            throw new Error(error.response?.data?.msg || error.message || 'Access Denied');
        }
    }
}

export default async function handler(req, res) {
    // إعدادات CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    const { link } = { ...req.query, ...req.body };

    if (!link) {
        return res.status(200).send(JSON.stringify({ status: "ready", message: "Send link parameter" }, null, 4));
    }

    try {
        const scraper = new VidssaveScraper();
        const data = await scraper.fetchVideoData(link);

        // إذا كان الرد يحتوي على "not allow" رغم نجاح الطلب تقنياً
        if (data.msg === "not allow" || data.status === 0) {
            return res.status(403).send(JSON.stringify({
                status: 0,
                error: "Security Block",
                message: "الموقع رفض الطلب (Not Allow). قد يكون كود auth تغير أو تم حظر الـ IP.",
                raw_response: data
            }, null, 4));
        }

        return res.status(200).send(JSON.stringify(data, null, 4));

    } catch (error) {
        return res.status(500).send(JSON.stringify({
            status: 0,
            error: "Request Failed",
            message: error.message
        }, null, 4));
    }
}
