import axios from "axios";

class GeminiHistory {
    constructor() {
        // نستخدم نفس نمط الـ headers الذي نجح معك
        this.baseUrl = "https://gemini.google.com/_/BardChatUi/data/batchexecute?rpcids=MaZiqc&source-path=%2Fapp";
        this.headers = {
            "accept": "*/*",
            "content-type": "application/x-www-form-urlencoded;charset=UTF-8",
            "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36",
            "cookie": "ضع_الكوكيز_هنا",
            "x-same-domain": "1"
        };
    }

    async getList() {
        const atToken = "AJrheLWojVMEjovDxleJNawpH8IW:1775582776493"; //[span_0](start_span)[span_0](end_span)
        const fReq = '[[["MaZiqc","[13,null,[0,null,1]]",null,"generic"]]]'; //[span_1](start_span)[span_1](end_span)
        const body = `f.req=${encodeURIComponent(fReq)}&at=${encodeURIComponent(atToken)}`;

        try {
            const response = await axios.post(this.baseUrl, body, { 
                headers: this.headers,
                timeout: 20000 
            });

            // استخراج البيانات كما هي في الـ Response الذي أرسلته[span_2](start_span)[span_2](end_span)
            const cleanData = response.data.replace(/^\)\]\}'\s+\d+\s+/, '');
            const parsed = JSON.parse(cleanData);
            const innerData = JSON.parse(parsed[0][2]);
            const chats = innerData[1] || [];

            return chats.map(c => ({
                id: c[0],
                title: c[1],
                timestamp: c[5] ? c[5][0] : null
            }));
        } catch (error) {
            throw new Error(error.message);
        }
    }
}

export default async function handler(req, res) {
    const commonHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Content-Type': 'application/json; charset=utf-8',
        'X-Powered-By': 'Tanjiro-Engine'
    };

    const sendResponse = (statusCode, payload) => {
        const bodyString = JSON.stringify(payload, null, 4);
        if (res && typeof res.status === 'function') {
            Object.entries(commonHeaders).forEach(([k, v]) => res.setHeader(k, v));
            return res.status(statusCode).send(bodyString);
        }
        return new Response(bodyString, { status: statusCode, headers: commonHeaders });
    };

    if (req.method === 'OPTIONS') return sendResponse(200, { message: "ok" });

    try {
        const history = new GeminiHistory();
        const output = await history.getList();

        return sendResponse(200, {
            status: "success",
            result: output,
            dev: "Tanjiro ✨"
        });

    } catch (error) {
        return sendResponse(500, {
            status: "error",
            message: error.message
        });
    }
}
