// Esta branch de testes usa exclusivamente a API e o banco de testes.
const API_ORIGIN = "https://ps3modsglobal-community-api-test.madarauchiha76189.workers.dev";
const TRUSTED_SITE_ORIGIN = "https://teste.jogosmodsglobal.pages.dev";
const WORKER_ALLOWED_ORIGIN = TRUSTED_SITE_ORIGIN;

export async function onRequest(context) {
  const incoming = context.request;
  const browserOrigin = incoming.headers.get("Origin");

  // The public proxy only accepts browser requests originating from the new site.
  if (browserOrigin) {
    let parsed;
    try { parsed = new URL(browserOrigin); } catch { return Response.json({ error: "Origem não autorizada" }, { status: 403 }); }
    const host = parsed.hostname;
    const allowed = parsed.protocol === "https:" && (host === "jogosmodsglobal.pages.dev" || host === "teste.jogosmodsglobal.pages.dev" || host.endsWith(".jogosmodsglobal.pages.dev"));
    if (!allowed) return Response.json({ error: "Origem não autorizada" }, { status: 403 });
  }

  const sourceUrl = new URL(incoming.url);
  const targetUrl = new URL(sourceUrl.pathname + sourceUrl.search, API_ORIGIN);
  const headers = new Headers(incoming.headers);

  // The existing Worker currently trusts the old GitHub Pages origin.
  // This server-side proxy is the only caller that supplies that trusted Origin.
  // Authentication remains enforced by the Worker (password, 2FA, bearer tokens).
  headers.set("Origin", WORKER_ALLOWED_ORIGIN);
  headers.delete("Host");

  const init = {
    method: incoming.method,
    headers,
    redirect: "manual"
  };
  if (incoming.method !== "GET" && incoming.method !== "HEAD") {
    init.body = incoming.body;
  }

  const upstream = await fetch(new Request(targetUrl.toString(), init));
  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.delete("access-control-allow-origin");
  responseHeaders.delete("access-control-allow-credentials");

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders
  });
}
