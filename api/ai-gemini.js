import axios from "axios";

class GeminiAPI {
  constructor() {
    // الرابط الأساسي للـ API (البروكسي الخاص بك)
    this.chatUrl = "https://us-central1-infinite-chain-295909.cloudfunctions.net/gemini-proxy-staging-v1";
    // رابط جلب قائمة المحادثات (Direct Google RPC)
    this.listUrl = "https://gemini.google.com/_/BardChatUi/data/batchexecute?rpcids=MaZiqc&source-path=%2Fapp";
    
    this.headers = {
      "accept": "*/*",
      "content-type": "application/json",
      "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36",
      "cookie": "أدخل_هنا_الكوكيز_الكاملة_الخاصة_بك", // ضع الكوكيز هنا
      "x-same-domain": "1"
    };
  }

  async getData(imageUrl) {
    try {
      const response = await axios.get(imageUrl.trim(), { 
          responseType: "arraybuffer",
          timeout: 25000 
      });
      return {
        inline_data: {
          mime_type: response.headers["content-type"] || "image/jpeg",
          data: Buffer.from(response.data, "binary").toString("base64"),
        },
      };
    } catch (e) { return null; }
  }

  // دالة جلب قائمة المحادثات (New Logic)
  async getConversations() {
    const atToken = "AJrheLWojVMEjovDxleJNawpH8IW:1775582776493"; // التوكن المستخرج من الـ Request الخاص بك
    const fReq = '[[["MaZiqc","[13,null,[0,null,1]]",null,"generic"]]]';
    const postData = `f.req=${encodeURIComponent(fReq)}&at=${encodeURIComponent(atToken)}`;

    try {
      const response = await axios.post(this.listUrl, postData, {
        headers: {
          ...this.headers,
          "content-type": "application/x-www-form-urlencoded;charset=UTF-8"
        },
        timeout: 30000
      });

      // تنظيف الرد (Removing Google's anti-hijack prefix)
      const cleanData = response.data.replace(/^\)\]\}'\s+\d+\s+/, '');
      const parsedBatch = JSON.parse(cleanData);
      
      // الدخول لعمق المصفوفات [0][2] هو المكان الذي يوضع فيه الـ JSON كـ String
      const innerData = JSON.parse(parsedBatch[0][2]);
      const chatItems = innerData[1]; 

      if (!chatItems) return [];

      return chatItems.map(chat => ({
        id: chat[0],
        title: chat[1],
        timestamp: chat[5] ? chat[5][0] : null,
        timeHuman: chat[5] ? new Date(chat[5][0] * 1000).toLocaleString('ar-YE') : "غير معروف"
      }));

    } catch (error) {
      throw new Error("فشل السكربت في جلب القائمة: " + error.message);
    }
  }

  async chat({ prompt, imageUrl = null }) {
    const parts = [];
    if (imageUrl) {
      const urls = Array.isArray(imageUrl) ? imageUrl : [imageUrl];
      for (const url of urls) {
        const imagePart = await this.getData(url);
        if (imagePart) parts.push(imagePart);
      }
    }
    parts.push({ text: prompt });
    const body = { contents: [{ parts }] };

    try {
      const response = await axios.post(this.chatUrl, body, { 
        headers: this.headers,
        timeout: 30000 
      });
      return response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
    } catch (error) {
      throw new Error(error.message);
    }
  }
}

export default async function handler(req, res) {
    let body = {};
    try {
        if (req.body) {
            body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
        }
    } catch (e) { body = {}; }

    // استخراج الباراميترز (يدعم GET و POST)
    const prompt = req.query.prompt || body.prompt;
    const imageUrl = req.query.imageUrl || body.imageUrl;
    const action = req.query.action || body.action;

    const commonHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Content-Type': 'application/json; charset=utf-8',
        'X-Powered-By': 'Tanjiro-Engine'
    };

    const sendResponse = (statusCode, payload) => {
        const bodyString = JSON.stringify(payload, null, 4);
        if (res && typeof res.status === 'function') {
            Object.entries(commonHeaders).forEach(([k, v]) => res.setHeader(k, v));
            return res.status(statusCode).send(bodyString);
        }
        return new Response(bodyString, { status: statusCode, headers: commonHeaders });
    };

    if (req.method === 'OPTIONS') return sendResponse(200, { message: "ok" });

    const gemini = new GeminiAPI();

    try {
        // حالة طلب قائمة المحادثات
        if (action === "list") {
            const conversations = await gemini.getConversations();
            return sendResponse(200, {
                status: "success",
                dev: "Tanjiro ✨",
                total: conversations.length,
                data: conversations
            });
        }

        // حالة الدردشة العادية
        if (prompt) {
            if (imageUrl && typeof imageUrl === "string" && imageUrl.includes(',')) {
                body.imageUrl = imageUrl.split(',');
            }
            const output = await gemini.chat({ prompt, imageUrl: body.imageUrl || imageUrl });
            return sendResponse(200, {
                status: "success",
                response: output,
                dev: "Tanjiro ✨"
            });
        }

        // الصفحة الافتراضية
        return sendResponse(200, {
            api: "Gemini Integrated API",
            status: "Online 🙂✨",
            endpoints: {
                list: "?action=list",
                chat: "?prompt=hello"
            }
        });

    } catch (error) {
        return sendResponse(500, {
            status: "error",
            message: error.message
        });
    }
}
