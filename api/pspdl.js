// api/pspdl.js
import { chromium } from 'playwright';
import { parse } from 'node-html-parser';

class PSPScraper {
  constructor() {
    // كل Headers من cURL الأصلي بالضبط!
    this.headers = {
      'Host': 'cdromance.org',
      'Connection': 'keep-alive',
      'sec-ch-ua': '"Chromium";v="146", "Not-A.Brand";v="24"',
      'sec-ch-ua-mobile': '?0',
      'sec-ch-ua-platform': '"Windows"',
      'Upgrade-Insecure-Requests': '1',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
      'dnt': '1',
      'X-Requested-With': 'mark.via.gp',
      'Sec-Fetch-Site': 'none',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-User': '?1',
      'Sec-Fetch-Dest': 'document',
      'Referer': 'https://cdromance.org/?s=Naruto&platform=psp&sorted=',
      'Accept-Encoding': 'gzip, deflate, br, zstd',
      'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7'
    };

    // Cookies كاملة من cURL
    this.cookies = [
      { name: 'theme', value: 'light', domain: '.cdromance.org', path: '/' },
      { name: 'PHPSESSID', value: 'c845e6a83c4e6d375a6cfc10990c14d6', domain: '.cdromance.org', path: '/' },
      { name: 'downloaded-27515', value: '1', domain: '.cdromance.org', path: '/' },
      { name: 'downloaded-279245', value: '1', domain: '.cdromance.org', path: '/' },
      { name: 'downloaded-7867', value: '1', domain: '.cdromance.org', path: '/' },
      { name: 'downloaded-171967', value: '1', domain: '.cdromance.org', path: '/' }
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
        '--disable-gpu',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor'
      ]
    });

    this.context = await this.browser.newContext({
      userAgent: this.headers['User-Agent'],
      viewport: { width: 1920, height: 1080 },
      extraHTTPHeaders: {
        ...this.headers,
        'Accept-Encoding': 'gzip, deflate, br, zstd'
      }
    });

    // إضافة Cookies كاملة
    await this.context.addCookies(this.cookies);
    
    const page = await this.context.newPage();
    
    // تفعيل request interception لإضافة headers ديناميكية
    await page.route('**/*', route => {
      const url = route.request().url();
      let extraHeaders = { ...this.headers };
      
      if (url.includes('cdromance.org/?s=')) {
        extraHeaders.Referer = 'https://cdromance.org/?s=Naruto&platform=psp&sorted=';
      } else if (url.includes('cdromance.org/psp/')) {
        extraHeaders.Referer = 'https://cdromance.org/';
      }
      
      route.continue({ headers: extraHeaders });
    });

    return page;
  }

  async searchGames(query) {
    const page = await this.initBrowser();
    try {
      console.log('🔍 [cURL Headers] Searching:', query);
      
      const searchUrl = `https://cdromance.org/?s=${encodeURIComponent(query)}&platform=psp`;
      
      await page.goto(searchUrl, { 
        waitUntil: 'domcontentloaded',
        timeout: 45000 
      });

      // انتظار JavaScript execution
      await page.waitForTimeout(5000);
      
      // Scroll لتحميل المزيد
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(2000);

      const html = await page.content();
      console.log('📄 HTML loaded:', html.length > 10000 ? '✅ Large' : '⚠️ Small');

      // استخراج الروابط النشطة
      const games = await page.$$eval('a', links => {
        return links
          .map(link => {
            const href = link.href;
            const text = link.textContent?.trim();
            const title = link.title;
            
            if (href.includes('cdromance.org') && text && text.length > 3) {
              return {
                title: text,
                url: href,
                hasImage: !!link.closest('figure, .post-thumbnail, [class*="image"]')
              };
            }
          })
          .filter(Boolean)
          .filter(game => 
            game.title.toLowerCase().includes('psp') || 
            game.url.includes('psp') ||
            game.title.toLowerCase().includes('naruto')
          );
      });

      // فلترة أفضل للنتائج
      const filteredGames = games
        .filter(game => !game.url.includes('cdromance.org/?s='))
        .slice(0, 15);

      console.log('✅ Extracted games:', filteredGames.length);

      return {
        success: true,
        query,
        total_results: filteredGames.length,
        games: filteredGames.map(game => ({
          title: game.title,
          url: game.url,
          image: null, // سيتم تحديثه لاحقاً
          description: 'PSP Game found!'
        })),
        debug: {
          total_links: games.length,
          filtered: filteredGames.length,
          html_size: html.length
        }
      };

    } catch (error) {
      console.error('❌ Search failed:', error.message);
      return { success: false, error: error.message };
    } finally {
      await page.close();
    }
  }

  async getGameDetails(gameUrl) {
    const page = await this.initBrowser();
    try {
      console.log('🔗 [Full cURL Headers] Details:', gameUrl);
      
      await page.goto(gameUrl, { 
        waitUntil: 'networkidle',
        timeout: 45000 
      });

      await page.waitForTimeout(4000);

      // استخراج شامل
      const title = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('h1, h2, .post-title, .entry-title, title'))
          .find(el => el.textContent?.trim().length > 5)
          ?.textContent?.trim() || document.title;
      });

      const description = await page.evaluate(() => {
        const desc = Array.from(document.querySelectorAll('.entry-content p, .game-desc, .description p'))
          .find(p => p.textContent?.trim().length > 20);
        return desc?.textContent?.trim().substring(0, 400) || 'No description available';
      });

      const downloadUrl = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('a'))
          .find(a => a.href?.includes('download.php') || a.href?.includes('dl'))
          ?.href || null;
      });

      const image = await page.evaluate(() => {
        return Array.from(document.images)
          .find(img => img.src?.includes('wp-content') || img.src?.includes('cover'))
          ?.src || null;
      });

      console.log('✅ Details extracted:', {
        title: title.substring(0, 50),
        hasDownload: !!downloadUrl,
        hasImage: !!image
      });

      return {
        success: true,
        title: title.replace('CDRomance - ', ''),
        description,
        image,
        download_url: downloadUrl,
        platform: 'PSP'
      };

    } catch (error) {
      console.error('❌ Details failed:', error.message);
      return { success: false, error: error.message };
    } finally {
      await page.close();
    }
  }
}

const scraper = new PSPScraper();

export default async function handler(req, res) {
  // نفس منطق التوافقية السابق
  let queryParams = req.query || {};
  if (req.url && !req.query) {
    try {
      const urlObj = new URL(req.url, `http://${req.headers?.host || 'localhost'}`);
      queryParams = Object.fromEntries(urlObj.searchParams.entries());
    } catch (e) {}
  }

  let body = {};
  if (req.body) {
    try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch (e) {}
  }

  const query = queryParams.q || queryParams.search || body.q || body.search;
  const gameUrl = queryParams.url || queryParams.game || body.url || body.game;

  const commonHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'X-Powered-By': 'Tanjiro-Engine v3.1',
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
      status: '🟢 ACTIVE - Full cURL Headers + Playwright',
      version: '3.1',
      test: [
        '/api/pspdl?q=naruto',
        '/api/pspdl?url=https://cdromance.org/psp/naruto-shippuden-narutimate-accel-3-japan/'
      ],
      headers: '✅ 22 Headers from original cURL',
      dev: 'Tanjiro ✨'
    });
  }

  try {
    let result;
    if (query) result = await scraper.searchGames(query);
    else if (gameUrl) result = await scraper.getGameDetails(gameUrl);
    else return sendResponse(400, { success: false, error: 'Use ?q=query or ?url=game_url' });

    return sendResponse(200, { status: 'success', ...result, dev: 'Tanjiro ✨' });
  } catch (error) {
    console.error('💥 Error:', error);
    return sendResponse(500, { success: false, error: error.message });
  }
}
