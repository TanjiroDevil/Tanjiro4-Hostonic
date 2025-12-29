import axios from "axios";

export default async function handler(req, res) {
    // Headers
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
            return res.status(200).send(
                JSON.stringify(
                    {
                        status: "online",
                        engine: "Tanjiro-Engine",
                        api: "TikTok Search Resolver",
                        usage: {
                            method: "GET | POST",
                            params: {
                                q: "search keyword"
                            }
                        },
                        example: "/api/tiktok-search?q=anime"
                    },
                    null,
                    4
                )
            );
        }

        // بناء رابط البحث
        const tiktokSearchUrl = `https://www.tiktok.com/search?q=${encodeURIComponent(
            query
        )}`;

        // تمريره عبر OneLink (محاكاة حقيقية)
        const oneLinkUrl = `https://snssdk1233.onelink.me/bldt?domain_source=tiktok&af_dp=snssdk1233://search?keyword=${encodeURIComponent(
            query
        )}&params_url=${encodeURIComponent(tiktokSearchUrl)}`;

        const response = await axios.get(oneLinkUrl, {
            timeout: 8000,
            maxRedirects: 0,
            validateStatus: () => true,
            headers: {
                "User-Agent":
                    "Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36",
                "Accept":
                    "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Referer": "https://www.tiktok.com/",
                "Accept-Language": "en-US,en;q=0.9"
            }
        });

        const html = response.data?.toString?.() || "";

        let finalUrl = null;

        // Meta refresh
        const meta = html.match(/url=(https?:\/\/[^"' >]+)/i);
        if (meta) finalUrl = meta[1];

        // JS redirect
        const js = html.match(
            /window\.location\.href\s*=\s*["'](https?:\/\/[^"']+)/i
        );
        if (js) finalUrl = js[1];

        if (!finalUrl) {
            throw new Error("Failed to resolve TikTok search redirect");
        }

        return res.status(200).send(
            JSON.stringify(
                {
                    success: true,
                    keyword: query,
                    search_url: decodeURIComponent(finalUrl)
                },
                null,
                4
            )
        );
    } catch (err) {
        return res.status(500).send(
            JSON.stringify(
                {
                    success: false,
                    error: err.message
                },
                null,
                4
            )
        );
    }
}
