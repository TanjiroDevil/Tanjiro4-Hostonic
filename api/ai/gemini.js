import axios from "axios";

class GeminiAPI {
  constructor() {
    this.baseUrl = "https://us-central1-infinite-chain-295909.cloudfunctions.net/gemini-proxy-staging-v1";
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
          timeout: 10000 
      });
      return {
        inline_data: {
          mime_type: response.headers["content-type"] || "image/jpeg",
          data: Buffer.from(response.data, "binary").toString("base64"),
        },
      };
    } catch (e) {
      return null;
    }
  }

  async chat({ prompt, imageUrl = null }) {
    const parts = [];
    
    if (imageUrl) {
      const urls = Array.isArray(imageUrl) ? imageUrl : [imageUrl];
      for (const url of urls) {
        if (url) {
          const imagePart = await this.getData(url);
          if (imagePart) parts.push(imagePart);
        }
      }
    }

    parts.push({ text: prompt });

    const body = { contents: [{ parts }] };

    const response = await axios.post(this.baseUrl, body, { headers: this.headers });
    return response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
  }
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') return res.status(200).end();

    const prompt = req.query.prompt || (req.body && req.body.prompt);
    let imageUrl = req.query.imageUrl || (req.body && req.body.imageUrl);

    if (!prompt) {
        // تم تعديل هذا الجزء لإظهار معلومات الاستخدام بشكل مرتب
        return res.status(200).send(JSON.stringify({
            api: "Gemini AI Chat",
            status: "Online 🙂✨",
            dev: "Tanjiro ✨",
            usage: {
                endpoint: "https://tanjirodev.online/api/ai/gemini",
                methods: ["GET", "POST"],
                parameters: {
                    prompt: "Your question or message (required)",
                    imageUrl: "URL of the image to analyze (optional)"
                },
                examples: {
                    text_only: "https://tanjirodev.online/api/ai/gemini?prompt=hello",
                    with_image: "https://tanjirodev.online/api/ai/gemini?prompt=what is in this image?&imageUrl=https://example.com/image.jpg"
                }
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
            response: output,
            dev: "Tanjiro ✨"
        }, null, 4));

    } catch (error) {
        const isImageError = imageUrl ? " (قد يكون السبب عدم دعم الصور في البروكسي)" : "";
        return res.status(error.response?.status || 500).send(JSON.stringify({
            status: "error",
            message: error.message + isImageError
        }, null, 4));
    }
}
