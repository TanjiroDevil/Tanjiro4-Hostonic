const https = require('https');

class GeminiAPI {
    constructor({ apiKey, model } = {}) {
        this.apiKey = apiKey || process.env.GEMINI_API_KEY || '';
        this.model = model || process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    }

    async chat(prompt, options = {}) {
        if (!this.apiKey) {
            throw new Error('Missing GEMINI_API_KEY');
        }

        const model = options.model || this.model;
        const bodyObj = {
            contents: [
                {
                    parts: [{ text: prompt }],
                },
            ],
        };

        if (options.systemInstruction) {
            bodyObj.systemInstruction = {
                parts: [{ text: options.systemInstruction }],
            };
        }

        const payload = JSON.stringify(bodyObj);
        const path = `/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(this.apiKey)}`;

        return new Promise((resolve, reject) => {
            const req = https.request(
                {
                    hostname: 'generativelanguage.googleapis.com',
                    path,
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Content-Length': Buffer.byteLength(payload),
                    },
                },
                (res) => {
                    let raw = '';
                    res.on('data', (chunk) => {
                        raw += chunk;
                    });
                    res.on('end', () => {
                        try {
                            const json = JSON.parse(raw);
                            if (res.statusCode >= 400) {
                                return reject(new Error(json?.error?.message || `HTTP ${res.statusCode}`));
                            }
                            const text =
                                json?.candidates?.[0]?.content?.parts
                                    ?.map((p) => p.text)
                                    .filter(Boolean)
                                    .join('') || '';
                            if (!text) {
                                return reject(new Error('Empty response from Gemini API'));
                            }
                            resolve(text);
                        } catch (err) {
                            reject(err);
                        }
                    });
                }
            );

            req.on('error', reject);
            req.write(payload);
            req.end();
        });
    }
}

module.exports = {
    description: 'Gemini AI Chat',
    method: 'GET',
    parameters: [{ name: 'prompt', required: true, description: 'النص المطلوب.' }],
    handler: async (req, res) => {
        const prompt = req.query?.prompt || req.body?.prompt;
        if (!prompt) {
            return res.status(200).json({ status: 'active', usage: '/api/ai/gemini?prompt=مرحبا' });
        }
        try {
            const answer = await new GeminiAPI().chat(prompt, {
                model: req.query?.model || req.body?.model,
                systemInstruction: req.body?.systemInstruction,
            });
            return res.status(200).json({ status: true, response: answer });
        } catch (e) {
            return res.status(500).json({ status: false, error: 'GEMINI_ERROR', message: e.message });
        }
    },
};
