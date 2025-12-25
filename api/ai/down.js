import { facebook, instagram, tiktok } from 'd-scrape';

export default async function handler(req, res) {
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
            supported: ["Facebook", "Instagram", "TikTok"],
            usage: `${req.headers.host}/api/ai/down?url=LINK`
        }, null, 4));
    }

    try {
        let result;
        const link = url.trim();

        // فحص نوع الرابط وتوجيهه للسكربت المناسب
        if (link.includes('facebook.com') || link.includes('fb.watch')) {
            result = await facebook.v1(link);
        } else if (link.includes('instagram.com')) {
            result = await instagram.v1(link);
        } else if (link.includes('tiktok.com')) {
            result = await tiktok.v1(link);
        } else {
            throw new Error("هذا الموقع غير مدعوم حالياً، نحن ندعم فيسبوك، إنستا، وتيك توك فقط 🙂");
        }

        if (!result || (Array.isArray(result) && result.length === 0)) {
            throw new Error("لم نتمكن من استخراج روابط، قد يكون الفيديو خاصاً أو محمي ⚠️");
        }

        return res.status(200).send(JSON.stringify({
            status: "success",
            dev: "Tanjiro ✨",
            data: result
        }, null, 4));

    } catch (error) {
        return res.status(400).send(JSON.stringify({
            status: "error",
            message: error.message
        }, null, 4));
    }
}
