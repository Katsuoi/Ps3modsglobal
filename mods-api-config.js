// A branch de teste usa sempre a API isolada de testes.
// O alias da branch e os previews de 8 caracteres usam o proxy same-origin.
// Em qualquer outro host, o fallback continua apontando apenas para o Worker
// de teste (que rejeita origens não autorizadas), nunca para a API de produção.
(function(){
  var host = window.location.hostname.toLowerCase();
  var isTestPages =
    host === "teste.jogosmodsglobal.pages.dev" ||
    /^[0-9a-f]{8}\.jogosmodsglobal\.pages\.dev$/.test(host);

  window.PS3MODS_API_URL = isTestPages
    ? ""
    : "https://ps3modsglobal-community-api-test.madarauchiha76189.workers.dev";
})();
