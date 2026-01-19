import axios from "axios";
import qs from "qs";

class NoTubeAudio {
    constructor() {
        this.baseUrl = "https://s57.notube.net/recover_weight.php";
        this.headers = {
            "User-Agent": "Mozilla/5.0 (Linux; Android 15) Chrome/142.0.0.0 Mobile Safari/537.36",
            "Referer": "https://notube.net/",
            "Content-Type": "application/x-www-form-urlencoded"
        };
    }

    async getMp3(videoUrl) {
        try {
            const data = { url: videoUrl, format: "mp3", lang: "en" };
            const response = await axios.post(this.baseUrl, qs.stringify(data), { headers: this.headers });
            
            // نستخدم نفس الحقل لأن NoTube يعيد رابط الصوت في نفس متغير اليوتيوب غالباً
            if (!response.data?.url_mp4_youtube) throw new Error("Audio extraction failed");

            return {
                status: "success",
                title: decodeURIComponent(response.data.titre_mp4.replace(/\+/g, ' ')),
                quality: "128kbps / MP3",
                download_url: response.data.url_mp4_youtube,
                dev: "Tanjiro ✨"
            };
        } catch (error) {
            throw new Error(error.message);
        }
    }
}

export default async function handler(req, res) {
    const videoUrl = req.query.url || req.body?.url;
    if (!videoUrl) return res.status(200).json({ message: "Please provide a URL to convert to MP3" });

    try {
        const engine = new NoTubeAudio();
        const result = await engine.getMp3(videoUrl);
        res.status(200).json(result);
    } catch (e) {
        res.status(400).json({ status: "error", message: e.message });
    }
}
