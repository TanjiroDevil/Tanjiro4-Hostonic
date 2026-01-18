class YTInfoScraper {
    constructor() {
        this.base = "https://downr.org";
        this.endpoint = this.base + "/.netlify/functions/video-info";
        this.timeout = 25000;

        // 🌐 Headers محدثة لمحاكاة Chrome 120 (لجعل الطلب يبدو أكثر طبيعية)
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
            "X-Requested-With": "XMLHttpRequest",  // تغيير ليكون أكثر شيوعًا
            "Origin": this.base,
            "Referer": this.base + "/"
        };
    }

    async getSessionCookie() {
        // إضافة تأخير قصير لمحاكاة زيارة بشرية وتجنب الحظر
        await new Promise(r => setTimeout(r, 1000));

        try {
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

            return cookies.map(c => c.split(";")[0]).join("; ");
        } catch (error) {
            console.error("فشل في الحصول على الكوكي، جرب مرة أخرى:", error.message);
            throw error;  // يمكنك إضافة إعادة محاولة هنا إذا أردت
        }
    }

    async fetchInfo(videoUrl, retry = false) {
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
            await new Promise(r => setTimeout(r, 300));
            return this.fetchInfo(videoUrl, true);
        }

        return res.data;
    }
}

// مثال على الاستخدام (يمكنك نسخه إلى ملف منفصل)
const scraper = new YTInfoScraper();
scraper.fetchInfo('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
    .then(data => console.log(data))
    .catch(err => console.error(err));
