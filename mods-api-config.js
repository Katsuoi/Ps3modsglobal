// Usa proxy same-origin no Cloudflare Pages para evitar bloqueio CORS no novo endereço.
// O GitHub Pages antigo continua falando diretamente com o Worker até a migração ser validada.
(function(){
  var host = window.location.hostname;
  var isNewPages = host === "jogosmodsglobal.pages.dev";
  var isTestPages = host === "teste-atualizado.jogosmodsglobal.pages.dev" || host === "teste.jogosmodsglobal.pages.dev" || host.endsWith(".jogosmodsglobal.pages.dev");
  window.PS3MODS_API_URL = isNewPages ? "" : (isTestPages ? "https://ps3modsglobal-community-api-test.madarauchiha76189.workers.dev" : "https://ps3modsglobal-community-api.madarauchiha76189.workers.dev");
})();
