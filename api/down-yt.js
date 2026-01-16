import axios from 'axios';

class VidssaveScraper {
    constructor() {
        this.apiUrl = 'https://api.vidssave.com/api/contentsite_api/media/parse';
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Mobile Safari/537.36',
            'Origin': 'https://vidssave.com',
            'Referer': 'https://vidssave.com/',
            'X-Requested-With': 'mark.via.gp',
            'Content-Type': 'application/x-www-form-urlencoded'
        };
    }

    async fetchInfo(videoUrl) {
        try {
            // ملاحظة: التوكن 'auth' قد يحتاج تحديث دوري من الموقع الأصلي
            // سنحاول استخدام التوكن الذي زودتنا به مع معالجة الخطأ
            const payload = new URLSearchParams({
                auth: '20250901majwlqo', 
                domain: 'api-ak.vidssave.com',
                origin: 'source',
                link: videoUrl
            });

            const response = await axios.post(this.apiUrl, payload.toString(), {
                headers: this.headers,
                timeout: 10000
            });

            const resData = response.data;

            if (resData && resData.status === 'success') {
                return {
                    success: true,
                    title: resData.data.title,
                    thumbnail: resData.data.thumbnail,
                    duration: resData.data.duration,
                    downloads: resData.data.medias.map(m => ({
                        quality: m.quality,
                        extension: m.extension,
                        size: m.formattedSize,
                        url: m.url,
                        video_only: m.videoAvailable && !m.audioAvailable
                    }))
                };
            } else {
                throw new Error(resData?.message || "الموقع المستهدف رفض الطلب (قد يكون التوكن قد انتهى)");
            }
        } catch (error) {
            throw new Error(error.message);
        }
    }
}

// دالة لمعالجة الردود بشكل موحد لـ Vercel و Netlify
const sendResponse = (isVercel, res, statusCode, data) => {
    const body = JSON.stringify(data, null, 4);
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
        'X-Powered-By': 'Tanjiro-Engine'
    };

    if (isVercel) {
        Object.entries(headers).forEach(([key, val]) => res.setHeader(key, val));
        return res.status(statusCode).send(body);
    } else {
        // تنسيق Netlify
        return {
            statusCode,
            headers,
            body
        };
    }
};

export default async function handler(req, res) {
    // التحقق من البيئة (Vercel تمرر res، أما Netlify فلا)
    const isVercel = typeof res !== 'undefined' && typeof res.setHeader === 'function';
    
    // في Netlify البيانات تكون في req.queryStringParameters أو req.body
    const query = isVercel ? req.query : req.queryStringParameters;
    const bodyData = isVercel ? req.body : (req.body ? JSON.parse(req.body) : {});
    const videoUrl = query?.url || bodyData?.url;

    if (!videoUrl) {
        return sendResponse(isVercel, res, 200, {
            status: "Online",
            engine: "Tanjiro-Engine",
            message: "Welcome to YouTube Downloader API",
            usage: "Add ?url=VIDEO_URL to the endpoint"
        });
    }

    try {
        const scraper = new VidssaveScraper();
        const data = await scraper.fetchInfo(videoUrl);
        return sendResponse(isVercel, res, 200, data);
    } catch (error) {
        return sendResponse(isVercel, res, 500, {
            success: false,
            error: error.message,
            hint: "تحقق من صلاحية التوكن 'auth' في الكود أو جرب رابطاً آخر"
        });
    }
}
