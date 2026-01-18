// api/yt-info.js
import axios from "axios";

class YTInfoScraper {
    constructor() {
        this.endpoint = "https://downr.org/.netlify/functions/video-info";
        this.timeout = 20000;
    }

    async fetchInfo(videoUrl) {
        try {
            const response = await axios.post(
                this.endpoint,
                { url: videoUrl },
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
                "Failed to fetch video info"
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

    const url = req.query.url || req.body?.url;

    if (!url) {
        return res.status(200).end(
            JSON.stringify({
                status: "online",
                service: "yt-info",
                usage: "/api/yt-info?url=YOUTUBE_URL"
            }, null, 4)
        );
    }

    try {
        const scraper = new YTInfoScraper();
        const data = await scraper.fetchInfo(url);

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
