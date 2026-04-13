import axios from 'axios';

// --- Scraper Logic Class ---
class VimmScraper {
    constructor() {
        this.baseUrl = 'https://vimm.net';
        this.dlUrl = 'https://dl3.vimm.net';
        // الترويسات كما طلبت بدقة لضمان الاستقرار
        this.headers = {
            'Host': 'vimm.net',
            'Connection': 'keep-alive',
            'sec-ch-ua': '"Chromium";v="146", "Not-A.Brand";v="24"',
            'sec-ch-ua-mobile': '?0',
            'sec-ch-ua-platform': '"Windows"',
            'Upgrade-Insecure-Requests': '1',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
            'dnt': '1',
            'X-Requested-With': 'mark.via.gp',
            'Sec-Fetch-Site': 'none',
            'Sec-Fetch-Mode': 'navigate',
            'Sec-Fetch-User': '?1',
            'Sec-Fetch-Dest': 'document',
            'Referer': 'https://vimm.net/vault/PSP',
            'Accept-Encoding': 'gzip, deflate, br, zstd',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
            'Cookie': 'counted=1; PHPSESSID=7pkmiffhhsh7gsjvnshug0qq0q; AWSUSER_ID=awsuser_id1776103292502r5453; AWSSESSION_ID=awssession_id1776103292502r5453; _sharedID=54fb1a54-f264-44a3-8946-f8f1e0f684b1; _sharedID_cst=2SzgLJUseQ%3D%3D; _sharedID_last=Mon%2C%2013%20Apr%202026%2018%3A01%3A54%20GMT;'
        };
    }

    // وظيفة البحث عن الألعاب
    async searchGames(query) {
        try {
            const response = await axios.get(`${this.baseUrl}/vault/`, {
                params: { p: 'list', system: 'PSP', q: query },
                headers: this.headers
            });
            const html = response.data;
            
            // استخراج النتائج (منطق بسيط يعتمد على الـ HTML المزود)
            const results = [];
            const rows = html.match(/<tr><td style="width:auto"><a href= "\/vault\/(\d+)">([^<]+)<\/a><\/td>/g) || [];
            
            rows.forEach(row => {
                const match = row.match(/\/vault\/(\d+)">([^<]+)/);
                if (match) {
                    results.push({
                        id: match[1],
                        title: match[2].trim(),
                        detailUrl: `/vault/${match[1]}`
                    });
                }
            });
            return results;
        } catch (error) {
            throw new Error(`Search failed: ${error.message}`);
        }
    }

    // وظيفة جلب تفاصيل اللعبة ورابط التحميل
    async getGameDetails(id) {
        try {
            // جلب صفحة اللعبة أولاً للحصول على البيانات الوصفية
            const detailResponse = await axios.get(`${this.baseUrl}/vault/${id}`, { headers: this.headers });
            const html = detailResponse.data;

            // استخراج رابط الصورة (تحويل لـ Base64 لضمان الاستقرار في Vercel)
            const imgMatch = html.match(/<img src="([^"]+)"[^>]+alt="Box Art"/);
            let boxArtBase64 = null;
            if (imgMatch) {
                const imgUrl = imgMatch[1].startsWith('http') ? imgMatch[1] : `${this.baseUrl}${imgMatch[1]}`;
                const imgResp = await axios.get(imgUrl, { responseType: 'arraybuffer', headers: this.headers });
                boxArtBase64 = `data:image/png;base64,${Buffer.from(imgResp.data).toString('base64')}`;
            }

            // استخراج الوصف
            const descMatch = html.match(/<td colspan="2" style="text-align:left; vertical-align:top">([^<]+)<\/td>/);

            return {
                title: html.match(/<title>([^<]+)<\/title>/)?.[1] || "Unknown",
                description: descMatch ? descMatch[1].trim() : "No description available",
                image: boxArtBase64,
                downloadUrl: `${this.dlUrl}/?mediaId=${id}` // الرابط المباشر بناءً على ملف request (2)
            };
        } catch (error) {
            throw new Error(`Detail extraction failed: ${error.message}`);
        }
    }
}

// --- API Handler (Vercel Entry Point) ---
export default async function handler(req, res) {
    const scraper = new VimmScraper();
    
    // دمج المدخلات من query و body
    const inputs = { ...req.query, ...req.body };
    const { search, id } = inputs;

    // ترويسات CORS و الهوية المطلوبة
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    try {
        // 1. حالة طلب البحث
        if (search) {
            const results = await scraper.searchGames(search);
            return res.status(200).send(JSON.stringify({ status: true, results }, null, 4));
        }

        // 2. حالة طلب تفاصيل لعبة معينة
        if (id) {
            const details = await scraper.getGameDetails(id);
            return res.status(200).send(JSON.stringify({ status: true, details }, null, 4));
        }

        // 3. واجهة المعلومات الافتراضية
        return res.status(200).send(JSON.stringify({
            status: "online",
            engine: "Tanjiro-Engine",
            usage: {
                search: "/api/pspdl?search=Naruto",
                details: "/api/pspdl?id=28913"
            }
        }, null, 4));

    } catch (error) {
        // نظام معالجة الأخطاء الذكي
        return res.status(500).send(JSON.stringify({
            status: false,
            error: error.message,
            message: "Target site may be slow or blocking request. Please check headers."
        }, null, 4));
    }
}
