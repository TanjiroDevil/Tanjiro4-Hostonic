import axios from 'axios';

class VidssaveScraper {
    constructor() {
        this.apiUrl = 'https://api.vidssave.com/api/contentsite_api/media/parse';
    }

    // توليد التوكن بناءً على تاريخ اليوم ليتوافق مع حماية الموقع
    generateDynamicToken() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        // ندمج التاريخ الحالي مع الجزء الثابت من التوكن (majwlqo)
        return `${year}${month}${day}majwlqo`;
    }

    async fetchInfo(videoUrl) {
        try {
            const dynamicAuth = this.generateDynamicToken();
            const payload = new URLSearchParams({
                auth: dynamicAuth,
                domain: 'api-ak.vidssave.com',
                origin: 'source',
                link: videoUrl
            });

            const response = await axios.post(this.apiUrl, payload.toString(), {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Origin': 'https://vidssave.com',
                    'Referer': 'https://vidssave.com/',
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                timeout: 10000
            });

            if (response.data?.status === 'success') {
                return {
                    success: true,
                    engine: "Tanjiro-Engine",
                    info: {
                        title: response.data.data.title,
                        thumbnail: response.data.data.thumbnail,
                        duration: response.data.data.duration
                    },
                    links: response.data.data.medias.map(m => ({
                        quality: m.quality,
                        size: m.formattedSize,
                        url: m.url,
                        ext: m.extension
                    }))
                };
            }
            throw new Error(response.data?.message || "Rejected by Target Server");
        } catch (error) {
            throw new Error(`Scraper Error: ${error.message}`);
        }
    }
}

export default async function handler(req, res) {
    // 1. تحديد البيئة (Vercel أو Netlify)
    const isVercel = typeof res !== 'undefined' && typeof res.status === 'function';
    
    // 2. استخراج الرابط
    let videoUrl;
    if (isVercel) {
        videoUrl = req.query.url || req.body?.url;
    } else {
        // Netlify Logic
        const urlParams = new URL(req.url).searchParams;
        videoUrl = urlParams.get('url');
    }

    const headers = {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'X-Powered-By': 'Tanjiro-Engine'
    };

    // حالة عدم وجود رابط
    if (!videoUrl) {
        const welcome = JSON.stringify({ message: "API Active", usage: "?url=LINK" }, null, 4);
        return isVercel ? res.status(200).send(welcome) : new Response(welcome, { status: 200, headers });
    }

    try {
        const scraper = new VidssaveScraper();
        const data = await scraper.fetchInfo(videoUrl);
        const body = JSON.stringify(data, null, 4);

        return isVercel ? res.status(200).send(body) : new Response(body, { status: 200, headers });

    } catch (error) {
        const errorBody = JSON.stringify({ success: false, error: error.message }, null, 4);
        return isVercel ? res.status(500).send(errorBody) : new Response(errorBody, { status: 500, headers });
    }
}
