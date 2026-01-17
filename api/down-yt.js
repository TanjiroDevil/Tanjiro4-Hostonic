export default async function handler(req, res) {
    // إعداد الهيدرز لضمان عدم حدوث مشاكل في الـ CORS أو التنسيق
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    // التعامل مع طلبات Preflight
    if (req.method === 'OPTIONS') return res.status(200).end();

    const url = req.query.url || (req.body && req.body.url);

    if (!url) {
        return res.status(200).json({
            api: "YouTube Downloader (Vercel Optimized)",
            status: "Online 🙂✨",
            usage: "?url=LINK",
            dev: "Tanjiro ✨"
        });
    }

    try {
        const apiUrl = "https://api.vidssave.com/api/contentsite_api/media/parse";
        
        // بناء الـ Body بصيغة raw string مطابقة للـ cURL تماماً
        const body = `auth=20250901majwlqo&domain=api-ak.vidssave.com&origin=source&link=${encodeURIComponent(url)}`;

        // استخدام fetch المدمجة في Node.js (لا يحتاج import)
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Host': 'api.vidssave.com',
                'Connection': 'keep-alive',
                'sec-ch-ua-platform': '"Android"',
                'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.192 Mobile Safari/537.36',
                'sec-ch-ua': '"Android WebView";v="143", "Chromium";v="143", "Not A(Brand";v="24"',
                'Content-Type': 'application/x-www-form-urlencoded',
                'sec-ch-ua-mobile': '?1',
                'Accept': '*/*',
                'Origin': 'https://vidssave.com',
                'X-Requested-With': 'mark.via.gp',
                'Sec-Fetch-Site': 'same-site',
                'Sec-Fetch-Mode': 'cors',
                'Sec-Fetch-Dest': 'empty',
                'Referer': 'https://vidssave.com/',
                'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7'
            },
            body: body
        });

        const resJson = await response.json();

        if (resJson && resJson.code === 0) {
            const media = resJson.data;
            
            // تنظيم البيانات في التنسيق الذي تريده
            const formattedData = {
                status: "success",
                title: media.title,
                thumbnail: media.thumbnail,
                duration: media.duration,
                video: media.media_list.filter(m => m.type === "video").map(v => ({
                    quality: v.quality,
                    size: v.size_formatted,
                    url: v.url,
                    ext: v.format
                })),
                audio: media.media_list.filter(m => m.type === "audio").map(a => ({
                    quality: a.quality,
                    size: a.size_formatted,
                    url: a.url,
                    ext: a.format
                })),
                dev: "Tanjiro ✨"
            };

            return res.status(200).send(JSON.stringify(formattedData, null, 4));
        } else {
            return res.status(400).json({
                status: "error",
                message: resJson.message || "السيرفر لم يرجع نتائج"
            });
        }

    } catch (error) {
        return res.status(500).json({
            status: "error",
            message: "Internal Server Error: " + error.message
        });
    }
}
