import axios from "axios";
import cheerio from "cheerio";

export default async function handler(req, res) {
    if (req.method !== "GET") {
        return res.status(405).json({
            status: false,
            creator: "TanjiroDev ✨",
            error: "Method Not Allowed",
        });
    }

    const { prompt } = req.query;

    if (!prompt) {
        return res.status(400).json({
            status: false,
            creator: "TanjiroDev ✨",
            error: "Bad Request: Missing 'prompt' parameter",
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

        // جلب الصورة الحقيقية
        const imageResponse = await axios.get(imageUrl, { 
            responseType: 'arraybuffer',
            headers: { 'User-Agent': 'Mozilla/5.0' } 
        });

        res.setHeader("Content-Type", "image/jpeg");
        res.setHeader("Cache-Control", "public, max-age=86400"); // تخزين مؤقت ليوم
        return res.send(Buffer.from(imageResponse.data));

    } catch (error) {
        console.error("Error generating image:", error.message);
        return res.status(500).json({
            status: false,
            creator: "TanjiroDev ✨",
            error: "Internal Server Error",
        });
    }
}

async function getImageUrl(query) {
    // نستخدم محرك بحث الصور الخاص بالموقع
    const searchUrl = `https://prompthero.com/search?q=${encodeURIComponent(query)}`;

    try {
        const { data } = await axios.get(searchUrl, {
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36",
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8"
            }
        });

        const $ = cheerio.load(data);
        let results = [];

        // محاولة جلب الصور من الـ Grid الخاص بالموقع
        $('img.prompt-target-image, img.card-img-top').each((_, el) => {
            const src = $(el).attr('data-src') || $(el).attr('src');
            if (src && src.includes('http')) {
                results.push(src);
            }
        });

        // إذا لم نجد في الكلاسات المحددة، نبحث عن أي صورة كبيرة
        if (results.length === 0) {
            $('img').each((_, el) => {
                const src = $(el).attr('src');
                if (src && src.includes('images.prompthero.com')) {
                    results.push(src);
                }
            });
        }

        return results.length > 0 ? results[0] : null;
    } catch (error) {
        console.error('Scraping error:', error.message);
        return null;
    }
}
