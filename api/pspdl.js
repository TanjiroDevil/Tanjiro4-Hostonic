// api/pspdl.js
import axios from "axios";
import { parse } from 'node-html-parser';

class PSPScraper {
  constructor() {
    // Headers مطابقة 100% للـ cURL الأصلي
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
      'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
      'Cookie': 'theme=light; PHPSESSID=c845e6a83c4e6d375a6cfc10990c14d6; downloaded-27515=1; downloaded-279245=1; downloaded-7867=1; downloaded-171967=1'
    };
  }

  async searchGames(query) {
    try {
      const searchUrl = `https://cdromance.org/?s=${encodeURIComponent(query)}&platform=psp`;
      
      console.log('🔍 Searching:', searchUrl); // Debug

      const response = await axios.get(searchUrl, {
        headers: {
          ...this.headers,
          'Referer': `https://cdromance.org/?s=${encodeURIComponent(query)}&platform=psp&sorted=`
        },
        timeout: 20000,
        decompress: true,
        maxRedirects: 5
      });

      console.log('📄 Response status:', response.status);
      console.log('📄 Response length:', response.data.length);

      const root = parse(response.data);
      
      // Debug: طباعة جزء من HTML
      console.log('HTML preview:', response.data.substring(0, 500));

      const games = [];
      
      // Selectors موسعة لضمان التقاط البيانات
      const selectors = [
        '.post-item',
        '.search-result-item', 
        '.game-item',
        'article',
        '.post',
        '[class*="game"]',
        '[class*="post"]',
        '.dl-item'
      ];

      for (const selector of selectors) {
        const elements = root.querySelectorAll(selector);
        console.log(`Found ${elements.length} elements with selector: ${selector}`);
        
        for (const element of elements) {
          // البحث عن العنوان بطرق متعددة
          const titleSelectors = ['h1 a', 'h2 a', 'h3 a', 'h4 a', '.title a', '.game-title a', 'a.title', 'a'];
          let titleElement = null;
          
          for (const ts of titleSelectors) {
            titleElement = element.querySelector(ts);
            if (titleElement) break;
          }

          const linkElement = element.querySelector('a') || titleElement;
          const imageElement = element.querySelector('img');
          const descElement = element.querySelector('.desc, .description, .excerpt, p, .game-desc');

          if (titleElement && linkElement && titleElement.textContent.trim().length > 3) {
            const gameTitle = titleElement.textContent.trim();
            const gameUrl = linkElement.getAttribute('href') || '';
            
            if (gameTitle.toLowerCase().includes(query.toLowerCase()) || gameUrl) {
              const game = {
                title: gameTitle,
                url: gameUrl.startsWith('http') ? gameUrl : `https://cdromance.org${gameUrl}`,
                image: imageElement ? (imageElement.getAttribute('src') || imageElement.getAttribute('data-src') || imageElement.getAttribute('data-lazy-src')) : null,
                description: descElement ? descElement.textContent.trim().substring(0, 200) : 'No description available'
              };
              
              console.log('✅ Found game:', game.title);
              games.push(game);
            }
          }
        }
        
        if (games.length > 0) break; // إذا وجدنا نتائج، نوقف البحث
      }

      const result = {
        success: true,
        query: query,
        total_results: games.length,
        games: games.slice(0, 20),
        debug: {
          html_length: response.data.length,
          selectors_tried: selectors.length
        }
      };

      console.log('🎯 Final result:', result);
      return result;

    } catch (error) {
      console.error('❌ Search error:', error.message);
      console.error('❌ Full error:', error.response?.status, error.response?.statusText);
      return {
        success: false,
        error: 'Search failed',
        details: error.message,
        status: error.response?.status
      };
    }
  }

  async getGameDetails(gameUrl) {
    try {
      console.log('🔗 Fetching details:', gameUrl);

      const response = await axios.get(gameUrl, {
        headers: {
          ...this.headers,
          'Referer': 'https://cdromance.org/',
          'Sec-Fetch-Site': 'same-origin'
        },
        timeout: 20000,
        decompress: true,
        maxRedirects: 5
      });

      console.log('📄 Details response status:', response.status);

      const root = parse(response.data);
      
      // استخراج العنوان
      const titleSelectors = ['h1', 'h1.entry-title', '.post-title', '.game-title', '[class*="title"]'];
      let titleElement = null;
      
      for (const selector of titleSelectors) {
        titleElement = root.querySelector(selector);
        if (titleElement) break;
      }
      
      const title = titleElement ? titleElement.textContent.trim() : 'N/A';

      // الوصف
      const descSelectors = ['.entry-content p', '.game-description', '.desc', '.description', 'p'];
      let descElement = null;
      
      for (const selector of descSelectors) {
        descElement = root.querySelector(selector);
        if (descElement && descElement.textContent.trim().length > 20) break;
      }
      
      const description = descElement ? descElement.textContent.trim().substring(0, 500) : 'No description';

      // رابط التحميل
      const downloadSelectors = [
        'a[href*="download.php"]', 
        'a[href*="dl"]', 
        '.download-link',
        '.dl-btn a',
        '[class*="download"] a'
      ];
      
      let downloadUrl = null;
      for (const selector of downloadSelectors) {
        const links = root.querySelectorAll(selector);
        for (const link of links) {
          const href = link.getAttribute('href');
          if (href && (href.includes('download.php') || href.includes('dl'))) {
            downloadUrl = href.startsWith('http') ? href : `https://cdromance.org${href}`;
            console.log('✅ Download link found:', downloadUrl);
            break;
          }
        }
        if (downloadUrl) break;
      }

      // الصورة
      const imgSelectors = ['.wp-post-image', 'img[src*="cover"]', '.game-cover img', '.post-image img', 'img'];
      let imageElement = null;
      
      for (const selector of imgSelectors) {
        imageElement = root.querySelector(selector);
        if (imageElement && imageElement.getAttribute('src')) break;
      }
      
      const image = imageElement ? imageElement.getAttribute('src') : null;

      const result = {
        success: true,
        title,
        description,
        image,
        download_url: downloadUrl,
        platform: 'PSP',
        debug: {
          title_found: !!titleElement,
          download_found: !!downloadUrl,
          image_found: !!image
        }
      };

      console.log('🎯 Game details:', result);
      return result;

    } catch (error) {
      console.error('❌ Details error:', error.message);
      return {
        success: false,
        error: 'Failed to fetch game details',
        details: error.message,
        status: error.response?.status
      };
    }
  }
}

const scraper = new PSPScraper();

export default async function handler(req, res) {
  let queryParams = {};
  if (req.query) {
    queryParams = req.query;
  } else if (req.url) {
    try {
      const urlObj = new URL(req.url, `http://${req.headers?.host || 'localhost'}`);
      queryParams = Object.fromEntries(urlObj.searchParams.entries());
    } catch (e) { queryParams = {}; }
  }

  let body = {};
  if (req.body) {
    try {
      body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    } catch (e) { body = {}; }
  }

  const query = queryParams.q || queryParams.search || body.q || body.search;
  const gameUrl = queryParams.url || queryParams.game || body.url || body.game;

  const commonHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'X-Powered-By': 'Tanjiro-Engine',
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=3600'
  };

  const sendResponse = (statusCode, payload) => {
    const bodyString = JSON.stringify(payload, null, 4);
    
    if (typeof Response !== 'undefined') {
      return new Response(bodyString, { status: statusCode, headers: commonHeaders });
    }
    
    if (res && typeof res.status === 'function') {
      Object.entries(commonHeaders).forEach(([k, v]) => res.setHeader(k, v));
      res.status(statusCode).send(bodyString);
      return;
    }
    
    return { statusCode, headers: commonHeaders, body: bodyString };
  };

  if (req.method === 'OPTIONS') {
    return sendResponse(200, {});
  }

  if (!query && !gameUrl) {
    return sendResponse(200, { 
      status: 'active ✅',
      name: 'PSP Games Scraper API v2.1',
      test_search: '/api/pspdl?q=naruto',
      test_details: '/api/pspdl?url=https://cdromance.org/psp/naruto-shippuden-narutimate-accel-3-japan/',
      powered_by: 'Tanjiro-Engine',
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
    console.error('💥 API Error:', error);
    return sendResponse(500, {
      success: false,
      error: 'Server error',
      details: process.env.NODE_ENV === 'development' ? error.message : 'Try again later'
    });
  }
}
