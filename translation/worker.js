const ALLOWED_ORIGIN = /^https:\/\/[a-z0-9-]+\.jogosmodsglobal\.pages\.dev$/i;
const MAX_DAILY_NEURONS = 8000;
const NEURON_SCALE = 1000;
const MAX_TEXT_CHARS = 6000;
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
function todayUtc() { return new Date().toISOString().slice(0, 10); }
function estimateUnits(text) {
  // Reserva conservadoramente 0,1 Neuron por caractere e reconcilia com o uso real.
  return Math.max(1, Math.ceil(String(text).length * 100));
}
function splitForModel(value, maximum) {
  const text = String(value || "");
  const pieces = [];
  let rest = text;
  while (rest.length > maximum) {
    let cut = maximum;
  const separators = ["\n\n", "\n", ". ", "! ", "? ", "; ", ", ", " "];
    let best = -1;
    for (const separator of separators) {
      const candidate = rest.lastIndexOf(separator, maximum);
      if (candidate > maximum * 0.45 && candidate > best) {
        best = candidate + separator.length;
      }
    }
    if (best > 0) cut = best;
    pieces.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  if (rest) pieces.push(rest);
  return pieces;
}
async function translateOne(env, text) {
  const source = "pt", target = "en";
  const hash = await digest(source + "|" + target + "|" + text);
  const cached = await env.DB.prepare(
    "SELECT translated_text FROM jmg_translation_cache WHERE source_hash=?"
  ).bind(hash).first();
  if (cached && typeof cached.translated_text === "string" && cached.translated_text) {
    return { translated_text: cached.translated_text, cached: true };
  }
  if (text.length > 450) {
    const parts = splitForModel(text, 450);
    const translatedParts = [];
    let usedNeurons = 0;
    for (const part of parts) {
      const result = await translateOne(env, part);
      if (!result || result.pending || !result.translated_text) return result || { pending: true, code: "PART_FAILED" };
      translatedParts.push(result.translated_text);
      usedNeurons += Number(result.neurons || 0);
    }
    const combined = translatedParts.join(" ");
    const savedAt = new Date().toISOString();
    await env.DB.prepare(
      "INSERT INTO jmg_translation_cache(source_hash,source_lang,target_lang,source_text,translated_text,created_at,updated_at) " +
      "VALUES(?,?,?,?,?,?,?) ON CONFLICT(source_hash) DO UPDATE SET translated_text=excluded.translated_text,updated_at=excluded.updated_at"
    ).bind(hash, source, target, text, combined, savedAt, savedAt).run();
    return { translated_text: combined, cached: false, chunked: true, neurons: usedNeurons };
  }
  const day = todayUtc(), estimate = estimateUnits(text), now = new Date().toISOString();
  const reservation = await env.DB.prepare(
    "INSERT INTO jmg_translation_usage(day,reserved_units,calls,updated_at) VALUES(?,?,1,?) " +
    "ON CONFLICT(day) DO UPDATE SET reserved_units=reserved_units+excluded.reserved_units," +
    "calls=calls+1,updated_at=excluded.updated_at " +
    "WHERE reserved_units+excluded.reserved_units<=? RETURNING reserved_units"
  ).bind(day, estimate, now, MAX_DAILY_NEURONS * NEURON_SCALE).first();
  if (!reservation) return { pending: true, code: "DAILY_BUDGET", error: "Limite diário seguro de tradução atingido." };

  let reserved = true;
  try {
    const preserved = [];
    const prepared = text.replace(
      /(?:https?:\/\/|www\.)[^\s<>"']+|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|\b(?:PlayStation 3|PS3|Xbox 360|Skyrim(?: Legendary Edition)?|Fallout 4|GTA V|Nexus Mods|Monetag|Cloudflare)\b/gi,
      value => {
        const token = "ZXQJMGKEEP" + preserved.length + "QXZ";
        preserved.push({ token, value });
        return token;
      }
    );
    const output = await env.AI.run("@cf/meta/m2m100-1.2b", { text: prepared, source_lang: source, target_lang: target });
    let translated = String(output?.translated_text ?? output?.result?.translated_text ?? output?.answer ?? output?.result?.answer ?? output?.translation ?? "").trim();
    if (!translated) throw new Error("O modelo não retornou texto traduzido.");
    preserved.forEach(item => { translated = translated.split(item.token).join(item.value); });
    const reported = Number(output?.usage?.neurons ?? output?.result?.usage?.neurons);
    const actualUnits = Number.isFinite(reported) && reported >= 0 ? Math.ceil(reported * NEURON_SCALE) : estimate;
    await env.DB.prepare(
      "UPDATE jmg_translation_usage SET reserved_units=MAX(0,reserved_units-?+?),updated_at=? WHERE day=?"
    ).bind(estimate, actualUnits, new Date().toISOString(), day).run();
    reserved = false;
    const savedAt = new Date().toISOString();
    await env.DB.prepare(
      "INSERT INTO jmg_translation_cache(source_hash,source_lang,target_lang,source_text,translated_text,created_at,updated_at) " +
      "VALUES(?,?,?,?,?,?,?) ON CONFLICT(source_hash) DO UPDATE SET translated_text=excluded.translated_text,updated_at=excluded.updated_at"
    ).bind(hash, source, target, text, translated, savedAt, savedAt).run();
    return { translated_text: translated, cached: false, neurons: Number.isFinite(reported) ? reported : null };
  } catch (error) {
    if (reserved) {
      try { await env.DB.prepare("UPDATE jmg_translation_usage SET reserved_units=MAX(0,reserved_units-?),updated_at=? WHERE day=?").bind(estimate, new Date().toISOString(), day).run(); } catch (_) {}
    }
    const message = String(error?.message || error), code = error?.code || error?.cause?.code || null;
    console.error("[JMG_TRANSLATION_AI_ERROR]", JSON.stringify({ message, code, textLength: text.length }));
    if (/3036|daily free allocation|used up|quota|neurons/i.test(message + " " + code)) {
      return { pending: true, code: "CLOUDFLARE_DAILY_LIMIT", error: "A franquia diária gratuita da Cloudflare foi atingida." };
    }
    return { pending: true, code: "AI_REQUEST_FAILED", error: "Não foi possível gerar a tradução agora." };
  }
}
async function translateCatalogRow(env, row) {
  const source = JSON.parse(row.source_json || "{}");
  const translated = {};
  const fields = row.kind === "ui" ? ["text"] : ["nome", "categoria", "descricao"];
  for (const field of fields) {
    const value = String(source[field] || "");
    if (!value) { translated[field] = value; continue; }
    const result = await translateOne(env, value);
    if (!result || result.pending || !result.translated_text) {
      await env.DB.prepare("UPDATE jmg_translation_catalog SET status='pending',updated_at=? WHERE id=?").bind(new Date().toISOString(), row.id).run();
      return false;
    }
    translated[field] = result.translated_text;
  }
  await env.DB.prepare("UPDATE jmg_translation_catalog SET status='done',translated_json=?,updated_at=? WHERE id=? AND source_hash=?")
    .bind(JSON.stringify(translated), new Date().toISOString(), row.id, row.source_hash).run();
  return true;
}
async function backfillCommunityMod(env, row) {
  const mod = JSON.parse(row.payload || "{}");
  const source = { nome: mod.nome || "", categoria: mod.categoria || "", descricao: mod.descricao || "" };
  const sourceHash = JSON.stringify(source);
  if (mod.translations?.en?.status === "done" && mod.translations.en.sourceHash === sourceHash) return true;
  const translated = {};
  for (const field of ["nome", "categoria", "descricao"]) {
    if (!source[field]) { translated[field] = source[field]; continue; }
    const result = await translateOne(env, source[field]);
    if (!result || result.pending || !result.translated_text) return false;
    translated[field] = result.translated_text;
  }
  const latest = await env.DB.prepare("SELECT payload FROM mods WHERE id=?").bind(row.id).first();
  if (!latest) return true;
  const current = JSON.parse(latest.payload || "{}");
  const check = { nome: current.nome || "", categoria: current.categoria || "", descricao: current.descricao || "" };
  if (JSON.stringify(check) !== sourceHash) return false;
  current.translations = current.translations || {};
  current.translations.en = { status: "done", sourceHash, translatedAt: new Date().toISOString(), ...translated };
  await env.DB.prepare("UPDATE mods SET payload=? WHERE id=?").bind(JSON.stringify(current), row.id).run();
  return true;
}
async function runBackfill(env) {
  if (!env.DB || !env.AI) return;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS jmg_translation_catalog (id TEXT PRIMARY KEY,kind TEXT NOT NULL,source_json TEXT NOT NULL,source_hash TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',translated_json TEXT,updated_at TEXT NOT NULL)").run();
  const ui = await env.DB.prepare("SELECT id,kind,source_json,source_hash FROM jmg_translation_catalog WHERE kind='ui' AND status<>'done' ORDER BY id LIMIT 2").all();
  for (const row of ui.results || []) if (!(await translateCatalogRow(env, row))) return;
  const legacy = await env.DB.prepare("SELECT id,kind,source_json,source_hash FROM jmg_translation_catalog WHERE kind='mod' AND status<>'done' ORDER BY CAST(substr(id,5) AS INTEGER) LIMIT 1").first();
  if (legacy && !(await translateCatalogRow(env, legacy))) return;
  const community = await env.DB.prepare("SELECT id,payload FROM mods WHERE COALESCE(json_extract(payload,'$.translations.en.status'),'')<>'done' ORDER BY id LIMIT 1").first();
  if (community) await backfillCommunityMod(env, community);
}
export default {
  async scheduled(controller, env, ctx) { ctx.waitUntil(runBackfill(env)); },
  async fetch(request, env) {
    const url = new URL(request.url), origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "jmg-translation-test", provider: "Cloudflare Workers AI", model: "@cf/meta/m2m100-1.2b", languages: ["pt","en"], persistent_cache: "D1", daily_neuron_hard_stop: MAX_DAILY_NEURONS }, 200, origin);
    }
    if (!allowed(origin)) return json({ error: "Origin not allowed" }, 403, origin);
    if (request.method === "GET" && url.pathname === "/catalog") {
      if (!env.DB) return json({ error: "Translation storage is not configured." }, 503, origin);
      const rows = await env.DB.prepare("SELECT id,translated_json FROM jmg_translation_catalog WHERE kind='mod' AND status='done' ORDER BY id").all();
      return json({ items: (rows.results || []).map(row => ({ id: Number(String(row.id).slice(4)), translations: { en: { status: "done", ...JSON.parse(row.translated_json || "{}") } } })) }, 200, origin);
    }
    if (request.method === "GET" && url.pathname === "/dictionary") {
      if (!env.DB) return json({ error: "Translation storage is not configured." }, 503, origin);
      const rows = await env.DB.prepare("SELECT source_text,translated_text FROM jmg_translation_cache WHERE source_lang='pt' AND target_lang='en' ORDER BY updated_at DESC LIMIT 1500").all();
      return json({ entries: rows.results || [] }, 200, origin);
    }
    if (request.method !== "POST" || !["/translate","/translate-batch"].includes(url.pathname)) return json({ error: "Not found" }, 404, origin);
    if (!env.DB || !env.AI) return json({ error: "Translation service is not configured." }, 503, origin);
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400, origin); }
    const source = String(body?.source_lang || "pt").toLowerCase().split("-")[0], target = String(body?.target_lang || "en").toLowerCase().split("-")[0];
    if (source !== "pt" || target !== "en") return json({ error: "Somente tradução de português para inglês está habilitada." }, 400, origin);
    if (url.pathname === "/translate") {
      const text = String(body?.text || "").trim();
      if (!text || text.length > MAX_TEXT_CHARS) return json({ error: "Text must contain 1 to " + MAX_TEXT_CHARS + " characters" }, 413, origin);
      const result = await translateOne(env, text);
      return json(result, result.pending ? 429 : 200, origin);
    }
    const items = Array.isArray(body?.items) ? body.items : [];
    if (!items.length || items.length > 16) return json({ error: "Envie de 1 a 16 textos por lote." }, 400, origin);
    const clean = []; let total = 0;
    for (let i = 0; i < items.length; i++) {
      const text = String(items[i]?.text || "").trim();
      if (!text || text.length > MAX_TEXT_CHARS) { clean.push({ id: items[i]?.id ?? i, pending: true, code: "INVALID_TEXT" }); continue; }
      total += text.length; clean.push({ id: items[i]?.id ?? i, text });
    }
    if (total > 16000) return json({ error: "O lote excede 16.000 caracteres." }, 413, origin);
    const results = [];
    for (const item of clean) {
      if (!item.text) { results.push(item); continue; }
      const result = await translateOne(env, item.text);
      results.push({ id: item.id, ...result });
      if (result.code === "DAILY_BUDGET" || result.code === "CLOUDFLARE_DAILY_LIMIT") {
        for (const pending of clean.slice(results.length)) results.push({ id: pending.id, pending: true, code: result.code, error: result.error });
        break;
      }
    }
    return json({ results }, 200, origin);
  }
};