import axios from "axios";
import * as cheerio from "cheerio";
import FormData from "form-data";

class ChatGPT4O {
    constructor() {
        this.baseUrl = "https://chatgpt4o.one/";
        this.ajaxUrl = "https://chatgpt4o.one/wp-admin/admin-ajax.php";
        // ترويسات متصفح حقيقية وشاملة
        this.commonHeaders = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9,ar;q=0.8",
            "Cache-Control": "no-cache",
            "Pragma": "no-cache",
            "Sec-Ch-Ua": '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"',
            "Sec-Ch-Ua-Mobile": "?0",
            "Sec-Ch-Ua-Platform": '"Windows"',
            "Sec-Fetch-Dest": "document",
            "Sec-Fetch-Mode": "navigate",
            "Sec-Fetch-Site": "none",
            "Sec-Fetch-User": "?1",
            "Upgrade-Insecure-Requests": "1"
        };
        this.cookies = ""; // لتخزين الكوكيز بين الطلبات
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
            const response = await axios.get(this.baseUrl, { 
                headers: this.commonHeaders 
            });
            
            // حفظ الكوكيز التي أرسلها الموقع
            if (response.headers['set-cookie']) {
                this.cookies = response.headers['set-cookie'].map(c => c.split(';')[0]).join('; ');
            }

            const $ = cheerio.load(response.data);
            const nonce = $("div.wpaicg-chat-shortcode").attr("data-nonce");
            if (!nonce) throw new Error("Could not find security nonce in HTML.");
            return nonce;
        } catch (error) {
            throw new Error(`Access Denied (403) or Nonce missing: ${error.message}`);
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
                    ...this.commonHeaders,
                    ...formData.getHeaders(),
                    "Accept": "application/json, text/javascript, */*; q=0.01",
                    "X-Requested-With": "XMLHttpRequest",
                    "Origin": "https://chatgpt4o.one",
                    "Referer": "https://chatgpt4o.one/",
                    "Cookie": this.cookies // إرسال الكوكيز لإثبات أننا نفس الزائر
                },
                timeout: 30000
            });

            // التعامل مع ردود الأخطاء من السيرفر نفسه
            if (data.success === false) throw new Error(data.data || "AI Provider returned success:false");
            
            return data.data || data; 
        } catch (error) {
            throw new Error(error.message);
        }
    }
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    const bot = new ChatGPT4O();
    const inputs = { ...req.query, ...req.body };
    const prompt = inputs.q || inputs.prompt || inputs.text;

    if (!prompt) {
        return res.status(200).send(JSON.stringify({
            status: "active",
            creator: "TanjiroDev ✨🖤",
            engine: "ChatGPT-4O (Tanjiro-Engine)",
            usage: { endpoint: "/api/ai/chatgpt", parameters: ["q", "prompt"] }
        }, null, 4));
    }

    try {
        const response = await bot.chat(prompt);
        return res.status(200).send(JSON.stringify({
            status: true,
            creator: "TanjiroDev ✨🖤",
            results: { answer: response }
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
