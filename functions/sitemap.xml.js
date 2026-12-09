const SITE = "https://jogosmodsglobal.pages.dev";
const API = "https://ps3modsglobal-community-api.madarauchiha76189.workers.dev";

function xmlEscape(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function addUrl(urls, path) {
  if (typeof path === "string" && path.startsWith("/") && !path.startsWith("//")) {
    urls.add(path);
  }
}

export async function onRequest() {
  const urls = new Set();

  // Páginas públicas e úteis para quem pesquisa o catálogo.
  [
    "/",
    "/mods/index.html",
    "/mods/categorias.html",
    "/tutoriais.html",
    "/contato.html"
  ].forEach(function(path) { addUrl(urls, path); });

  // O catálogo local contém exatamente os IDs públicos de 1 a 61.
  for (let id = 1; id <= 61; id++) {
    addUrl(urls, "/mods/mod.html?id=" + id);
  }

  // A API pública retorna apenas os envios disponíveis no catálogo da comunidade.
  try {
    const response = await fetch(API + "/api/mods", {
      headers: {
        "Origin": "https://katsuoi.github.io",
        "Accept": "application/json"
      },
      cf: { cacheTtl: 60, cacheEverything: true }
    });

    if (response.ok) {
      const data = await response.json();
      const items = Array.isArray(data) ? data : (Array.isArray(data.items) ? data.items : []);
      items.forEach(function(mod) {
        if (!mod || mod.id === undefined || mod.id === null || mod.id === "") return;
        // IDs são codificados para manter XML e URLs válidos.
        addUrl(urls, "/mod-comunidade.html?id=" + encodeURIComponent(String(mod.id)));
      });
    }
  } catch (error) {
    // Em caso de falha da API, as páginas públicas do catálogo estático continuam listadas.
  }

  const body = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    Array.from(urls).map(function(path) {
      return "  <url><loc>" + xmlEscape(SITE + path) + "</loc></url>";
    }).join("\n") +
    "\n</urlset>";

  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=300, s-maxage=300"
    }
  });
}
