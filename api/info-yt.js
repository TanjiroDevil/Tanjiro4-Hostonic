// api/yt.js
import axios from 'axios';  // إذا كنت تستخدم axios، تأكد من تثبيته: npm install axios

/**
 * Logic Class: VidssaveScraper
 * يعتمد كلياً على البيانات المستخرجة من request1.txt لضمان الاستقرار
 */
class VidssaveScraper {
    static TARGET_URL = 'https://api.vidssave.com/api/contentsite_api/media/parse';

    // الترويسات والبيانات الثابتة المستخرجة من طلبك الناجح (مطابقة تماماً)
    static ENGINE_CONFIG = {
        auth: '20250901majwlqo',
        domain: 'api-ak.vidssave.com',  // تأكد من أنه كامل (ليس api-ak.vi)
        origin: 'cache',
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
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7'  // أضفت en;q=0.7 للتطابق
        }
    };

    /**
     * تنفيذ جلب البيانات
     * @param {string} videoLink رابط الفيديو المطلوب معالجته
     */
    async execute(videoLink) {
        try {
            // بناء جسم الطلب باستخدام URLSearchParams لضمان الترميز والترتيب الصحيح (مطابق للطلب الناجح)
            const params = new URLSearchParams();
            params.append('auth', VidssaveScraper.ENGINE_CONFIG.auth);
            params.append('domain', VidssaveScraper.ENGINE_CONFIG.domain);
            params.append('origin', VidssaveScraper.ENGINE_CONFIG.origin);
            params.append('link', videoLink);

            // خيار 1: استخدام axios (تأكد من التثبيت)
            // const response = await axios.post(VidssaveScraper.TARGET_URL, params, {
            //     headers: VidssaveScraper.ENGINE_CONFIG.headers,
            //     timeout: 15000
            // });

            // خيار 2: استخدام fetch (أسهل في Vercel، لا يحتاج dependencies)
            const response = await fetch(VidssaveScraper.TARGET_URL, {
                method: 'POST',
                headers: VidssaveScraper.ENGINE_CONFIG.headers,
                body: params.toString(),
                signal: AbortSignal.timeout(15000)  // مهلة
            });

            if (!response.ok) {
                throw new Error(`HTTP Error: ${response.status}`);
            }

            const data = await response.json();
            return data;

        } catch (error) {
            console.error('Scraper Error Details:', error);  // logging للتشخيص
            const errorMsg = error.response?.data?.msg || error.message;
            throw new Error(`Scraper Error: ${errorMsg}`);
        }
    }
}

/**
 * Main Handler (Vercel/Netlify Ready)
 */
export default async function handler(req, res) {
    // إعداد ترويسات الاستجابة الاحترافية
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    // دعم طلبات الـ Preflight
    if (req.method === 'OPTIONS') return res.status(200).end();

    // استقبال البيانات من query أو body (معالجة محسنة لـ form data أو JSON)
    let link;
    if (req.method === 'POST') {
        // دعم form data (مثل link=url) أو JSON (مثل {"link": "url"})
        if (typeof req.body === 'object' && req.body.link) {
            link = req.body.link;  // form data parsed
        } else if (typeof req.body === 'string') {
            try {
                const parsed = JSON.parse(req.body);
                link = parsed.link;
            } catch {
                // إذا لم يكن JSON، افترض form data كـ string
                const params = new URLSearchParams(req.body);
                link = params.get('link');
            }
        }
    }
    link = link || req.query.link;  // fallback لـ GET

    // واجهة المعلومات البسيطة
    if (!link) {
        return res.status(200).send(JSON.stringify({
            status: "active",
            engine: "Tanjiro-Engine",
            instruction: "Please provide a 'link' parameter.",
            endpoint: "/api/yt"
        }, null, 4));
    }

    try {
        const scraper = new VidssaveScraper();
        const result = await scraper.execute(link);

        // طباعة كامل بيانات الـ Response كما طلبت
        return res.status(200).send(JSON.stringify(result, null, 4));

    } catch (err) {
        console.error('Handler Error:', err);  // logging للأخطاء
        return res.status(500).send(JSON.stringify({
            status: 0,
            success: false,
            error: "Internal Processing Error",
            details: err.message
        }, null, 4));
    }
}
