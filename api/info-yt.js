// api/yt.js

/**
 * Tanjiro-Engine: Vidssave Scraper Logic
 * تم استخراج البيانات بدقة من ملف request1.txt لضمان المطابقة
 */
class VidssaveScraper {
    constructor() {
        this.targetUrl = 'https://api.vidssave.com/api/contentsite_api/media/parse';
        this.config = {
            auth: '20250901majwlqo', // من ملف request1.txt
            domain: 'api-ak.vidssave.com', // من ملف request1.txt
            origin: 'cache', // من ملف request1.txt
            headers: {
                'Host': 'api.vidssave.com',
                'Connection': 'keep-alive',
                'sec-ch-ua-platform': '"Windows"',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36',
                'sec-ch-ua': '"Chromium";v="143", "Not A(Brand";v="24"',
                'Content-Type': 'application/x-www-form-urlencoded',
                'sec-ch-ua-mobile': '?0',
                'Accept': '*/*',
                'Origin': 'https://vidssave.com',
                'X-Requested-With': 'mark.via.gp',
                'Sec-Fetch-Site': 'same-site',
                'Sec-Fetch-Mode': 'cors',
                'Sec-Fetch-Dest': 'empty',
                'Referer': 'https://vidssave.com/',
                'Accept-Encoding': 'gzip, deflate, br, zstd',
                'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7'
            }
        };
    }

    async fetchVideo(videoUrl) {
        // بناء البيانات تماماً كما ظهرت في الـ Body بملف request1.txt
        const bodyParams = new URLSearchParams();
        bodyParams.append('auth', this.config.auth);
        bodyParams.append('domain', this.config.domain);
        bodyParams.append('origin', this.config.origin);
        bodyParams.append('link', videoUrl);

        const response = await fetch(this.targetUrl, {
            method: 'POST',
            headers: this.config.headers,
            body: bodyParams.toString()
        });

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status}`);
        }

        return await response.json();
    }
}

export default async function handler(req, res) {
    // إعدادات CORS والترويسات المطلوبة
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    if (req.method === 'OPTIONS') return res.status(200).end();

    // جلب الرابط من الـ Query أو الـ Body
    const { link } = { ...req.query, ...req.body };

    // واجهة المعلومات عند طلب الرابط فارغاً
    if (!link) {
        return res.status(200).end(JSON.stringify({
            status: "online",
            engine: "Tanjiro-Engine",
            usage: "/api/yt?link=URL"
        }, null, 4));
    }

    try {
        const scraper = new VidssaveScraper();
        const videoData = await scraper.fetchVideo(link);

        // إرجاع كامل بيانات الـ Response كما طلبت
        return res.status(200).end(JSON.stringify(videoData, null, 4));

    } catch (error) {
        // نظام معالجة أخطاء ذكي يمنع الـ Crash
        return res.status(500).end(JSON.stringify({
            status: 0,
            error: "Scraper Failed",
            message: error.message,
            tip: "تأكد من أن كود الـ auth لا يزال صالحاً في موقع vidssave"
        }, null, 4));
    }
}
