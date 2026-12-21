(function () {
  "use strict";
  // Todo download de mod passa pela tela de anúncio (download.html, 7s).
  // Intercepta: (1) qualquer botão marcado data-monetag-download="1", em
  // qualquer lugar da página (inclui o botão fixo mobile e patches); e
  // (2) como rede de segurança, qualquer link direto para os hosts de
  // arquivo (MediaFire/Drive/Docs) — ex.: links de requisitos.
  var GATE_URL = "https://jogosmodsglobal.pages.dev/download.html";
  var ALLOWED_HOSTS = ["mediafire.com", "drive.google.com", "drive.usercontent.google.com", "docs.google.com"];

  function hostPermitido(host) {
    host = String(host || "").toLowerCase();
    return ALLOWED_HOSTS.some(function (h) { return host === h || host.endsWith("." + h); });
  }

  document.addEventListener("click", function (event) {
    if (/\/download\.html$/i.test(window.location.pathname)) return;
    var link = event.target && event.target.closest ? event.target.closest("a[href]") : null;
    if (!link || !link.href || link.getAttribute("href") === "#") return;
    var target;
    try { target = new URL(link.href, window.location.href); } catch (error) { return; }
    if (target.protocol !== "https:" && target.protocol !== "http:") return;
    var marcado = link.getAttribute("data-monetag-download") === "1";
    if (!marcado && !hostPermitido(target.hostname)) return;
    // Host fora da lista da tela de download: não intercepta, senão o
    // download.html bloquearia o link e o arquivo ficaria inacessível.
    if (!hostPermitido(target.hostname)) return;
    event.preventDefault();
    event.stopPropagation();
    var modId = link.getAttribute("data-mod-id") || "";
    var name = link.getAttribute("data-download-name") || link.textContent || "Download";
    var query = "?url=" + encodeURIComponent(target.href) + "&mod=" + encodeURIComponent(modId) + "&name=" + encodeURIComponent(name.trim());
    window.location.href = GATE_URL + query;
  }, true);
})();
