// api/yt-down.js
import axios from "axios";

class YTDownloadScraper {
    constructor() {
        this.endpoint = "https://downr.org/.netlify/functions/youtube-download";
        this.timeout = 25000;
    }

    async generateDownload({ url, downloadMode = "video", videoQuality = "360p" }) {
        try {
            const response = await axios.post(
                this.endpoint,
                { url, downloadMode, videoQuality },
                {
                    timeout: this.timeout,
                    headers: {
                        "Content-Type": "application/json",
                        "User-Agent": "Mozilla/5.0",
                        "X-Requested-With": "mark.via.gp",
                        "Origin": "https://downr.org",
                        "Referer": "https://downr.org/"
                    }
                }
            );

            return response.data;
        } catch (err) {
            throw new Error(
                err.response?.data?.message ||
                "Failed to generate download link"
            );
        }
    }
}

export default async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "*");
    res.setHeader("X-Powered-By", "Tanjiro-Engine");

    if (req.method === "OPTIONS") {
        return res.status(200).end();
    }

    const payload = {
        url: req.query.url || req.body?.url,
        downloadMode: req.query.downloadMode || req.body?.downloadMode,
        videoQuality: req.query.videoQuality || req.body?.videoQuality
    };

    if (!payload.url) {
        return res.status(200).end(
            JSON.stringify({
                status: "online",
                service: "yt-down",
                usage: "/api/yt-down?url=YOUTUBE_URL&videoQuality=720p"
            }, null, 4)
        );
    }

    try {
        const scraper = new YTDownloadScraper();
        const data = await scraper.generateDownload(payload);

        return res.status(200).end(
            JSON.stringify({
                success: true,
                data
            }, null, 4)
        );
    } catch (error) {
        return res.status(500).end(
            JSON.stringify({
                success: false,
                error: error.message
            }, null, 4)
        );
    }
}
