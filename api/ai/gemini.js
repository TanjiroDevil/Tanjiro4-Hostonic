import axios from "axios";

class GeminiAPI {
  constructor() {
    this.baseUrl =
      "https://us-central1-infinite-chain-295909.cloudfunctions.net/gemini-proxy-staging-v1";
    this.headers = {
      "accept": "*/*",
      "content-type": "application/json",
      "user-agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
    };
  }

  async getData(imageUrl) {
    try {
        const response = await axios.get(imageUrl.trim(), { 
            responseType: "arraybuffer",
            timeout: 15000 
        });
        // استخراج نوع الملف بشكل صحيح
        const contentType = response.headers["content-type"] || "image/jpeg";
        return {
          inline_data: {
            mime_type: contentType,
            data: Buffer.from(response.data, "binary").toString("base64"),
          },
        };
    } catch (e) {
        throw new Error(`فشل جلب الصورة من الرابط: ${e.message}`);
    }
  }

  async chat({ prompt, imageUrl = null }) {
    const parts = [];
    
    // 1. إضافة الصور أولاً (الترتيب مهم لبعض الموديلات)
    if (imageUrl) {
      const urls = Array.isArray(imageUrl) ? imageUrl : [imageUrl];
      for (const url of urls) {
        if (url) {
            const imagePart = await this.getData(url);
            parts.push(imagePart);
        }
      }
    }

    // 2. إضافة النص
    parts.push({ text: prompt });

    // 3. هيكل الجسم مع إضافة اسم الموديل لضمان التوجيه الصحيح
    const body = { 
        contents: [{ parts }],
        model: "gemini-1.5-flash" // تغيير الموديل لـ 1.5 فلاش لأنه الأكثر استقراراً مع الصور في البروكسيات
    };

    const response = await axios.post(this.baseUrl, body, { headers: this.headers });
    return response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
  }
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') return res.status(200).end();

    const prompt = req.query.prompt || (req.body && req.body.prompt);
    let imageUrl = req.query.imageUrl || (req.body && req.body.imageUrl);

    if (!prompt) {
        return res.status(200).send(JSON.stringify({
            api: "Gemini AI Chat",
            status: "Online 🙂✨",
            usage: {
                get: `${req.headers.host}${req.url.split('?')[0]}?prompt=hello&imageUrl=LINK`,
                dev: "Tanjiro ✨"
            }
        }, null, 4));
    }

    try {
        if (imageUrl && typeof imageUrl === "string" && imageUrl.includes(',')) {
            imageUrl = imageUrl.split(',');
        }

        const gemini = new GeminiAPI();
        const output = await gemini.chat({ prompt, imageUrl });

        if (!output) throw new Error("لم يتم الحصول على استجابة من Gemini");

        return res.status(200).send(JSON.stringify({
            status: "success",
            message: "✅ تم الحصول على الرد بنجاح",
            response: output,
            dev: "Tanjiro ✨"
        }, null, 4));

    } catch (error) {
        // تحسين عرض الخطأ لمعرفة السبب الحقيقي (هل هو من الصورة أم من البروكسي)
        const errorData = {
            status: "error",
            message: error.response?.data?.error?.message || error.message || "حدث خطأ غير متوقع"
        };
        return res.status(error.response?.status || 400).send(JSON.stringify(errorData, null, 4));
    }
}
