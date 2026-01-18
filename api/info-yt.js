// api/video-info.js (أو اسم الملف في Vercel)
const axios = require('axios'); // تأكد من أن axios مثبت في package.json

class YTInfoScraper {
    constructor() {
        this.base = "https://downr.org";
        this.endpoint = this.base + "/.netlify/functions/video-info";
        this.timeout = 10000; // تقليل المهلة لتناسب حد Vercel (10 ثوانٍ)

        // 🌐 Headers محدثة لمحاكاة Chrome 120
        this.pageHeaders = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
            "Accept-Language": "en-US,en;q=0.9",
            "Accept-Encoding": "gzip, deflate, br",
            "Connection": "keep-alive",
            "Upgrade-Insecure-Requests": "1",
            "Sec-Fetch-Dest": "document",
            "Sec-Fetch-Mode": "navigate",
            "Sec-Fetch-Site": "none",
            "Sec-Fetch-User": "?1",
            "Cache-Control": "max-age=0"
        };

        // 🔁 Headers محدثة للـ XHR
        this.apiHeaders = {
            "User-Agent": this.pageHeaders["User-Agent"],
            "Accept": "application/json, text/plain, */*",
            "Accept-Language": this.pageHeaders["Accept-Language"],
            "Accept-Encoding": "gzip, deflate, br",
            "Content-Type": "application/json",
            "sec-ch-ua": `"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"`,
            "sec-ch-ua-mobile": "?0",
            "sec-ch-ua-platform": `"Windows"`,
            "Sec-Fetch-Site": "same-origin",
            "Sec-Fetch-Mode": "cors",
            "Sec-Fetch-Dest": "empty",
            "X-Requested-With": "XMLHttpRequest",
            "Origin": this.base,
            "Referer": this.base + "/"
        };
    }

    async getSessionCookie(retryCount = 0) {
        try {
            console.log("جاري الحصول على الكوكي..."); // Logging للتتبع
            await new Promise(r => setTimeout(r, 500)); // تأخير قصير

            const res = await axios.get(this.base, {
                timeout: this.timeout,
                headers: this.pageHeaders,
                decompress: true,
                maxContentLength: Infinity
            });

            const cookies = res.headers["set-cookie"];
            if (!cookies || cookies.length === 0) {
                throw new Error("Session cookie not received");
            }

            console.log("تم الحصول على الكوكي بنجاح");
            return cookies.map(c => c.split(";")[0]).join("; ");
        } catch (error) {
            console.error("خطأ في getSessionCookie:", error.message);
            if (retryCount < 2) { // إعادة محاولة حتى 2 مرات
                console.log("إعادة محاولة...");
                await new Promise(r => setTimeout(r, 1000));
                return this.getSessionCookie(retryCount + 1);
            }
            throw error;
        }
    }

    async fetchInfo(videoUrl, retry = false) {
        try {
            console.log("جاري استخراج معلومات الفيديو لـ:", videoUrl);
            const cookie = await this.getSessionCookie();

            const res = await axios.post(
                this.endpoint,
                { url: videoUrl },
                {
                    timeout: this.timeout,
                    headers: {
                        ...this.apiHeaders,
                        Cookie: cookie
                    },
                    decompress: true,
                    maxContentLength: Infinity,
                    maxBodyLength: Infinity
                }
            );

            if (res.data?.status === "user_retry_required" && !retry) {
                console.log("إعادة محاولة مطلوبة...");
                await new Promise(r => setTimeout(r, 300));
                return this.fetchInfo(videoUrl, true);
            }

            console.log("تم استخراج المعلومات بنجاح");
            return res.data;
        } catch (error) {
            console.error("خطأ في fetchInfo:", error.message);
            throw error;
        }
    }
}

// دالة Vercel الرئيسية (export default)
export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { url } = req.body;
    if (!url) {
        return res.status(400).json({ error: 'Video URL is required' });
    }

    try {
        const scraper = new YTInfoScraper();
        const data = await scraper.fetchInfo(url);
        res.status(200).json(data);
    } catch (error) {
        console.error("خطأ في الدالة:", error.message);
        res.status(500).json({ success: false, error: error.message });
    }
}
