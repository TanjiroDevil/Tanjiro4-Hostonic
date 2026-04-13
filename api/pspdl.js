import axios from 'axios';

// --- Scraper Logic Class ---
class VimmScraper {
    constructor() {
        this.baseUrl = 'https://vimm.net';
        this.dlUrl = 'https://dl3.vimm.net';
        // الترويسات الصارمة كما زودتني بها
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

    async searchGames(query) {
        try {
            const response = await axios.get(`${this.baseUrl}/vault/`, {
                params: { p: 'list', system: 'PSP', q: query },
                headers: this.headers
            });
            const html = response.data;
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

    async getGameDetails(id) {
        try {
            const detailResponse = await axios.get(`${this.baseUrl}/vault/${id}`, { headers: this.headers });
            const html = detailResponse.data;

            // تحويل الصورة لـ Base64 لضمان الاستقرار في Vercel كما طلبت
            const imgMatch = html.match(/<img src="([^"]+)"[^>]+alt="Box Art"/);
            let boxArtBase64 = null;
            if (imgMatch) {
                const imgUrl = imgMatch[1].startsWith('http') ? imgMatch[1] : `${this.baseUrl}${imgMatch[1]}`;
                const imgResp = await axios.get(imgUrl, { responseType: 'arraybuffer', headers: this.headers });
                boxArtBase64 = `data:image/png;base64,${Buffer.from(imgResp.data).toString('base64')}`;
            }

            const descMatch = html.match(/<td colspan="2" style="text-align:left; vertical-align:top">([^<]+)<\/td>/);

            return {
                title: html.match(/<title>([^<]+)<\/title>/)?.[1] || "Unknown",
                description: descMatch ? descMatch[1].trim() : "No description available",
                image: boxArtBase64,
                downloadUrl: `${this.dlUrl}/?mediaId=${id}`
            };
        } catch (error) {
            throw new Error(`Extraction failed: ${error.message}`);
        }
    }
}

// --- Handler (Entry Point) ---
export default async function handler(req, res) {
    // 1. منطق استخراج المدخلات (التوافقية مع Vercel/Netlify)
    let queryParams = {};
    if (req.query) {
        queryParams = req.query;
    } else if (req.url) {
        try {
            const urlObj = new URL(req.url, `http://${req.headers?.host || 'localhost'}`);
            queryParams = Object.fromEntries(urlObj.searchParams.entries());
        } catch (e) { queryParams = {}; }
    }

    let body = {};
    if (req.body) {
        try {
            body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
        } catch (e) { body = {}; }
    }

    const inputs = { ...queryParams, ...body };
    const { search, id } = inputs;

    // 2. ترويسات الاستجابة الموحدة
    const commonHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'X-Powered-By': 'Tanjiro-Engine',
        'Content-Type': 'application/json; charset=utf-8'
    };

    // 3. دالة إرسال الاستجابة (لمنع كراش res.status)
    const sendResponse = (statusCode, payload) => {
        const bodyString = JSON.stringify(payload, null, 4);
        if (res && typeof res.status === 'function') {
            Object.entries(commonHeaders).forEach(([k, v]) => res.setHeader(k, v));
            return res.status(statusCode).send(bodyString);
        }
        // في حال كان المحرك يستخدم نظام Fetch API (مثل Netlify Edge)
        return new Response(bodyString, { status: statusCode, headers: commonHeaders });
    };

    // --- البدء في معالجة الطلب ---
    try {
        const scraper = new VimmScraper();

        // حالة البحث
        if (search) {
            const results = await scraper.searchGames(search);
            return sendResponse(200, { status: true, results });
        }

        // حالة جلب التفاصيل
        if (id) {
            const details = await scraper.getGameDetails(id);
            return sendResponse(200, { status: true, details });
        }

        // واجهة المعلومات
        return sendResponse(200, {
            status: "Online ✅",
            engine: "Tanjiro-Engine",
            usage: {
                search: "?search=Naruto",
                details: "?id=13420"
            },
            Developer: "Tanjiro ✨"
        });

    } catch (error) {
        return sendResponse(500, { 
            status: false, 
            error: error.message,
            developer: "Tanjiro ✨"
        });
    }
}
