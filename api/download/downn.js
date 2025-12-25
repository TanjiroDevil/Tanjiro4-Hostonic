import nDown from 'ndown';

export default async function handler(req, res) {
    // إعدادات الهيدرز الخاصة بـ Tanjiro ✨
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') return res.status(200).end();

    const url = req.query.url || (req.body && req.body.url);

    if (!url) {
        return res.status(200).send(JSON.stringify({
            api: "Tanjiro Multi-Downloader",
            status: "Online 🙂✨",
            supported: ["Facebook", "Instagram", "TikTok", "Twitter"],
            usage: `${req.headers.host}/api/download/down?url=LINK`
        }, null, 4));
    }

    try {
        // المكتبة ستحاول استخراج الرابط مهما كان نوعه
        const result = await nDown(url.trim());

        if (!result || !result.status) {
            throw new Error("لم نتمكن من استخراج روابط لهذا الرابط، تأكد من خصوصية الفيديو 🙂");
        }

        const responseData = {
            status: "success",
            dev: "Tanjiro ✨",
            data: result.data // يحتوي على روابط التحميل والجودة
        };

        return res.status(200).send(JSON.stringify(responseData, null, 4));

    } catch (error) {
        return res.status(500).send(JSON.stringify({
            status: "error",
            dev: "Tanjiro ✨",
            message: error.message
        }, null, 4));
    }
}
