import axios from "axios";
import qs from "qs";

/**
 * NoTube API Class
 * محاكة لنفس أسلوب SnapsaveAPI لضمان استقرار الاستخراج
 */
class NoTubeAPI {
    constructor() {
        this.baseUrl = "https://s57.notube.net/recover_weight.php";
        this.headers = {
            "User-Agent": "Mozilla/5.0 (Linux; Android 15; 23124RA7EO Build/AQ3A.240829.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.7444.174 Mobile Safari/537.36",
            "Accept": "text/html, */*; q=0.01",
            "Content-Type": "application/x-www-form-urlencoded",
            "Origin": "https://notube.net",
            "Referer": "https://notube.net/",
            "X-Requested-With": "mark.via.gp"
        };
    }

    async download(videoUrl, format = "mp4") {
        try {
            const data = {
                url: videoUrl,
                format: format,
                lang: "id",
                subscribed: "false"
            };

            const response = await axios.post(this.baseUrl, qs.stringify(data), { headers: this.headers });
            
            if (!response.data || !response.data.url_mp4_youtube) {
                throw new Error("فشل الحصول على رابط التحميل من NoTube");
            }

            return {
                title: decodeURIComponent(response.data.titre_mp4.replace(/\+/g, ' ')),
                format: format,
                results: [
                    {
                        quality: format === "mp3" ? "Audio (128kbps)" : "Video (MP4)",
                        url: response.data.url_mp4_youtube
                    }
                ]
            };
        } catch (error) {
            throw new Error(`خطأ NoTube: ${error.message}`);
        }
    }
}

export default async function handler(req, res) {
    // --- منطق التوافقية الشاملة (نفس مرجعك تماماً) ---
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
    const format = queryParams.format || body.format || "mp4"; // الافتراضي mp4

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
    // --- نهاية منطق التوافقية ---

    if (!videoUrl) {
        return sendResponse(200, { 
            title: "NoTube Video Downloader", 
            status: "Online ✅", 
            usage: "?url=LINK&format=mp4/mp3", 
            Developer: "Tanjiro ✨" 
        });
    }

    try {
        const notube = new NoTubeAPI();
        const result = await notube.download(videoUrl, format);
        return sendResponse(200, { status: "success", ...result, dev: "Tanjiro ✨" });
    } catch (error) {
        return sendResponse(400, { status: "error", message: error.message });
    }
        }
