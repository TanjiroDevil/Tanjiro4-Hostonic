import fetch from 'node-fetch';

/**
 * دالة استخراج البيانات من NoTube
 */
async function youtubeV2(url, format) {
  const data = new URLSearchParams();
  data.append('url', url);
  data.append('format', format);
  data.append('lang', 'en');
  data.append('subscribed', 'false');

  const options = {
    method: 'POST',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36',
      'Accept': 'application/json, text/javascript, */*; q=0.01',
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'Origin': 'https://notube.net',
      'Referer': 'https://notube.net/',
      'X-Requested-With': 'XMLHttpRequest'
    },
    body: data
  };

  try {
    const response = await fetch('https://s57.notube.net/recover_weight.php', options);
    const json = await response.json();

    if (json.error || !json.url_mp4_youtube) {
      throw new Error(json.error || "Failed to get download link.");
    }

    return {
      title: json.titre_mp4 ? decodeURIComponent(json.titre_mp4.replace(/\+/g, ' ')) : 'Video',
      format: format,
      download: json.url_mp4_youtube
    };
  } catch (error) {
    throw new Error("Source Error: " + error.message);
  }
}

/**
 * المعالج الرئيسي الموحد للمنصتين (Vercel & Netlify)
 */
export default async function handler(req, res) {
  // 1. استخراج الباراميترات بذكاء (دعم Vercel و Netlify Functions)
  const query = req.query || (req.queryStringParameters) || (req.url ? Object.fromEntries(new URL(req.url, `http://${req.headers?.host || 'localhost'}`).searchParams) : {});
  
  const videoUrl = query.url;
  const currentPath = req.url || "";

  // 2. التحقق من وجود رابط الفيديو
  if (!videoUrl) {
    const errorResponse = { status: false, error: "Parameter 'url' is required" };
    return res?.status ? res.status(400).json(errorResponse) : { statusCode: 400, body: JSON.stringify(errorResponse) };
  }

  try {
    // 3. تحديد الصيغة (mp3 أو mp4) بناءً على الرابط
    let format = "mp3";
    if (currentPath.includes("mp4") || currentPath.includes("video")) {
      format = "mp4";
    }

    const result = await youtubeV2(videoUrl, format);

    const successResponse = {
      status: true,
      creator: "Gemini AI",
      result: {
        name: format === "mp4" ? "Ytdl Mp4 V2" : "Ytdl Mp3 V2",
        ...result
      }
    };

    // 4. إرسال الاستجابة حسب المنصة
    if (res && typeof res.status === 'function') {
      // لـ Vercel
      return res.status(200).json(successResponse);
    } else {
      // لـ Netlify Functions
      return {
        statusCode: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(successResponse)
      };
    }

  } catch (err) {
    const failResponse = { status: false, error: err.message };
    if (res && typeof res.status === 'function') {
      return res.status(500).json(failResponse);
    } else {
      return {
        statusCode: 500,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(failResponse)
      };
    }
  }
}
