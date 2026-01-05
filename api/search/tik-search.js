import axios from 'axios';

// 1. Logic Class
class TikTokSearcher {
    constructor() {
        this.apiUrl = "https://tikwm.com/api/feed/search";
        this.headers = {
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "Cookie": "current_language=en",
            "User-Agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Mobile Safari/537.36",
        };
    }

    async search(query) {
        try {
            const params = new URLSearchParams({
                keywords: query,
                count: 10,
                cursor: 0,
                HD: 1,
            });

            const response = await axios.post(this.apiUrl, params, {
                headers: this.headers,
                timeout: 15000
            });

            const result = response.data;
            const videos = result.data?.videos || [];

            if (videos.length === 0) {
                throw new Error("لم يتم العثور على فيديوهات لهذا البحث.");
            }

            // معالجة البيانات وتصفيتها
            return videos.map((v) => ({
                title: v.title,
                thumbnail: v.cover,
                author: {
                    username: v.author.unique_id,
                    nickname: v.author.nickname,
                    avatar: v.author.avatar
                },
                links: {
                    video: `https://www.tiktok.com/@${v.author.unique_id}/video/${v.video_id}`,
                    no_watermark: v.play,
                    watermark: v.wmplay,
                    music: v.music
                },
                stats: {
                    views: v.play_count,
                    likes: v.digg_count,
                    comments: v.comment_count || 0,
                    shares: v.share_count || 0,
                    downloads: v.download_count || 0
                },
                created_at: new Date(v.create_time * 1000).toLocaleString('ar-EG')
            }));
        } catch (error) {
            throw new Error(`TikTok Error: ${error.message}`);
        }
    }
}

// 2. API Handler
export default async function handler(req, res) {
    // إعداد الترويسات
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    const searcher = new TikTokSearcher();
    
    // قبول q أو query
    const inputs = { ...req.query, ...req.body };
    const query = inputs.q || inputs.query;

    // واجهة المعلومات
    if (!query) {
        return res.status(200).send(JSON.stringify({
            status: "active",
            creator: "TanjiroDev ✨🖤",
            engine: "TikTok-Search (Tanjiro-Engine)",
            usage: {
                endpoint: "/api/search/tiktok",
                parameters: ["q", "query"],
                example: "/api/search/tiktok?q=funny cats"
            }
        }, null, 4));
    }

    try {
        const results = await searcher.search(query);
        
        return res.status(200).send(JSON.stringify({
            status: true,
            creator: "TanjiroDev ✨🖤",
            results: results
        }, null, 4));

    } catch (error) {
        return res.status(500).send(JSON.stringify({
            status: false,
            creator: "TanjiroDev ✨🖤",
            error: "SEARCH_ERROR",
            message: error.message
        }, null, 4));
    }
}
