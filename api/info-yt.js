// api/ytmp4.js
import axios from 'axios';

class VideoScraper {
    constructor() {
        this.apiUrl = 'https://api.vidssave.com/api/contentsite_api/media/parse';
        this.auth = '20250901majwlqo'; // قد يحتاج تحديث دوري بناءً على الموقع
        this.domain = 'api-ak.vidssave.com';
        this.origin = 'source';
    }

    async scrape(videoUrl) {
        try {
            const payload = {
                auth: this.auth,
                domain: this.domain,
                origin: this.origin,
                link: encodeURIComponent(videoUrl)
            };

            const headers = {
                'Host': 'api.vidssave.com',
                'Connection': 'keep-alive',
                'Content-Length': '103', // قد يتغير حسب البيانات
                'sec-ch-ua-platform': '"Android"',
                'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.192 Mobile Safari/537.36',
                'sec-ch-ua': '"Android WebView";v="143", "Chromium";v="143", "Not A(Brand";v="24"',
                'Content-Type': 'application/x-www-form-urlencoded',
                'sec-ch-ua-mobile': '?1',
                'Accept': '*/*',
                'Origin': 'https://vidssave.com',
                'X-Requested-With': 'mark.via.gp',
                'Sec-Fetch-Site': 'same-site',
                'Sec-Fetch-Mode': 'cors',
                'Sec-Fetch-Dest': 'empty',
                'Referer': 'https://vidssave.com/',
                'Accept-Encoding': 'gzip, deflate, br, zstd',
                'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7'
            };

            const response = await axios.post(this.apiUrl, payload, { headers });

            // افتراض أن الرد JSON يحتوي على 'download_url' أو مشابه (بناءً على التحليل، قد يكون 'url' أو 'link')
            // إذا كان الرد مختلف، قم بتعديل هنا بناءً على الرد الفعلي من الموقع
            if (response.data && response.data.download_url) {
                return response.data.download_url;
            } else {
                throw new Error('Download URL not found in response');
            }
        } catch (error) {
            throw new Error(`Scraping failed: ${error.message}`);
        }
    }
}

export default async (req, res) => {
    // ترويسات CORS كاملة
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    // معالجة OPTIONS للـ preflight
    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    // استخراج المدخلات من query أو body
    const { url } = { ...req.query, ...req.body };

    // إذا لم يكن هناك url، أظهر صفحة معلومات
    if (!url) {
        res.status(200).json({
            status: 'success',
            message: 'API for downloading YouTube videos via vidssave.com',
            usage: 'Send POST or GET with url parameter containing YouTube link',
            example: '/api/ytmp4?url=https://youtu.be/1LSKA6wWHIg',
            note: 'This API scrapes vidssave.com to get download links. Ensure the URL is valid.'
        });
        return;
    }

    // إنشاء instance من الclass
    const scraper = new VideoScraper();

    try {
        // سكراب الرابط
        const downloadLink = await scraper.scrape(url);

        // رد JSON مرتب
        res.status(200).json({
            status: 'success',
            download_link: downloadLink,
            original_url: url,
            note: 'This link may expire; download promptly.'
        });
    } catch (error) {
        // معالجة أخطاء ذكية
        res.status(500).json({
            status: 'error',
            message: 'Failed to scrape video download link',
            error: error.message,
            suggestion: 'Check if the YouTube URL is valid or try again later.'
        });
    }
};
