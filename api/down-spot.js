import axios from "axios";

export default async function handler(req, res) {
    // --- 1) منطق التوافقية الشامل القياسي الخاص بك (Vercel & Netlify) ---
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

    if (!trackInput || trackInput.trim().length === 0) {
        return sendResponse(200, { 
            title: "Spotify API Download Scraper", 
            status: "Online ✅", 
            usage: "?id=TRACK_ID or ?url=SPOTIFY_URL", 
            Developer: "Tanjiro ✨" 
        });
    }

    try {
        // 2) تجهيز رابط الأغنية الكامل (لأن السيرفر الجديد يفضل الروابط الكاملة لسبوتيفاي)
        let spotifyUrl = trackInput.trim();
        if (!spotifyUrl.includes("spotify.com")) {
            // لو أرسل المستخدم ID فقط، نقوم بتركيبه تلقائياً ليصبح رابطاً كاملاً
            spotifyUrl = `https://open.spotify.com/track/${spotifyUrl}`;
        }

        // 3) الاتصال بالمحرك الوسيط الجديد للتحميل المباشر
        const response = await axios.get(`https://api.spotifydown.com/download/${extractId(spotifyUrl)}`, {
            headers: {
                'Origin': 'https://spotifydown.com',
                'Referer': 'https://spotifydown.com/',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });

        const data = response.data;

        if (!data || !data.success) {
            return sendResponse(404, { 
                status: "error", 
                message: "فشل استخراج الرابط من السيرفر الوسيط، تأكد من صلاحية الأغنية." 
            });
        }

        // 4) تصفية البيانات وإرجاع الجواب النهائي النظيف كالعادة
        return sendResponse(200, {
            status: "success",
            id: extractId(spotifyUrl),
            title: data.metadata?.title || "Unknown Title",
            artist: data.metadata?.artists || "Unknown Artist",
            image: data.metadata?.cover || "",
            download_url: data.link, // رابط الـ MP3 المباشر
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

// دالة مساعدة سريعة لاستخراج الـ ID عند الحاجة
function extractId(url) {
    try {
        const parts = url.split("/track/");
        return parts[1] ? parts[1].split("?")[0] : url;
    } catch (e) {
        return url;
    }
}
