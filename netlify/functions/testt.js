// دالة الـ API الرئيسية (نظام Vercel)
const handlerVercel = async (req, res) => {
    return res.status(200).send(JSON.stringify({
        status: "success",
        message: "تم التعرف على الـ API بنجاح في Netlify و Vercel! 🚀",
        platform: req.headers['x-platform'] || "unknown"
    }, null, 4));
};

export default handlerVercel;

// محول Netlify (لكي تظهر الدالة في لوحة التحكم)
export const handler = async (event) => {
    let responsePayload = { statusCode: 200, headers: { "Content-Type": "application/json" }, body: "" };

    const res = {
        status: (code) => { responsePayload.statusCode = code; return res; },
        setHeader: (key, value) => { responsePayload.headers[key] = value; return res; },
        send: (data) => { responsePayload.body = data; return res; },
        end: () => { return res; }
    };

    const req = {
        method: event.httpMethod,
        query: event.queryStringParameters || {},
        headers: event.headers || {},
        body: event.body ? JSON.parse(event.body) : {}
    };

    await handlerVercel(req, res);
    return responsePayload;
};
  
