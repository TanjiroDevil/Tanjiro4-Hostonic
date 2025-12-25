import axios from 'axios';

export default async function handler(req, res) {
    // إعدادات الهيدرز الخاصة بك ✨
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') return res.status(200).end();

    const videoUrl = req.query.url || (req.body && req.body.url);

    if (videoUrl) {
        try {
            // استخدام API خارجي مستقر (يعمل كخلفية لسكربتك)
            // هذا الـ API قوي جداً ويدعم فيسبوك، تيك توك، وإنستا
            const response = await axios.get(`https://api.vreden.my.id/api/download/facebook?url=${encodeURIComponent(videoUrl.trim())}`);
            
            const result = response.data;

            if (!result || result.status !== true) {
                throw new Error("عذراً، لم نتمكن من جلب الفيديو، قد يكون خاصاً أو الرابط خاطئ 🙂");
            }

            // تنسيق الرد بأسلوبك المنظم
            const responseData = {
                status: "success",
                dev: "Tanjiro ✨",
                title: result.result.title || "Facebook Video",
                thumbnail: result.result.thumbnail,
                urls: [
                    { quality: "HD/SD", link: result.result.url }
                ]
            };

            return res.status(200).send(JSON.stringify(responseData, null, 4));

        } catch (error) {
            return res.status(400).send(JSON.stringify({
                status: "error",
                message: error.message
            }, null, 4));
        }
    }

    return res.status(200).send(JSON.stringify({
        api: "Tanjiro Video Downloader",
        status: "Online 🙂✨",
        usage: `${req.headers.host}/api/download/downn?url=LINK`
    }, null, 4));
}
