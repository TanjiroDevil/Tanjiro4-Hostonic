// api/pspdl.js
import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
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
      
      // استخراج نتائج البحث
      const games = [];
      const gameElements = root.querySelectorAll('.post-item, .search-result-item, [class*="game"], [class*="post"]');
      
      for (const element of gameElements) {
        const titleElement = element.querySelector('h2 a, h3 a, .title a, [class*="title"] a');
        const linkElement = element.querySelector('a');
        const imageElement = element.querySelector('img');
        const descElement = element.querySelector('.desc, .description, p');

        if (titleElement && linkElement) {
          const game = {
            title: titleElement.text.trim() || 'N/A',
            url: linkElement.getAttribute('href') || '',
            image: imageElement ? imageElement.getAttribute('src') || imageElement.getAttribute('data-src') : null,
            description: descElement ? descElement.text.trim() : 'No description available'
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
        games: games.slice(0, 20) // حد أقصى 20 نتيجة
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
      
      // استخراج تفاصيل اللعبة
      const title = root.querySelector('h1, .title, [class*="title"]')?.text.trim() || 'N/A';
      const description = root.querySelector('.desc, .description, .game-info p')?.text.trim() || 'No description';
      
      // البحث عن رابط التحميل
      const downloadLinks = root.querySelectorAll('a[href*="download.php"], a[href*="dl"], [class*="download"] a');
      let downloadUrl = null;
      
      for (const link of downloadLinks) {
        const href = link.getAttribute('href');
        if (href && (href.includes('download.php') || href.includes('dl'))) {
          downloadUrl = href.startsWith('http') ? href : `https://cdromance.org${href}`;
          break;
        }
      }

      // صورة اللعبة
      const imageElement = root.querySelector('img[src*="cover"], .cover img, .game-image img');
      const image = imageElement ? imageElement.getAttribute('src') : null;

      return {
        success: true,
        title,
        description,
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

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || searchParams.get('search');
    const gameUrl = searchParams.get('url') || searchParams.get('game');

    // صفحة المعلومات إذا لم يكن هناك مدخلات
    if (!query && !gameUrl) {
      return NextResponse.json({
        status: 'active',
        name: 'PSP Games Scraper API',
        version: '1.0.0',
        powered_by: 'Tanjiro-Engine',
        endpoints: {
          search: '/api/pspdl?q=naruto',
          details: '/api/pspdl?url=https://cdromance.org/game-url'
        },
        example: {
          search: '/api/pspdl?q=naruto',
          details: '/api/pspdl?url=https://cdromance.org/naruto-game'
        }
      }, {
        headers: getResponseHeaders()
      });
    }

    // عملية البحث
    if (query) {
      const result = await scraper.searchGames(query);
      return NextResponse.json(result, {
        headers: getResponseHeaders()
      });
    }

    // تفاصيل اللعبة
    if (gameUrl) {
      const result = await scraper.getGameDetails(gameUrl);
      return NextResponse.json(result, {
        headers: getResponseHeaders()
      });
    }

    return NextResponse.json({
      success: false,
      error: 'Missing parameters. Use ?q=query for search or ?url=game_url for details'
    }, {
      headers: getResponseHeaders()
    });

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    }, {
      status: 500,
      headers: getResponseHeaders()
    });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const query = body.q || body.search;
    const gameUrl = body.url || body.game;

    if (!query && !gameUrl) {
      return NextResponse.json({
        success: false,
        error: 'Missing parameters in request body'
      }, {
        headers: getResponseHeaders()
      });
    }

    if (query) {
      const result = await scraper.searchGames(query);
      return NextResponse.json(result, {
        headers: getResponseHeaders()
      });
    }

    if (gameUrl) {
      const result = await scraper.getGameDetails(gameUrl);
      return NextResponse.json(result, {
        headers: getResponseHeaders()
      });
    }

  } catch (error) {
    console.error('POST Error:', error);
    return NextResponse.json({
      success: false,
      error: 'Invalid request body'
    }, {
      status: 400,
      headers: getResponseHeaders()
    });
  }
}

function getResponseHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'X-Powered-By': 'Tanjiro-Engine',
    'Cache-Control': 'public, max-age=3600'
  };
}

// Handle preflight requests
export async function OPTIONS() {
  return new NextResponse(null, {
    headers: getResponseHeaders()
  });
}
