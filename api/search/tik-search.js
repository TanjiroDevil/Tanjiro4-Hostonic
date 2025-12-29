import axios from "axios";

const client = axios.create({
  timeout: 8000,
  headers: {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "en-US,en;q=0.9",
  },
  withCredentials: true,
  validateStatus: () => true
});

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("X-Powered-By", "Tanjiro-Engine");
  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    const q = req.query.q || req.body?.q;
    if (!q) {
      return res.json({
        status: "online",
        api: "TikTok Video Search API",
        example: "/api/tiktok-search?q=anime"
      });
    }

    // 1) طلب تمهيدي للحصول على msToken
    const pre = await client.get("https://www.tiktok.com/");
    const setCookie = pre.headers["set-cookie"] || [];
    const msToken = (setCookie.find(c => c.startsWith("msToken=")) || "")
      .split(";")[0]
      .replace("msToken=", "");

    if (!msToken) {
      return res.status(503).json({
        success: false,
        error: "Failed to obtain msToken (TikTok session)"
      });
    }

    // 2) طلب البحث الحقيقي
    const params = {
      keyword: q,
      offset: 0,
      count: 10,
      source: "normal_search",
      is_pull_refresh: 1,
      sort_type: 0,
      msToken,

      // سياق جهاز (مهم)
      aid: 1988,
      app_name: "tiktok_web",
      device_platform: "web",
      region: "US",
      language: "en"
    };

    const search = await client.get(
      "https://www.tiktok.com/api/search/general/full/",
      { params }
    );

    const items = search.data?.data || [];
    const videos = items
      .filter(i => i.item?.type === 1 && i.item?.aweme_info)
      .map(i => {
        const v = i.item.aweme_info;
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
      keyword: q,
      count: videos.length,
      videos
    });
  } catch (e) {
    return res.status(500).json({
      success: false,
      error: e.message
    });
  }
}
