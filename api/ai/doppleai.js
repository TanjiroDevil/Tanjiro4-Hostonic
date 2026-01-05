import axios from "axios";

// 1. Logic Class
class DoppleScraper {
    constructor() {
        this.url = "https://beta.dopple.ai/api/messages/send";
        this.headers = {
            "Content-Type": "application/json",
            "User-Agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36",
            "Referer": "https://beta.dopple.ai/messages",
        };
    }

    async chat(prompt) {
        try {
            // إضافة تعليمة إجبارية للرد باللغة العربية قبل النص الأصلي
            const arabicPrompt = `Answer in Arabic: ${prompt}`;

            const response = await axios.post(this.url, {
                streamMode: "none",
                chatId: "632cef078c294913b5b4653869eca845",
                folder: "",
                images: false,
                username: "mn0uvp2fhv",
                persona_name: "DoppleAI",
                id: "46db0561-cb3e-43d9-8f50-40b3e3c84713",
                userQuery: arabicPrompt, // إرسال السؤال باللغة المطلوبة
            }, {
                headers: this.headers,
                timeout: 20000
            });

            // التحقق من وجود رد صالح
            if (!response.data || !response.data.response) {
                throw new Error("Empty response from DoppleAI");
            }

            return response.data.response;
        } catch (error) {
            // نظام معالجة الأخطاء الذكي
            const errorMsg = error.response?.data?.message || error.message;
            throw new Error(errorMsg);
        }
    }
}

// 2. API Handler (Vercel Entry Point)
export default async function handler(req, res) {
    // إعداد ترويسات الاستجابة الاحترافية
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    const scraper = new DoppleScraper();
    
    // قبول البيانات من query أو body (دعم q و prompt)
    const inputs = { ...req.query, ...req.body };
    const prompt = inputs.q || inputs.prompt || inputs.text;

    // واجهة المعلومات عند طلب الرابط بدون مدخلات
    if (!prompt) {
        return res.status(200).send(JSON.stringify({
            status: "active",
            creator: "TanjiroDev ✨🖤",
            engine: "DoppleAI (Arabic-Enabled)",
            usage: {
                endpoint: "/api/ai/dopple",
                parameters: {
                    q: "Your question (string)",
                    prompt: "Alternative parameter name"
                },
                example: "/api/ai/dopple?q=كيف حالك؟"
            }
        }, null, 4));
    }

    try {
        const result = await scraper.chat(prompt);
        
        // رد JSON مرتب وجميل
        return res.status(200).send(JSON.stringify({
            status: true,
            creator: "TanjiroDev ✨🖤",
            results: {
                answer: result
            }
        }, null, 4));

    } catch (error) {
        // الرد في حالة الخطأ
        return res.status(500).send(JSON.stringify({
            status: false,
            creator: "TanjiroDev ✨🖤",
            error: "DOPPLE_ERROR",
            message: error.message
        }, null, 4));
    }
}
