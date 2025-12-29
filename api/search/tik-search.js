import axios from "axios";

export default async function handler(req, res) {
    // إجبار JSON
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("X-Powered-By", "Tanjiro-Engine");

    if (req.method === "OPTIONS") {
        return res.status(200).end();
    }

    try {
        const query =
            req.query.q ||
            req.query.query ||
            req.body?.q ||
            req.body?.query ||
            null;

        // صفحة معلومات
        if (!query) {
            return res.status(200).json({
                status: "online",
                engine: "Tanjiro-Engine",
                api: "TikTok Search API",
                usage: {
                    method: "GET | POST",
                    params: {
                        q: "search keyword"
                    }
                },
                example: "/api/tiktok-search?q=anime"
            });
        }

        const keyword = query.trim();

        // رابط البحث النهائي (Fallback مضمون)
        const directSearchUrl = `https://www.tiktok.com/search?q=${encodeURIComponent(
            keyword
        )}`;

        // رابط OneLink
        const oneLinkUrl = `https://snssdk1233.onelink.me/bldt?af_dp=snssdk1233://search?keyword=${encodeURIComponent(
            keyword
        )}&params_url=${encodeURIComponent(directSearchUrl)}`;

        let finalUrl = null;

        try {
            const response = await axios.get(oneLinkUrl, {
                timeout: 7000,
                maxRedirects: 0,
                validateStatus: () => true,
                headers: {
                    "User-Agent":
                        "Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36",
                    "Accept": "text/html,*/*",
                    "Referer": "https://www.tiktok.com/"
                }
            });

            // الحل الصح: قراءة Location Header
            if (response.headers?.location) {
                finalUrl = response.headers.location;
            }
        } catch {
            // تجاهل الخطأ، لدينا fallback
        }

        // Fallback ذكي (دائمًا يعمل)
        if (!finalUrl) {
            finalUrl = directSearchUrl;
        }

        return res.status(200).json({
            success: true,
            keyword,
            search_url: finalUrl,
            source: finalUrl === directSearchUrl ? "direct" : "onelink"
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            error: err.message
        });
    }
}
