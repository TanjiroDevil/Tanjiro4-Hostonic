// api/spotify-search.js
import axios from 'axios';

export default async function handler(req, res) {
  // 1) تفعيل الـ CORS بشكل آمن ومفتوح (مستوحى من الأكواد السابقة لمنع مشاكل الاتصال)
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // التعامل مع طلبات التحقق المسبق (Preflight OPTIONS)
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // السماح بطلبات GET فقط
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    // 2) جلب متغيرات البحث (مستوحى من الكود رقم 4 للبحث الدقيق بـ q و artist)
    const { q, artist, limit = '10' } = req.query || {};

    // التحقق الذكي من النصوص الفارغة وعلامات المسافات (مستوحى من الكود رقم 5)
    if (!q || q.trim().length === 0) {
      return res.status(400).json({ success: false, error: "Search query 'q' is required" });
    }

    // صياغة نص البحث (إذا أرسل المستخدم اسم فنان يتم دمجه لزيادة دقة الفلترة)
    const searchQuery = artist && artist.trim().length > 0 
      ? `${q.trim()} ${artist.trim()}` 
      : q.trim();

    // 3) إعدادات الطلب للـ API الوسيط (الكود رقم 7)
    const options = {
      method: 'GET',
      url: 'https://spotify23.p.rapidapi.com/search/',
      params: {
        q: searchQuery,
        type: 'tracks',
        offset: '0',
        limit: String(limit),
        numberOfTopResults: '5'
      },
      headers: {
        'X-RapidAPI-Key': '5f79cc60aemsh5ed870d68e2972bp163efcjsne381bba9950d', // المفتاح الحالي المكتشف
        'X-RapidAPI-Host': 'spotify23.p.rapidapi.com'
      }
    };

    // إرسال الطلب عبر Axios (مستوحى من الكود رقم 3 المضمون والمستقر)
    const response = await axios.request(options);
    const data = response.data;

    if (!data.tracks || !data.tracks.items) {
      return res.status(200).json({ success: true, tracks: [] });
    }

    // 4) تصفية البيانات (Minimal Payload) وإصلاح عيب الرابط الناقص (الكود رقم 4 و 7)
    const tracks = data.tracks.items.map(item => {
      const trackData = item.data;
      const trackId = trackData?.id;

      // العثور على أفضل حجم للصورة (يفضل 300px ليكون خفيفاً وسريعاً للبوت والواتساب)
      const coverSources = trackData?.albumOfTrack?.coverArt?.sources || [];
      const bestImage = coverSources.find(source => source.width === 300)?.url || coverSources[0]?.url || "";

      return {
        id: trackId,
        name: trackData?.name,
        artist: trackData?.artists?.items?.map(art => art.profile?.name).join(", "),
        // حل مشكلة الرابط الناقص بتركيب الـ ID على مسار سبوتيفاي الرسمي مباشرة
        url: trackId ? `https://open.spotify.com/track/${trackId}` : "", 
        image: bestImage,
        duration_ms: trackData?.duration?.totalMilliseconds || 0
      };
    });

    // إرسال النتيجة النظيفة والمصفاة
    return res.status(200).json({
      success: true,
      total_results: tracks.length,
      tracks: tracks
    });

  } catch (error) {
    console.error("Spotify Hybrid Scraper Error:", error.message);
    return res.status(500).json({
      success: false,
      error: "Internal Server Error",
      details: error.message
    });
  }
}

