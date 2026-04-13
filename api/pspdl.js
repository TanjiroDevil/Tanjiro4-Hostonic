import axios from 'axios';

class VimmScraper {
    constructor() {
        this.baseUrl = 'https://vimm.net';
        this.dlUrl = 'https://dl3.vimm.net';
        
        // الهيدرز الكاملة والمطابقة للـ cURL الخاص بك بنفس الترتيب
        this.searchHeaders = {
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
            'Cookie': 'counted=1; PHPSESSID=7pkmiffhhsh7gsjvnshug0qq0q; AWSUSER_ID=awsuser_id1776103292502r5453; AWSSESSION_ID=awssession_id1776103292502r5453; _sharedID=54fb1a54-f264-44a3-8946-f8f1e0f684b1; _sharedID_cst=2SzgLJUseQ%3D%3D; _sharedID_last=Mon%2C%2013%20Apr%202026%2018%3A01%3A54%20GMT; _iiq_fdata=%7B%22pcid%22%3A%229fc5e606-2da2-fe38-70d6-6ec584896ff1%22%2C%22pcidDate%22%3A1776103338204%7D'
        };

        // هيدرز التحميل كما هي في cURL الثاني
        this.downloadHeaders = {
            'Host': 'dl3.vimm.net',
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
            'Referer': 'https://vimm.net/',
            'Accept-Encoding': 'gzip, deflate, br, zstd',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
            'Cookie': 'counted=1; _sharedID=54fb1a54-f264-44a3-8946-f8f1e0f684b1; _sharedID_cst=2SzgLJUseQ%3D%3D; _sharedID_last=Mon%2C%2013%20Apr%202026%2018%3A01%3A54%20GMT'
        };
    }

    async searchGames(query) {
        try {
            const response = await axios.get(`${this.baseUrl}/vault/`, {
                params: { p: 'list', system: 'PSP', q: query },
                headers: this.searchHeaders
            });
            const html = response.data;
            const results = [];
            const regex = /<a href="\?p=details&amp;id=(\d+)">([^<]+)<\/a>/g;
            let match;
            while ((match = regex.exec(html)) !== null) {
                results.push({ id: match[1], title: match[2].trim() });
            }
            return results;
        } catch (error) { throw new Error(`Search: ${error.message}`); }
    }

    async getGameDetails(id) {
        try {
            // طلب صفحة التفاصيل باستخدام الهيدرز الصارمة
            const response = await axios.get(`${this.baseUrl}/vault/?p=details&id=${id}`, {
                headers: this.searchHeaders
            });
            const html = response.data;

            // استخراج صورة اللعبة وتحويلها Base64
            let imageBase64 = null;
            const imgMatch = html.match(/<img src="([^"]+)"[^>]*alt="Box Art"/i);
            if (imgMatch) {
                const imgUrl = imgMatch[1].startsWith('http') ? imgMatch[1] : `${this.baseUrl}${imgMatch[1]}`;
                try {
                    const imgResp = await axios.get(imgUrl, { 
                        responseType: 'arraybuffer', 
                        headers: this.searchHeaders 
                    });
                    imageBase64 = `data:image/png;base64,${Buffer.from(imgResp.data).toString('base64')}`;
                } catch (e) { imageBase64 = null; }
            }

            // استخراج الوصف بدقة
            const descMatch = html.match(/<td colspan="2" style="text-align:left; vertical-align:top">([\s\S]*?)<\/td>/i);
            const description = descMatch ? descMatch[1].replace(/<[^>]*>?/gm, '').trim() : "Description not found";

            return {
                title: html.match(/<title>Vimm's Vault: ([^<]+)<\/title>/i)?.[1] || "Unknown Title",
                description: description,
                image: imageBase64,
                downloadUrl: `${this.dlUrl}/?mediaId=${id}`
            };
        } catch (error) { throw new Error(`Details: ${error.message}`); }
    }
}

export default async function handler(req, res) {
    // --- منطق التوافقية الشامل لمنع الكراش ---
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

    const commonHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'X-Powered-By': 'Tanjiro-Engine',
        'Content-Type': 'application/json; charset=utf-8'
    };

    const sendResponse = (statusCode, payload) => {
        const bodyString = JSON.stringify(payload, null, 4);
        if (res && typeof res.status === 'function') {
            Object.entries(commonHeaders).forEach(([k, v]) => res.setHeader(k, v));
            return res.status(statusCode).send(bodyString);
        }
        return new Response(bodyString, { status: statusCode, headers: commonHeaders });
    };
    // --- نهاية منطق التوافقية ---

    try {
        const scraper = new VimmScraper();

        if (search) {
            const results = await scraper.searchGames(search);
            return sendResponse(200, { status: true, results, dev: "Tanjiro ✨" });
        }

        if (id) {
            const details = await scraper.getGameDetails(id);
            return sendResponse(200, { status: true, details, dev: "Tanjiro ✨" });
        }

        // واجهة المعلومات الافتراضية
        return sendResponse(200, {
            status: "Online ✅",
            engine: "Tanjiro-Engine",
            usage: {
                search: "?search=GameName",
                details: "?id=12345"
            },
            developer: "Tanjiro ✨"
        });

    } catch (error) {
        return sendResponse(500, { 
            status: false, 
            error: error.message, 
            tip: "Check if PHPSESSID in headers is still valid." 
        });
    }
}
