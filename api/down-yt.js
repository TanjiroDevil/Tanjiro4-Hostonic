import axios from "axios";

/**
 * Scraper Logic Class
 * تم تحسينه بناءً على بيانات request1.txt و request2.txt
 */
class VidssaveScraper {
    constructor() {
        this.apiUrl = "https://api.vidssave.com/api/contentsite_api/media/parse";
        this.headers = {
            "accept": "*/*",
            "accept-language": "de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7",
            "content-type": "application/x-www-form-urlencoded",
            "origin": "https://vidssave.com",
            "referer": "https://vidssave.com/",
            "sec-ch-ua": '"Android WebView";v="143", "Chromium";v="143", "Not A(Brand";v="24"',
            "sec-ch-ua-mobile": "?1",
            "sec-ch-ua-platform": '"Android"',
            "sec-fetch-dest": "empty",
            "sec-fetch-mode": "cors",
            "sec-fetch-site": "same-site",
            "user-agent": "Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.192 Mobile Safari/537.36",
            "x-requested-with": "mark.via.gp"
        };
    }

    async fetchMedia(videoUrl) {
        try {
            // استخدام السلسلة النصية المباشرة للبيانات كما في request1.txt
            const data = `auth=20250901majwlqo&domain=api-ak.vidssave.com&origin=source&link=${encodeURIComponent(videoUrl)}`;

            const response = await axios.post(this.apiUrl, data, { 
                headers: this.headers,
                timeout: 20000 
            });

            if (response.data && response.data.code === 0) {
                return {
                    success: true,
                    data: response.data.data
                };
            } else {
                throw new Error(response.data?.msg || "فشل في تحليل بيانات الفيديو");
            }
        } catch (error) {
            throw new Error(`خطأ في السكراب: ${error.message}`);
        }
    }
}

/**
 * Vercel & Netlify Universal Handler
 * تم اعتماده بناءً على الهيكلية المرجعية في snapsave.js
 */
export default async function handler(req, res) {
    // --- منطق التوافقية الشامل (مقتبس من المثال المرجعي) ---
    let queryParams = {};
    if (req.query) {
        queryParams = req.query;
    } else if (req.url) {
        try {
            const urlObj = new URL(req.url, `http://${req.headers?.host || 'localhost'}`);
            queryParams = Object.fromEntries(urlObj.searchParams.entries());
        } catch (e) { queryParams = {}; }
    }

    let body = {};
    if (req.body) {
        try {
            body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
        } catch (e) { body = {}; }
    }

    const videoUrl = queryParams.url || body.url;

    const commonHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'X-Powered-By': 'Tanjiro-Engine',
        'Content-Type': 'application/json; charset=utf-8'
    };

    const sendResponse = (statusCode, payload) => {
        const bodyString = JSON.stringify(payload, null, 4);
        // التوافق مع Vercel (res موجود)
        if (res && typeof res.status === 'function') {
            Object.entries(commonHeaders).forEach(([k, v]) => res.setHeader(k, v));
            return res.status(statusCode).send(bodyString);
        }
        // التوافق مع Netlify (إرجاع كائن Response أو كائن تقليدي)
        // ملاحظة: بعض إصدارات Netlify تتوقع كائن يحتوي على statusCode و body
        return {
            statusCode: statusCode,
            headers: commonHeaders,
            body: bodyString
        };
    };
    // --- نهاية منطق التوافقية ---

    // معالجة طلبات OPTIONS
    if (req.method === 'OPTIONS') {
        return sendResponse(204, {});
    }

    if (!videoUrl) {
        return sendResponse(200, { 
            title: "Vidssave Video Downloader", 
            status: "Online ✅", 
            usage: "?url=LINK", 
            engine: "Tanjiro-Engine ✨" 
        });
    }

    try {
        const scraper = new VidssaveScraper();
        const result = await scraper.fetchMedia(videoUrl);
        return sendResponse(200, { 
            status: "success", 
            results: result.data,
            engine: "Tanjiro-Engine ✨" 
        });
    } catch (error) {
        return sendResponse(400, { 
            status: "error", 
            message: error.message 
        });
    }
}
