// api/pspdl.js
import axios from "axios";
import { parse } from 'node-html-parser';

class PSPScraper {
  constructor() {
    this.baseHeaders = {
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
      'Accept-Encoding': 'gzip, deflate, br, zstd',
      'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
      'Cookie': 'theme=light; PHPSESSID=c845e6a83c4e6d375a6cfc10990c14d6; downloaded-27515=1; downloaded-279245=1; downloaded-7867=1; downloaded-171967=1'
    };
  }

  async searchGames(query) {
    try {
      const searchUrl = `https://cdromance.org/?s=${encodeURIComponent(query)}&platform=psp`;
      
      const response = await axios.get(searchUrl, {
        headers: {
          ...this.baseHeaders,
          'Referer': `https://cdromance.org/?s=${encodeURIComponent(query)}&platform=psp&sorted=`
        },
        timeout: 15000,
        decompress: true
      });

      const root = parse(response.data);
      
      const games = [];
      const gameElements = root.querySelectorAll('.post-item, .search-result-item, [class*="game"], [class*="post"], article');
      
      for (const element of gameElements) {
        const titleElement = element.querySelector('h2 a, h3 a, .title a, [class*="title"] a, a');
        const linkElement = element.querySelector('a');
        const imageElement = element.querySelector('img');
        const descElement = element.querySelector('.desc, .description, p, .excerpt');

        if (titleElement && linkElement) {
          const game = {
            title: titleElement.text.trim() || titleElement.getAttribute('title') || 'N/A',
            url: linkElement.getAttribute('href') || '',
            image: imageElement ? (imageElement.getAttribute('src') || imageElement.getAttribute('data-src')) : null,
            description: descElement ? descElement.text.trim().substring(0, 200) : 'No description available'
          };
          
          if (game.title !== 'N/A' && game.url) {
            games.push(game);
          }
        }
      }

      return {
        success: true,
        query: query,
        total_results: games.length,
        games: games.slice(0, 20)
      };

    } catch (error) {
      console.error('Search error:', error.message);
      return {
        success: false,
        error: 'Failed to search games',
        details: error.message
      };
    }
  }

  async getGameDetails(gameUrl) {
    try {
      const response = await axios.get(gameUrl, {
        headers: {
          ...this.baseHeaders,
          'Referer': 'https://cdromance.org/'
        },
        timeout: 15000,
        decompress: true
      });

      const root = parse(response.data);
      
      const title = root.querySelector('h1, .title, [class*="title"]')?.text.trim() || 'N/A';
      const description = root.querySelector('.desc, .description, .game-info p, .entry-content p')?.text.trim() || 'No description';
      
      const downloadLinks = root.querySelectorAll('a[href*="download.php"], a[href*="dl"], [class*="download"] a, .download-btn a');
      let downloadUrl = null;
      
      for (const link of downloadLinks) {
        const href = link.getAttribute('href');
        if (href && (href.includes('download.php') || href.includes('dl'))) {
          downloadUrl = href.startsWith('http') ? href : `https://cdromance.org${href}`;
          break;
        }
      }

      const imageElement = root.querySelector('img[src*="cover"], .cover img, .game-image img, .wp-post-image');
      const image = imageElement ? imageElement.getAttribute('src') : null;

      return {
        success: true,
        title,
        description: description.substring(0, 500),
        image,
        download_url: downloadUrl || null,
        platform: 'PSP'
      };

    } catch (error) {
      console.error('Game details error:', error.message);
      return {
        success: false,
        error: 'Failed to fetch game details',
        details: error.message
      };
    }
  }
}

const scraper = new PSPScraper();

export default async function handler(req, res) {
  // --- منطق التوافقية الشامل لـ Vercel + Netlify ---
  let queryParams = {};
  if (req.query) {
    queryParams = req.query;
  } else if (req.url) {
    try {
      const urlObj = new URL(req.url, `http://${req.headers?.host || 'localhost'}`);
      queryParams = Object.fromEntries(urlObj.searchParams.entries());
    } catch (e) { 
      queryParams = {}; 
    }
  }

  let body = {};
  if (req.body) {
    try {
      body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    } catch (e) { 
      body = {}; 
    }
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
    
    // Vercel/Netlify Response API
    if (typeof Response !== 'undefined') {
      return new Response(bodyString, { 
        status: statusCode, 
        headers: commonHeaders 
      });
    }
    
    // Express.js / Traditional API
    if (res && typeof res.status === 'function') {
      Object.entries(commonHeaders).forEach(([k, v]) => res.setHeader(k, v));
      res.status(statusCode).send(bodyString);
      return;
    }
    
    // Fallback
    return {
      statusCode,
      headers: commonHeaders,
      body: bodyString
    };
  };

  // Handle preflight
  if (req.method === 'OPTIONS') {
    return sendResponse(200, {});
  }

  // صفحة المعلومات
  if (!query && !gameUrl) {
    return sendResponse(200, { 
      status: 'active ✅',
      name: 'PSP Games Scraper API',
      version: '2.0.0',
      powered_by: 'Tanjiro-Engine',
      endpoints: {
        search: '?q=naruto',
        details: '?url=https://cdromance.org/game-url'
      },
      example: {
        search: '/api/pspdl?q=naruto',
        details: '/api/pspdl?url=https://cdromance.org/naruto-game'
      },
      developer: 'Tanjiro ✨'
    });
  }

  try {
    let result;
    
    if (query) {
      result = await scraper.searchGames(query);
    } else if (gameUrl) {
      result = await scraper.getGameDetails(gameUrl);
    } else {
      return sendResponse(400, {
        success: false,
        error: 'Missing parameters. Use ?q=query for search or ?url=game_url for details'
      });
    }

    return sendResponse(200, { 
      status: 'success', 
      ...result,
      timestamp: new Date().toISOString(),
      dev: 'Tanjiro ✨'
    });

  } catch (error) {
    console.error('API Error:', error);
    return sendResponse(500, {
      success: false,
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  }
}
