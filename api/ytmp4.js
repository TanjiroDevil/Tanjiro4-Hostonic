import axios from 'axios';

// 1. Logic Class - الفئة المسؤولة عن جلب روابط التحميل
class YouTubeDownloader {
    constructor() {
        this.apiKey = "30de256ad09118bd6b60a13de631ae2cea6e5f9d";
        this.baseDownloadUrl = "https://p.oceansaver.in/ajax/download.php";
        this.baseProgressUrl = "https://p.oceansaver.in/ajax/progress.php";
        this.headers = {
            "accept": "*/*",
            "accept-language": "en-US,en;q=0.9",
            "Referer": "https://v4.mp3paw.link/",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36"
        };
    }

    async getDownloadLink(youtubeUrl, format = "1080") {
        try {
            // الخطوة 1: بدء عملية التحويل
            const initUrl = `${this.baseDownloadUrl}?copyright=0&format=mp4&url=${encodeURIComponent(youtubeUrl)}&q=${format}&api=${this.apiKey}`;
            const { data: initData } = await axios.get(initUrl, { headers: this.headers });

            if (!initData.success || !initData.id) {
                throw new Error("فشل في بدء عملية استخراج الفيديو.");
            }

            // الخطوة 2: فحص التقدم (Progress) للحصول على الرابط النهائي
            // ملاحظة: قد يحتاج الرابط لبعض الوقت، هنا نقوم بفحص لمرة واحدة كما في السكراب الأصلي
            const progressUrl = `${this.baseProgressUrl}?id=${initData.id}`;
            const { data: progressData } = await axios.get(progressUrl, { headers: this.headers });

            if (progressData.progress === 1000 && progressData.url) {
                return {
                    id: initData.id,
                    quality: format,
                    download_url: progressData.url,
                    progress: progressData.progress,
                    status: "Finished"
                };
            } else {
                throw new Error("الفيديو لا يزال قيد المعالجة، يرجى المحاولة بعد لحظات.");
            }
        } catch (error) {
            throw new Error(`YouTube Downloader Error: ${error.message}`);
        }
    }
}

// 2. API Handler (المحول المتوافق)
export default async function handler(req, res) {
    // --- قسم معالجة التوافقية ---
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

    const inputs = { ...queryParams, ...body };
    const url = inputs.url;
    const format = inputs.format || "1080";

    const commonHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'X-Powered-By': 'Tanjiro-Engine',
        'Content-Type': 'application/json; charset=utf-8'
    };

    const sendResponse = (statusCode, payload) => {
        const bodyString = JSON.stringify(payload, null, 4);
        if (res && typeof res.status === 'function') {
            Object.entries(commonHeaders).forEach(([k, v]) => res.setHeader(k, v));
            return res.status(statusCode).send(bodyString);
        }
        return new Response(bodyString, { status: statusCode, headers: commonHeaders });
    };
    // --- نهاية قسم التوافقية ---

    const downloader = new YouTubeDownloader();

    if (!url) {
        return sendResponse(200, {
            status: "active",
            creator: "TanjiroDev ✨🖤",
            engine: "YouTube-Mp4-Downloader (Tanjiro-Engine)",
            usage: {
                endpoint: "/ytmp4dl",
                parameters: ["url", "format"],
                example: "/ytmp4dl?url=https://youtube.com/watch?v=xxxx&format=720"
            }
        });
    }

    try {
        const result = await downloader.getDownloadLink(url, format);
        return sendResponse(200, {
            status: true,
            creator: "TanjiroDev ✨🖤",
            result: result,
            message: "If you want your application to use our API contact us: sp_golubev@protonmail.com"
        });
    } catch (error) {
        return sendResponse(500, {
            status: false,
            creator: "TanjiroDev ✨🖤",
            error: "DOWNLOAD_ERROR",
            message: error.message
        });
    }
}
