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

    // استقبال المعرّف إما كـ id مباشر أو كرابط كامل يحمل الـ id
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

    // صفحة الهبوط في حال عدم إرسال المعرف
    if (!trackInput || trackInput.trim().length === 0) {
        return sendResponse(200, { 
            title: "Spotify API Download Scraper", 
            status: "Online ✅", 
            usage: "?id=TRACK_ID or ?url=SPOTIFY_URL", 
            Developer: "Tanjiro ✨" 
        });
    }

    try {
        // 2) تنظيف المدخلات: لو أرسل المستخدم رابط كامل، نستخرج الـ ID منه
        let trackId = trackInput.trim();
        if (trackId.includes("spotify.com")) {
            // استخراج الـ ID من روابط مثل: https://open.spotify.com/track/5Z01UMMf7V1o0MzF86s6WJ?si=...
            const parts = trackId.split("/track/");
            if (parts[1]) {
                trackId = parts[1].split("?")[0];
            }
        }

        // 3) إعداد الطلب لـ الـ API الوسيط (مسار التحميل المخصص)
        const options = {
            method: 'GET',
            url: 'https://spotify23.p.rapidapi.com/track_download/',
            params: { id: trackId },
            headers: {
                'X-RapidAPI-Key': '5f79cc60aemsh5ed870d68e2972bp163efcjsne381bba9950d',
                'X-RapidAPI-Host': 'spotify23.p.rapidapi.com'
            }
        };

        const response = await axios.request(options);
        const data = response.data;

        // التحقق من وجود رابط التحميل في استجابة الـ السيرفر
        if (!data || (!data.link && !data.download_link)) {
            return sendResponse(404, { 
                status: "error", 
                message: "لم يتم العثور على رابط تحميل لهذه الأغنية، قد تكون محمية أو غير متوفرة." 
            });
        }

        // 4) تصفية البيانات وإرجاع الجواب النهائي النظيف
        return sendResponse(200, {
            status: "success",
            id: trackId,
            title: data.title || "Spotify Track",
            artist: data.artist || "Unknown",
            image: data.cover || "",
            // الـ API الوسيط يرجع الرابط إما في دالة link أو download_link حسب التحديث التلقائي له
            download_url: data.link || data.download_link, 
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
