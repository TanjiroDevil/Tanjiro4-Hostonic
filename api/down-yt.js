import axios from "axios";
import qs from "qs";

class VidssaveAPI {
  constructor() {
    this.apiUrl = "https://api.vidssave.com/api/contentsite_api/media/parse";
    this.headers = {
      "Host": "api.vidssave.com",
      "Connection": "keep-alive",
      "Accept": "*/*",
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.192 Mobile Safari/537.36",
      "X-Requested-With": "mark.via.gp",
      "Origin": "https://vidssave.com",
      "Referer": "https://vidssave.com/",
      "Accept-Language": "de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7"
    };
  }

  async parse(videoUrl) {
    try {
      // بناء البيانات تماماً كما ظهرت في السكراب الخاص بك
      const body = {
        auth: '20250901majwlqo', // التوكن من ملفك
        domain: 'api-ak.vidssave.com',
        origin: 'source',
        link: videoUrl.trim()
      };

      const response = await axios({
        method: 'POST',
        url: this.apiUrl,
        data: qs.stringify(body),
        headers: this.headers,
        timeout: 20000
      });

      // التحقق من الاستجابة بناءً على هيكلة الموقع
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
        throw new Error(response.data?.message || "السيرفر رفض الطلب");
      }
    } catch (error) {
        // طباعة الخطأ لمعرفة السبب الحقيقي في حال الفشل
        console.error("Vidssave Error:", error.response?.data || error.message);
        throw new Error(error.response?.data?.message || "فشل المحرك في استخراج الروابط");
    }
  }
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') return res.status(200).end();

    const url = req.query.url || (req.body && req.body.url);

    if (!url) {
        return res.status(200).json({
            status: "Online",
            message: "YouTube Downloader API",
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
