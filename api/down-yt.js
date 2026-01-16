import axios from 'axios';

/**
 * Scraper Logic Class
 * تنظيم الكود داخل Class لضمان النظافة والقابلية للتطوير
 */
class VidssaveScraper {
    constructor() {
        this.apiUrl = 'https://api.vidssave.com/api/contentsite_api/media/parse';
        this.headers = {
            'sec-ch-ua-platform': '"Android"',
            'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.192 Mobile Safari/537.36',
            'sec-ch-ua': '"Android WebView";v="143", "Chromium";v="143", "Not A(Brand";v="24"',
            'Content-Type': 'application/x-www-form-urlencoded',
            'sec-ch-ua-mobile': '?1',
            'Accept': '*/*',
            'Origin': 'https://vidssave.com',
            'X-Requested-With': 'mark.via.gp',
            'Sec-Fetch-Site': 'same-site',
            'Sec-Fetch-Mode': 'cors',
            'Sec-Fetch-Dest': 'empty',
            'Referer': 'https://vidssave.com/',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7'
        };
    }

    /**
     * تنفيذ عملية السكراب لجلب بيانات الفيديو
     * @param {string} videoUrl - رابط الفيديو المستهدف
     */
    async fetchMedia(videoUrl) {
        try {
            // البيانات المطلوبة بناءً على تحليل request1.txt
            const params = new URLSearchParams();
            params.append('auth', '20250901majwlqo');
            params.append('domain', 'api-ak.vidssave.com');
            params.append('origin', 'source');
            params.append('link', videoUrl);

            const response = await axios.post(this.apiUrl, params.toString(), {
                headers: this.headers,
                timeout: 15000 // مهلة 15 ثانية لتجنب التعليق
            });

            if (response.data && response.data.code === 0) {
                return {
                    success: true,
                    data: response.data.data
                };
            } else {
                return {
                    success: false,
                    message: response.data?.msg || 'Failed to parse video information.'
                };
            }
        } catch (error) {
            return {
                success: false,
                message: `Scraper Error: ${error.message}`
            };
        }
    }

    /**
     * تحويل الملف إلى Base64 إذا لزم الأمر (كما هو مطلوب في المعايير)
     * ملاحظة: في سياق Vercel، يفضل إرجاع الروابط المباشرة، 
     * ولكن هذا التابع جاهز إذا طلب المستخدم معالجة صور معينة.
     */
    async toBase64(url) {
        try {
            const response = await axios.get(url, { responseType: 'arraybuffer' });
            const buffer = Buffer.from(response.data, 'binary');
            return `data:${response.headers['content-type']};base64,${buffer.toString('base64')}`;
        } catch (e) {
            return null;
        }
    }
}

/**
 * Vercel / Netlify Serverless Function Handler
 */
export default async function handler(req, res) {
    // إعداد ترويسات CORS و X-Powered-By
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    // معالجة طلبات OPTIONS (Preflight)
    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    // قبول البيانات من query أو body
    const { url } = { ...req.query, ...req.body };

    // إذا لم يتم توفير رابط، إظهار صفحة المعلومات
    if (!url) {
        const info = {
            status: "online",
            engine: "Tanjiro-Engine",
            usage: {
                endpoint: "/api/down-yt",
                methods: ["GET", "POST"],
                params: {
                    url: "YouTube Video URL (required)"
                },
                example: "/api/down-yt?url=https://youtu.be/1LSKA6wWHIg"
            },
            author: "Manus AI"
        };
        return res.status(200).send(JSON.stringify(info, null, 4));
    }

    try {
        const scraper = new VidssaveScraper();
        const result = await scraper.fetchMedia(url);

        if (result.success) {
            // رد JSON مرتب كما هو مطلوب
            return res.status(200).send(JSON.stringify({
                success: true,
                engine: "Tanjiro-Engine",
                timestamp: Date.now(),
                results: result.data
            }, null, 4));
        } else {
            return res.status(400).send(JSON.stringify({
                success: false,
                error: result.message
            }, null, 4));
        }

    } catch (error) {
        // نظام معالجة أخطاء ذكي يمنع الـ Crash
        return res.status(500).send(JSON.stringify({
            success: false,
            error: "Internal Server Error",
            message: error.message
        }, null, 4));
    }
}
