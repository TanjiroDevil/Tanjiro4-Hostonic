export default async function handler(req, res) {
    try {
        // Headers
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "*");
        res.setHeader("X-Powered-By", "Tanjiro-Engine");
        res.setHeader("Content-Type", "application/json");

        if (req.method === "OPTIONS") {
            return res.status(200).end();
        }

        // 🔒 SAFE body parsing
        let body = {};
        if (req.method === "POST") {
            try {
                body = typeof req.body === "object" && req.body !== null
                    ? req.body
                    : {};
            } catch {
                body = {};
            }
        }

        const url =
            req.query?.url ||
            body.url ||
            null;

        // 🧾 Info page (NO scraping)
        if (!url) {
            return res.status(200).end(JSON.stringify({
                status: "online",
                service: "yt-info",
                runtime: "vercel-serverless",
                usage: {
                    query: "/api/yt-info?url=YOUTUBE_URL",
                    body: { url: "YOUTUBE_URL" }
                }
            }, null, 4));
        }

        // ⛔ Do NOT instantiate class before this point
        const scraper = new YTInfoScraper();
        const data = await scraper.fetchInfo(url);

        return res.status(200).end(JSON.stringify({
            success: true,
            data
        }, null, 4));

    } catch (err) {
        // 🧯 Global crash catcher
        return res.status(500).end(JSON.stringify({
            success: false,
            error: err.message || "Internal Server Error"
        }, null, 4));
    }
}
