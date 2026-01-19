import axios from "axios";
import qs from "qs";

class NoTubeVideo {
    constructor() {
        // تم تغيير السيرفر ليكون أكثر استقراراً أو تحديثه عند الضرورة
        this.baseUrl = "https://notube.net/api-v2/convert"; 
        this.headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept": "*/*",
            "Content-Type": "application/x-www-form-urlencoded",
            "Origin": "https://notube.net",
            "Referer": "https://notube.net/en/youtube-app-v6",
            "X-Requested-With": "XMLHttpRequest"
        };
    }

    async getMp4(videoUrl) {
        try {
            const data = {
                url: videoUrl,
                format: "mp4",
                lang: "en"
            };

            const response = await axios.post(this.baseUrl, qs.stringify(data), { headers: this.headers });
            
            // تحقق مما إذا كانت الاستجابة تحتوي على رابط التحميل أو خطأ
            if (response.data && response.data.status === "success") {
                return {
                    status: "success",
                    title: response.data.title || "Video File",
                    quality: "HD / MP4",
                    download_url: response.data.url, // NoTube أحياناً يغير اسم الحقل إلى url فقط
                    dev: "Tanjiro ✨"
                };
            } else {
                // إذا لم ينجح، نحاول البحث في الحقول القديمة التي كنت تستخدمها
                const finalUrl = response.data.url_mp4_youtube || response.data.url;
                if (!finalUrl) throw new Error("الموقع لم يقم بإنشاء رابط تحميل، جرب رابط فيديو آخر.");
                
                return {
                    status: "success",
                    title: response.data.titre_mp4 ? decodeURIComponent(response.data.titre_mp4.replace(/\+/g, ' ')) : "Video",
                    download_url: finalUrl,
                    dev: "Tanjiro ✨"
                };
            }
        } catch (error) {
            throw new Error(`فشل استخراج الفيديو: ${error.response?.data?.message || error.message}`);
        }
    }
}

export default async function handler(req, res) {
    const videoUrl = req.query.url || req.body?.url;
    if (!videoUrl) return res.status(200).json({ status: "info", message: "أرسل رابط فيديو يوتيوب عبر ?url=" });

    try {
        const engine = new NoTubeVideo();
        const result = await engine.getMp4(videoUrl);
        res.status(200).json(result);
    } catch (e) {
        res.status(400).json({ status: "error", message: e.message });
    }
}
