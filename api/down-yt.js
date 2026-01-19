import axios from "axios";
import qs from "qs";

// دالة فك تشفير SnapSave (للحالات الاحتياطية)
function decodeSnapsave(data) {
    try {
        const parts = data.split('}(')[1].split('))')[0].split(',');
        const h = parts[0].trim().replace(/"/g, '');
        const n = parts[2].trim().replace(/"/g, '');
        const t = parseInt(parts[3]);
        const e = parseInt(parts[4]);
        const _0xe76c = (d, e, f) => {
            var g = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ+/".split("");
            var h = g.slice(0, e);
            var i = g.slice(0, f);
            var j = d.split("").reverse().reduce(function(a, b, c) {
                if (h.indexOf(b) !== -1) return a += h.indexOf(b) * (Math.pow(e, c));
            }, 0);
            var k = "";
            while (j > 0) { k = i[j % f] + k; j = (j - (j % f)) / f; }
            return k || "0";
        };
        let result = "";
        for (let i = 0, len = h.length; i < len; i++) {
            let s = "";
            while (h[i] !== n[e]) { s += h[i]; i++; }
            for (let j = 0; j < n.length; j++) s = s.replace(new RegExp(n[j], "g"), j);
            result += String.fromCharCode(_0xe76c(s, e, 10) - t);
        }
        return decodeURIComponent(escape(result));
    } catch (e) { return ""; }
}

async function tryNoTube(videoUrl, format) {
    const response = await axios.post('https://s57.notube.net/recover_weight.php', qs.stringify({
        url: videoUrl,
        format: format,
        lang: 'en'
    }), {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/110.0.0.0 Safari/537.36',
            'Referer': 'https://notube.net/'
        }
    });
    if (response.data && response.data.url_mp4_youtube) {
        return {
            title: decodeURIComponent(response.data.titre_mp4.replace(/\+/g, ' ')),
            url: response.data.url_mp4_youtube
        };
    }
    throw new Error("NoTube Failed");
}

export default async function handler(req, res) {
    const videoUrl = req.query.url || req.body.url;
    const format = req.query.format || "mp4";

    if (!videoUrl) return res.status(200).json({ status: "error", message: "Missing URL" });

    try {
        // محاولة NoTube أولاً
        const result = await tryNoTube(videoUrl, format);
        return res.status(200).json({
            status: "success",
            title: result.title,
            results: [{ quality: format, url: result.url }],
            dev: "Tanjiro ✨"
        });
    } catch (e) {
        // إذا فشل NoTube، يمكن إضافة محرك آخر هنا مستقبلاً
        return res.status(400).json({ status: "error", message: "جميع المحاولات فشلت" });
    }
}
