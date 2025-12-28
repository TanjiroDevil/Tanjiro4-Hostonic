import axios from "axios";
import qs from "qs";

/**
 * دالة فك تشفير Snapsave (تنفذ خوارزمية فك الحماية التلقائية)
 */
function decodeSnapsave(data) {
    try {
        // استخراج المعاملات من كود الـ JavaScript المشفر
        const parts = data.split('}(')[1].split('))')[0].split(',');
        const h = parts[0].trim().replace(/"/g, ''); // النص المشفر
        const u = parseInt(parts[1]);              // القيمة u
        const n = parts[2].trim().replace(/"/g, ''); // مفتاح الاستبدال
        const t = parseInt(parts[3]);              // القيمة t
        const e = parseInt(parts[4]);              // القيمة e
        const r = parseInt(parts[5]);              // القيمة r

        const _0xe76c = (d, e, f) => {
            var g = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ+/".split("");
            var h = g.slice(0, e);
            var i = g.slice(0, f);
            var j = d.split("").reverse().reduce(function(a, b, c) {
                if (h.indexOf(b) !== -1) return a += h.indexOf(b) * (Math.pow(e, c));
            }, 0);
            var k = "";
            while (j > 0) {
                k = i[j % f] + k;
                j = (j - (j % f)) / f;
            }
            return k || "0";
        };

        let result = "";
        for (let i = 0, len = h.length; i < len; i++) {
            let s = "";
            while (h[i] !== n[e]) {
                s += h[i];
                i++;
            }
            for (let j = 0; j < n.length; j++) s = s.replace(new RegExp(n[j], "g"), j);
            result += String.fromCharCode(_0xe76c(s, e, 10) - t);
        }
        return decodeURIComponent(escape(result));
    } catch (e) {
        return ""; // في حال فشل فك التشفير
    }
}

class SnapsaveAPI {
    constructor() {
        this.baseUrl = "https://snapsave.app/action.php?lang=ar";
        this.headers = {
            "accept": "*/*",
            "content-type": "application/x-www-form-urlencoded",
            "referer": "https://snapsave.app/",
            "origin": "https://snapsave.app",
            "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36"
        };
    }

    async download(videoUrl) {
        try {
            // إرسال طلب POST لمحاكاة ضغط زر التحميل في الموقع
            const response = await axios.post(this.baseUrl, qs.stringify({ url: videoUrl.trim() }), { 
                headers: this.headers,
                timeout: 15000 
            });
            
            // فك تشفير استجابة السيرفر وتحويلها لـ HTML مقروء
            const decodedHtml = decodeSnapsave(response.data);
            if (!decodedHtml) throw new Error("تعذر فك تشفير بيانات الموقع.");

            const videoLinks = [];
            // Regex مطور لاستخراج روابط التحميل المباشرة (CDN)
            const linkRegex = /href=\\?"(https?:\/\/[^\\"\s]+)\\?"/g;
            
            let matches = [...decodedHtml.matchAll(linkRegex)];

            matches.forEach((match) => {
                let link = match[1].replace(/\\/g, ''); // تنظيف الرابط من الـ Backslashes
                
                // التأكد من أن الرابط هو رابط تحميل فعلي (يحتوي على توكن أو سيرفر رابيد)
                if (link.includes('token=') || link.includes('rapidcdn')) {
                    // تحديد الجودة تلقائياً من اسم الملف
                    let q = "SD";
                    if (link.toLowerCase().includes("_hd.mp4") || link.includes("720") || link.includes("1080")) {
                        q = "HD";
                    }

                    videoLinks.push({
                        quality: q,
                        url: link
                    });
                }
            });

            // إزالة الروابط المكررة إن وجدت
            const uniqueResults = videoLinks.filter((v, i, a) => a.findIndex(t => t.url === v.url) === i);

            return {
                results: uniqueResults
            };
        } catch (error) {
            throw new Error(error.message);
        }
    }
}

export default async function handler(req, res) {
    // إعداد الهيدرز الاحترافية لـ Tanjiro Engine
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    if (req.method === 'OPTIONS') return res.status(200).end();

    const videoUrl = req.query.url || (req.body && req.body.url);

    if (!videoUrl) {
        return res.status(200).send(JSON.stringify({
            api: "Snapsave Multi-Downloader",
            status: "Online 🙂✨",
            usage: "?url=رابط_الفيديو",
            dev: "Tanjiro ✨"
        }, null, 4));
    }

    try {
        const snapsave = new SnapsaveAPI();
        const data = await snapsave.download(videoUrl);

        return res.status(200).send(JSON.stringify({
            status: "success",
            title: "Snapsave Video Downloader",
            ...data,
            dev: "Tanjiro ✨"
        }, null, 4));

    } catch (error) {
        return res.status(400).send(JSON.stringify({
            status: "error",
            message: error.message
        }, null, 4));
    }
}
