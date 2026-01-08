import axios from "axios";
import * as cheerio from "cheerio";
import FormData from "form-data";
import https from "https";

class ChatGPT4O {
    constructor() {
        this.baseUrl = "https://chatgpt4o.one/";
        this.agent = new https.Agent({ 
            rejectUnauthorized: false,
            keepAlive: true 
        });
    }

    async getNonce() {
        try {
            // محاكاة كاملة لترويسات المتصفح عند الدخول لأول مرة
            const response = await axios.get(this.baseUrl, {
                httpsAgent: this.agent,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
                    'Accept-Language': 'ar,en-US;q=0.9,en;q=0.8',
                    'Accept-Encoding': 'gzip, deflate, br',
                    'Upgrade-Insecure-Requests': '1',
                    'Sec-Fetch-Dest': 'document',
                    'Sec-Fetch-Mode': 'navigate',
                    'Sec-Fetch-Site': 'none',
                    'Sec-Fetch-User': '?1',
                    'Cache-Control': 'max-age=0'
                },
                timeout: 20000
            });

            const $ = cheerio.load(response.data);
            const nonce = $("div.wpaicg-chat-shortcode").attr("data-nonce");
            
            // استخراج الكوكيز إذا وجدت (مهم جداً لتجاوز الحماية في Netlify)
            const cookies = response.headers['set-cookie'];
            
            return { nonce, cookies };
        } catch (error) {
            return { nonce: null, cookies: null };
        }
    }

    async chat(msg) {
        const { nonce, cookies } = await this.getNonce();
        if (!nonce) throw new Error("Failed to get nonce (Security Block).");

        const formData = new FormData();
        formData.append("_wpnonce", nonce);
        formData.append("post_id", 11);
        formData.append("url", "https://chatgpt4o.one/");
        formData.append("action", "wpaicg_chat_shortcode_message");
        formData.append("message", msg);
        formData.append("bot_id", 0);
        formData.append("chatbot_identity", "shortcode");
        formData.append("wpaicg_chat_history", "[]");
        formData.append("wpaicg_chat_client_id", Math.random().toString(36).substring(2, 12));

        try {
            const { data } = await axios.post(
                "https://chatgpt4o.one/wp-admin/admin-ajax.php",
                formData,
                {
                    httpsAgent: this.agent,
                    headers: {
                        ...formData.getHeaders(),
                        "User-Agent": 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                        "Origin": "https://chatgpt4o.one",
                        "Referer": "https://chatgpt4o.one/",
                        "X-Requested-With": "XMLHttpRequest",
                        "Cookie": cookies ? cookies.join('; ') : "" // إرسال الكوكيز التي حصلنا عليها
                    },
                    timeout: 30000
                }
            );
            return data;
        } catch (error) {
            throw new Error(error.message);
        }
    }
}

export default async function handler(req, res) {
    // منطق استقبال المدخلات الموحد (Vercel & Netlify)
    let body = {};
    if (req.body) {
        try {
            body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
        } catch(e) {}
    }

    let queryParams = {};
    if (req.query && Object.keys(req.query).length > 0) {
        queryParams = req.query;
    } else if (req.url) {
        try {
            const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
            queryParams = Object.fromEntries(urlObj.searchParams.entries());
        } catch(e) {}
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

    if (req.method === 'OPTIONS') return sendResponse(200, { ok: true });

    if (!prompt) {
        return sendResponse(200, {
            status: "active",
            usage: { example: "?q=hello" }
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
            error: "GPT_ERROR",
            message: error.message
        });
    }
}
