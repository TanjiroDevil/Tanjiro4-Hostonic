import axios from "axios";
import * as cheerio from "cheerio";
import FormData from "form-data";

// 1. Logic Class
class ChatGPT4O {
    constructor() {
        this.baseUrl = "https://chatgpt4o.one/";
        this.ajaxUrl = "https://chatgpt4o.one/wp-admin/admin-ajax.php";
        this.headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept": "application/json, text/javascript, */*; q=0.01",
            "Referer": this.baseUrl,
            "Origin": this.baseUrl,
            "X-Requested-With": "XMLHttpRequest"
        };
    }

    generateRandomString(length) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }

    async getNonce() {
        try {
            const { data } = await axios.get(this.baseUrl, { headers: this.headers });
            const $ = cheerio.load(data);
            const nonce = $("div.wpaicg-chat-shortcode").attr("data-nonce");
            if (!nonce) throw new Error("Could not find security nonce.");
            return nonce;
        } catch (error) {
            throw new Error("Nonce extraction failed: " + error.message);
        }
    }

    async chat(msg) {
        try {
            const nonce = await this.getNonce();
            const clientId = this.generateRandomString(10);
            
            const formData = new FormData();
            formData.append("_wpnonce", nonce);
            formData.append("post_id", 11);
            formData.append("url", this.baseUrl);
            formData.append("action", "wpaicg_chat_shortcode_message");
            formData.append("message", msg);
            formData.append("bot_id", 0);
            formData.append("chatbot_identity", "shortcode");
            formData.append("wpaicg_chat_history", JSON.stringify([]));
            formData.append("wpaicg_chat_client_id", clientId);

            const { data } = await axios.post(this.ajaxUrl, formData, {
                headers: {
                    ...this.headers,
                    ...formData.getHeaders()
                },
                timeout: 30000 // مهلة كافية لمعالجة الـ AI
            });

            // تنظيف الرد إذا كان يحتوي على بيانات إضافية من ووردبريس
            return data.data || data; 
        } catch (error) {
            throw new Error(error.message);
        }
    }
}

// 2. API Handler
export default async function handler(req, res) {
    // ترويسات الاستجابة
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    const bot = new ChatGPT4O();
    const inputs = { ...req.query, ...req.body };
    const prompt = inputs.q || inputs.prompt || inputs.text;

    // واجهة المعلومات
    if (!prompt) {
        return res.status(200).send(JSON.stringify({
            status: "active",
            creator: "TanjiroDev ✨🖤",
            engine: "ChatGPT-4O (Tanjiro-Engine)",
            usage: {
                endpoint: "/api/ai/chatgpt",
                parameters: ["q", "prompt"],
                example: "/api/ai/chatgpt?q=من أنت؟"
            }
        }, null, 4));
    }

    try {
        const response = await bot.chat(prompt);
        
        return res.status(200).send(JSON.stringify({
            status: true,
            creator: "TanjiroDev ✨🖤",
            results: {
                answer: response
            }
        }, null, 4));

    } catch (error) {
        return res.status(500).send(JSON.stringify({
            status: false,
            creator: "TanjiroDev ✨🖤",
            error: "GPT_ERROR",
            message: error.message
        }, null, 4));
    }
}
