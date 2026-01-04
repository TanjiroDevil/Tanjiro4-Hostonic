import axios from "axios";
import cheerio from "cheerio";

export default async function handler(req, res) {
    if (req.method !== "GET") {
        return res.status(405).json({ status: false, error: "Method Not Allowed" });
    }

    const { prompt } = req.query;

    if (!prompt) {
        return res.status(400).json({
            status: false,
            creator: "TanjiroDev ✨",
            error: "Missing 'prompt' parameter",
        });
    }

    try {
        const imageUrl = await getImageUrl(prompt);
        
        if (!imageUrl) {
            return res.status(404).json({
                status: false,
                creator: "TanjiroDev ✨",
                error: "No image found for this prompt",
            });
        }

        const imageResponse = await axios.get(imageUrl, { 
            responseType: 'arraybuffer',
            headers: { 
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36' 
            }
        });

        res.setHeader("Content-Type", "image/jpeg");
        return res.send(Buffer.from(imageResponse.data));

    } catch (error) {
        return res.status(500).json({
            status: false,
            creator: "TanjiroDev ✨",
            error: "Internal Server Error",
        });
    }
}

async function getImageUrl(query) {
    try {
        // محاولة جلب صورة من مصدر AI مستقر
        const searchUrl = `https://www.lexica.art/?q=${encodeURIComponent(query)}`;
        const { data } = await axios.get(`https://lexica.art/api/v1/search?q=${encodeURIComponent(query)}`);
        
        // Lexica API تعطي نتائج ممتازة لصور الـ AI
        if (data && data.images && data.images.length > 0) {
            return data.images[0].src; 
        }

        // خيار احتياطي (Fallback) من PromptHero إذا فشل الأول
        const heroUrl = `https://prompthero.com/search?q=${encodeURIComponent(query)}`;
        const response = await axios.get(heroUrl, {
            headers: { "User-Agent": "Mozilla/5.0" }
        });
        const $ = cheerio.load(response.data);
        const fallbackImg = $('img.prompt-target-image').attr('src') || $('img').filter((i, el) => $(el).attr('src')?.includes('images.prompthero.com')).attr('src');
        
        return fallbackImg || null;

    } catch (error) {
        console.error('Search error:', error.message);
        return null;
    }
}
