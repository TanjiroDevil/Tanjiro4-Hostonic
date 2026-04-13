import axios from 'axios';

class VimmScraper {
    constructor() {
        this.baseUrl = 'https://vimm.net';
        this.dlUrl = 'https://dl3.vimm.net';
        // تحديث الهيدرز لتكون مطابقة تماماً لمتصفح حقيقي
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
            'Referer': 'https://vimm.net/vault/PSP',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1',
            'DNT': '1'
        };
        // الكوكيز التي زودتني بها (يُفضل تحديث PHPSESSID دورياً إذا توقف)
        this.cookieString = 'counted=1; PHPSESSID=7pkmiffhhsh7gsjvnshug0qq0q; AWSUSER_ID=awsuser_id1776103292502r5453; AWSSESSION_ID=awssession_id1776103292502r5453; _sharedID=54fb1a54-f264-44a3-8946-f8f1e0f684b1;';
    }

    async searchGames(query) {
        try {
            const response = await axios.get(`${this.baseUrl}/vault/`, {
                params: { p: 'list', system: 'PSP', q: query },
                headers: { ...this.headers, 'Cookie': this.cookieString }
            });
            const html = response.data;
            const results = [];
            // Regex مطور لاستخراج الروابط بدقة أكبر
            const regex = /<a href="\?p=details&amp;id=(\d+)">([^<]+)<\/a>/g;
            let match;
            while ((match = regex.exec(html)) !== null) {
                results.push({ id: match[1], title: match[2].trim() });
            }
            return results;
        } catch (error) { throw new Error(`Search Error: ${error.message}`); }
    }

    async getGameDetails(id) {
        try {
            // طلب صفحة التفاصيل مع الترويسات الكاملة
            const res = await axios.get(`${this.baseUrl}/vault/?p=details&id=${id}`, {
                headers: { ...this.headers, 'Cookie': this.cookieString }
            });
            const html = res.data;

            // استخراج الوصف (بناءً على بنية الموقع الفعلية)
            const descMatch = html.match(/<div id="description"[^>]*>([\s\S]*?)<\/div>/i) || 
                             html.match(/<td colspan="2" style="text-align:left; vertical-align:top">([\s\S]*?)<\/td>/i);
            
            // استخراج رابط الصورة
            const imgMatch = html.match(/<img src="([^"]+)"[^>]*alt="Box Art"/i);
            let imageData = null;
            if (imgMatch) {
                const imgUrl = imgMatch[1].startsWith('http') ? imgMatch[1] : `${this.baseUrl}${imgMatch[1]}`;
                try {
                    const imgResp = await axios.get(imgUrl, { responseType: 'arraybuffer', headers: this.headers });
                    imageData = `data:image/png;base64,${Buffer.from(imgResp.data).toString('base64')}`;
                } catch (e) { imageData = "Image fetch failed"; }
            }

            return {
                title: html.match(/<title>Vimm's Vault: ([^<]+)<\/title>/i)?.[1] || "Unknown",
                description: descMatch ? descMatch[1].replace(/<[^>]*>?/gm, '').trim() : "No description found",
                image: imageData,
                // رابط التحميل المباشر يتطلب أحياناً معامل mediaId
                downloadUrl: `${this.dlUrl}/?mediaId=${id}`
            };
        } catch (error) { throw new Error(`Detail Error: ${error.message}`); }
    }
}

export default async function handler(req, res) {
    const queryParams = req.query || {};
    const body = req.body || {};
    const inputs = { ...queryParams, ...body };
    const { search, id } = inputs;

    const commonHeaders = {
        'Access-Control-Allow-Origin': '*',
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
        return sendResponse(200, { status: "Online", engine: "Tanjiro-Engine", usage: "?search=query OR ?id=number" });
    } catch (error) {
        return sendResponse(500, { status: false, message: error.message });
    }
}
