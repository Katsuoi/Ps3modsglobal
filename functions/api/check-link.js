// Verificação server-side de links de download (MediaFire/Drive).
// O navegador não consegue ler essas páginas por CORS; aqui no servidor
// conseguimos ver status, redirecionamentos e a página de erro do host.
// Segurança: só hosts de download conhecidos, sem IPs privados, exige
// header Authorization (Bearer) para não virar proxy aberto.

const ALLOWED_SUFFIXES = [
  "mediafire.com",
  "drive.google.com",
  "drive.usercontent.google.com",
  "docs.google.com",
];
const MAX_URLS = 20;
const TIMEOUT_MS = 10000;
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0 Safari/537.36";

function hostAllowed(hostname) {
  const h = String(hostname || "").toLowerCase();
  if (!h || h === "localhost" || h.endsWith(".local")) return false;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return false; // IP literal
  if (h.includes(":")) return false; // IPv6 literal
  return ALLOWED_SUFFIXES.some((s) => h === s || h.endsWith("." + s));
}

function parseAllowed(raw) {
  let u;
  try {
    u = new URL(String(raw || "").trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (!hostAllowed(u.hostname)) return null;
  return u;
}

async function fetchWithTimeout(url, init) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

// Segue redirecionamentos manualmente, só para hosts permitidos.
async function follow(startUrl, method) {
  let url = startUrl;
  for (let hop = 0; hop < 6; hop++) {
    const res = await fetchWithTimeout(url.toString(), {
      method,
      redirect: "manual",
      headers: {
        "User-Agent": UA,
        Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
        ...(method === "GET" ? { Range: "bytes=0-65535" } : {}),
      },
    });
    const loc = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && loc) {
      const next = parseAllowed(new URL(loc, url).toString());
      // Redirecionou para fora da lista (ex.: página de erro/captcha):
      // devolve a resposta do salto para classificar pelo destino.
      if (!next) return { res, finalUrl: new URL(loc, url), escaped: true };
      url = next;
      continue;
    }
    return { res, finalUrl: url, escaped: false };
  }
  return { res: null, finalUrl: url, escaped: false, tooMany: true };
}

function isMediaFireError(url) {
  return /mediafire\.com$/i.test(url.hostname) &&
    /error\.php/i.test(url.pathname);
}


async function checkMediaFire(url, raw) {
  const m = url.pathname.match(/\/file\/([a-z0-9]+)/i);
  if (!m) return null;
  const api = "https://www.mediafire.com/api/1.5/file/get_info.php?quick_key=" +
    encodeURIComponent(m[1]) + "&response_format=json";
  const res = await fetchWithTimeout(api, { headers: { "User-Agent": UA } });
  if (!res.ok) return null;
  const data = await res.json().catch(() => null);
  const r = data && data.response;
  if (!r) return null;
  if (r.file_info) return { url: raw, estado: "ok", motivo: "MediaFire confirma o arquivo (" + (r.file_info.filename || "") + ")" };
  if (r.result === "Error")
    return { url: raw, estado: "off", motivo: "MediaFire: arquivo inexistente/apagado" };
  return null;
}

async function checkOne(raw) {
  const url = parseAllowed(raw);
  if (!url) return { url: raw, estado: "inc", motivo: "host não permitido para verificação" };
  try {
    if (/mediafire\.com$/i.test(url.hostname)) {
      const viaApi = await checkMediaFire(url, raw).catch(() => null);
      if (viaApi) return viaApi;
    }
    // GET leve (Range) para enxergar página de erro do MediaFire, que
    // responde 200 com "Invalid or Deleted File" em alguns casos.
    const { res, finalUrl, escaped, tooMany } = await follow(url, "GET");
    if (tooMany || !res) return { url: raw, estado: "inc", motivo: "redirecionamentos demais" };
    if (isMediaFireError(finalUrl))
      return { url: raw, estado: "off", motivo: "MediaFire: arquivo inválido ou apagado" };
    if (res.status === 404 || res.status === 410)
      return { url: raw, estado: "off", motivo: "HTTP " + res.status };
    if (escaped)
      return { url: raw, estado: "inc", motivo: "redirecionou para fora do host (" + finalUrl.hostname + ")" };

    const type = (res.headers.get("content-type") || "").toLowerCase();
    if (res.ok && type.includes("text/html")) {
      const body = (await res.text()).slice(0, 200000);
      if (/Invalid or Deleted File|arquivo.*(inválido|excluído)|file has been removed/i.test(body))
        return { url: raw, estado: "off", motivo: "host diz que o arquivo foi removido" };
      if (/drive\.google\.com/i.test(finalUrl.hostname) &&
          /(não é possível acessar|you need access|request access|solicitar acesso)/i.test(body))
        return { url: raw, estado: "off", motivo: "Drive: sem acesso público" };
      return { url: raw, estado: "ok", motivo: "página do arquivo responde (HTTP " + res.status + ")" };
    }
    if (res.ok || res.status === 206)
      return { url: raw, estado: "ok", motivo: "HTTP " + res.status };
    if (res.status === 403 || res.status === 429)
      return { url: raw, estado: "inc", motivo: "host bloqueou a verificação (HTTP " + res.status + ")" };
    return { url: raw, estado: "inc", motivo: "HTTP " + res.status + " (sem certeza)" };
  } catch (e) {
    return { url: raw, estado: "inc", motivo: "sem resposta do host (rede/timeout)" };
  }
}

export async function onRequestPost(context) {
  const auth = context.request.headers.get("Authorization") || "";
  if (!/^Bearer\s+\S+/.test(auth))
    return Response.json({ error: "Não autorizado" }, { status: 401 });

  let data;
  try {
    data = await context.request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }
  const urls = Array.isArray(data.urls) ? data.urls.slice(0, MAX_URLS) : [];
  if (!urls.length)
    return Response.json({ error: "Envie {urls:[...]}" }, { status: 400 });

  // MediaFire bloqueia parte dos IPs da Cloudflare (403): repetir os
  // inconclusivos algumas vezes costuma cair num IP liberado.
  let results = await Promise.all(urls.map((u) => checkOne(String(u))));
  for (let round = 0; round < 3; round++) {
    const retry = results.map((r, i) => (r.estado === "inc" ? i : -1)).filter((i) => i >= 0);
    if (!retry.length) break;
    const again = await Promise.all(retry.map((i) => checkOne(String(urls[i]))));
    again.forEach((r, j) => { if (r.estado !== "inc") results[retry[j]] = r; });
  }
  return Response.json({ results }, {
    headers: { "Cache-Control": "no-store" },
  });
}
