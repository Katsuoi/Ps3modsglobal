const ALLOWED_ORIGIN = /^https:\/\/[a-z0-9-]+\.jogosmodsglobal\.pages\.dev$/i;
const ALLOWED_LANGS = new Set(["af","am","ar","ast","az","ba","be","bg","bn","br","bs","ca","ceb","cs","cv","cy","da","de","el","en","es","et","fa","ff","fi","fr","fy","ga","gd","gl","gu","ha","he","hi","hr","ht","hu","hy","id","ig","ilo","is","it","ja","jv","ka","kk","km","kn","ko","lb","ln","lo","lt","lv","mg","mk","ml","mn","mr","ms","my","ne","nl","no","ns","oc","or","pa","pl","ps","pt","ro","ru","sd","si","sk","sl","so","sq","sr","ss","su","sv","sw","ta","th","tl","tn","tr","uk","ur","uz","vi","xh","yi","yo","zh"]);
const allowed = origin => ALLOWED_ORIGIN.test(origin || "");
const cors = origin => ({
  "Access-Control-Allow-Origin": allowed(origin) ? origin : "null",
  "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});
const json = (data, status, origin) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors(origin) }
});
const encoder = new TextEncoder();
async function digest(value) {
  const bytes = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return [...new Uint8Array(bytes)].map(x => x.toString(16).padStart(2, "0")).join("");
}
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "jmg-translation-test", provider: "Cloudflare Workers AI", model: "@cf/meta/m2m100-1.2b", free_plan_hard_stop: true }, 200, origin);
    }
    if (request.method !== "POST" || url.pathname !== "/translate") return json({ error: "Not found" }, 404, origin);
    if (!allowed(origin)) return json({ error: "Origin not allowed" }, 403, origin);
    if (Number(request.headers.get("Content-Length") || 0) > 12000) return json({ error: "Request too large" }, 413, origin);
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400, origin); }
    const target = String(body?.target_lang || "").toLowerCase().split("-")[0];
    const source = String(body?.source_lang || "pt").toLowerCase().split("-")[0];
    const text = String(body?.text || "").trim();
    if (!ALLOWED_LANGS.has(target) || !ALLOWED_LANGS.has(source) || target === source) return json({ error: "Unsupported language" }, 400, origin);
    if (!text || text.length > 4500) return json({ error: "Text must contain 1 to 4500 characters" }, 413, origin);
    const key = await digest(source + "|" + target + "|" + text);
    const cache = caches.default;
    const cacheKey = new Request(new URL("/__translation_cache/" + key, url.origin));
    const hit = await cache.match(cacheKey);
    if (hit) return json({ translated_text: await hit.text(), cached: true }, 200, origin);
    const now = Date.now();
    const bucket = Math.floor(now / 60000);
    const clientKey = request.headers.get("CF-Connecting-IP") || "unknown";
    globalThis.__jmgTranslationRate ||= new Map();
    const rates = globalThis.__jmgTranslationRate;
    for (const [k, v] of rates) if (v.bucket < bucket) rates.delete(k);
    const rateKey = clientKey + "|" + bucket;
    const used = rates.get(rateKey)?.count || 0;
    // A tarefa Translation da Cloudflare suporta até 720 solicitações/minuto.
    // Mantemos 120/min por IP para permitir lotes paralelos sem rajadas excessivas.
    if (used >= 120) return json({ error: "Translation temporarily limited. Please try again shortly." }, 429, origin);
    rates.set(rateKey, { bucket, count: used + 1 });
    try {
      const output = await env.AI.run("@cf/meta/m2m100-1.2b", { text, source_lang: source, target_lang: target });
      const translated = String(
        output?.translated_text ??
        output?.result?.translated_text ??
        output?.answer ??
        output?.result?.answer ??
        output?.translation ??
        output?.response ??
        ""
      ).trim();
      if (!translated) {
        const shape = output && typeof output === "object" ? Object.keys(output).join(",") : typeof output;
        console.error("[JMG_TRANSLATION_EMPTY_OUTPUT]", JSON.stringify({ shape, sample: JSON.stringify(output)?.slice(0, 500), source, target }));
        throw new Error("Empty translation output; received fields: " + (shape || "none"));
      }
      ctx.waitUntil(cache.put(cacheKey, new Response(translated, { headers: { "Cache-Control": "public, max-age=604800" } })));
      return json({ translated_text: translated, cached: false }, 200, origin);
    } catch (error) {
      const message = String(error?.message || error);
      const code = error?.code || error?.cause?.code || null;
      console.error("[JMG_TRANSLATION_AI_ERROR]", JSON.stringify({
        name: error?.name || "Error",
        message,
        code,
        target,
        source,
        textLength: text.length
      }));
      if (/3036|daily free allocation|used up|quota|neurons/i.test(message + " " + code)) {
        return json({ error: "Daily free translation allowance reached. It will reset automatically.", code: "FREE_DAILY_LIMIT" }, 429, origin);
      }
      // Return a short diagnostic so the browser can show the actual cause.
      return json({
        error: "Workers AI request failed.",
        code: code ? String(code) : "AI_REQUEST_FAILED",
        detail: message.slice(0, 240)
      }, 503, origin);
    }
  }
};