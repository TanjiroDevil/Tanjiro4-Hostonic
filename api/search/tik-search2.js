import axios from 'axios';

/**
 * Scraper Logic Class
 * Handles the extraction of deep links from AppsFlyer redirection pages.
 */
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
     * Builds a TikTok AppsFlyer URL based on a keyword
     * @param {string} keyword 
     * @returns {string}
     */
    buildOnelinkUrl(keyword) {
        const encodedKeyword = encodeURIComponent(keyword);
        const timestamp = Date.now();
        // This is the template based on the provided request
        return `https://snssdk1233.onelink.me/bIdt?domain_source=tiktok&af_dp=snssdk1233%3A%2F%2Fsearch%3Fkeyword%3D${encodedKeyword}%26params_url%3Dhttps%253A%252F%252Fwww.tiktok.com%252Fsearch%253Fq%253D${encodedKeyword}%26refer%3Dweb%26needlaunchlog%3D1%26ug_medium%3Dfe_component%26jump_time%3D${timestamp}%26page_name%3Dgeneral_search%26gd_label%3Dclick_wap_search%26refer%3Ddirect%26referer%3Ddirect%26utm_campaign%3Dtiktokwebother%26wid%3D7589337295473657356%26search_keyword%3D${encodedKeyword}%26search_type%3Dgeneral%26enter_from%3Dundefined_web%26enter_method%3Dnormal_search%26search_sug_type%3Dnormal_sug%26pre_click_id%3D%26vidab%3D70508271%252C74894692%252C74994673%252C75005877%252C75077941%252C75158103%252C75204947%252C70860576%252C73004916%252C73281058%252C73281067%252C73282888%252C73549932%252C73841972%252C74276214%252C74276218%252C74736088%26seo_vidab%3D%26release%3D1.2.0.1953%26traffic_type%3Dno_referrer&pid=tiktokwebother&jump_time=${timestamp}&af_ad=click_wap_search&af_siteid=mobile&c=general_search&af_c_id=general_search&af_adset=direct&af_ad_id=no_referrer&vidab=70508271%252C74894692%252C74994673%252C75005877%252C75077941%252C75158103%252C75204947%252C70860576%252C73004916%252C73281058%252C73281067%252C73282888%252C73549932%252C73841972%252C74276214%252C74276218%252C74736088&seo_vidab=&release=1.2.0.1953&utm_campaign=tiktokwebother_gs_undefined&canonical=https%3A%2F%2Fwww.tiktok.com%2Fsearch&wid=7589337295473657356`;
    }

    /**
     * Extracts variables from the HTML script content using Regex
     * @param {string} html 
     * @returns {object}
     */
    extractData(html) {
        const results = {};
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

        if (!results.package_name && results.full_package_name) {
            const full_package_name = results.full_package_name;
            const index_of_last_dash = full_package_name.lastIndexOf('-');
            results.package_name = index_of_last_dash < 0 ? full_package_name : full_package_name.slice(0, index_of_last_dash);
        }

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
     * @param {string} input - Can be a URL or a keyword
     * @returns {Promise<object>}
     */
    async scrape(input) {
        try {
            if (!input) throw new Error('Input (URL or Keyword) is required');
            
            let targetUrl = input;
            if (!input.startsWith('http')) {
                targetUrl = this.buildOnelinkUrl(input);
            }

            const response = await this.axiosInstance.get(targetUrl);
            const data = this.extractData(response.data);

            if (!data.app_link) {
                throw new Error('Failed to extract data. The keyword might be invalid or the service is temporarily blocked.');
            }

            return {
                success: true,
                query: input,
                target_url: targetUrl,
                timestamp: new Date().toISOString(),
                data
            };
        } catch (error) {
            return {
                success: false,
                query: input,
                error: error.message || 'An unexpected error occurred during scraping'
            };
        }
    }
}

/**
 * Vercel Serverless Function Handler
 */
export default async function handler(req, res) {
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

    const inputs = { ...req.query, ...req.body };
    const query = inputs.q || inputs.url;

    if (!query) {
        const info = {
            status: "online",
            engine: "Tanjiro-Engine",
            usage: {
                endpoint: "/api",
                method: "GET or POST",
                params: {
                    q: "Keyword to search (e.g. anime)",
                    url: "Direct AppsFlyer URL (optional)"
                },
                example: `${req.headers.host || 'tanjirodev.online'}/api?q=anime`
            },
            author: "TanjiroDev"
        };
        return res.status(200).send(JSON.stringify(info, null, 4));
    }

    const scraper = new TikTokScraper();
    const result = await scraper.scrape(query);

    const statusCode = result.success ? 200 : 400;
    res.status(statusCode).send(JSON.stringify(result, null, 4));
              }
              
