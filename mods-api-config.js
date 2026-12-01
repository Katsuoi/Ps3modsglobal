// Usa proxy same-origin no Cloudflare Pages para evitar bloqueio CORS no novo endereço.
// O GitHub Pages antigo continua falando diretamente com o Worker até a migração ser validada.
(function(){
  var host = window.location.hostname;
  var isPagesDomain = host === "jogosmodsglobal.pages.dev" || host.endsWith(".jogosmodsglobal.pages.dev");
  // Em Pages, use o proxy same-origin. A branch de testes aponta para a API de teste.
  window.PS3MODS_API_URL = isPagesDomain ? "" : "https://ps3modsglobal-community-api.madarauchiha76189.workers.dev";
})();
