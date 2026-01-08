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
            // توجيه الموديل للرد بالعربية
            const arabicPrompt = `Answer in Arabic: ${prompt}`;

            const response = await axios.post(this.url, {
                streamMode: "none",
                chatId: "632cef078c294913b5b4653869eca845",
                folder: "",
                images: false,
                username: "mn0uvp2fhv",
                persona_name: "DoppleAI",
                id: "46db0561-cb3e-43d9-8f50-40b3e3c84713",
                userQuery: arabicPrompt,
            }, {
                headers: this.headers,
                timeout: 25000
            });

            if (!response.data || !response.data.response) {
                throw new Error("Empty response from DoppleAI");
            }

            let result = response.data.response;

            // تنظيف الرد من أي تعابير بين أقواس مثل (tersenyum lembut)
            // هذا التعبير النمطي يحذف الأقواس وما بداخلها تماماً
            result = result.replace(/\(.*?\)/g, '').trim();

            return result;
        } catch (error) {
            const errorMsg = error.response?.data?.message || error.message;
            throw new Error(errorMsg);
        }
    }
}

// 2. API Handler
export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    const scraper = new DoppleScraper();
    const inputs = { ...req.query, ...req.body };
    const prompt = inputs.q || inputs.prompt || inputs.text;

    if (!prompt) {
        return res.status(200).send(JSON.stringify({
            status: "active",
            creator: "TanjiroDev ✨🖤",
            engine: "DoppleAI API Chat By Tanjiro",
            usage: {
                endpoint: "/api/ai/dopple",
                parameters: ["q", "prompt"],
                example: "/api/ai/dopple?q=كيف حالك؟"
            }
        }, null, 4));
    }

    try {
        const result = await scraper.chat(prompt);
        
        return res.status(200).send(JSON.stringify({
            status: true,
            creator: "TanjiroDev ✨🖤",
            results: {
                answer: result
            }
        }, null, 4));

    } catch (error) {
        return res.status(500).send(JSON.stringify({
            status: false,
            creator: "TanjiroDev ✨🖤",
            error: "DOPPLE_ERROR",
            message: error.message
        }, null, 4));
    }
}
