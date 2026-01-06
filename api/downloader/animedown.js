import axios from "axios";
import * as cheerio from "cheerio";

// 1. Logic Class
class NontonAnime {
    constructor() {
        this.base = {
            latest: "https://nontonanime.live/",
            orderAnime: "https://nontonanime.live/anime/?status&type&order",
            search: "https://nontonanime.live/?s="
        };
        this.headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        };
    }

    async getLatest() {
        const { data } = await axios.get(this.base.latest, { headers: this.headers });
        const $ = cheerio.load(data);
        const animeList = [];
        $(".listupd.normal .bsx a").each((_, el) => {
            animeList.push({
                title: $(el).attr("title"),
                url: $(el).attr("href"),
                episode: $(el).find(".bt .epx").text().trim(),
                thumbnail: $(el).find(".lazyload").attr("data-src") || $(el).find("img").attr("src")
            });
        });
        return animeList;
    }

    async search(q) {
        const { data } = await axios.get(this.base.search + encodeURIComponent(q), { headers: this.headers });
        const $ = cheerio.load(data);
        const results = [];
        $(".bsx a").each((_, el) => {
            results.push({
                title: $(el).attr("title"),
                url: $(el).attr("href"),
                episode: $(el).find(".bt .epx").text().trim(),
                thumbnail: $(el).find(".lazyload").attr("data-src") || $(el).find("img").attr("src")
            });
        });
        return results;
    }

    async getDetails(url) {
        const { data } = await axios.get(url, { headers: this.headers });
        const $ = cheerio.load(data);
        return {
            title: $("h1.entry-title").text().trim(),
            synopsis: $(".entry-content p").text().trim(),
            genres: $(".genxed a").map((_, el) => $(el).text().trim()).get(),
            episodes: $(".eplister ul li").map((_, el) => ({
                number: $(el).find(".epl-num").text().trim(),
                title: $(el).find(".epl-title").text().trim(),
                link: $(el).find("a").attr("href")
            })).get()
        };
    }

    async getDownload(url) {
        const { data } = await axios.get(url, { headers: this.headers });
        const $ = cheerio.load(data);
        const links = [];
        $(".mirror option").each((_, el) => {
            const encodedValue = $(el).attr("value");
            if (encodedValue) {
                const decoded = Buffer.from(encodedValue, "base64").toString("utf-8");
                links.push({
                    server: $(el).text().trim(),
                    link: decoded.includes("<iframe") ? cheerio.load(decoded)("iframe").attr("src") : decoded
                });
            }
        });
        return links;
    }
}

// 2. API Handler
export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    const scraper = new NontonAnime();
    const { action, query, url } = { ...req.query, ...req.body };

    try {
        let result;
        switch (action) {
            case 'search':
                result = await scraper.search(query);
                break;
            case 'details':
                result = await scraper.getDetails(url);
                break;
            case 'download':
                result = await scraper.getDownload(url);
                break;
            default:
                result = await scraper.getLatest();
        }

        return res.status(200).send(JSON.stringify({
            status: true,
            creator: "TanjiroDev ✨🖤",
            results: result
        }, null, 4));

    } catch (error) {
        return res.status(500).send(JSON.stringify({
            status: false,
            creator: "TanjiroDev ✨🖤",
            error: error.message
        }, null, 4));
    }
}
