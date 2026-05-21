import axios from "axios";

class GeminiAPI {
  constructor() {
    // تحديث الرابط للرابط الرسمي المستخرج من ملف requests.txt
    this.baseUrl = "https://gemini.google.com/_/BardChatUi/data/assistant.lamda.BardFrontendService/StreamGenerate";
    
    // البيانات الحساسة المستخرجة من الـ cURL والطلب الخاص بك
    this.params = {
      bl: "boq_assistant-bard-web-server_20260511.16_p20",
      hl: "en",
      _reqid: "8236086",
      rt: "c",
      "f.sid": "-5141043682869080096"
    };

    // تم ترميز وتنسيق الكوكيز هنا بشكل آمن لمنع كراش الحروف غير الصالحة في الـ Headers
    const secureCookies = [
      "__Secure-BUCKET=CNgD",
      "HSID=AEUge3fWRe60PTneb",
      "SSID=AMGIe4xXvWB923hMg",
      "APISID=Uo7zpnN3v8F8srLJ/A9di8iramlqsGjBZc",
      "SAPISID=0huF1adUQf-WRACQ/AsqLSRnucDKAleEoI",
      "__Secure-1PAPISID=0huF1adUQf-WRACQ/AsqLSRnucDKAleEoI",
      "__Secure-3PAPISID=0huF1adUQf-WRACQ/AsqLSRnucDKAleEoI",
      "SEARCH_SAMESITE=CgQIxqAB",
      "SID=g.a0009wi_E8aiO3PqSh7QLVXa4ldq63HQT5RQSSCtTpYab7a4X0QU3ZA1-cedsPEpRWN4S6q5egACgYKAWMSARISFQHGX2MisSYO12nSDacNhPDmmmfT7BoVAUF8yKoNceDRVWP1VsXTekGH2cxl0076",
      "__Secure-1PSID=g.a0009wi_E8aiO3PqSh7QLVXa4ldq63HQT5RQSSCtTpYab7a4X0QUIQxzxQjrzR6amubDzzRFWAACgYKAfQSARISFQHGX2MiKUp9j960YZfpVHYeJY0P0BoVAUF8yKoeiM1tZ6LUdZjRlYpHDPt-0076",
      "__Secure-3PSID=g.a0009wi_E8aiO3PqSh7QLVXa4ldq63HQT5RQSSCtTpYab7a4X0QUtKlUbDRER8Fr1ta1assoGQACgYKAcoSARISFQHGX2MitONBHwrRvVoiNdtHB9cV8hoVAUF8yKrB_oqTFfSYGBP0X6g-lQyZ0076",
      "AEC=AaJma5tvXODXhmspNzB4dj5w2V_5NDevcd3BTb6aJDEB2Jy6kHn5zgBQfUM",
      "NID=531=dbvZL4w2YBgTmb5jNNfsTwnSRzS4wVFM6C32X05peuNluxzQwENhTHN-DaesDM83PgQ0fcSciKMygoHhAuYHiD4gBqJITVGkx2KoWpYgLmtBnBtb4DorgG481cpT1hDfRNTJdMtYjnL6uKSzLud287dMsTRGVkzp3W1VDhKDGe2PF3yEqyZUkIAu5cZ3hwbGhMoGloPLZWU2dv_ZHHNpqMguoh4Zwbo_5UhbbxnJ2Ltjq2__589sVA0qDK1tdQb71YbpiTbSn19JXOFT2xPITRHUKrdHqvLhZKMqBQmWj1HvpyWRNpE0B6L62oWhMR0uDmhh8mKMXuXt4Hh42sVJYm_qjWmBYTDK1VOrz3INLqkd-d6c1nG2hE9G47dZQhWgZHRn2__e0679SxSHScMPWh-Zca6KdIuLSIeLquxGOBYgOtKJQXkRmxU_tsez_r2Ab2gFN6IEh_hgPr87_jkJOKgsYQUkByMMmQ8FYnbPRMN4uS1DXNwTre9frMpl33ScED-kymX3SJbjWjqk167qw_lO3qHrtPcrl5W0jXcmxCnoeaIcrMFQFNNHayeMAgf_g9qN90479_e_fiS479faTXCZL-k11YruFUSbfb59fNB_i9J3Hh5zzYK8PicRYhkgsqcQmNUErHVkztiD5hQlBb5_O4BfNkMeu_DBAQA1sYgKUVaOJgGmllJFjGrcFLqh8w6vI7QpWsaUQObA9H06s17_3wGOaSGQ9Ol7",
      "__Secure-1PSIDTS=sidts-CjEBhkeRd0FKOegnvxYt7bJ7JWFMNEN_njcO9oq4l8lZ4qE4_EWWdGENuT-BdyGEz4tlEAA",
      "__Secure-3PSIDTS=sidts-CjEBhkeRd0FKOegnvxYt7bJ7JWFMNEN_njcO9oq4l8lZ4qE4_EWWdGENuT-BdyGEz4tlEAA",
      `COMPASS=${encodeURIComponent("gemini-pd=CjwACWuJV93jFYb_b6k1ZbZc5AVi75OXfwVJx6huPFdJgLZgT-iphNSBtyIyTho-2Gurv4U86El7hPmdVFUQs_6_0AYaZgAJa4lXBLqjIRYYUlcRrYWA_i6MAStjNvmHzzVOpBDJ914A_zeORiy7EtrhjHFO9L2LET97hvHt1UE7w3m_RCi1uH2XbSrJf4EBpgCEdZ7Aectj3Vx8fVuMJdtJLGAcs6tYja6GSyABMAE:gemini-hl=CkkACWuJV4Jq7gXnYGXm-CCWRGf1MNczIJ0yMsen8R98zb0fdd_v1HDcw_-Y0Gxw7WZu_GGVl89NUAGecp6EG6tM_DjudIlkdiK-EPv-v9AGGnMACWuJVz64O52brvF9ROcUBIVGd3a6DMpJQ73pfJH6e32gKl95rPQWckKcvBeDVW6RVB3_lILWQTli24tYgOpx6M8YTAhbfAV_6H1UBAHelnzyQJ6epjlTm2iSUZ6NNf3LWrF53FLb9gwfpvgYG2bF_02yIAEwAQ")}`,
      "SIDCC=AKEyXzVejfVpggL34n7fKK9HUkhmMCXUYNb2Z-dztr1ltjelmcRQ5ZKE-eInyhy9eCs__7hnHw",
      "__Secure-1PSIDCC=AKEyXzX95paxZM5dAx8QON7n8ec5odE9sQTFYbQ6DBLBYDTsYc3zzxgTiq35VI-EvsSDEKNqMw",
      "__Secure-3PSIDCC=AKEyXzWdx4IdpVtYrRDQu1y7Y5Y-hiCT5azqtu2eSOne38Eby5JUvWe_oQFEHBORd-NWG68SDw"
    ].join("; ");

    this.headers = {
      "Accept": "*/*",
      "Accept-Language": "de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7",
      "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
      "Cookie": secureCookies,
      "Origin": "https://gemini.google.com",
      "Referer": "https://gemini.google.com/",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36",
      "X-Same-Domain": "1"
    };
    
    // الـ at token ضروري جداً لتجاوز حماية جوجل
    this.atToken = "AOOh0PFTYEN0qu-e8WFhdywr7vnx:1779346867929";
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
