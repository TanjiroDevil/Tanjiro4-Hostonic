import axios from "axios";
import * as cheerio from "cheerio";
import FormData from "form-data";
import https from "https";

class ChatGPT4O {
    constructor() {
        this.getHeaders = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
            "Cache-Control": "no-cache",
            "Pragma": "no-cache"
        };
        // وكيل اتصال لتجاوز بعض قيود الـ TLS في خوادم Netlify
        this.agent = new https.Agent({ rejectUnauthorized: false });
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
            const { data } = await axios.get("https://chatgpt4o.one/", {
                headers: this.getHeaders,
                httpsAgent: this.agent,
                timeout: 15000
            });
            const $ = cheerio.load(data);
            const nonce = $("div.wpaicg-chat-shortcode").attr("data-nonce");
            return nonce || null;
        } catch (error) {
            console.error("Nonce Error:", error.message);
            return null;
        }
    }

    async chat(msg) {
        const nonce = await this.getNonce();
        if (!nonce) throw new Error("Failed to get nonce (Security Block or Network Issue).");

        const clientId = this.generateRandomString(10);
        const formData = new FormData();
        formData.append("_wpnonce", nonce);
        formData.append("post_id", 11);
        formData.append("url", "https://chatgpt4o.one/");
        formData.append("action", "wpaicg_chat_shortcode_message");
        formData.append("message", msg);
        formData.append("bot_id", 0);
        formData.append("chatbot_identity", "shortcode");
        formData.append("wpaicg_chat_history", JSON.stringify([]));
        formData.append("wpaicg_chat_client_id", clientId);

        try {
            const { data } = await axios.post(
                "https://chatgpt4o.one/wp-admin/admin-ajax.php",
                formData,
                {
                    headers: {
                        ...formData.getHeaders(),
                        "User-Agent": this.getHeaders["User-Agent"],
                        "Referer": "https://chatgpt4o.one/",
                        "X-Requested-With": "XMLHttpRequest"
                    },
                    httpsAgent: this.agent,
                    timeout: 30000
                }
            );
            return data;
        } catch (error) {
            throw new Error(error.response?.data?.data || error.message);
        }
    }
}

export default async function handler(req, res) {
    // --- منطق استخراج البيانات (الموحد) ---
    let body = {};
    try {
        if (req.body) {
            body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
        }
    } catch (e) { body = {}; }

    let queryParams = {};
    if (req.query && Object.keys(req.query).length > 0) {
        queryParams = req.query;
    } else if (req.url) {
        try {
            const fullUrl = req.url.startsWith('http') ? req.url : `http://localhost${req.url}`;
            const urlObj = new URL(fullUrl);
            queryParams = Object.fromEntries(urlObj.searchParams.entries());
        } catch (e) { queryParams = {}; }
    }

    const inputs = { ...queryParams, ...body };
    const prompt = inputs.q || inputs.prompt || inputs.text;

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

    if (!prompt) {
        return sendResponse(200, {
            status: "active",
            API: "GPT-4o API Chat",
            Dev: "TanjiroDev ✨🖤",
            usage: { endpoint: "/api/ai/chatgpt", parameters: ["q", "prompt"] }
        });
    }

    try {
        const bot = new ChatGPT4O();
        const response = await bot.chat(prompt);
        return sendResponse(200, {
            status: true,
            creator: "TanjiroDev ✨🖤",
            results: response
        });
    } catch (error) {
        return sendResponse(500, {
            status: false,
            creator: "TanjiroDev ✨🖤",
            error: "GPT_ERROR",
            message: error.message
        });
    }
}
