import axios from "axios";
import qs from "qs"; // ستحتاج لتثبيت مكتبة qs عبر npm install qs

class SnapsaveAPI {
  constructor() {
    this.baseUrl = "https://snapsave.app/action.php?lang=ar";
    this.headers = {
      "accept": "*/*",
      "content-type": "application/x-www-form-urlencoded",
      "referer": "https://snapsave.app/",
      "user-agent": "Mozilla/5.0 (Linux; Android 12; V2029) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.34 Mobile Safari/537.36",
      "origin": "https://snapsave.app"
    };
  }

  async download(videoUrl) {
    try {
      // Snapsave يحتاج لإرسال الرابط داخل فورم (Form Data)
      const data = qs.stringify({
        'url': videoUrl.trim()
      });

      const response = await axios.post(this.baseUrl, data, {
        headers: this.headers,
        timeout: 15000
      });

      // الموقع يرجع كود JavaScript يحتوي على البيانات، نحتاج لتنظيفه (اختياري حسب استجابة السيرفر)
      if (!response.data) throw new Error("السيرفر لم يرسل بيانات");
      
      return response.data;
    } catch (error) {
      throw new Error(`فشل جلب البيانات: ${error.response?.status || error.message}`);
    }
  }
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') return res.status(200).end();

    const videoUrl = req.query.url || (req.body && req.body.url);

    if (!videoUrl) {
        return res.status(200).send(JSON.stringify({
            api: "Snapsave Downloader",
            status: "Online 🙂✨",
            usage: `?url=LINK`,
            dev: "Tanjiro ✨"
        }, null, 4));
    }

    try {
        const snapsave = new SnapsaveAPI();
        const result = await snapsave.download(videoUrl);

        return res.status(200).send(JSON.stringify({
            status: "success",
            message: "✅ تم استخراج البيانات",
            data: result,
            dev: "Tanjiro ✨"
        }, null, 4));

    } catch (error) {
        return res.status(400).send(JSON.stringify({
            status: "error",
            message: error.message
        }, null, 4));
    }
}
