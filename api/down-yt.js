import axios from "axios";
import qs from "qs";

class VidssaveAPI {
  constructor() {
    this.apiUrl = "https://api.vidssave.com/api/contentsite_api/media/parse";
    this.headers = {
      "Accept": "*/*",
      "Content-Type": "application/x-www-form-urlencoded",
      "Origin": "https://vidssave.com",
      "Referer": "https://vidssave.com/",
      "User-Agent": "Mozilla/5.0 (Linux; Android 12; V2029) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.192 Mobile Safari/537.36",
      "X-Requested-With": "mark.via.gp"
    };
  }

  async parse(videoUrl) {
    try {
      // البيانات المستخرجة من ملف request1.txt
      const payload = qs.stringify({
        'auth': '20250901majwlqo', // التوكن الخاص بالموقع
        'domain': 'api-ak.vidssave.com',
        'origin': 'source',
        'link': videoUrl.trim()
      });

      const response = await axios.post(this.apiUrl, payload, { headers: this.headers });
      
      if (response.data.code !== 0) {
        throw new Error(response.data.message || "فشل جلب بيانات الفيديو");
      }

      const mediaData = response.data.data;
      const results = {
        title: mediaData.title,
        thumbnail: mediaData.thumbnail,
        duration: mediaData.duration,
        video: [],
        audio: []
      };

      // تصنيف الجودات (فيديو وصوت)
      mediaData.media_list.forEach(item => {
        const format = {
          quality: item.quality,
          extension: item.format,
          size: item.size_formatted,
          url: item.url
        };

        if (item.type === "video") {
          results.video.push(format);
        } else if (item.type === "audio") {
          results.audio.push(format);
        }
      });

      return results;
    } catch (error) {
      throw new Error(`خطأ في محرك Vidssave: ${error.message}`);
    }
  }
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    const videoUrl = req.query.url || (req.body && req.body.url);

    if (!videoUrl) {
        return res.status(200).send(JSON.stringify({
            api: "YouTube Downloader (Vidssave)",
            status: "Online 🙂✨",
            usage: "?url=YOUTUBE_LINK",
            dev: "Tanjiro ✨"
        }, null, 4));
    }

    try {
        const downloader = new VidssaveAPI();
        const data = await downloader.parse(videoUrl);

        return res.status(200).send(JSON.stringify({
            status: "success",
            ...data,
            dev: "Tanjiro ✨"
        }, null, 4));

    } catch (error) {
        return res.status(400).send(JSON.stringify({
            status: "error",
            message: error.message
        }, null, 4));
    }
}
