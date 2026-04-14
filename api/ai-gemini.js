import axios from "axios";

class GeminiAPI {
  constructor() {
    // تحديث الرابط للرابط الرسمي المستخرج من ملف requests.txt
    this.baseUrl = "https://gemini.google.com/_/BardChatUi/data/assistant.lamda.BardFrontendService/StreamGenerate";
    
    // البيانات الحساسة المستخرجة من الـ cURL والطلب الخاص بك
    this.params = {
      bl: "boq_assistant-bard-web-server_20260412.13_p0",
      hl: "en",
      _reqid: "3038452",
      rt: "c",
      "f.sid": "-8858419363261257106"
    };

    this.headers = {
      "Accept": "*/*",
      "Accept-Language": "de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7",
      "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
      "Cookie": "__Secure-BUCKET=CNgD; HSID=AEUge3fWRe60PTneb; SSID=AMGIe4xXvWB923hMg; APISID=Uo7zpnN3v8F8srLJ/A9di8iramlqsGjBZc; SAPISID=0huF1adUQf-WRACQ/AsqLSRnucDKAleEoI; __Secure-1PAPISID=0huF1adUQf-WRACQ/AsqLSRnucDKAleEoI; __Secure-3PAPISID=0huF1adUQf-WRACQ/AsqLSRnucDKAleEoI; SEARCH_SAMESITE=CgQIxqAB; SID=g.a0008gi_E5IVRVemUs4A0eKsdoN1slZmIOKfCDW4WsMxBnj3jaeibzC315FF49rvivnTgtIskAACgYKAVMSARISFQHGX2MiaxbosZ7V5xrcj8sP-ZfR1BoVAUF8yKq4fko6OuP9DkNtbblXpgyF0076; __Secure-1PSID=g.a0008gi_E5IVRVemUs4A0eKsdoN1slZmIOKfCDW4WsMxBnj3jaei5OiB17I4Bc2c9VENxdDc_gACgYKAQISARISFQHGX2MirEThmT0-kb8NbFDYOc7SBxoVAUF8yKpzRsPwV7I-0cUoYl5cEtM-0076; __Secure-3PSID=g.a0008gi_E5IVRVemUs4A0eKsdoN1slZmIOKfCDW4WsMxBnj3jaeiSDI_05Oc5DkmItcadGaS3wACgYKAeESARISFQHGX2MiFcIHQbaG50-E2-wiGtRYqRoVAUF8yKp2xN36iqKAtVXi6XjlNg1c0076; AEC=AaJma5sBB2uA9jQL1jtWYK72Za6WOuQpQliro8I6FhBYNFn1zEeiTPA2sOk; NID=530=LKyEUYCG4kl8_qvzk9r74t6pj5ye4tjdiOlsoE9HEID1P4021-nf2nMDIKHrnbGi-JLv86BASncymsftBxlxdT8uUn5tP1QD0uUruIOe8TLDqUtBs6rh90Pikd-EH5EduZbE5YAEoCxz5H3PHjdQB6GIHasgcmVlxfFOXNo3VSRziaUDjjwPld_RSBt5o5lFsenh-m89IE4ZYbzIMm6dnF4hQXCJPbx3a-OqEf50VIBDY96qheb3PesI-G_W0n5TRXNEBF6IHLl28aasEOg4mLbAuhfBb1MvMEDyu8_xvsu3EIGwKi5q2Sfj8lGoiP12k9uH3332_hE_AvcPMjpiI2E6ri-W87791v_JsFMkoyV7ZLt78MwbiMDgRWlkwsf9OXI0Yw6049jC0Enu_OhgTlb5vBZypHXPcPnXLeslYFHdtVpZqcuGbytffN6gGW3yyqxeC39T6LMHLitabSB2epbl-jcC44a9hCk0lnhIih4a3fUYHixZbLrUm-KFTUKO7SXGj4dmKFtStrumGDSTMxBnXHGk6OufnZcHLxlFzQNN_v4o1lJGcINnSPnKiIqrEcB0vKaGjXLQLOhkLMBPTdZ4sTnZGM0gs3MuXlLwk6V5038lY2PuytMfQTyPeb9a1PbCvBP5nV8BmXrvdMRFUEiXdzpk1D18oBj5E8-H0JmP-CG4IsrNTXcTbvUvGHIQOnbd3VSlxVCZ-R36GUorMo_vX1YVKSNxTbe5BlHz3Fqcmxw; __Secure-STRP=AEEP7gKj84HLaeOthSzUeNJuRo66RRjEYwD3kTaeqys6fUPtLo9pqHqno41oYx1R06yQkYQ126_ycDcDSTLYPwje7uG_rz2FNg; __Secure-1PSIDTS=sidts-CjEBWhotCZRsKr69eGHd1DBEKzDj2oe-zBjGx3LaIEMF6wwpBZ9hv7EvVwdGLundOuknEAA; __Secure-3PSIDTS=sidts-CjEBWhotCZRsKr69eGHd1DBEKzDj2oe-zBjGx3LaIEMF6wwpBZ9hv7EvVwdGLundOuknEAA; SIDCC=AKEyXzWQgw9hi3ZgCRrr18CPrcKxk0BNiuEStnXSUz18TnyUpyRXosJbXqBUPVQcnXLNOHIk4Q; __Secure-1PSIDCC=AKEyXzXHpdasnMgOETOnC_ty6F-Y1cNB61QZB3kbENKao4c9okL5Hy1F4Xog3djYgnKQsUcPUA; __Secure-3PSIDCC=AKEyXzXjFAEQlWM9Kp3_uNFogJeThvJJZIl20zzD-lqUE84tQZtTwdPoMRMZ7spMAezGnL1zLg",
      "Origin": "https://gemini.google.com",
      "Referer": "https://gemini.google.com/",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36",
      "X-Same-Domain": "1"
    };
    
    // الـ at token ضروري جداً لتجاوز حماية جوجل
    this.atToken = "AJrheLWoZcnnQAB48LSHepmKg4ia:1776152434056";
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
