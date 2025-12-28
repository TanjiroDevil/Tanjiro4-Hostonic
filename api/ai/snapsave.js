import axios from "axios";

class SnapsaveAPI {
  constructor() {
    this.baseUrl = "https://d.rapidcdn.app/v2";
    this.headers = {
      "Accept-Encoding": "identity",
      "Referer": "https://snapsave.app/",
      "User-Agent": "Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.34 Mobile Safari/537.36",
      "Host": "d.rapidcdn.app",
      "Connection": "Keep-Alive"
    };
  }

  async download(videoUrl) {
    try {
      // إرسال الطلب بنفس الطريقة التي ظهرت في السكراب
      // ملاحظة: Snapsave غالباً يتطلب معاملات معينة (Params) يتم إرسالها للـ /v2
      // سنقوم هنا بإرسال الرابط المطلوب
      const response = await axios.get(this.baseUrl, {
        params: { url: videoUrl }, // هذا افتراض منطقي بناءً على عمل Snapsave
        headers: this.headers,
        responseType: 'json' 
      });

      return response.data;
    } catch (error) {
      throw new Error(`فشل جلب البيانات من Snapsave: ${error.message}`);
    }
  }
}

export default async function handler(req, res) {
    // إعداد الهيدرز الخاصة بـ Tanjiro Engine
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') return res.status(200).end();

    const videoUrl = req.query.url || (req.body && req.body.url);

    if (!videoUrl) {
        const welcomeData = {
            api: "Snapsave Video Downloader",
            status: "Online 🙂✨",
            usage: {
                get: `${req.headers.host}${req.url.split('?')[0]}?url=VIDEO_LINK`,
            },
            dev: "Tanjiro ✨"
        };
        return res.status(200).send(JSON.stringify(welcomeData, null, 4));
    }

    try {
        const snapsave = new SnapsaveAPI();
        const result = await snapsave.download(videoUrl);

        const responseData = {
            status: "success",
            message: "✅ تم استخراج روابط التحميل بنجاح",
            data: result,
            dev: "Tanjiro ✨"
        };

        return res.status(200).send(JSON.stringify(responseData, null, 4));

    } catch (error) {
        const errorData = {
            status: "error",
            message: error.message || "حدث خطأ غير متوقع"
        };
        return res.status(400).send(JSON.stringify(errorData, null, 4));
    }
}
