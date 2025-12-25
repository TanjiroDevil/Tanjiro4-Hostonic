import { facebook } from 'd-scrape';

export default async function handler(req, res) {
    // إعدادات الهيدرز الخاصة بك ✨
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') return res.status(200).end();

    // جلب الرابط من الـ Query أو الـ Body
    let videoUrl = req.query.url || (req.body && req.body.url);

    if (videoUrl) {
        try {
            // تنفيذ عملية السكربت عبر مكتبة d-scrape
            const data = await facebook.v1(videoUrl.trim());

            if (!data || data.length === 0) {
                throw new Error("لم يتم العثور على روابط تحميل لهذا الفيديو 🙂");
            }

            // الرد المنظم بأسلوبك الخاص
            const responseData = {
                status: "success",
                dev: "Tanjiro ✨",
                title: "Facebook Downloader",
                results: data.map(item => ({
                    quality: item.resolution, // مثل HD أو SD
                    download_url: item.url
                }))
            };

            return res.status(200).send(JSON.stringify(responseData, null, 4));

        } catch (error) {
            const errorData = {
                status: "error",
                message: error.message || "حدث خطأ أثناء محاولة استخراج الفيديو ⚠️"
            };
            return res.status(400).send(JSON.stringify(errorData, null, 4));
        }
    }

    // رسالة الترحيب عند فتح الرابط بدون بارامترات
    const welcomeData = {
        api: "Tanjiro Facebook Downloader",
        status: "Online 🙂✨",
        usage: `${req.headers.host}/api/download/facebook?url=FB_VIDEO_LINK`
    };

    return res.status(200).send(JSON.stringify(welcomeData, null, 4));
        }
