import axios from "axios";

export default async function handler(req, res) {
    // إعداد الهيدرز الأساسية
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') return res.status(200).end();

    // جلب البيانات
    const prompt = req.query.prompt || (req.body && req.body.prompt);
    let imageUrl = req.query.imageUrl || (req.body && req.body.imageUrl);

    // رسالة الترحيب في حال عدم وجود نص
    if (!prompt) {
        return res.status(200).send(JSON.stringify({
            api: "Gemini AI Chat",
            status: "Online 🙂✨",
            usage: `?prompt=your_message&imageUrl=optional_link`,
            dev: "Tanjiro ✨"
        }, null, 4));
    }

    try {
        const parts = [];

        // معالجة الصور إن وجدت
        if (imageUrl) {
            const urls = Array.isArray(imageUrl) ? imageUrl : [imageUrl];
            for (const url of urls) {
                try {
                    const imgRes = await axios.get(url.trim(), { 
                        responseType: "arraybuffer",
                        timeout: 8000 
                    });
                    parts.push({
                        inline_data: {
                            mime_type: imgRes.headers["content-type"] || "image/jpeg",
                            data: Buffer.from(imgRes.data).toString("base64"),
                        },
                    });
                } catch (imgErr) {
                    console.error("Image Fetch Error:", imgErr.message);
                    // نتجاهل الصورة الفاشلة ونكمل النص فقط بدلاً من إسقاط السيرفر بالكامل
                }
            }
        }

        parts.push({ text: prompt });

        // إرسال الطلب لـ Gemini Proxy
        const geminiRes = await axios.post(
            "https://us-central1-infinite-chain-295909.cloudfunctions.net/gemini-proxy-staging-v1",
            { contents: [{ parts }] },
            { 
                headers: { "Content-Type": "application/json" },
                timeout: 30000 // مهلة 30 ثانية لـ Gemini
            }
        );

        const output = geminiRes.data?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!output) throw new Error("لم يرجع Gemini أي نص");

        return res.status(200).send(JSON.stringify({
            status: "success",
            response: output,
            dev: "Tanjiro ✨"
        }, null, 4));

    } catch (error) {
        console.error("Main Error:", error.message);
        return res.status(500).send(JSON.stringify({
            status: "error",
            message: "حدث خطأ أثناء المعالجة: " + error.message
        }, null, 4));
    }
}
