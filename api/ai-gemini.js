import axios from "axios";

class GeminiHistory {
    constructor() {
        this.fullUrl = "https://gemini.google.com/_/BardChatUi/data/batchexecute?rpcids=MaZiqc&source-path=%2Fapp&bl=boq_assistant-bard-web-server_20260331.03_p2&f.sid=-957462607703611797&hl=en&_reqid=573580&rt=c";
        
        this.headers = {
            'Host': 'gemini.google.com',
            'Connection': 'keep-alive',
            'sec-ch-ua-full-version-list': '"Chromium";v="146.0.7680.177", "Not-A.Brand";v="24.0.0.0"',
            'sec-ch-ua-platform': '"Windows"',
            'sec-ch-ua': '"Chromium";v="146", "Not-A.Brand";v="24"',
            'X-Same-Domain': '1',
            'sec-ch-ua-model': '"V2029"',
            'sec-ch-ua-mobile': '?0',
            'x-goog-ext-73010989-jspb': '[0]',
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            'x-goog-ext-525001261-jspb': '[1,null,null,null,null,null,null,null,[4]]',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36',
            'Accept': '*/*',
            'Origin': 'https://gemini.google.com',
            'X-Requested-With': 'mark.via.gp',
            'Sec-Fetch-Site': 'same-origin',
            'Sec-Fetch-Mode': 'cors',
            'Sec-Fetch-Dest': 'empty',
            'Referer': 'https://gemini.google.com/',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
            'Cookie': '__Secure-BUCKET=CNgD; HSID=...'
        };
    }

    // 🔥 parser ديناميكي قوي يتحمل تغييرات Gemini
    extractJson(text) {
        const cleaned = text.replace(/^\)\]\}'\n?/, '');
        const lines = cleaned.split('\n').filter(Boolean);

        for (let line of lines) {
            try {
                const parsed = JSON.parse(line);

                for (let item of parsed) {
                    if (!Array.isArray(item)) continue;

                    for (let sub of item) {
                        if (typeof sub === "string") {
                            try {
                                const inner = JSON.parse(sub);

                                if (Array.isArray(inner) && inner[1]) {
                                    return inner;
                                }

                            } catch {}
                        }
                    }
                }

            } catch {}
        }

        throw new Error("No valid JSON structure found (Gemini response changed)");
    }

    async getList() {
        const postData = 'f.req=%5B%5B%5B%22MaZiqc%22%2C%22%5B13%2Cnull%2C%5B0%2Cnull%2C1%5D%5D%22%2Cnull%2C%22generic%22%5D%5D%5D&at=AJrheLWojVMEjovDxleJNawpH8IW%3A1775582776493&';

        try {
            const response = await axios.post(this.fullUrl, postData, {
                headers: this.headers,
                timeout: 30000
            });

            // 🧠 debug لو احتجت
            // console.log("RAW RESPONSE:\n", response.data);

            const innerData = this.extractJson(response.data);
            const chats = innerData[1] || [];

            return chats.map(c => ({
                id: c[0],
                title: c[1],
                timestamp: c[5] ? c[5][0] : null,
                timeHuman: c[5]
                    ? new Date(c[5][0] * 1000).toLocaleString('ar-YE')
                    : "غير معروف"
            }));

        } catch (error) {
            throw new Error(`Execution Failed: ${error.message}`);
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
            dev: "Tanjiro ✨",
            total: output.length,
            result: output
        });

    } catch (error) {
        return sendResponse(500, {
            status: "error",
            message: error.message
        });
    }
}
