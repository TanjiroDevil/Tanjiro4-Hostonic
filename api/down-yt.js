import axios from 'axios';

class Scraper {
  async getVideoData(link) {
    try {
      const response = await axios.post(
        'https://api.vidssave.com/api/contentsite_api/media/parse',
        new URLSearchParams({
          auth: '20250901majwlqo',  // قد يحتاج تحديث إذا تغير
          domain: 'api-ak.vidssave.com',
          origin: 'source',
          link: link,
        }),
        {
          headers: {
            Host: 'api.vidssave.com',
            Connection: 'keep-alive',
            'Content-Length': '103',
            'sec-ch-ua-platform': '"Android"',
            'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.192 Mobile Safari/537.36',
            'sec-ch-ua': '"Android WebView";v="143", "Chromium";v="143", "Not A(Brand";v="24"',
            'Content-Type': 'application/x-www-form-urlencoded',
            'sec-ch-ua-mobile': '?1',
            Accept: '*/*',
            Origin: 'https://vidssave.com',
            'X-Requested-With': 'mark.via.gp',
            'Sec-Fetch-Site': 'same-site',
            'Sec-Fetch-Mode': 'cors',
            'Sec-Fetch-Dest': 'empty',
            Referer: 'https://vidssave.com/',
            'Accept-Encoding': 'gzip, deflate, br, zstd',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
            // إضافة headers إضافية لمحاكاة الطلب بشكل أفضل
            'Cache-Control': 'no-cache',
            'Pragma': 'no-cache',
          },
          timeout: 10000,  // timeout لتجنب التأخير
          // إذا كان لديك proxy، أضفه هنا (مثال: proxy: 'http://your-proxy-url:port')
          // proxy: 'http://your-proxy-url:port',  // uncomment إذا لزم
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error in getVideoData:', error.response?.data || error.message);  // طباعة تفصيلية
      throw new Error(`Failed to fetch video data: ${error.message}`);
    }
  }

  async downloadFile(url) {
    try {
      const response = await axios.get(url, {
        responseType: 'arraybuffer',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Linux; Android 12; V2029 Build/SP1A.210812.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.7499.192 Mobile Safari/537.36',
          'X-Requested-With': 'mark.via.gp',
          'Sec-Fetch-Site': 'same-site',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-User': '?1',
          'Sec-Fetch-Dest': 'document',
          'sec-ch-ua': '"Android WebView";v="143", "Chromium";v="143", "Not A(Brand";v="24"',
          'sec-ch-ua-mobile': '?1',
          'sec-ch-ua-platform': '"Android"',
          'Accept-Encoding': 'gzip, deflate, br, zstd',
          'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
          Cookie: '_clck=1qadxw7%5E2%5Eg2s%5E0%5E2207; _clsk=hhjrxz%5E1768654894357%5E4%5E0%5Ek.clarity.ms%2Fcollect',
          // إضافة headers إضافية
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache',
        },
        timeout: 30000,  // timeout أطول للتحميل
        // proxy: 'http://your-proxy-url:port',  // uncomment إذا لزم
      });
      return Buffer.from(response.data).toString('base64');
    } catch (error) {
      console.error('Error in downloadFile:', error.response?.status || error.message);  // طباعة تفصيلية
      throw new Error(`Failed to download file: ${error.message}`);
    }
  }
}

export default async function handler(req, res) {
  // ترويسات CORS كاملة
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Content-Length, Authorization, version');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('X-Powered-By', 'Tanjiro-Engine');
  res.setHeader('Content-Type', 'application/json');  // لحل مشكلة JSON

  // معالجة طلب OPTIONS
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // الحصول على الرابط من req.query أو req.body
  const link = req.query.link || req.body?.link;

  // إذا لا يوجد رابط، أظهر صفحة معلومات
  if (!link) {
    res.status(200).send(
      JSON.stringify(
        {
          api: 'YouTube Downloader API',
          version: '1.0',
          description: 'Provide a YouTube link via query param or body to download video as Base64.',
          usage: {
            query: '/api/down-yt?link=https://youtu.be/...',
            body: 'POST /api/down-yt with { "link": "https://youtu.be/..." }',
          },
          author: 'Tanjiro-Engine',
        },
        null,
        4
      )
    );
    return;
  }

  try {
    const scraper = new Scraper();

    // جلب بيانات الفيديو
    const data = await scraper.getVideoData(link);
    if (!data || data.status !== 1) {
      console.log('Full API Response:', JSON.stringify(data, null, 2));  // طباعة الرد الكامل للتحقق
      throw new Error(`Invalid video link or API response. Status: ${data?.status || 'unknown'}`);
    }

    // اختيار أعلى جودة فيديو متاحة (أولوية لـ 720P، ثم 480P، إلخ)
    const preferredQualities = ['720P', '480P', '360P', '240P', '144P'];
    let resource = null;
    for (const quality of preferredQualities) {
      resource = data.data.resources.find((r) => r.quality === quality && r.type === 'video');
      if (resource) break;
    }
    if (!resource) {
      throw new Error('No suitable video resource found');
    }

    // الحصول على رابط التحميل
    let downloadUrl = resource.download_url;
    if (!downloadUrl) {
      // إذا لم يكن download_url موجوداً، فك resource_content كـ Base64 (افتراضياً هو الرابط المشفر)
      downloadUrl = Buffer.from(resource.resource_content, 'base64').toString();
    }

    // محاولة تحميل الملف وتحويله إلى Base64
    let base64File = null;
    let downloadError = null;
    try {
      base64File = await scraper.downloadFile(downloadUrl);
    } catch (error) {
      downloadError = error.message;
      console.warn('Download failed, returning URL instead:', downloadUrl);
    }

    // رد JSON مرتب
    res.status(200).send(
      JSON.stringify(
        {
          success: true,
          title: data.data.title,
          thumbnail: data.data.thumbnail,
          duration: data.data.duration,
          quality: resource.quality,
          format: resource.format,
          size: resource.size,
          file: base64File || null,  // Base64 إذا نجح، null إذا فشل
          download_url: downloadUrl,  // الـ URL المباشر دائماً
          note: downloadError ? `Download failed: ${downloadError}. Use download_url to download manually.` : null,
        },
        null,
        4
      )
    );
  } catch (error) {
    // معالجة أخطاء ذكية
    res.status(500).send(
      JSON.stringify(
        {
          success: false,
          error: error.message,
        },
        null,
        4
      )
    );
  }
}
