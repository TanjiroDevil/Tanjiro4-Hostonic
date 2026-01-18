import axios from "axios";

/* ===============================
   Scraper Logic (Class)
================================ */
class YTInfoScraper {
    constructor() {
        this.base = "https://downr.org";
        this.endpoint = this.base + "/.netlify/functions/video-info";
        this.timeout = 25000;

        this.headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36",
            "Accept": "*/*",
            "Accept-Language": "de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7",
            "Accept-Encoding": "gzip, deflate",
            "sec-ch-ua": `"Chromium";v="116", "Not A(Brand";v="24"`,
            "sec-ch-ua-platform": `"Windows"`,
            "sec-ch-ua-mobile": "?0",
            "Sec-Fetch-Site": "same-origin",
            "Sec-Fetch-Mode": "cors",
            "Sec-Fetch-Dest": "empty",
            "X-Requested-With": "mark.via.gp",
            "Origin": this.base,
            "Referer": this.base + "/",
            "Content-Type": "application/json",
            "Connection": "keep-alive"
        };
    }

    async getSessionCookie() {
        const res = await axios.get(this.base, {
            timeout: this.timeout,
            headers: this.headers,
            decompress: true
        });

        const cookies = res.headers["set-cookie"];
        if (!cookies) throw new Error("Session cookie not received");

        return cookies.map(c => c.split(";")[0]).join("; ");
    }

    async fetchInfo(videoUrl, retry = false) {
        const cookie = await this.getSessionCookie();

        const res = await axios.post(
            this.endpoint,
            { url: videoUrl },
            {
                timeout: this.timeout,
                headers: {
                    ...this.headers,
                    Cookie: cookie
                },
                decompress: true,
                maxContentLength: Infinity,
                maxBodyLength: Infinity
            }
        );

        if (res.data?.status === "user_retry_required" && !retry) {
            return this.fetchInfo(videoUrl, true);
        }

        return res.data;
    }
}

/* ===============================
   Vercel Handler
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

        let body = {};
        if (req.method === "POST") {
            body = (typeof req.body === "object" && req.body !== null)
                ? req.body
                : {};
        }

        const url = req.query?.url || body.url || null;

        if (!url) {
            return res.status(200).end(JSON.stringify({
                status: "online",
                service: "yt-info",
                engine: "Tanjiro-Engine",
                usage: {
                    query: "/api/yt-info?url=YOUTUBE_URL",
                    body: { url: "YOUTUBE_URL" }
                }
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
            error: err.message || "Internal Error"
        }, null, 4));
    }
}
