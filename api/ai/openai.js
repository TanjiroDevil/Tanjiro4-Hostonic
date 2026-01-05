import axios from "axios";

// 1. Logic Class
class OpenAI {
    constructor() {
        this.endpoint = "https://yw85opafq6.execute-api.us-east-1.amazonaws.com/default/boss_mode_15aug";
        this.headers = {
            "User-Agent": "Mozilla/5.0 (Linux; Android 11; Infinix) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/90.0.0.0 Mobile Safari/537.36",
            "Referer": "https://www.ai4chat.co/pages/riddle-generator"
        };
    }

    async chat(prompt) {
        try {
            const response = await axios.get(this.endpoint, {
                params: {
                    text: prompt,
                    country: "Europe",
                    user_id: "Av0SkyG00D"
                },
                headers: this.headers,
                timeout: 15000 
            });

            if (response.status !== 200) throw new Error("Failed to fetch data from AI provider.");

            return response.data;
        } catch (error) {
            throw new Error(error.message);
        }
    }
}

// 2. API Handler
export default async function handler(req, res) {
    // إعداد الترويسات
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    const ai = new OpenAI();
    
    // دعم q و prompt و text
    const inputs = { ...req.query, ...req.body };
    const query = inputs.q || inputs.prompt || inputs.text;

    // واجهة المعلومات
    if (!query) {
        return res.status(200).send(JSON.stringify({
            status: "active",
            info: "OpenAi API By TanjiroDev ✨🖤",
            engine: "Tanjiro-Engine (AI)",
            usage: {
                endpoint: "/api/ai/openai",
                parameters: ["q", "prompt"],
                example: "/api/ai/openai?q=مرحباً"
            }
        }, null, 4));
    }

    try {
        const result = await ai.chat(query);
        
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
            error: "AI_ERROR",
            message: error.message
        }, null, 4));
    }
}
