import axios from 'axios';

/**
 * Scraper Logic Class
 * All-in-One: Search, Details, and Download Link Extraction
 */
class APKComboScraper {
    constructor() {
        this.baseUrl = 'https://apkcombo.com';
        // مطابقة الـ Headers حرفياً من request1.txt
        this.headers = {
            'Host': 'apkcombo.com',
            'Connection': 'keep-alive',
            'sec-ch-ua-platform': '"Android"',
            'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.34 Mobile Safari/537.36',
            'sec-ch-ua': '"Android WebView";v="143", "Chromium";v="143", "Not A(Brand";v="24"',
            'Content-Type': 'application/json',
            'sec-ch-ua-mobile': '?1',
            'Accept': '*/*',
            'Origin': 'https://apkcombo.com',
            'X-Requested-With': 'mark.via.gp',
            'Sec-Fetch-Site': 'same-origin',
            'Sec-Fetch-Mode': 'cors',
            'Sec-Fetch-Dest': 'empty',
            'Accept-Encoding': 'gzip, deflate, br, zstd',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
            'Cookie': '__apkcombo_lang=de' // الكوكي الحاسم
        };
    }

    /**
     * البحث عن التطبيقات
     * مطابقة حرفية لـ request1.txt
     */
    async search(query) {
        try {
            // المسار الثابت في request1.txt هو /de/search/chess
            const searchUrl = `${this.baseUrl}/de/search/${encodeURIComponent(query)}`;
            
            // مطابقة الـ Body حرفياً من request1.txt
            const requestBody = {
                "q": query,
                "results": [
                    {"url":"https://chess-play-and-learn.en.uptodown.com/android"},
                    {"url":"https://chess-genius-lite.en.uptodown.com/android/download"},
                    {"url":"https://chess-live.en.uptodown.com/android"},
                    {"url":"https://en.uptodown.com/android/chess-games"},
                    {"url":"https://chess-free.en.uptodown.com/android"},
                    {"url":"https://chess-play-and-learn.en.uptodown.com/android/download"},
                    {"url":"https://com-optimesoftware-chess-free.en.uptodown.com/android"},
                    {"url":"https://chess-prince-chess.en.uptodown.com/android"},
                    {"url":"https://chess-online-3d.en.uptodown.com/android"},
                    {"url":"https://chess-master.en.uptodown.com/android"}
                ]
            };

            const response = await axios.post(searchUrl, requestBody, {
                headers: {
                    ...this.headers,
                    'Referer': searchUrl // تحديث الـ Referer ليتطابق مع الطلب
                },
                timeout: 10000
            });

            if (!response.data) throw new Error("Empty response from target site");
            
            return this.parseSearchResults(response.data);
        } catch (error) {
            if (error.response) {
                throw new Error(`Target site returned ${error.response.status}`);
            }
            throw new Error(`Search failed: ${error.message}`);
        }
    }

    /**
     * تحليل نتائج البحث من HTML
     */
    parseSearchResults(html) {
        const results = [];
        // Regex محسن لاستخراج البيانات بدقة من هيكلية APKCombo
        const itemRegex = /<a class="l_item" href="([^"]+)"[^>]*>[\s\S]*?<img[^>]*src="([^"]+)"[^>]*>[\s\S]*?<span class="name">([^<]+)<\/span>[\s\S]*?<span class="author">([^<]+)<\/span>[\s\S]*?<span class="description"><span>([^<]+)<\/span>[\s\S]*?<span>([^<]+)<\/span>[\s\S]*?<span class="ltr">([^<]+)<\/span>/g;
        
        let match;
        while ((match = itemRegex.exec(html)) !== null) {
            results.push({
                url: this.baseUrl + match[1],
                id: match[1].split('/').filter(Boolean).pop(),
                title: match[3].trim(),
                author: match[4].trim(),
                icon: match[2].startsWith('http') ? match[2] : 'https:' + match[2],
                stats: {
                    downloads: match[5].trim(),
                    rating: match[6].trim(),
                    size: match[7].trim()
                }
            });
        }
        return results;
    }

    /**
     * جلب كافة تفاصيل التطبيق ورابط التحميل المباشر
     */
    async getAppDetails(appUrl) {
        try {
            // طلب GET لصفحة التفاصيل
            const response = await axios.get(appUrl, { headers: this.headers, timeout: 10000 });
            const html = response.data;

            // 1. استخراج التفاصيل الأساسية
            const details = {};
            
            // اسم الحزمة (Package Name)
            const packageMatch = html.match(/<a href="\/apk-downloader\/\?package=([^"]+)"/);
            details.package = packageMatch ? packageMatch[1] : null;

            // الوصف (Description)
            const descriptionMatch = html.match(/<div class="description">([\s\S]+?)<\/div>/);
            details.description = descriptionMatch ? descriptionMatch[1].trim().replace(/<[^>]*>?/gm, '') : null;

            // معلومات إضافية (Size, Version, etc.)
            const infoRegex = /<div class="info-table">([\s\S]+?)<\/div>/;
            const infoTableMatch = html.match(infoRegex);
            if (infoTableMatch) {
                const infoTable = infoTableMatch[1];
                const rowRegex = /<div class="row">[\s\S]*?<div class="label">([^<]+)<\/div>[\s\S]*?<div class="value">([^<]+)<\/div>/g;
                let rowMatch;
                while ((rowMatch = rowRegex.exec(infoTable)) !== null) {
                    const label = rowMatch[1].trim();
                    const value = rowMatch[2].trim();
                    if (label === 'Größe' || label === 'Size') details.size = value;
                    if (label === 'Version') details.version = value;
                    if (label === 'Aktualisiert' || label === 'Updated') details.updated = value;
                    if (label === 'Erforderliche Android-Version' || label === 'Requires Android') details.requires_android = value;
                }
            }

            // 2. جلب رابط التحميل المباشر
            const downloadLinks = await this.getDownloadLinks(appUrl);
            details.download_link = downloadLinks.length > 0 ? downloadLinks[0] : null;

            return details;

        } catch (error) {
            throw new Error(`Failed to fetch app details: ${error.message}`);
        }
    }

    /**
     * جلب روابط التحميل المباشرة
     */
    async getDownloadLinks(appUrl) {
        try {
            const cleanUrl = appUrl.split('?')[0].replace(/\/$/, '');
            const downloadPageUrl = `${cleanUrl}/download/apk`;
            
            // يجب استخدام نفس الـ Headers لتجاوز الحماية
            const response = await axios.get(downloadPageUrl, { headers: this.headers });
            
            // استخراج روابط التحميل المباشرة (R2 Storage)
            const dlRegex = /href="(https:\/\/apks\.[^"]+)"/g;
            const matches = [...response.data.matchAll(dlRegex)];
            
            const links = matches.map(m => m[1]);
            
            if (links.length === 0) {
                // محاولة استخراج روابط بديلة إذا لم تكن R2
                const altDlRegex = /href="([^"]+\.apk[^"]*)"/g;
                const altMatches = [...response.data.matchAll(altDlRegex)];
                return altMatches.map(m => m[1].startsWith('http') ? m[1] : this.baseUrl + m[1]);
            }

            return links;
        } catch (error) {
            console.error(`Error fetching download links for ${appUrl}: ${error.message}`);
            return [];
        }
    }
}

/**
 * Vercel Serverless Function Handler
 */
export default async function handler(req, res) {
    // ترويسات CORS كاملة
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
    res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Content-Type');
    
    // ترويسات مخصصة ونوع المحتوى JSON
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    const inputs = { ...req.query, ...req.body };
    const query = inputs.q || inputs.search;

    // واجهة المعلومات
    if (!query) {
        const info = {
            status: true,
            message: "APK Combo Scraper API is Running (All-in-One)",
            engine: "Tanjiro-Engine",
            usage: {
                search_and_details: "/api/search/apk?q=chess"
            },
            note: "This API performs search and fetches full details/download link for the first result automatically."
        };
        return res.status(200).end(JSON.stringify(info, null, 4));
    }

    const scraper = new APKComboScraper();

    try {
        // 1. البحث عن التطبيق
        const searchResults = await scraper.search(query);

        if (searchResults.length === 0) {
            return res.status(404).end(JSON.stringify({
                status: false,
                error: "Not Found",
                message: `No results found for query: ${query}`
            }, null, 4));
        }

        // 2. جلب التفاصيل الكاملة ورابط التحميل لأول نتيجة
        const firstResult = searchResults[0];
        const details = await scraper.getAppDetails(firstResult.url);

        // 3. دمج النتائج
        const finalResult = {
            ...firstResult,
            ...details
        };

        // إرسال الرد
        return res.status(200).end(JSON.stringify({
            status: true,
            creator: "Tanjiro-Engine",
            results: finalResult
        }, null, 4));

    } catch (error) {
        return res.status(500).end(JSON.stringify({
            status: false,
            error: "Internal Server Error",
            message: error.message,
            tip: "The target site might be down or the scraping logic needs adjustment."
        }, null, 4));
    }
}
