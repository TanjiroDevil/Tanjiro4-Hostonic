import axios from "axios";

// 1. Logic Class
class SaanviAI {
    constructor() {
        this.url = "https://ai.riple.org/";
        this.headers = {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        };
    }

    async chat(text) {
        try {
            const payload = {
                messages: [{ content: text, role: "user" }],
            };

            const response = await axios.post(this.url, payload, {
                headers: this.headers,
                responseType: "stream",
                timeout: 30000 // مهلة كافية لمعالجة الـ Stream
            });

            return new Promise((resolve, reject) => {
                let fullResponse = "";
                let isResolved = false;

                response.data.on("data", (chunk) => {
                    const lines = chunk.toString().split("\n");

                    for (let line of lines) {
                        if (line.startsWith("data: ")) {
                            let jsonString = line.slice(6).trim();

                            if (jsonString === "[DONE]") {
                                if (!isResolved) {
                                    isResolved = true;
                                    resolve(fullResponse.trim());
                                }
                                return;
                            }

                            try {
                                const parsedData = JSON.parse(jsonString);
                                const content = parsedData?.choices?.[0]?.delta?.content;
                                if (content) fullResponse += content;
                            } catch (err) {
                                // تجاهل أخطاء الـ JSON البسيطة أثناء الدفق
                            }
                        }
                    }
                });

                response.data.on("end", () => {
                    if (!isResolved) {
                        isResolved = true;
                        resolve(fullResponse.trim());
                    }
                });

                response.data.on("error", (err) => {
                    if (!isResolved) {
                        isResolved = true;
                        reject(err);
                    }
                });
            });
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

    const ai = new SaanviAI();
    const inputs = { ...req.query, ...req.body };
    const text = inputs.q || inputs.text || inputs.prompt;

    // واجهة المعلومات
    if (!text) {
        return res.status(200).send(JSON.stringify({
            status: "active",
            creator: "TanjiroDev ✨🖤",
            engine: "Saanvi-AI (Stream-to-JSON)",
            usage: {
                endpoint: "/api/ai/saanvi",
                parameters: ["q", "text"],
                example: "/api/ai/saanvi?q=من أنت؟"
            }
        }, null, 4));
    }

    try {
        const result = await ai.chat(text);
        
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
            error: "SAANVI_ERROR",
            message: error.message
        }, null, 4));
    }
}
