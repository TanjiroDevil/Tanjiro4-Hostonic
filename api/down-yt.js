import axios from 'axios';

/**
 * Scraper Logic Class
 */
class VidssaveScraper {
    constructor() {
        this.apiUrl = 'https://api.vidssave.com/api/contentsite_api/media/parse';
        // تحديث الـ Headers لتكون مطابقة تماماً لـ request1.txt
        this.headers = {
            'Host': 'api.vidssave.com',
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
            'Accept-Encoding': 'gzip, deflate, br, zstd',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7'
        };
    }

    async fetchMedia(videoUrl) {
        try {
            // استخدام URLSearchParams لضمان تنسيق x-www-form-urlencoded بشكل صحيح
            const params = new URLSearchParams();
            params.append('auth', '20250901majwlqo');
            params.append('domain', 'api-ak.vidssave.com');
            params.append('origin', 'source');
            params.append('link', videoUrl);

            const response = await axios.post(this.apiUrl, params.toString(), {
                headers: this.headers,
                timeout: 20000
            });

            // التحقق من الاستجابة بناءً على هيكلية الموقع
            if (response.data && (response.data.code === 0 || response.data.status === 'success')) {
                return {
                    success: true,
                    data: response.data.data || response.data
                };
            } else {
                return {
                    success: false,
                    message: response.data?.msg || response.data?.message || 'parse error'
                };
            }
        } catch (error) {
            return {
                success: false,
                message: `Scraper Error: ${error.message}`
            };
        }
    }
}

/**
 * Universal Handler for Vercel and Netlify
 */
export default async function handler(req, res) {
    // تحديد نوع البيئة (Netlify تستخدم event و context، Vercel تستخدم req و res التقليدية)
    const isNetlify = !res || typeof res.setHeader !== 'function';

    // استخراج البيانات (Query & Body) بطريقة متوافقة
    let query = {};
    let body = {};

    if (isNetlify) {
        // في Netlify، الـ req هو كائن الـ event
        query = req.queryStringParameters || {};
        try {
            body = req.body ? JSON.parse(req.body) : {};
        } catch (e) {
            // إذا كان الـ body ليس JSON (مثل form-data)
            const params = new URLSearchParams(req.body);
            body = Object.fromEntries(params.entries());
        }
    } else {
        query = req.query || {};
        body = req.body || {};
    }

    const { url } = { ...query, ...body };

    // إعداد الردود
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'X-Powered-By': 'Tanjiro-Engine',
        'Content-Type': 'application/json'
    };

    // معالجة OPTIONS
    if (req.method === 'OPTIONS') {
        if (isNetlify) return { statusCode: 200, headers, body: '' };
        res.writeHead(200, headers);
        return res.end();
    }

    // دالة مساعدة لإرسال الرد
    const sendResponse = (status, data) => {
        const jsonBody = JSON.stringify(data, null, 4);
        if (isNetlify) {
            return { statusCode: status, headers, body: jsonBody };
        } else {
            res.writeHead(status, headers);
            return res.end(jsonBody);
        }
    };

    // صفحة المعلومات
    if (!url) {
        return sendResponse(200, {
            status: "online",
            engine: "Tanjiro-Engine",
            usage: {
                endpoint: "/api/down-yt",
                methods: ["GET", "POST"],
                params: { url: "YouTube Video URL" },
                example: "/api/down-yt?url=https://youtu.be/1LSKA6wWHIg"
            }
        });
    }

    try {
        const scraper = new VidssaveScraper();
        const result = await scraper.fetchMedia(url);

        if (result.success) {
            return sendResponse(200, {
                success: true,
                engine: "Tanjiro-Engine",
                timestamp: Date.now(),
                results: result.data
            });
        } else {
            return sendResponse(400, {
                success: false,
                error: result.message
            });
        }
    } catch (error) {
        return sendResponse(500, {
            success: false,
            error: "Internal Server Error",
            message: error.message
        });
    }
}
