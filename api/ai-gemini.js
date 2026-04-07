import axios from "axios";

class GeminiHistory {
    constructor() {
        // الرابط الكامل بالباراميترز الضرورية لمنع خطأ 400
        this.fullUrl = "https://gemini.google.com/_/BardChatUi/data/batchexecute?rpcids=MaZiqc&source-path=%2Fapp&bl=boq_assistant-bard-web-server_20260331.03_p2&f.sid=-957462607703611797&hl=en&_reqid=573580&rt=c";
        
        this.headers = {
            'Host': 'gemini.google.com',
            'Connection': 'keep-alive',
            'sec-ch-ua-full-version-list': '"Chromium";v="146.0.7680.177", "Not-A.Brand";v="24.0.0.0"',
            'sec-ch-ua-platform': '"Windows"',
            'sec-ch-ua': '"Chromium";v="146", "Not-A.Brand";v="24"',
            'X-Same-Domain': '1',
            'sec-ch-ua-model': '"V2029"',
            'sec-ch-ua-mobile': '?0',
            'x-goog-ext-73010989-jspb': '[0]',
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            'x-goog-ext-525001261-jspb': '[1,null,null,null,null,null,null,null,[4]]',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36',
            'Accept': '*/*',
            'Origin': 'https://gemini.google.com',
            'X-Requested-With': 'mark.via.gp',
            'Sec-Fetch-Site': 'same-origin',
            'Sec-Fetch-Mode': 'cors',
            'Sec-Fetch-Dest': 'empty',
            'Referer': 'https://gemini.google.com/',
            'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
            'Cookie': '__Secure-BUCKET=CNgD; HSID=AEUge3fWRe60PTneb; SSID=AMGIe4xXvWB923hMg; APISID=Uo7zpnN3v8F8srLJ/A9di8iramlqsGjBZc; SAPISID=0huF1adUQf-WRACQ/AsqLSRnucDKAleEoI; __Secure-1PAPISID=0huF1adUQf-WRACQ/AsqLSRnucDKAleEoI; __Secure-3PAPISID=0huF1adUQf-WRACQ/AsqLSRnucDKAleEoI; SEARCH_SAMESITE=CgQIxqAB; AEC=AaJma5u3RmbuDcmTQadYod7SeRJWU87Txa89ZtlCKLAWzuaQw7zv0l-QRLw; SID=g.a0008gi_E5IVRVemUs4A0eKsdoN1slZmIOKfCDW4WsMxBnj3jaeibzC315FF49rvivnTgtIskAACgYKAVMSARISFQHGX2MiaxbosZ7V5xrcj8sP-ZfR1BoVAUF8yKq4fko6OuP9DkNtbblXpgyF0076; __Secure-1PSID=g.a0008gi_E5IVRVemUs4A0eKsdoN1slZmIOKfCDW4WsMxBnj3jaei5OiB17I4Bc2c9VENxdDc_gACgYKAQISARISFQHGX2MirEThmT0-kb8NbFDYOc7SBxoVAUF8yKpzRsPwV7I-0cUoYl5cEtM-0076; __Secure-3PSID=g.a0008gi_E5IVRVemUs4A0eKsdoN1slZmIOKfCDW4WsMxBnj3jaeiSDI_05Oc5DkmItcadGaS3wACgYKAeESARISFQHGX2MiFcIHQbaG50-E2-wiGtRYqRoVAUF8yKp2xN36iqKAtVXi6XjlNg1c0076; NID=530=PjDITSudGg_yi7kviPK0QSLO3Li8xBmob3QH9BYxWZz-8WlPAoCvCI2odybHBm-P49PRrl0F_N5J67FgHwsz6FmbGhbY83_s2DzWdsk2-qVx81XsGSeTI-N6UeDyKlzDtf6sNLjbC32dFnilIOguVCECqhZ0cPwbCkxO7aFDWRAs3qw-yelcp65frT-OaShiB5_0qkL8_SjaEmJzhRBOGK6ohf2ejuBIDhmii1mHKPLYYacVo3khko6awqaLQJHlk53_dIQStkjFtEKgAcam3UZ_mwpLiegPH0tR_QuwmLWxQyjbnCMoibQE49B1fHIITVhQwVvhSaxy8BZhyqVyDx_I2q4arPQAu_YWpex5HdooIoHaPb6rCP2p1bkDGfkVyyvc1D5qgxKiFbZesaRJvDu1uxPhUlJUdvjWCShLE3BlXu46G95UsKaYP6fFYiE0oGSsWaaWodpWhRBKwEcZGKarLNKxy3LGbiNbuAdo87Jag6NQ5Hh6a3H9owtVaCzJiQFVacxQkA21Tp3DeXvslYaFSyp1Z75taBYRt6ompI2ZmT-iqBKPIQwe-Sr_sNoR833omPVgXmro06GA4saud03eRxwHfBW0FkaePBi1DeSmPOiGzKqhNhRo52OA-eftLD0FKZ29m6BW1l-fX4Iwenza-dWgiW5YklivGTStPlSH8e821PgXjYlfU7iH27VVKQT_pEEWnYMRPrLJ5KJmf44g2l6XcZimOJNLDqPD9gukG3k; __Secure-1PSIDTS=sidts-CjEBWhotCQiblflD2QukF02m1Wt64DquCl7TsRMIi63wIHgg761iA0o0hwvx1W_XDV_3EAA; __Secure-3PSIDTS=sidts-CjEBWhotCQiblflD2QukF02m1Wt64DquCl7TsRMIi63wIHgg761iA0o0hwvx1W_XDV_3EAA; SIDCC=AKEyXzX9gJKQuUF56d3Hwqp_ZeppIOP9RMKYDcCx0aN_LLwOOIUQ1fiqrNsg9l8Ou7nSZQHo; __Secure-1PSIDCC=AKEyXzU9Up8jSeOlJ84HuPEmLuLv7fnFhxM7VQzqNa7addx4ZPT4ysfzTCt7ShXVkcmboJpp; __Secure-3PSIDCC=AKEyXzWJkFqCUgaRvYEdWAux4B2MBDV3k-BKcoSJyHDUYYywHy2XoANTMbgGKJQISD-epbQw-g'
        };
    }

    async getList() {
        const postData = 'f.req=%5B%5B%5B%22MaZiqc%22%2C%22%5B13%2Cnull%2C%5B0%2Cnull%2C1%5D%5D%22%2Cnull%2C%22generic%22%5D%5D%5D&at=AJrheLWojVMEjovDxleJNawpH8IW%3A1775582776493&';

        try {
            const response = await axios.post(this.fullUrl, postData, {
                headers: this.headers,
                timeout: 30000
            });

            let rawData = response.data;

            // 1. تنظيف الرد من أرقام الـ Chunking التي يرسلها جوجل (مثل 2040، 56، إلخ)
            // نبحث عن أي نص يبدأ بـ [["wrb.fr" وينتهي بـ "generic"]]
            const parts = rawData.split(/\n\d+\n/); // تقسيم النص بناءً على أرقام جوجل الفاصلة
            let targetPart = parts.find(p => p.includes("MaZiqc"));

            if (!targetPart) {
                // محاولة أخيرة بـ Regex إذا فشل التقسيم
                const match = rawData.match(/\[\["wrb\.fr"[\s\S]*?,"generic"\]\]/);
                targetPart = match ? match[0] : null;
            }

            if (!targetPart) {
                throw new Error("Raw Data format changed. Could not isolate MaZiqc array.");
            }

            // 2. تحويل الجزء المستخرج إلى JSON
            const parsed = JSON.parse(targetPart);
            
            // 3. الدخول إلى مصفوفة البيانات (تأكد من المسار الصحيح للبيانات)
            const innerDataRaw = parsed[2]; 
            const innerData = JSON.parse(innerDataRaw);
            const chats = innerData[1] || [];

            return chats.map(c => ({
                id: c[0],
                title: c[1],
                timestamp: c[5] ? c[5][0] : null,
                timeHuman: c[5] ? new Date(c[5][0] * 1000).toLocaleString('ar-YE') : "غير معروف"
            }));

        } catch (error) {
            throw new Error(`Extraction Failed: ${error.message}`);
        }
    }
}

export default async function handler(req, res) {
    const commonHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Content-Type': 'application/json; charset=utf-8',
        'X-Powered-By': 'Tanjiro-Scraper-V3'
    };

    // دالة مساعدة لإرسال الرد
    const sendResponse = (statusCode, payload) => {
        const bodyString = JSON.stringify(payload, null, 4);
        if (res && typeof res.status === 'function') {
            Object.entries(commonHeaders).forEach(([k, v]) => res.setHeader(k, v));
            return res.status(statusCode).send(bodyString);
        }
        return new Response(bodyString, { status: statusCode, headers: commonHeaders });
    };

    if (req.method === 'OPTIONS') return sendResponse(200, { message: "ok" });

    try {
        const scraper = new GeminiHistory();
        const results = await scraper.getList();

        return sendResponse(200, {
            status: "success",
            total: results.length,
            result: results,
            dev: "Tanjiro ✨"
        });

    } catch (error) {
        return sendResponse(500, {
            status: "error",
            message: error.message
        });
    }
}
