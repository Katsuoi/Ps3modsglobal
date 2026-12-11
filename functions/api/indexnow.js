const SITE = "https://jogosmodsglobal.pages.dev";
const KEY = "37a50817c8fdb5572beda4df93aa3813";
const KEY_LOCATION = SITE + "/" + KEY + ".txt";
const ENDPOINT = "https://api.indexnow.org/indexnow";

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

export async function onRequest(context) {
  if (context.request.method !== "POST") return json({ error: "Método não permitido." }, 405);
  const origin = context.request.headers.get("Origin");
  if (origin && origin !== SITE) return json({ error: "Origem não autorizada." }, 403);

  let body;
  try { body = await context.request.json(); }
  catch (_) { return json({ error: "Corpo JSON inválido." }, 400); }

  const input = Array.isArray(body && body.urls) ? body.urls : [];
  const urls = Array.from(new Set(input.filter(function(value) {
    if (typeof value !== "string" || value.length > 2048) return false;
    try {
      const u = new URL(value);
      if (u.origin !== SITE) return false;
      return u.pathname === "/" ||
        u.pathname === "/mods/index.html" ||
        u.pathname === "/mods/categorias.html" ||
        u.pathname === "/tutoriais.html" ||
        u.pathname === "/contato.html" ||
        (u.pathname === "/mods/mod.html" && /^\d+$/.test(u.searchParams.get("id") || "")) ||
        (u.pathname === "/mod-comunidade.html" && !!u.searchParams.get("id"));
    } catch (_) { return false; }
  }))).slice(0, 100);

  if (!urls.length) return json({ error: "Nenhuma URL pública válida para envio." }, 400);

  try {
    const upstream = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: "jogosmodsglobal.pages.dev",
        key: KEY,
        keyLocation: KEY_LOCATION,
        urlList: urls
      })
    });
    if (upstream.status !== 200 && upstream.status !== 202) {
      const detail = await upstream.text().catch(function(){ return ""; });
      return json({ error: "IndexNow recusou o envio.", status: upstream.status, detail: detail.slice(0, 500) }, 502);
    }
    return json({ ok: true, status: upstream.status, submitted: urls.length });
  } catch (error) {
    return json({ error: "Falha ao conectar ao IndexNow.", detail: String(error && error.message || error) }, 502);
  }
}
