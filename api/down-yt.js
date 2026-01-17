import axios from "axios";
import qs from "qs";

class VidssaveAPI {
  constructor() {
    this.apiUrl = "https://api.vidssave.com/api/contentsite_api/media/parse";
    // الهيدرز مأخوذة حرفياً من الـ cURL الذي أرسلته
    this.headers = {
      'Host': 'api.vidssave.com',
      'Connection': 'keep-alive',
      'sec-ch-ua-platform': '"Android"',
      'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.192 Mobile Safari/537.36',
      'sec-ch-ua': '"Android WebView";v="143", "Chromium";v="143", "Not A(Brand";v="24"',
      'Content-Type': 'application/x-www-form-urlencoded',
      'sec-ch-ua-mobile': '?1',
      'Accept': '*/*',
      'Origin': 'https://vidssave.com',
      'X-Requested-With': 'mark.via.gp',
      'Sec-Fetch-Site': 'same-site',
      'Sec-Fetch-Mode': 'cors',
      'Sec-Fetch-Dest': 'empty',
      'Referer': 'https://vidssave.com/',
      'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7'
    };
  }

  async parse(videoUrl) {
    try {
      // بناء الجسم (Body) بنفس ترتيب الـ cURL
      const body = {
        auth: '20250901majwlqo',
        domain: 'api-ak.vidssave.com',
        origin: 'source',
        link: videoUrl // Axios مع qs سيتكفل بعمل Encoding للرابط تلقائياً
      };

      const response = await axios({
        method: 'POST',
        url: this.apiUrl,
        headers: this.headers,
        data: qs.stringify(body), // تحويل البيانات إلى x-www-form-urlencoded
        timeout: 20000
      });

      // التحقق من كود النجاح في JSON الرد
      if (response.data && response.data.code === 0) {
        const media = response.data.data;
        
        return {
            title: media.title,
            thumbnail: media.thumbnail,
            duration: media.duration,
            video: media.media_list.filter(m => m.type === "video").map(v => ({
                quality: v.quality,
                size: v.size_formatted,
                url: v.url,
                ext: v.format
            })),
            audio: media.media_list.filter(m => m.type === "audio").map(a => ({
                quality: a.quality,
                size: a.size_formatted,
                url: a.url,
                ext: a.format
            }))
        };
      } else {
        throw new Error(response.data?.message || "فشل السيرفر في معالجة الرابط");
      }
    } catch (error) {
        // إذا كان الخطأ قادم من السيرفر (مثل 403 أو 400)
        const errorMsg = error.response?.data?.message || error.message;
        throw new Error(errorMsg);
    }
  }
}

export default async function handler(req, res) {
    // إعدادات الهيدرز لـ Tanjiro Engine
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') return res.status(200).end();

    const url = req.query.url || (req.body && req.body.url);

    if (!url) {
        return res.status(200).json({
            api: "YouTube Downloader v2",
            status: "Online 🙂✨",
            usage: "?url=LINK",
            dev: "Tanjiro ✨"
        });
    }

    try {
        const vidssave = new VidssaveAPI();
        const data = await vidssave.parse(url);

        return res.status(200).json({
            status: "success",
            ...data,
            dev: "Tanjiro ✨"
        });
    } catch (error) {
        return res.status(400).json({
            status: "error",
            message: error.message
        });
    }
}
