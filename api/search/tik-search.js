import axios from "axios";
import crypto from "crypto";

export default async function handler(req, res) {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("X-Powered-By", "Tanjiro-Engine");

    if (req.method === "OPTIONS") return res.status(200).end();

    try {
        const keyword = req.query.q || req.body?.q;
        if (!keyword) {
            return res.json({
                status: "online",
                api: "TikTok Video Search API",
                example: "/api/tiktok-search?q=dancing"
            });
        }

        const search_id = crypto.randomBytes(8).toString("hex");

        const params = {
            keyword,
            offset: 0,
            count: 10,
            source: "normal_search",
            is_pull_refresh: 1,
            sort_type: 0,
            publish_time: 0,
            search_id,

            // Device spoof (ضروري)
            aid: 1180,
            app_name: "musical_ly",
            version_code: "290904",
            version_name: "29.9.4",
            device_platform: "android",
            device_type: "Pixel 7",
            os_version: "13",
            channel: "googleplay",
            region: "US",
            language: "en",
            timezone_name: "UTC",
            tz_offset: 0
        };

        const response = await axios.get(
            "https://api16-normal-c-useast1a.tiktokv.com/aweme/v1/search/general/full/",
            {
                params,
                timeout: 8000,
                headers: {
                    "User-Agent":
                        "com.zhiliaoapp.musically/2022909040 (Linux; Android 13)",
                    "Accept": "application/json"
                }
            }
        );

        const items = response.data?.data || [];

        const videos = items
            .filter(i => i.aweme_info)
            .map(i => {
                const v = i.aweme_info;
                return {
                    video_id: v.aweme_id,
                    description: v.desc,
                    author: v.author?.unique_id,
                    video_url: `https://www.tiktok.com/@${v.author?.unique_id}/video/${v.aweme_id}`,
                    play_url: v.video?.play_addr?.url_list?.[0],
                    cover: v.video?.cover?.url_list?.[0]
                };
            });

        return res.json({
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
