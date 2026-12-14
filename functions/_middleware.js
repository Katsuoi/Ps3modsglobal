// SEO: injeta título, descrição, Open Graph e dados estruturados de cada mod
// no HTML servido, para o Google e previews de link enxergarem a página real
// (o conteúdo visível continua sendo montado pelo JavaScript da página).
const SITE = "https://jogosmodsglobal.pages.dev";
const API = "https://ps3modsglobal-community-api.madarauchiha76189.workers.dev";

function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function cleanText(value, max) {
  let text = String(value == null ? "" : value)
    .replace(/\[\[JMG_DET[\s\S]*?\]\]/g, " ")
    .replace(/\s+/g, " ").trim();
  if (text.length > max) text = text.slice(0, max - 1).trim() + "…";
  return text;
}

function absoluteImage(image, basePath) {
  if (!image) return SITE + "/imagens/banner.jpg";
  if (/^https?:\/\//i.test(image)) return image;
  try {
    return new URL(image, SITE + basePath).href;
  } catch (e) {
    return SITE + "/imagens/banner.jpg";
  }
}

async function communityMod(id) {
  const response = await fetch(API + "/api/mods", {
    headers: { "Origin": "https://katsuoi.github.io", "Accept": "application/json" },
    cf: { cacheTtl: 300, cacheEverything: true }
  });
  if (!response.ok) return null;
  const data = await response.json();
  const items = Array.isArray(data) ? data : (Array.isArray(data.items) ? data.items : []);
  return items.find(function (mod) { return mod && String(mod.id) === String(id); }) || null;
}

async function staticMod(context, id) {
  const response = await context.env.ASSETS.fetch(new URL("/mods.js", context.request.url));
  if (!response.ok) return null;
  const source = await response.text();
  // Extrai só os campos de texto do objeto com o id pedido, sem executar o arquivo.
  const block = source.match(new RegExp("\\{\\s*id:\\s*" + String(id).replace(/[^\d]/g, "") + "\\s*,[\\s\\S]*?\\n\\}"));
  if (!block) return null;
  const field = function (name) {
    const m = block[0].match(new RegExp(name + ":\\s*\"([^\"]*)\""));
    return m ? m[1] : "";
  };
  return {
    nome: field("nome"), categoria: field("categoria"), autor: field("autor"),
    versao: field("versao"), descricao: field("descricao"), imagem: field("imagem")
  };
}

function inject(html, mod, canonical, basePath) {
  const name = cleanText(mod.nome, 90) || "Mod de Skyrim";
  const title = name + " - Mod de Skyrim para PS3 | Jogos Mods Global";
  const desc = cleanText(mod.descricao, 155) ||
    ("Baixe " + name + ", mod de Skyrim Legendary Edition convertido para PlayStation 3.");
  const image = absoluteImage(mod.imagem, basePath);
  const schema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": name,
    "description": desc,
    "image": image,
    "url": canonical,
    "applicationCategory": "GameApplication",
    "operatingSystem": "PlayStation 3",
    "author": { "@type": "Person", "name": cleanText(mod.autor, 60) || "Jogos Mods Global" },
    "offers": { "@type": "Offer", "price": "0", "priceCurrency": "BRL" }
  };
  const head =
    "<title>" + esc(title) + "</title>" +
    '<meta name="description" content="' + esc(desc) + '">' +
    '<link rel="canonical" href="' + esc(canonical) + '">' +
    '<meta property="og:type" content="website">' +
    '<meta property="og:site_name" content="Jogos Mods Global">' +
    '<meta property="og:locale" content="pt_BR">' +
    '<meta property="og:title" content="' + esc(title) + '">' +
    '<meta property="og:description" content="' + esc(desc) + '">' +
    '<meta property="og:image" content="' + esc(image) + '">' +
    '<meta property="og:url" content="' + esc(canonical) + '">' +
    '<meta name="twitter:card" content="summary_large_image">' +
    '<meta name="twitter:title" content="' + esc(title) + '">' +
    '<meta name="twitter:description" content="' + esc(desc) + '">' +
    '<meta name="twitter:image" content="' + esc(image) + '">' +
    '<script type="application/ld+json">' +
    JSON.stringify(schema).replace(/</g, "\\u003c") + "</script>";

  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta\s+name="description"[^>]*>/i, "")
    .replace(/<link\s+rel="canonical"[^>]*>/i, "")
    .replace(/<meta\s+(?:property="og:[^"]*"|name="twitter:[^"]*")[^>]*>/gi, "");
  out = out.replace(/<\/head>/i, head + "</head>");
  // Conteúdo mínimo para robôs sem JavaScript.
  const noscript = "<noscript><h1>" + esc(name) + "</h1><p>" + esc(desc) +
    "</p><p>Mod de Skyrim Legendary Edition para PlayStation 3" +
    (mod.categoria ? " · Categoria: " + esc(cleanText(mod.categoria, 60)) : "") +
    (mod.autor ? " · Autor: " + esc(cleanText(mod.autor, 60)) : "") +
    '</p><p><a href="/mods/">Ver todos os mods de Skyrim para PS3</a></p></noscript>';
  out = out.replace(/<body[^>]*>/i, function (m) { return m + noscript; });
  return out;
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const id = url.searchParams.get("id");
  const isCommunity = url.pathname === "/mod-comunidade.html" || url.pathname === "/mod-comunidade";
  const isStatic = url.pathname === "/mods/mod.html" || url.pathname === "/mods/mod";
  if (!id || (!isCommunity && !isStatic) || context.request.method !== "GET") {
    return context.next();
  }
  try {
    const mod = isCommunity ? await communityMod(id) : await staticMod(context, id);
    if (!mod || !mod.nome) return context.next();
    const response = await context.next();
    const type = response.headers.get("content-type") || "";
    if (!type.includes("text/html")) return response;
    const canonical = SITE + (isCommunity ? "/mod-comunidade.html?id=" : "/mods/mod.html?id=") +
      encodeURIComponent(id);
    const html = inject(await response.text(), mod, canonical, isCommunity ? "/" : "/mods/");
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    return new Response(html, { status: response.status, headers: headers });
  } catch (error) {
    return context.next();
  }
}
