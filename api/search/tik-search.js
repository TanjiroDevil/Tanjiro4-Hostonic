import axios from "axios";

export default async function handler(req, res) {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("X-Powered-By", "Tanjiro-Engine");

    if (req.method === "OPTIONS") {
        return res.status(200).end();
    }

    try {
        const keyword =
            req.query.q ||
            req.body?.q ||
            null;

        if (!keyword) {
            return res.status(200).json({
                status: "online",
                api: "TikTok Video Search API",
                usage: {
                    q: "search keyword",
                    count: 10
                },
                example: "/api/tiktok-search?q=anime"
            });
        }

        const count = Number(req.query.count || 10);

        const params = {
            keyword,
            count,
            offset: 0,
            device_id: "7234567890123456789",
            iid: "7312345678901234567",
            aid: 1180,
            channel: "googleplay",
            app_name: "musical_ly",
            version_code: "270904",
            version_name: "27.9.4",
            device_platform: "android",
            os_version: "12",
            region: "US",
            language: "en"
        };

        const response = await axios.get(
            "https://api16-normal-c-useast1a.tiktokv.com/aweme/v1/search/item/",
            {
                params,
                timeout: 8000,
                headers: {
                    "User-Agent": "com.zhiliaoapp.musically/2022709040 (Linux; Android 12)",
                    "Accept": "application/json"
                }
            }
        );

        const items = response.data?.item_list || [];

        const videos = items.map(v => ({
            video_id: v.aweme_id,
            description: v.desc,
            author: v.author?.unique_id,
            video_url: `https://www.tiktok.com/@${v.author?.unique_id}/video/${v.aweme_id}`,
            play_url: v.video?.play_addr?.url_list?.[0],
            cover: v.video?.cover?.url_list?.[0]
        }));

        return res.status(200).json({
            success: true,
            keyword,
            count: videos.length,
            videos
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            error: err.message
        });
    }
}
