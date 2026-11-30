const API_ORIGIN = "https://ps3modsglobal-community-api-test.madarauchiha76189.workers.dev";
const TRUSTED_SITE_ORIGIN = "https://teste.jogosmodsglobal.pages.dev";
const WORKER_ALLOWED_ORIGIN = TRUSTED_SITE_ORIGIN;

// The branch alias and Cloudflare's 8-character deployment URLs are valid
// only for this isolated test proxy. Never accept the production root domain.
function isTrustedTestOrigin(origin) {
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== "https:" || parsed.origin !== origin || parsed.port) {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();
    return hostname === "teste.jogosmodsglobal.pages.dev" ||
      /^[0-9a-f]{8}\.jogosmodsglobal\.pages\.dev$/.test(hostname);
  } catch {
    return false;
  }
}

export async function onRequest(context) {
  const incoming = context.request;
  const browserOrigin = incoming.headers.get("Origin");

  // Same-origin GET/HEAD requests may omit Origin. If it is present,
  // it must be the test branch alias or one of this project's preview URLs.
  if (browserOrigin && !isTrustedTestOrigin(browserOrigin)) {
    return Response.json({ error: "Origem não autorizada no ambiente de testes" }, { status: 403 });
  }

  const sourceUrl = new URL(incoming.url);
  const targetUrl = new URL(sourceUrl.pathname + sourceUrl.search, API_ORIGIN);
  const headers = new Headers(incoming.headers);

  // Keep the upstream Worker allowlist fixed to the test alias. The browser's
  // preview origin is validated above; it is never forwarded as a trusted origin.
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
