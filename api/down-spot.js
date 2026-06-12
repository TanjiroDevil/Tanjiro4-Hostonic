import axios from "axios";

export default async function handler(req, res) {
    // --- 1) منطق التوافقية الشامل (Vercel & Netlify) ---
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

    // استقبال المدخلات (سواء كانت معرف ID مجرد أو رابط الأغنية الكامل)
    let trackInput = queryParams.id || queryParams.url || body.id || body.url;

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

    if (req.method === 'OPTIONS') {
        if (res && typeof res.status === 'function') return res.status(200).end();
        return new Response(null, { status: 200, headers: commonHeaders });
    }

    // صفحة الهبوط الافتراضية
    if (!trackInput || trackInput.trim().length === 0) {
        return sendResponse(200, { 
            title: "Spotify API Download Scraper", 
            status: "Online ✅", 
            usage: "?id=TRACK_ID or ?url=SPOTIFY_URL", 
            Developer: "Tanjiro ✨" 
        });
    }

    try {
        // 2) تنظيف واستخراج الـ ID لو أرسل المستخدم رابطاً كاملاً
        let trackId = trackInput.trim();
        if (trackId.includes("spotify.com")) {
            const parts = trackId.split("/track/");
            if (parts[1]) {
                trackId = parts[1].split("?")[0];
            }
        }

        // 3) إعداد الطلب للمسار الحديث والمحدث في الـ API الوسيط
        const options = {
            method: 'GET',
            url: 'https://spotify23.p.rapidapi.com/download', // المسار الجديد المحدث بدلاً من track_download
            params: { id: trackId },
            headers: {
                'X-RapidAPI-Key': '5f79cc60aemsh5ed870d68e2972bp163efcjsne381bba9950d',
                'X-RapidAPI-Host': 'spotify23.p.rapidapi.com'
            }
        };

        const response = await axios.request(options);
        const data = response.data;

        // التحقق من استجابة المسار الجديد
        if (!data || !data.link) {
            return sendResponse(404, { 
                status: "error", 
                message: "فشل استخراج الرابط، تأكد من صلاحية الـ ID أو جرب أغنية أخرى." 
            });
        }

        // 4) تصفية البيانات الناتجة بالهيكل النظيف المعتاد
        return sendResponse(200, {
            status: "success",
            id: trackId,
            title: data.metadata?.title || "Spotify Track",
            artist: data.metadata?.artists || "Unknown",
            image: data.metadata?.cover_url || "",
            download_url: data.link, // الرابط المباشر للتحميل MP3
            dev: "Tanjiro ✨"
        });

    } catch (error) {
        console.error("Spotify Download Error:", error.message);
        return sendResponse(400, { 
            status: "error", 
            message: `خطأ في استخراج رابط التحميل: ${error.message}` 
        });
    }
        }
            
