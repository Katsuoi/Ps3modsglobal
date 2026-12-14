/* Bloqueio de acesso ao catálogo — mantém somente o envio de mods disponível */
(function () {
  "use strict";
  if (location.hostname !== "jogosmodsglobal.pages.dev") return;
  // Robôs de busca e pré-visualização de links veem o conteúdo (SEO); pessoas continuam com a senha.
  if (/googlebot|bingbot|duckduckbot|yandexbot|baiduspider|slurp|facebookexternalhit|twitterbot|whatsapp|telegrambot|discordbot|linkedinbot/i.test(navigator.userAgent || "")) return;
  var path = location.pathname.toLowerCase().replace(/\/+$/, "") || "/";
  if (path === "/enviar-mod.html" || path === "/admin.html" || path === "/admin-catalogo.html") return;
  function start() {
    fetch((window.PS3MODS_API_URL || "") + "/api/site-gate", { cache: "no-store" })
      .then(function (response) { if (!response.ok) throw new Error("Não foi possível consultar o bloqueio"); return response.json(); })
      .then(function (cfg) {
        if (!cfg.enabled || !cfg.revision) return;
        var key = "ps3mg-video-gate-v2:" + cfg.revision;
        try { if (localStorage.getItem(key) === "ok") return; } catch (e) {}
        var style = document.createElement("style");
        style.textContent = ".ps3mg-gate-overlay{position:fixed;z-index:2147483000;inset:0;display:grid;place-items:center;padding:18px;background:rgba(4,8,15,.96);backdrop-filter:blur(8px)}.ps3mg-gate-card{box-sizing:border-box;width:min(100%,460px);padding:25px;border:1px solid #38485e;border-radius:18px;background:#141d2a;color:#f2f5fa;box-shadow:0 22px 70px #0009;font-family:system-ui,sans-serif}.ps3mg-gate-card h2{margin:0 0 12px;color:#e8ca8c;font-size:23px}.ps3mg-gate-card p{line-height:1.55;color:#c1ccdc}.ps3mg-gate-video{display:block;margin:18px 0;padding:13px;text-align:center;border-radius:9px;background:#e3c17b;color:#141923;font-weight:800;text-decoration:none}.ps3mg-gate-card input{box-sizing:border-box;width:100%;padding:13px;border:1px solid #40536c;border-radius:8px;background:#0b121b;color:#fff}.ps3mg-gate-card button{width:100%;margin-top:10px;padding:13px;border:0;border-radius:8px;background:#7dbfe8;color:#07111b;font-weight:800}.ps3mg-gate-status{min-height:20px;font-size:13px}body.ps3mg-gate-locked{overflow:hidden}";
        document.head.appendChild(style);
        var overlay = document.createElement("div");
        overlay.className = "ps3mg-gate-overlay";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-labelledby", "ps3mg-gate-title");
        var card = document.createElement("section"); card.className = "ps3mg-gate-card";
        var title = document.createElement("h2"); title.id = "ps3mg-gate-title"; title.textContent = "🔒 Acesso ao catálogo";
        var message = document.createElement("p"); message.textContent = cfg.message || ""; if (!message.textContent) message.hidden = true;
        var link = document.createElement("a"); link.href = cfg.videoUrl || "#"; link.target = "_blank"; link.rel = "noopener noreferrer"; link.className = "ps3mg-gate-video"; link.textContent = "▶ Assistir ao vídeo do canal";
        var form = document.createElement("form");
        var input = document.createElement("input"); input.type = "password"; input.autocomplete = "current-password"; input.placeholder = "Digite a senha encontrada no vídeo"; input.required = true; input.maxLength = 128;
        var button = document.createElement("button"); button.type = "submit"; button.textContent = "Desbloquear catálogo";
        var status = document.createElement("p"); status.className = "ps3mg-gate-status"; status.setAttribute("aria-live", "polite");
        form.append(input, button, status); card.append(title, message, link, form); overlay.appendChild(card); document.body.appendChild(overlay); document.body.classList.add("ps3mg-gate-locked");
        form.addEventListener("submit", function (event) {
          event.preventDefault(); button.disabled = true; status.textContent = "Verificando senha…";
          fetch((window.PS3MODS_API_URL || "") + "/api/site-gate/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: input.value, revision: cfg.revision }) })
            .then(function (response) { return response.json().then(function (data) { if (!response.ok) throw new Error(data.error || "Falha ao verificar senha"); return data; }); })
            .then(function () { try { localStorage.setItem(key, "ok"); } catch (e) {} overlay.remove(); document.body.classList.remove("ps3mg-gate-locked"); })
            .catch(function (error) { status.textContent = error.message || "Senha incorreta"; input.focus(); })
            .finally(function () { button.disabled = false; });
        });
      })
      .catch(function () { /* API indisponível: não bloqueia acidentalmente o envio de mods. */ });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
