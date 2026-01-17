import fetch from "node-fetch";

class VidssaveAPI {
  constructor() {
    this.apiUrl = "https://api.vidssave.com/api/contentsite_api/media/parse";
    // استخدام نفس ترتيب الهيدرز الخاص بالـ cURL بدقة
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
      // بناء الجسم كـ String خام تماماً كما في --data في cURL
      // الرابط يوضع كما هو بدون encode إضافي يدوي
      const body = `auth=20250901majwlqo&domain=api-ak.vidssave.com&origin=source&link=${videoUrl}`;

      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: this.headers,
        body: body
      });

      const resText = await response.text();
      let resJson;
      
      try {
        resJson = JSON.parse(resText);
      } catch (e) {
        throw new Error("السيرفر أرجع رد غير صالح (ليس JSON)");
      }

      if (resJson && resJson.code === 0) {
        const media = resJson.data;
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
        throw new Error(resJson.message || "السيرفر رفض معالجة الرابط");
      }
    } catch (error) {
        throw new Error(error.message);
    }
  }
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    const url = req.query.url || (req.body && req.body.url);

    if (!url) {
        return res.status(200).json({
            api: "YouTube Downloader (cURL Match Mode)",
            status: "Online 🙂✨",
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
