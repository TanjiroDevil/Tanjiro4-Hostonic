جربته وظهر لي :
{
  "status": "error",
  "message": "Request failed with status code 500"
}


تذكر هذه اخر كود عمل لدي ،اعتمده عندك في التعديلات القادمة:

import axios from "axios";

class GeminiAPI {
  constructor() {
    this.baseUrl =
      "https://us-central1-infinite-chain-295909.cloudfunctions.net/gemini-proxy-staging-v1";
    this.headers = {
      accept: "*/*",
      "content-type": "application/json",
      "user-agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
    };
  }

  async getData(imageUrl) {
    const response = await axios.get(imageUrl.trim(), { 
        responseType: "arraybuffer",
        timeout: 15000 
    });
    return {
      inline_data: {
        mime_type: response.headers["content-type"],
        data: Buffer.from(response.data, "binary").toString("base64"),
      },
    };
  }

  async chat({ prompt, imageUrl = null }) {
    const parts = [];
    if (imageUrl) {
      const urls = Array.isArray(imageUrl) ? imageUrl : [imageUrl];
      for (const url of urls) {
        const imagePart = await this.getData(url);
        parts.push(imagePart);
      }
    }
    parts.push({ text: prompt });
    const body = { contents: [{ parts }] };
    const response = await axios.post(this.baseUrl, body, { headers: this.headers });
    return response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
  }
}

export default async function handler(req, res) {
    // إعداد الهيدرز كما في الكود المرجعي
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') return res.status(200).end();

    // جلب البيانات من الـ Query أو الـ Body
    const prompt = req.query.prompt || (req.body && req.body.prompt);
    let imageUrl = req.query.imageUrl || (req.body && req.body.imageUrl);

    if (!prompt) {
        const welcomeData = {
            api: "Gemini AI Chat",
            status: "Online 🙂✨",
            usage: {
                get: `${req.headers.host}${req.url.split('?')[0]}?prompt=hello&imageUrl=LINK`,
                post: {
                    prompt: "string",
                    imageUrl: "string or array"
                }
            },
            dev: "Tanjiro ✨"
        };
        return res.status(200).send(JSON.stringify(welcomeData, null, 4));
    }

    try {
        // معالجة روابط الصور إذا كانت مرسلة كنص مفصول بفاصلة في الـ GET
        if (imageUrl && typeof imageUrl === "string" && imageUrl.includes(',')) {
            imageUrl = imageUrl.split(',');
        }

        const gemini = new GeminiAPI();
        const output = await gemini.chat({ prompt, imageUrl });

        if (!output) throw new Error("لم يتم الحصول على استجابة من Gemini");

        const responseData = {
            status: "success",
            message: "✅ تم الحصول على الرد بنجاح",
            response: output,
            dev: "Tanjiro ✨"
        };

        return res.status(200).send(JSON.stringify(responseData, null, 4));

    } catch (error) {
        const errorData = {
            status: "error",
            message: error.message || "حدث خطأ غير متوقع"
        };
        return res.status(error.response?.status || 400).send(JSON.stringify(errorData, null, 4));
    }
}
