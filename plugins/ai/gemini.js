import { GoogleGenAI } from '@google/genai';
import { verifyAuth } from './middleware/_auth.js';
import { checkQuota } from './middleware/_quota.js';
import { checkRateLimit } from './utils/_rateLimit.js';

export const config = {
    maxDuration: 60,
};

class GeminiAPI {
    constructor({ apiKey, model = 'gemini-2.5-flash' } = {}) {
        this.apiKey = apiKey || process.env.GEMINI_API_KEY || '';
        this.model = model;
        this.ai = this.apiKey ? new GoogleGenAI({ apiKey: this.apiKey }) : null;
    }

    ensureClient() {
        if (!this.ai) {
            throw new Error('Missing GEMINI_API_KEY');
        }
        return this.ai;
    }

    async chat(prompt, options = {}) {
        const ai = this.ensureClient();
        const {
            model = this.model,
            history = [],
            systemInstruction,
            tools,
            thinkingConfig,
            imageParts,
            functionResponses,
        } = options;

        const requestConfig = {};
        if (systemInstruction) requestConfig.systemInstruction = systemInstruction;
        if (tools) requestConfig.tools = tools;
        if (thinkingConfig) requestConfig.thinkingConfig = thinkingConfig;

        const session = ai.chats.create({
            model,
            history,
            config: Object.keys(requestConfig).length > 0 ? requestConfig : undefined,
        });

        let messagePayload = prompt;
        if (functionResponses) {
            messagePayload = functionResponses;
        } else if (Array.isArray(imageParts) && imageParts.length > 0) {
            messagePayload = [
                { text: prompt || 'What is in this image?' },
                ...imageParts,
            ];
        }

        const response = await session.sendMessage({ message: messagePayload });
        return {
            text: response.text || '',
            candidates: response.candidates,
            functionCalls: response.functionCalls || [],
            usageMetadata: response.usageMetadata,
            history: session.getHistory ? session.getHistory() : history,
        };
    }

    async generate(options = {}) {
        const ai = this.ensureClient();
        const {
            model = this.model,
            contents,
            systemInstruction,
            tools,
            thinkingConfig,
        } = options;

        if (!contents) {
            throw new Error('Missing required field: contents');
        }

        const requestConfig = {};
        if (systemInstruction) requestConfig.systemInstruction = systemInstruction;
        if (tools) requestConfig.tools = tools;
        if (thinkingConfig) requestConfig.thinkingConfig = thinkingConfig;

        const response = await ai.models.generateContent({
            model,
            contents,
            config: Object.keys(requestConfig).length > 0 ? requestConfig : undefined,
        });

        return {
            text: response.text || '',
            candidates: response.candidates,
            functionCalls: response.functionCalls || [],
            usageMetadata: response.usageMetadata,
        };
    }
}

function getClientIp(req) {
    const forwarded = req.headers?.['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) {
        return forwarded.split(',')[0].trim();
    }
    return req.socket?.remoteAddress || 'unknown';
}

function mapErrorStatus(error) {
    const msg = String(error?.message || '');
    if (msg.includes('Missing GEMINI_API_KEY')) return 500;
    if (msg.toLowerCase().includes('api key')) return 401;
    if (msg.toLowerCase().includes('quota')) return 429;
    if (msg.includes('thought_signature')) return 400;
    return 500;
}

const endpoint = {
    description: 'Gemini AI Chat',
    method: 'GET',
    parameters: [{ name: 'prompt', required: true, description: 'النص المطلوب.' }],
    handler: async (req, res) => {
        const isPost = req.method === 'POST';
        const body = isPost && req.body && typeof req.body === 'object' ? req.body : {};
        const prompt = isPost ? body.prompt ?? body.message : req.query?.prompt;

        if (!isPost && !prompt) {
            return res.status(200).json({
                status: 'active',
                usage: '/api/ai/gemini?prompt=مرحبا',
            });
        }

        const rateLimit = checkRateLimit(req);
        if (!rateLimit.allowed) {
            return res.status(429).json({
                status: false,
                error: 'RATE_LIMIT',
                message: 'Please slow down. Try again in a minute.',
            });
        }

        const model = body.model || 'gemini-2.5-flash';
        const modelTier = String(model).includes('pro') ? 'pro' : 'lite';
        const authResult = await verifyAuth(req);

        if (modelTier === 'pro' && authResult?.error) {
            return res.status(authResult.status || 401).json({
                status: false,
                error: 'AUTH_REQUIRED',
                message: authResult.error,
                requiresAuth: true,
            });
        }

        const userId = authResult?.userId || `guest_${getClientIp(req)}`;
        const isGuest = !authResult?.userId;

        if (!isGuest) {
            const quotaResult = await checkQuota(userId, modelTier);
            if (!quotaResult?.allowed) {
                return res.status(429).json({
                    status: false,
                    error: 'QUOTA_EXCEEDED',
                    message: quotaResult?.error || 'Quota exceeded',
                    resetAt: quotaResult?.resetAt,
                    limits: quotaResult?.limits,
                });
            }
        }

        const client = new GeminiAPI({ model });

        try {
            if (isPost && body.action === 'generate') {
                const result = await client.generate(body);
                return res.status(200).json({
                    status: true,
                    response: result.text,
                    data: result,
                });
            }

            if (isPost && body.action === 'chat') {
                if (!body.message && !body.functionResponses) {
                    return res.status(400).json({
                        status: false,
                        error: 'BAD_REQUEST',
                        message: 'Missing required field: message or functionResponses',
                    });
                }
                const result = await client.chat(body.message || '', body);
                return res.status(200).json({
                    status: true,
                    response: result.text,
                    data: result,
                });
            }

            if (!prompt) {
                return res.status(400).json({
                    status: false,
                    error: 'BAD_REQUEST',
                    message: 'Missing required field: prompt',
                });
            }

            const result = await client.chat(prompt, body);
            return res.status(200).json({
                status: true,
                response: result.text,
            });
        } catch (e) {
            const statusCode = mapErrorStatus(e);
            return res.status(statusCode).json({
                status: false,
                error: 'GEMINI_ERROR',
                message: e.message,
            });
        }
    },
};

export { GeminiAPI };
export default endpoint;
