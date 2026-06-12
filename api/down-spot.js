import axios from "axios";

// ----- دالة الـ Retry الذكية الخاصة بك ضد الفشل المؤقت -----
async function tryRequest(getter, attempts = 3) {
    let lastError;
    for (let attempt = 1; attempt <= attempts; attempt++) {
        try {
            return await getter();
        } catch (err) {
            lastError = err;
            if (attempt < attempts) {
                await new Promise(r => setTimeout(r, 1000 * attempt));
            }
        }
    }
    throw lastError;
}

// ===== مصادر تحويل وتحميل الـ MP3 من اليوتيوب =====
const AXIOS_DEFAULTS = {
    timeout: 30000,
    headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json, text/plain, */*'
    }
};

// المصدر الأول: EliteProTech (معدل لجلب صوت MP3)
async function getEliteProTechAudio(youtubeUrl) {
    const apiUrl = `https://eliteprotech-apis.zone.id/ytdown?url=${encodeURIComponent(youtubeUrl)}&format=mp3`;
    const res = await tryRequest(() => axios.get(apiUrl, AXIOS_DEFAULTS));
    if (res?.data?.success && res?.data?.downloadURL) {
        return res.data.downloadURL;
    }
    throw new Error('EliteProTech Audio failed');
}

// المصدر الثاني: Yupra (معدل لجلب صوت ytmp3)
async function getYupraAudio(youtubeUrl) {
    const apiUrl = `https://api.yupra.my.id/api/downloader/ytmp3?url=${encodeURIComponent(youtubeUrl)}`;
    const res = await tryRequest(() => axios.get(apiUrl, AXIOS_DEFAULTS));
    if (res?.data?.success && res?.data?.data?.download_url) {
        return res.data.data.download_url;
    }
    throw new Error('Yupra Audio failed');
}

// المصدر الثالث: Okatsu (معدل لجلب صوت ytmp3)
async function getOkatsuAudio(youtubeUrl) {
    const apiUrl = `https://okatsu-rolezapiiz.vercel.app/downloader/ytmp3?url=${encodeURIComponent(youtubeUrl)}`;
    const res = await tryRequest(() => axios.get(apiUrl, AXIOS_DEFAULTS));
    if (res?.data?.result?.mp3) {
        return res.data.result.mp3;
    }
    throw new Error('Okatsu Audio failed');
}

// ===== الـ MAIN HANDLER الشامل (Vercel & Netlify) =====
export default async function handler(req, res) {
    let queryParams = req.query || {};
    if (req.url && Object.keys(queryParams).length === 0) {
        try {
            const urlObj = new URL(req.url, `http://${req.headers?.host || 'localhost'}`);
            queryParams = Object.fromEntries(urlObj.searchParams.entries());
        } catch (e) {}
    }

    let body = req.body || {};
    if (typeof body === 'string') {
        try { body = JSON.parse(body); } catch (e) {}
    }

    let trackUrl = queryParams.url || body.url || queryParams.id || body.id;

    const commonHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'X-Powered-By': 'Tanjiro-Engine',
        'Content-Type': 'application/json; charset=utf-8'
    };

    const sendResponse = (statusCode, payload) => {
        const bodyString = JSON.stringify(payload, null, 4);
        if (res && typeof res.status === 'function') {
            Object.entries(commonHeaders).forEach(([k, v]) => res.setHeader(k, v));
            return res.status(statusCode).send(bodyString);
        }
        return new Response(bodyString, { status: statusCode, headers: commonHeaders });
    };

    if (req.method === 'OPTIONS') {
        if (res && typeof res.status === 'function') return res.status(200).end();
        return new Response(null, { status: 200, headers: commonHeaders });
    }

    if (!trackUrl || trackUrl.trim().length === 0) {
        return sendResponse(200, { 
            title: "Spotify Ultimate Downloader API", 
            status: "Online ✅", 
            usage: "?url=SPOTIFY_URL", 
            dev: "Tanjiro ✨" 
        });
    }

    try {
        // 1) تنظيف الرابط والتأكد من تركيب الصيغة الكاملة لو أرسل ID فقط
        let targetUrl = trackUrl.trim();
        if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
            targetUrl = `http://googleusercontent.com/spotify.com/5${targetUrl}`;
        }

        // 2) عمل سكراب لصفحة سبوتيفاي العامة لاستخراج معلومات الأغنية بدون توكن
        const spotifyRes = await axios.get(targetUrl, { timeout: 15000 });
        const htmlText = spotifyRes.data;

        const titleMatch = htmlText.match(/(?<=:title" content=")(.*?)(?=")/gm);
        const authorMatch = htmlText.match(/(?<=:description" content=")(.*?)(?= · )/gm);
        const coverMatch = htmlText.match(/(?<=:image" content=")(.*?)(?=")/gm);

        if (!titleMatch || !authorMatch) {
            return sendResponse(400, { status: "error", message: "فشل قراءة بيانات الرابط. تأكد أنه رابط أغنية سبوتيفاي صحيح." });
        }

        const title = titleMatch[0];
        const artist = authorMatch[0];
        const cover = coverMatch ? coverMatch[0] : "";

        // 3) البحث التلقائي في اليوتيوب لجلب الرابط (باستخدام محرك بحث سريع بدون مكتبات ثقيلة)
        const searchQuery = encodeURIComponent(`${title} ${artist} audio`);
        const ytSearchRes = await axios.get(`https://html.duckduckgo.com/html/?q=${searchQuery}+site%3Ayoutube.com`, {
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
        });
        
        const ytHtml = ytSearchRes.data;
        const ytUrlMatch = ytHtml.match(/watch\?v=[a-zA-Z0-9_-]{11}/);

        if (!ytUrlMatch) {
            return sendResponse(404, { status: "error", message: "لم يتم العثور على الأغنية في خوادم البحث العامة." });
        }

        const youtubeVideoUrl = `https://www.youtube.com/${ytUrlMatch[0]}`;

        // 4) تمرير رابط اليوتيوب المكتشف لسلسلة سيرفرات الـ MP3 الاحتياطية (تكتيك البوت الخاص بك)
        const downloadMethods = [
            () => getEliteProTechAudio(youtubeVideoUrl),
            () => getYupraAudio(youtubeVideoUrl),
            () => getOkatsuAudio(youtubeVideoUrl)
        ];

        let finalDownloadUrl = null;
        for (let method of downloadMethods) {
            try {
                finalDownloadUrl = await method();
                if (finalDownloadUrl) break;
            } catch (e) { continue; } // لو فشل سيرفر ينتقل للتالي فوراً
        }

        if (!finalDownloadUrl) {
            return sendResponse(500, { status: "error", message: "سيرفرات التحميل مشغولة حالياً، اعه السكراب لاحقاً." });
        }

        // 5) إرسال الاستجابة الذهبية النهائية النظيفة والمضمونة
        return sendResponse(200, {
            status: "success",
            title: title,
            artist: artist,
            image: cover,
            youtube_source: youtubeVideoUrl,
            download_url: finalDownloadUrl, // رابط الـ MP3 المباشر والجاهز
            dev: "Tanjiro ✨"
        });

    } catch (error) {
        console.error("Scraper Engine Error:", error.message);
        return sendResponse(500, { status: "error", message: `حدث خطأ في النظام: ${error.message}` });
    }
}
