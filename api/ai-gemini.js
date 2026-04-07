import axios from "axios";

// --- الإعدادات (قم بتحديثها من المتصفح الخاص بك) ---
const CONFIG = {
    COOKIE: "ضع_هنا_الكوكيز_الكاملة_الخاصة_بك",
    AT_TOKEN: "AJrheLWojVMEjovDxleJNawpH8IW:1775582776493", // استخرجه من طلب batchexecute
    USER_AGENT: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36"
};

class GeminiHistory {
    constructor() {
        this.url = "https://gemini.google.com/_/BardChatUi/data/batchexecute?rpcids=MaZiqc&source-path=%2Fapp";
    }

    async fetchList() {
        // f.req المستخرج لجلب قائمة الـ Sidebar
        const fReq = '[["MaZiqc","[13,null,[0,null,1]]",null,"generic"]]';
        
        // بناء البيانات بنمط URLSearchParams لضمان التوافق
        const params = new URLSearchParams();
        params.append('f.req', fReq);
        params.append('at', CONFIG.AT_TOKEN);

        try {
            const response = await axios.post(this.url, params.toString(), {
                headers: {
                    "accept": "*/*",
                    "content-type": "application/x-www-form-urlencoded;charset=UTF-8",
                    "cookie": CONFIG.COOKIE,
                    "user-agent": CONFIG.USER_AGENT,
                    "x-same-domain": "1",
                    "referer": "https://gemini.google.com/",
                    "origin": "https://gemini.google.com"
                },
                timeout: 15000 // مهلة قصيرة لتجنب تعليق السيرفر (502)
            });

            return this.parseResponse(response.data);
        } catch (error) {
            throw new Error(`Google Error: ${error.response?.status || error.message}`);
        }
    }

    parseResponse(rawData) {
        try {
            // تنظيف النص من توقيع جوجل الأمني )]}'
            // جوجل ترسل البيانات مقسمة بأسطر، نبحث عن السطر الذي يحتوي على المعرف MaZiqc
            const lines = rawData.split('\n');
            const targetLine = lines.find(line => line.includes("MaZiqc"));

            if (!targetLine) return [];

            // إزالة الأرقام التي تسبق المصفوفة (مثل 2042)
            const cleanJson = targetLine.replace(/^\d+/, '').trim();
            const parsedArray = JSON.parse(cleanJson);
            
            // البيانات الحقيقية مخزنة كـ String داخل المصفوفة في الموقع [0][2]
            const innerData = JSON.parse(parsedArray[0][2]);
            const conversations = innerData[1]; // مصفوفة المحادثات

            if (!conversations) return [];

            return conversations.map(chat => ({
                id: chat[0],
                title: chat[1],
                timestamp: chat[5] ? chat[5][0] : null,
                date: chat[5] ? new Date(chat[5][0] * 1000).toLocaleString('ar-YE') : "Unknown"
            }));
        } catch (e) {
            console.error("Parsing Error:", e);
            return [];
        }
    }
}

export default async function handler(req, res) {
    // إعدادات الـ CORS والـ Headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Content-Type': 'application/json; charset=utf-8',
        'X-Powered-By': 'Tanjiro-Scraper'
    };

    if (req.method === 'OPTIONS') {
        return res.status(200).set(headers).end();
    }

    try {
        const scraper = new GeminiHistory();
        const data = await scraper.fetchList();

        return res.status(200).set(headers).send(JSON.stringify({
            status: true,
            total: data.length,
            result: data,
            dev: "Tanjiro ✨"
        }, null, 4));

    } catch (error) {
        return res.status(500).set(headers).send(JSON.stringify({
            status: false,
            message: error.message
        }, null, 4));
    }
}
