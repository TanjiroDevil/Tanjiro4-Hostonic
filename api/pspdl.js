// api/pspdl.js
import { chromium } from 'playwright';
import { parse } from 'node-html-parser';

class PSPScraper {
  constructor() {
    this.cookies = [
      { name: 'theme', value: 'light', domain: '.cdromance.org' },
      { name: 'PHPSESSID', value: 'c845e6a83c4e6d375a6cfc10990c14d6', domain: '.cdromance.org' },
      { name: 'downloaded-27515', value: '1', domain: '.cdromance.org' },
      { name: 'downloaded-279245', value: '1', domain: '.cdromance.org' },
      { name: 'downloaded-7867', value: '1', domain: '.cdromance.org' },
      { name: 'downloaded-171967', value: '1', domain: '.cdromance.org' }
    ];
  }

  async initBrowser() {
    this.browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu'
      ]
    });
    this.context = await this.browser.newContext({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36',
      viewport: { width: 1366, height: 768 },
      extraHTTPHeaders: {
        'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
        'Sec-Ch-Ua': '"Chromium";v="146", "Not-A.Brand";v="24"',
        'Sec-Ch-Ua-Mobile': '?0',
        'Sec-Ch-Ua-Platform': '"Windows"'
      }
    });
    
    await this.context.addCookies(this.cookies);
    return await this.context.newPage();
  }

  async searchGames(query) {
    const page = await this.initBrowser();
    try {
      console.log('🔍 Browser searching:', query);
      
      const searchUrl = `https://cdromance.org/?s=${encodeURIComponent(query)}&platform=psp`;
      console.log('🌐 Navigating to:', searchUrl);
      
      await page.goto(searchUrl, { 
        waitUntil: 'networkidle',
        timeout: 30000 
      });

      // انتظار تحميل النتائج
      await page.waitForTimeout(3000);
      
      // جلب HTML كامل بعد التحميل
      const html = await page.content();
      console.log('📄 HTML length:', html.length);
      
      const root = parse(html);
      
      const games = [];
      
      // البحث الذكي في الصفحة كاملة
      const allLinks = await page.$$eval('a', links => 
        links.map(link => ({
          href: link.href,
          text: link.textContent?.trim(),
          title: link.title
        })).filter(link => 
          link.text && (
            link.text.toLowerCase().includes('psp') || 
            link.href.includes('psp') ||
            link.text.length > 5
          )
        )
      );

      console.log('🔗 Found links:', allLinks.length);

      // فلترة نتائج Naruto
      const narutoGames = allLinks.filter(link => 
        link.text.toLowerCase().includes(query.toLowerCase()) ||
        link.href.includes(query.toLowerCase())
      );

      for (const link of narutoGames.slice(0, 20)) {
        if (link.href.includes('cdromance.org')) {
          // جلب معلومات الصورة
          const image = await page.evaluate((url) => {
            const img = Array.from(document.images).find(i => 
              i.src && (
                i.src.includes('cover') || 
                i.src.includes('thumb') || 
                i.parentElement?.querySelector('a[href="' + url + '"]')
              )
            );
            return img?.src || null;
          }, link.href);

          games.push({
            title: link.text || link.title || 'N/A',
            url: link.href,
            image: image || null,
            description: 'PSP Game - Click for details'
          });
        }
      }

      console.log('✅ Found games:', games.length);
      
      return {
        success: true,
        query,
        total_results: games.length,
        games,
        debug: { 
          html_length: html.length,
          total_links: allLinks.length,
          naruto_matches: narutoGames.length
        }
      };

    } catch (error) {
      console.error('❌ Search error:', error.message);
      return { success: false, error: error.message };
    } finally {
      await page.close();
    }
  }

  async getGameDetails(gameUrl) {
    const page = await this.initBrowser();
    try {
      console.log('🔗 Browser fetching details:', gameUrl);
      
      await page.goto(gameUrl, { 
        waitUntil: 'networkidle',
        timeout: 30000 
      });

      await page.waitForTimeout(3000);
      
      // انتظار تحميل المحتوى الديناميكي
      await page.waitForSelector('body', { timeout: 5000 });

      const html = await page.content();
      const root = parse(html);

      // استخراج البيانات بـ Playwright APIs
      const title = await page.$eval('h1, .post-title, [class*="title"]', el => 
        el.textContent?.trim() || document.title.replace('CDRomance - ', '')
      ) || 'N/A';

      const description = await page.$eval('.entry-content p, .game-desc, .description', el => 
        el.textContent?.trim().substring(0, 500) || 'No description'
      ) || 'No description';

      // البحث عن رابط التحميل
      const downloadUrl = await page.$eval('a[href*="download.php"], a[href*="dl"]', el => el.href) || null;

      // الصورة الرئيسية
      const image = await page.$eval('.wp-post-image, img[src*="cover"], .game-cover img', el => el.src) || null;

      console.log('✅ Extracted:', { title, downloadUrl: !!downloadUrl, image: !!image });

      return {
        success: true,
        title,
        description,
        image,
        download_url: downloadUrl,
        platform: 'PSP'
      };

    } catch (error) {
      console.error('❌ Details error:', error.message);
      return { success: false, error: error.message };
    } finally {
      await page.close();
    }
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
    }
  }
}

const scraper = new PSPScraper();

export default async function handler(req, res) {
  let queryParams = {};
  if (req.query) queryParams = req.query;
  else if (req.url) {
    try {
      const urlObj = new URL(req.url, `http://${req.headers?.host || 'localhost'}`);
      queryParams = Object.fromEntries(urlObj.searchParams.entries());
    } catch (e) {}
  }

  let body = {};
  if (req.body) {
    try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } 
    catch (e) {}
  }

  const query = queryParams.q || queryParams.search || body.q || body.search;
  const gameUrl = queryParams.url || queryParams.game || body.url || body.game;

  const commonHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'X-Powered-By': 'Tanjiro-Engine',
    'Content-Type': 'application/json; charset=utf-8'
  };

  const sendResponse = (statusCode, payload) => {
    const bodyString = JSON.stringify(payload, null, 4);
    if (typeof Response !== 'undefined') {
      return new Response(bodyString, { status: statusCode, headers: commonHeaders });
    }
    if (res && typeof res.status === 'function') {
      Object.entries(commonHeaders).forEach(([k, v]) => res.setHeader(k, v));
      res.status(statusCode).send(bodyString);
    }
  };

  if (req.method === 'OPTIONS') return sendResponse(200, {});

  if (!query && !gameUrl) {
    return sendResponse(200, { 
      status: 'active ✅ - Playwright Edition',
      name: 'PSP Games Scraper v3.0',
      usage: '?q=naruto',
      powered_by: 'Playwright + Tanjiro-Engine',
      dev: 'Tanjiro ✨'
    });
  }

  try {
    let result;
    if (query) {
      result = await scraper.searchGames(query);
    } else if (gameUrl) {
      result = await scraper.getGameDetails(gameUrl);
    } else {
      return sendResponse(400, { success: false, error: 'Use ?q=query or ?url=game_url' });
    }

    return sendResponse(200, { status: 'success', ...result, dev: 'Tanjiro ✨' });

  } catch (error) {
    console.error('💥 Error:', error);
    return sendResponse(500, { success: false, error: error.message });
  }
}
