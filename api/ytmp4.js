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
      throw new Error(json.error || "Failed to get download link from provider.");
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
 * الـ Handler الأساسي لـ Vercel/Netlify
 */
export default async function handler(req, res) {
  const { url } = req.query;
  const fullPath = req.url || "";

  // التحقق من وجود الرابط
  if (!url) {
    return res.status(400).json({ 
      status: false, 
      error: "الرجاء إدخال رابط اليوتيوب في باراميتر url" 
    });
  }

  try {
    // تحديد الصيغة بناءً على المسار (Path) الذي طلبه المستخدم
    // إذا كان الرابط يحتوي على ytdl-mp4-v2 سيحولها لـ mp4، وإلا فـ mp3 افتراضياً
    let format = "mp3";
    if (fullPath.includes("ytdl-mp4-v2")) {
      format = "mp4";
    }

    const result = await youtubeV2(url, format);

    // إرسال النتيجة بنجاح
    return res.status(200).json({
      status: true,
      creator: "Gemini AI",
      result: {
        name: format === "mp4" ? "Ytdl Mp4 V2" : "Ytdl Mp3 V2",
        ...result
      }
    });

  } catch (err) {
    // معالجة الأخطاء لمنع كراش السيرفر
    return res.status(500).json({ 
      status: false, 
      error: err.message 
    });
  }
}
