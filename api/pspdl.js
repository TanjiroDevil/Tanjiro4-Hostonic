class PSPScraper {
    constructor() {
        this.baseUrl = 'https://cdromance.org';
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
            'Referer': 'https://cdromance.org/',
            'Connection': 'keep-alive'
        };
    }

    async searchGames(query) {
        try {
            // إضافة ملمح عشوائي لتجنب الكاش والحظر
            const searchUrl = `${this.baseUrl}/?s=${encodeURIComponent(query)}&platform=psp`;
            
            const response = await axios.get(searchUrl, {
                headers: this.headers,
                timeout: 10000
            });

            const html = response.data;
            const results = [];

            // Regex مطور وأكثر مرونة لاستخراج العناصر
            // يبحث عن الرابط، الصورة، والعنوان بشكل منفصل داخل الـ item
            const itemBlockRegex = /<div class="results-item">([\s\S]*?)<\/div><\/div>/g;
            let blockMatch;

            while ((blockMatch = itemBlockRegex.exec(html)) !== null) {
                const block = blockMatch[1];
                
                const url = (block.match(/href="(https?:\/\/cdromance\.org\/psp\/[^"]+)"/) || [])[1];
                const img = (block.match(/src="([^"]+)"/) || [])[1];
                const title = (block.match(/class="results-title">([^<]+)</) || [])[1];

                if (url && title) {
                    results.push({
                        title: title.trim(),
                        url: url,
                        thumbnail: img || ""
                    });
                }
            }

            // إذا فشل الـ Regex الأول، نستخدم محاولة ثانية أبسط
            if (results.length === 0) {
                const fallbackRegex = /<a href="(https:\/\/cdromance\.org\/psp\/[^"]+)"[^>]*>.*?<img.*?src="([^"]+)".*?class="results-title">([^<]+)/gs;
                let fallbackMatch;
                while ((fallbackMatch = fallbackRegex.exec(html)) !== null) {
                    results.push({
                        title: fallbackMatch[3].trim(),
                        url: fallbackMatch[1],
                        thumbnail: fallbackMatch[2]
                    });
                }
            }

            return { 
                success: true, 
                engine: "Tanjiro-Engine",
                count: results.length, 
                results 
            };
        } catch (e) { 
            throw new Error("Target site blocked the request or changed structure."); 
        }
    }

    async getGameDetails(gameUrl) {
        try {
            const response = await axios.get(gameUrl, { 
                headers: { ...this.headers, 'Referer': this.baseUrl },
                timeout: 10000 
            });
            const html = response.data;

            const title = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1]?.replace(/<[^>]*>?/gm, '').trim() || "Unknown";
            const imgUrl = (html.match(/<div class="post-thumbnail">[\s\S]*?src="([^"]+)"/) || [])[1];
            
            // استخراج الوصف بشكل أعمق
            let description = "No description available";
            const descMatch = html.match(/<div class="entry-content">([\s\S]*?)<\/div>/);
            if (descMatch) {
                description = descMatch[1].split('<p>')[1]?.split('</p>')[0]?.replace(/<[^>]*>?/gm, '').trim() || description;
            }

            // البحث عن زر التحميل - الموقع يستخدم أحياناً روابط مباشرة وأحياناً أزرار
            const dlMatch = html.match(/href="(https:\/\/dl[^"]+download\.php\?[^"]+)"/i) || 
                            html.match(/href="([^"]+download\.php\?[^"]+)"/i);

            let base64Img = imgUrl;
            if (imgUrl && imgUrl.startsWith('http')) {
                try {
                    const imgRes = await axios.get(imgUrl, { responseType: 'arraybuffer', timeout: 5000 });
                    base64Img = `data:image/jpeg;base64,${Buffer.from(imgRes.data).toString('base64')}`;
                } catch (e) { console.log("Img conversion failed"); }
            }

            return {
                success: true,
                data: {
                    title,
                    description,
                    image: base64Img,
                    downloadUrl: dlMatch ? (dlMatch[1].startsWith('http') ? dlMatch[1] : 'https:' + dlMatch[1]) : "Link not found"
                }
            };
        } catch (e) { throw new Error("Could not fetch game details."); }
    }
}
