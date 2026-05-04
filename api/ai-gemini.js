import axios from "axios";

class GeminiAPI {
  constructor() {
    // تحديث الرابط للرابط الرسمي المستخرج من ملف requests.txt
    this.baseUrl = "https://gemini.google.com/_/BardChatUi/data/assistant.lamda.BardFrontendService/StreamGenerate";
    
    // البيانات الحساسة المستخرجة من الطلب الجديد 
    this.params = {
      bl: "boq_assistant-bard-web-server_20260427.06_p7",
      hl: "en",
      _reqid: "3363006",
      rt: "c",
      "f.sid": "9025021975643289982"
    };

    this.headers = {
      "Accept": "*/*",
      "Accept-Language": "de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7",
      "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
      // الكوكيز المحدثة بالكامل من الملف 
      "Cookie": "__Secure-BUCKET=CNgD; HSID=AEUge3fWRe60PTneb; SSID=AMGIe4xXvWB923hMg; APISID=Uo7zpnN3v8F8srLJ/A9di8iramlqsGjBZc; SAPISID=0huF1adUQf-WRACQ/AsqLSRnucDKAleEoI; __Secure-1PAPISID=0huF1adUQf-WRACQ/AsqLSRnucDKAleEoI; __Secure-3PAPISID=0huF1adUQf-WRACQ/AsqLSRnucDKAleEoI; SEARCH_SAMESITE=CgQIxqAB; SID=g.a0008gi_E5IVRVemUs4A0eKsdoN1slZmIOKfCDW4WsMxBnj3jaeibzC315FF49rvivnTgtIskAACgYKAVMSARISFQHGX2MiaxbosZ7V5xrcj8sP-ZfR1BoVAUF8yKq4fko6OuP9DkNtbblXpgyF0076; __Secure-1PSID=g.a0008gi_E5IVRVemUs4A0eKsdoN1slZmIOKfCDW4WsMxBnj3jaei5OiB17I4Bc2c9VENxdDc_gACgYKAQISARISFQHGX2MirEThmT0-kb8NbFDYOc7SBxoVAUF8yKpzRsPwV7I-0cUoYl5cEtM-0076; __Secure-3PSID=g.a0008gi_E5IVRVemUs4A0eKsdoN1slZmIOKfCDW4WsMxBnj3jaeiSDI_05Oc5DkmItcadGaS3wACgYKAeESARISFQHGX2MiFcIHQbaG50-E2-wiGtRYqRoVAUF8yKp2xN36iqKAtVXi6XjlNg1c0076; __Secure-STRP=AEEP7gJ6He87cttmEiJeZqNkZ9e2AV1H0tXhdN5PIihhgMkE1jvSzSIhGa9jE9S7C0elc55MtwvL6UmBiHOzpIY71i_2vx2X-j9t; AEC=AaJma5uRoIumnjOH4jEX-wCDwJ5qpBjnTxVexQbq0pL9y4eIMRoVve03SHs; NID=531=EnhH5i9wDmYEl0d7LoTN5r2BxjKMRAG33tQocMveGLjHImxiLi_h9LjBtabeBqEr60KpSAuOw5HeMtSz7NbUSpkgmR1bcniVJ57k4-p74FS7A26cFJmrhk2RyuqQYRb-QWerfnFKCplm4yCv0IYB-ZztsgVcTcVIeBunpvUVM3WkYcsncX14PNsa5vCUh43C3uzdAnw_MTxDyuZIFdbAWfyx2dGsstJVByDR4LKty99GREaXPWQrvqSxTLBwJW9rP35VmibXyyKcb56Rb98u1hCCnxWMg5x8yUng3-Qts02qx7Qija-L-DJGZQY-0k22yAHssNh0n-cy7HWxr9rJ9pvGPZ014HJ-TCKQpMTDTjq-jEKNa1gggcNzY0Fyt3ohacKd6_7Pkfs31EzCuU74KHXoABzeOHvngvF7nUGgIMN2TyX3LD8I-shDAmtGSUE9RwmaeQkJW2EURhd-th95apbI78DNuOgm1Hr9GrtLvcVMJesq3u1vyD_alU0Au-R2PBRgvw_kpPkraisXQyZvCSN1sbjVGgjnROtYwCRXEIvWVF1HLGRHT6YnwywZ5Z5njXgAhc7pVHR_SDssMHUJQv6XGUKQZhu4futZfNInoQ5-bN6Ymd1FNbN3u8nfA-zb7UBcl_MAKV_yQgp1GFfwQPLi4c95Ruj_nfWxpvqUFfH6p_bbWHmRHnYtltBgOxbTnmEXQ8YCnqQalXWZazk5gOJ_BXjBtC6p3-t2ina9gnJv8mI; COMPASS=gemini-pd=CjwACWuJV93jFYb_b6k1ZbZc5AVi75OXfwVJx6huPFdJgLZgT-iphNSBtyIyTho-2Gurv4U86El7hPmdVFUQ2v3nzwYaZgAJa4lXBLqjIRYYUlcRrYWA_i6MAStjNvmHzzVOpBDJ914A_zeORiy7EtrhjHFO9L2LET97hvHt1UE7w3m_RCi1uH2XbSrJf4EBpgCEdZ7Aectj3Vx8fVuMJdtJLGAcs6tYja6GSyABMAE; __Secure-1PSIDTS=sidts-CjEBhkeRd92B4eZSvnpaOe5lDoi4hUOXZz4FirAJBx09pNLZmVHbfqhxWq3k6SrNFc-MEAA; __Secure-3PSIDTS=sidts-CjEBhkeRd92B4eZSvnpaOe5lDoi4hUOXZz4FirAJBx09pNLZmVHbfqhxWq3k6SrNFc-MEAA; SIDCC=AKEyXzWkobPfWZ0CCfrfuL3T_Vatz_qnGVuKs3s4oA8lA279X_t4aTjSty7kHXqqPPPmHuiZNw; __Secure-1PSIDCC=AKEyXzUE28bUV1xee0rzLhhziqJ1r537cDUm61c30Wo-1ChGWDW1071uJC8ix0fk-hBstA0Okg; __Secure-3PSIDCC=AKEyXzWbPs5roY2VJvxOwsQ6fKwdfKE01keL9Fx7zmpQYHgZKUld-uMwyDJBnCNBZCWNMWPaxw",
      "Origin": "https://gemini.google.com",
      "Referer": "https://gemini.google.com/",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36",
      "X-Same-Domain": "1"
    };
    
    // التوكن الجديد المستخرج من نهاية f.req في ملفك 
    this.atToken = "AJrheLVErhzABg7dNiof1AXccf2B:1777904986870";
  }

  async chat({ prompt }) {
    // بناء الـ f.req بنفس التنسيق الذي يتوقعه جوجل للدردشة
    const fReq = JSON.stringify([
        null,
        JSON.stringify([
            [prompt, 0, null, null, null, null, 0],
            ["en"],
            ["", "", "", null, null, null, null, null, null, ""],
            null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 1
        ])
    ]);

    const postData = new URLSearchParams({
        "f.req": fReq,
        "at": this.atToken
    });

    try {
      const response = await axios.post(this.baseUrl, postData.toString(), {
        params: this.params,
        headers: this.headers,
        timeout: 30000
      });

      // تنظيف الاستجابة لأن جوجل يرسلها بتنسيق Chunked/JSON Array معقد
      const responseData = response.data;
      
      // منطق استخراج النص من مصفوفات جوجل المعقدة
      const jsonChunks = responseData.split('\n');
      let finalContent = "";
      
      for (const chunk of jsonChunks) {
          try {
              const parsed = JSON.parse(chunk);
              if (Array.isArray(parsed) && parsed[0][0] === "wrb.fr") {
                  const innerData = JSON.parse(parsed[0][2]);
                  // استخراج النص من المصفوفة العميقة
                  const text = innerData[4][0][1][0];
                  if (text) finalContent = text;
              }
          } catch (e) { continue; }
      }

      return finalContent || "لم أستطع تحليل الرد بشكل صحيح، جرب تحديث الـ Cookies.";
    } catch (error) {
      throw new Error(`خطأ في السكراب: ${error.message}`);
    }
  }
}

export default async function handler(req, res) {
    let body = {};
    try {
        if (req.body) {
            body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
        }
    } catch (e) { body = {}; }

    let prompt, imageUrl;
    
    if (req.query && (req.query.prompt || req.query.imageUrl)) {
        prompt = req.query.prompt;
        imageUrl = req.query.imageUrl;
    } else {
        try {
            const fullUrl = req.url.startsWith('http') ? req.url : `http://localhost${req.url}`;
            const urlObj = new URL(fullUrl);
            prompt = urlObj.searchParams.get('prompt');
            imageUrl = urlObj.searchParams.get('imageUrl');
        } catch (e) {
            prompt = null;
            imageUrl = null;
        }
    }

    prompt = prompt || body.prompt;
    imageUrl = imageUrl || body.imageUrl;

    const commonHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Content-Type': 'application/json; charset=utf-8',
        'X-Powered-By': 'Tanjiro-Engine'
    };

    const sendResponse = (statusCode, payload) => {
        const bodyString = JSON.stringify(payload, null, 4);
        if (res && typeof res.status === 'function') {
            Object.entries(commonHeaders).forEach(([k, v]) => res.setHeader(k, v));
            return res.status(statusCode).send(bodyString);
        }
        return new Response(bodyString, { status: statusCode, headers: commonHeaders });
    };

    if (req.method === 'OPTIONS') return sendResponse(200, { message: "ok" });

    if (!prompt) {
        return sendResponse(200, {
            api: "Gemini AI Chat (Scraper Edition)",
            status: "Online 🙂✨",
            dev: "Tanjiro ✨",
            usage: { example: "?prompt=مرحبا" }
        });
    }

    try {
        const gemini = new GeminiAPI();
        const output = await gemini.chat({ prompt });

        return sendResponse(200, {
            status: "success",
            response: output,
            dev: "Tanjiro ✨"
        });

    } catch (error) {
        return sendResponse(500, {
            status: "error",
            message: error.message
        });
    }
}
