import axios from 'axios';

class TikTokScraper {
    constructor() {
        this.axiosInstance = axios.create({
            headers: {
                'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.34 Mobile Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9',
            },
            timeout: 10000,
        });
    }

    /**
     * Extracts variables from the HTML script content using Regex
     * @param {string} html 
     * @returns {object}
     */
    extractData(html) {
        const results = {};
        
        // Improved Regex patterns to handle both single and double quotes
        const patterns = {
            app_link: /var app_link\s*=\s*['"](.*?)['"];/,
            full_package_name: /var full_package_name\s*=\s*['"](.*?)['"];/,
            package_name: /var package_name\s*=\s*['"](.*?)['"];/,
            store_link: /var store_link\s*=\s*['"](.*?)['"];/,
            referrer: /var referrer\s*=\s*['"](.*?)['"];/
        };

        for (const [key, pattern] of Object.entries(patterns)) {
            const match = html.match(pattern);
            results[key] = match ? match[1] : null;
        }

        // Logic from the original script to determine package_name if not directly found
        if (!results.package_name && results.full_package_name) {
            const full_package_name = results.full_package_name;
            const index_of_last_dash = full_package_name.lastIndexOf('-');
            results.package_name = index_of_last_dash < 0 ? full_package_name : full_package_name.slice(0, index_of_last_dash);
        }

        // Construct intentUrl if possible
        if (results.app_link && results.package_name) {
            const parts = results.app_link.split('://');
            const scheme = parts.shift();
            const data = parts.join('://');
            const appsflyer_click_ts = Date.now();
            const store_link_encoded = encodeURI(results.store_link || '');
            
            results.intentUrl = `intent://${data}#Intent;scheme=${scheme};package=${results.package_name};S.browser_fallback_url=${store_link_encoded};S.market_referrer=${results.referrer || ''};l.appsflyer_click_ts=${appsflyer_click_ts};end`;
        }

        return results;
    }

    /**
     * Main scrape function
     * @param {string} url 
     * @returns {Promise<object>}
     */
    async scrape(url) {
        try {
            if (!url) throw new Error('URL is required');
            if (!url.includes('onelink.me')) throw new Error('Invalid URL. Must be a onelink.me URL');

            const response = await this.axiosInstance.get(url);
            const data = this.extractData(response.data);

            if (!data.app_link) {
                throw new Error('Failed to extract data from the provided URL');
            }

            return {
                success: true,
                timestamp: new Date().toISOString(),
                data
            };
        } catch (error) {
            return {
                success: false,
                error: error.message || 'An unexpected error occurred during scraping'
            };
        }
    }
}

/**
 * Vercel Serverless Function Handler
 */
export default async function handler(req, res) {
    // Set CORS Headers
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader(
        'Access-Control-Allow-Headers',
        'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
    );
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');
    res.setHeader('Content-Type', 'application/json');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    // Merge query and body inputs
    const inputs = { ...req.query, ...req.body };
    const { url } = inputs;

    // Show info page if no URL is provided
    if (!url) {
        const info = {
            status: "online",
            engine: "Tanjiro-Engine",
            usage: {
                endpoint: "/api",
                method: "GET or POST",
                params: {
                    url: "The AppsFlyer onelink.me URL to scrape"
                },
                example: `${req.headers.host || 'localhost'}/api?url=https://snssdk1233.onelink.me/bIdt?...`
            },
            author: "TanjiroDev"
        };
        return res.status(200).send(JSON.stringify(info, null, 4));
    }

    const scraper = new TikTokScraper();
    const result = await scraper.scrape(url);

    const statusCode = result.success ? 200 : 400;
    res.status(statusCode).send(JSON.stringify(result, null, 4));
}
