import axios from "axios";

export default async function handler(req, res) {
    // --- 1) منطق التوافقية الشامل القياسي (Vercel & Netlify) ---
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

    // استقبال الرابط أو الـ ID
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
    // --- نهاية منطق التوافقية ---

    if (req.method === 'OPTIONS') {
        if (res && typeof res.status === 'function') return res.status(200).end();
        return new Response(null, { status: 200, headers: commonHeaders });
    }

    if (!trackUrl || trackUrl.trim().length === 0) {
        return sendResponse(200, { 
            title: "Spotify Ultimate MP3 Downloader API", 
            status: "Online ✅", 
            usage: "?url=SPOTIFY_URL", 
            dev: "Tanjiro ✨" 
        });
    }

    try {
        // 2) تنظيف الرابط والتأكد من الصيغة الكاملة لسبوتيفاي
        let targetUrl = trackUrl.trim();
        if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
            targetUrl = `http://googleusercontent.com/spotify.com/6${targetUrl}`;
        }

        // 3) عمل سكراب لصفحة سبوتيفاي العامة لاستخراج معلومات الأغنية (No Token)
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

        // العنوان المستهدف للبحث والتحميل
        const searchQuery = `${title} ${artist}`;

        // 4) استدعاء الـ API الخاص ببوتك والمرفوع على سيرفر التست لتحميل الـ MP3 مباشرة
        // نمرر له اسم الأغنية والفنان ليقوم السيرفر بالتحميل الذكي والسريع وصنع الـ MP3
        const downloadApiUrl = `https://test.tanjirodev.online/api/ytdl?q=${encodeURIComponent(searchQuery)}&format=mp3`;
        
        const ytdlResponse = await axios.get(downloadApiUrl, { timeout: 30000 });
        const ytdlData = ytdlResponse.data;

        // التحقق من استجابة سيرفر التحميل الخاص بك
        // (قم بتعديل هذه الشروط بناءً على هيكل الـ JSON الذي يرجعه السيرفر الخاص بك https://test.tanjirodev.online/api/ytdl)
        const finalDownloadUrl = ytdlData.downloadURL || ytdlData.result || ytdlData.url || null;

        if (!finalDownloadUrl) {
            // كـ خطة احتياطية (Fallback) في حال لم يرجع السيرفر الخاص بك الرابط، نعطيه رابط الـ API المباشر لكي يستدعيه البوت
            return sendResponse(200, {
                status: "success",
                title: title,
                artist: artist,
                image: cover,
                search_query: searchQuery,
                download_url: downloadApiUrl, // تمرير الرابط المباشر للبوت ليقرأه كملف صوتي
                dev: "Tanjiro ✨"
            });
        }

        // 5) إرسال الاستجابة الناجحة والنظيفة
        return sendResponse(200, {
            status: "success",
            title: title,
            artist: artist,
            image: cover,
            search_query: searchQuery,
            download_url: finalDownloadUrl, // رابط الـ MP3 الجاهز للتحميل الطائر
            dev: "Tanjiro ✨"
        });

    } catch (error) {
        console.error("Scraper Engine Error:", error.message);
        return sendResponse(500, { status: "error", message: `حدث خطأ في النظام: ${error.message}` });
    }
}
