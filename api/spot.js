import axios from "axios";

export default async function handler(req, res) {
    // --- 1) منطق التوافقية الشامل المقتبس من كودك لضمان عدم الكراش ---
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

    // جلب متغيرات البحث (من الرابط أو الـ Body)
    const q = queryParams.q || body.q;
    const artist = queryParams.artist || body.artist;
    const limit = queryParams.limit || body.limit || "10";

    const commonHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'X-Powered-By': 'Tanjiro-Engine',
        'Content-Type': 'application/json; charset=utf-8'
    };

    const sendResponse = (statusCode, payload) => {
        const bodyString = JSON.stringify(payload, null, 4); // التنسيق المرتب للـ JSON
        if (res && typeof res.status === 'function') {
            Object.entries(commonHeaders).forEach(([k, v]) => res.setHeader(k, v));
            return res.status(statusCode).send(bodyString);
        }
        return new Response(bodyString, { status: statusCode, headers: commonHeaders });
    };
    // --- نهاية منطق التوافقية ---

    // التعامل مع طلبات الـ Options المسبقة
    if (req.method === 'OPTIONS') {
        if (res && typeof res.status === 'function') return res.status(200).end();
        return new Response(null, { status: 200, headers: commonHeaders });
    }

    // إذا لم يكتب المستخدم نص بحث يعطيه معلومات الاستخدام (Zero Config Landing)
    if (!q || q.trim().length === 0) {
        return sendResponse(200, { 
            title: "Spotify API Search Scraper", 
            status: "Online ✅", 
            usage: "?q=Song Name&artist=Optional", 
            Developer: "Tanjiro ✨" 
        });
    }

    try {
        // دمخ اسم الفنان لزيادة الدقة لو وجد
        const searchQuery = artist && artist.trim().length > 0 
          ? `${q.trim()} ${artist.trim()}` 
          : q.trim();

        // 2) إعدادات الطلب للـ API الوسيط المكتشف بدون الحاجة لـ IDs
        const options = {
            method: 'GET',
            url: 'https://spotify23.p.rapidapi.com/search/',
            params: {
                q: searchQuery,
                type: 'tracks',
                offset: '0',
                limit: String(limit),
                numberOfTopResults: '5'
            },
            headers: {
                'X-RapidAPI-Key': '5f79cc60aemsh5ed870d68e2972bp163efcjsne381bba9950d',
                'X-RapidAPI-Host': 'spotify23.p.rapidapi.com'
            }
        };

        const response = await axios.request(options);
        const data = response.data;

        if (!data.tracks || !data.tracks.items) {
            return sendResponse(200, { status: "success", total_results: 0, tracks: [], dev: "Tanjiro ✨" });
        }

        // 3) تصفية البيانات الناتجة (Minimal Payload)
        const tracks = data.tracks.items.map(item => {
            const trackData = item.data;
            const trackId = trackData?.id;
            
            // فلترة الصورة واختيار حجم 300px ليكون خفيفاً ومناسباً لواتساب
            const coverSources = trackData?.albumOfTrack?.coverArt?.sources || [];
            const bestImage = coverSources.find(source => source.width === 300)?.url || coverSources[0]?.url || "";

            return {
                id: trackId,
                name: trackData?.name,
                artist: trackData?.artists?.items?.map(art => art.profile?.name).join(", "),
                url: trackId ? `https://open.spotify.com/track/${trackId}` : "", // تركيب الرابط المباشر تلقائياً
                image: bestImage,
                duration_ms: trackData?.duration?.totalMilliseconds || 0
            };
        });

        // 4) إرسال النتيجة الناجحة المتوافقة مع السيرفرين
        return sendResponse(200, {
            status: "success",
            total_results: tracks.length,
            tracks: tracks,
            dev: "Tanjiro ✨"
        });

    } catch (error) {
        console.error("Spotify Search Error:", error.message);
        return sendResponse(400, { 
            status: "error", 
            message: `خطأ في الاستخراج: ${error.message}` 
        });
    }
}
