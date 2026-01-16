/**
 * Path: api/down-yt.js
 * Engine: Tanjiro-Engine
 * Description: YouTube Downloader API Scraper for Vercel/Netlify
 */

import axios from 'axios';

// --- Scraper Logic Class ---
class VidssaveScraper {
    constructor() {
        this.apiUrl = 'https://api.vidssave.com/api/contentsite_api/media/parse';
        this.defaultHeaders = {
            'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.192 Mobile Safari/537.36',
            'Origin': 'https://vidssave.com',
            'Referer': 'https://vidssave.com/',
            'Content-Type': 'application/x-www-form-urlencoded',
            'X-Requested-With': 'mark.via.gp',
            'Accept': '*/*'
        };
    }

    /**
     * استخراج بيانات الفيديو وروابط التحميل
     * @param {string} videoUrl - رابط يوتيوب
     */
    async fetchInfo(videoUrl) {
        try {
            // المعطيات المستخرجة من تحليل Request 1
            const payload = new URLSearchParams({
                auth: '20250901majwlqo', // التوكن الثابت المستخرج من الشبكة
                domain: 'api-ak.vidssave.com',
                origin: 'source',
                link: videoUrl
            });

            const response = await axios.post(this.apiUrl, payload.toString(), {
                headers: this.defaultHeaders,
                timeout: 15000 // مهلة لضمان استجابة السيرفر
            });

            if (!response.data || response.data.status !== 'success') {
                throw new Error(response.data?.message || 'فشل الموقع في تحليل الرابط، تأكد من صحته.');
            }

            return this.processData(response.data.data);
        } catch (error) {
            throw new Error(`خطأ في السكراب: ${error.message}`);
        }
    }

    /**
     * تنظيم البيانات لتكون مرتبة للاستخدام في التطبيقات
     */
    processData(rawData) {
        // هنا نقوم بتنظيم البيانات المستلمة
        // إذا كان هناك صورة مصغرة، يمكن تحويلها لـ Base64 هنا إذا لزم الأمر
        return {
            title: rawData.title || 'Unknown Title',
            thumbnail: rawData.thumbnail || '',
            duration: rawData.duration || '',
            source: rawData.source || 'youtube',
            links: rawData.medias || [] // مصفوفة الجودات والروابط
        };
    }
}

// --- API Handler (Vercel/Netlify Compatible) ---
export default async function handler(req, res) {
    // ترويسات CORS والـ Engine المطلوب
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    // التعامل مع طلبات Pre-flight
    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    // جلب الرابط من Query أو Body
    const videoUrl = req.query.url || req.body?.url;

    // واجهة المعلومات في حال عدم وجود مدخلات
    if (!videoUrl) {
        const info = {
            status: "Online",
            engine: "Tanjiro-Engine",
            message: "Welcome to YouTube Downloader API",
            usage: {
                endpoint: "/api/down-yt",
                methods: ["GET", "POST"],
                example: "/api/down-yt?url=https://www.youtube.com/watch?v=..."
            }
        };
        return res.status(200).send(JSON.stringify(info, null, 4));
    }

    try {
        const scraper = new VidssaveScraper();
        const result = await scraper.fetchInfo(videoUrl);

        // رد JSON مرتب بـ 4 مسافات بادئة
        return res.status(200).send(JSON.stringify({
            success: true,
            author: "Tanjiro-Engine",
            data: result
        }, null, 4));

    } catch (error) {
        // نظام معالجة الأخطاء الذكي
        return res.status(500).send(JSON.stringify({
            success: false,
            engine: "Tanjiro-Engine",
            error: error.message,
            hint: "تأكد من أن الرابط مدعوم أو أن الموقع المستهدف لا يعاني من ضغط"
        }, null, 4));
    }
}
