export const config = {
    runtime: "nodejs"
};

import axios from "axios";

/* ===============================
   Scraper Logic
================================ */
class YTInfoScraper {
    constructor() {
        this.base = "https://downr.org";
        this.endpoint = this.base + "/.netlify/functions/video-info";
        this.timeout = 25000;

        this.pageHeaders = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7",
            "Accept-Encoding": "gzip, deflate"
        };

        this.apiHeaders = {
            "User-Agent": this.pageHeaders["User-Agent"],
            "Accept": "*/*",
            "Accept-Language": this.pageHeaders["Accept-Language"],
            "Accept-Encoding": "gzip, deflate",
            "Content-Type": "application/json",
            "X-Requested-With": "mark.via.gp",
            "Origin": this.base,
            "Referer": this.base + "/"
        };
    }

    async getSessionCookie() {
        const res = await axios.get(this.base, {
            timeout: this.timeout,
            headers: this.pageHeaders
        });

        const cookies = res.headers["set-cookie"];
        if (!cookies) throw new Error("Session cookie not received");

        return cookies.map(c => c.split(";")[0]).join("; ");
    }

    async fetchInfo(videoUrl) {
        const cookie = await this.getSessionCookie();

        const res = await axios.post(
            this.endpoint,
            { url: videoUrl },
            {
                timeout: this.timeout,
                headers: {
                    ...this.apiHeaders,
                    Cookie: cookie
                }
            }
        );

        return res.data;
    }
}

/* ===============================
   Handler
================================ */
export default async function handler(req, res) {
    try {
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "*");
        res.setHeader("X-Powered-By", "Tanjiro-Engine");
        res.setHeader("Content-Type", "application/json");

        if (req.method === "OPTIONS") {
            return res.status(200).end();
        }

        const url = req.query?.url || req.body?.url;

        if (!url) {
            return res.status(200).end(JSON.stringify({
                status: "online",
                service: "yt-info",
                runtime: "nodejs",
                usage: "/api/yt-info?url=YOUTUBE_URL"
            }, null, 4));
        }

        const scraper = new YTInfoScraper();
        const data = await scraper.fetchInfo(url);

        return res.status(200).end(JSON.stringify({
            success: true,
            data
        }, null, 4));

    } catch (err) {
        return res.status(500).end(JSON.stringify({
            success: false,
            error: err.message
        }, null, 4));
    }
}
