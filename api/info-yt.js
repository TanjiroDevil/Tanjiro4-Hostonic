import axios from "axios";

class YTInfoScraper {
    constructor() {
        this.base = "https://downr.org";
        this.endpoint = this.base + "/.netlify/functions/video-info";
        this.timeout = 20000;
    }

    async getSessionCookie() {
        const res = await axios.get(this.base, {
            timeout: this.timeout,
            headers: {
                "User-Agent": "Mozilla/5.0"
            }
        });

        const cookies = res.headers["set-cookie"];
        if (!cookies) throw new Error("Failed to obtain session cookie");

        return cookies.map(c => c.split(";")[0]).join("; ");
    }

    async fetchInfo(videoUrl) {
        const cookie = await this.getSessionCookie();

        const response = await axios.post(
            this.endpoint,
            { url: videoUrl },
            {
                timeout: this.timeout,
                headers: {
                    "Content-Type": "application/json",
                    "User-Agent": "Mozilla/5.0",
                    "X-Requested-With": "mark.via.gp",
                    "Origin": this.base,
                    "Referer": this.base + "/",
                    "Cookie": cookie
                }
            }
        );

        return response.data;
    }
}
