import axios from "axios";
import qs from "qs";

// دالة فك تشفير Snapsave (تنفذ الـ eval الداخلي)
function decodeSnapsave(data) {
    try {
        const _p = data.split('}(')[1].split('))')[0].split(',').map(s => s.trim().replace(/"/g, ''));
        const [h, u, n, t, e, r] = _p;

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
        return data; // في حال الفشل نرجع الخام
    }
}

class SnapsaveAPI {
    constructor() {
        this.baseUrl = "https://snapsave.app/action.php?lang=ar";
        this.headers = {
            "accept": "*/*",
            "content-type": "application/x-www-form-urlencoded",
            "referer": "https://snapsave.app/",
            "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36",
            "origin": "https://snapsave.app"
        };
    }

    async download(videoUrl) {
        try {
            const response = await axios.post(this.baseUrl, qs.stringify({ url: videoUrl }), { headers: this.headers });
            
            // فك التشفير
            const decodedHtml = decodeSnapsave(response.data);
            
            // استخراج روابط الفيديو من الـ HTML المفكوك باستخدام Regex
            const videoLinks = [];
            const regex = /href=\\"(https?:\/\/[^\\"]+)\\"[^>]*>تحميل الفيديو ([\d\w\s]+)?/g;
            let match;
            while ((match = regex.exec(decodedHtml)) !== null) {
                videoLinks.push({
                    quality: match[2]?.trim() || "Unknown",
                    url: match[1].replace(/&amp;/g, '&')
                });
            }

            return {
                title: "Snapsave Video",
                results: videoLinks
            };
        } catch (error) {
            throw new Error(`Error: ${error.message}`);
        }
    }
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('X-Powered-By', 'Tanjiro-Engine');

    const videoUrl = req.query.url || (req.body && req.body.url);

    if (!videoUrl) {
        return res.status(200).send(JSON.stringify({
            api: "Snapsave Multi-Downloader",
            status: "Online 🙂✨",
            usage: "?url=LINK",
            dev: "Tanjiro ✨"
        }, null, 4));
    }

    try {
        const snapsave = new SnapsaveAPI();
        const result = await snapsave.download(videoUrl);

        return res.status(200).send(JSON.stringify({
            status: "success",
            ...result,
            dev: "Tanjiro ✨"
        }, null, 4));

    } catch (error) {
        return res.status(400).send(JSON.stringify({
            status: "error",
            message: error.message
        }, null, 4));
    }
}
