function jmgCommunityImageUrl(value){
 var raw=String(value||"").trim();if(!raw)return "";
 var preview=location.hostname!=="jogosmodsglobal.pages.dev"&&location.hostname.endsWith(".jogosmodsglobal.pages.dev");
 if(preview)raw=raw.replace(/^https:\/\/ps3modsglobal-community-api\.madarauchiha76189\.workers\.dev\/media\//i,"https://ps3modsglobal-community-api-test.madarauchiha76189.workers.dev/media/");
 return raw;
}
(function(){if(document.querySelector('script[data-ps3-notifications]'))return;var s=document.createElement("script");s.src="/notifications.js?v=20261123-1";s.defer=true;s.setAttribute("data-ps3-notifications","1");document.head.appendChild(s);})();
(function(){
var API=(typeof window.PS3MODS_API_URL==="string"?window.PS3MODS_API_URL:"https://ps3modsglobal-community-api.madarauchiha76189.workers.dev");
var communityCountsPromise=fetch(API+"/api/download-counts",{cache:"no-store"}).then(function(r){if(!r.ok)throw Error("Contagens indisponíveis");return r.json();}).catch(function(){return {counts:{}};});
function setCommunityCount(el,id,counts){var n=Math.max(0,Number((counts||{})[String(id)])||0);el.textContent="↓ "+n.toLocaleString("pt-BR")+" downloads";}
function normCat(v){return String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();}
function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function card(m,detail){var c=el("article","card-mod card-comunidade"),img=el("img");img.src=jmgCommunityImageUrl(m.imagem);img.alt=m.nome||"Mod";img.loading="lazy";img.onerror=function(){this.style.display="none"};c.appendChild(img);c.appendChild(el("span","origem-comunidade","Comunidade"));c.appendChild(el("span","categoria",m.genero==="Ambos"?"Armaduras (F/M)":(m.categoria||"Comunidade")));var updatedAt=m.downloadUpdatedAt?Date.parse(m.downloadUpdatedAt):0;if(updatedAt&&Date.now()-updatedAt<7*24*60*60*1000&&Date.now()>=updatedAt){var updateBadge=el("span","badge-mod-atualizado","ATUALIZADO");updateBadge.title="Link de download atualizado nos últimos 7 dias";c.appendChild(updateBadge);}if(m.is18){var badge=el("span","badge-18","+18");badge.style.cssText="display:inline-block;margin:6px 0;padding:4px 9px;border-radius:6px;background:#8f2638;color:#fff;font-size:11px;font-weight:800;letter-spacing:.5px";c.appendChild(badge);}c.appendChild(el("h3","",m.nome||"Mod sem nome"));c.appendChild(el("p","",(m.descricao||"").slice(0,130)));var count=el("span","download-count");count.setAttribute("data-download-count","");count.setAttribute("data-mod-id",m.id);setCommunityCount(count,m.id,window.PS3MODS_DOWNLOAD_COUNTS||{});c.appendChild(count);communityCountsPromise.then(function(data){setCommunityCount(count,m.id,data.counts||{});});var a=el("a","download","Ver Mod");a.href=detail?"../mod-comunidade.html?id="+encodeURIComponent(m.id):"mod-comunidade.html?id="+encodeURIComponent(m.id);c.appendChild(a);var fav=el("button","btn-fav","☆ Favoritar");fav.type="button";fav.setAttribute("data-fav",m.id);var initialFavs=[];try{initialFavs=JSON.parse(localStorage.getItem("ps3mods_favoritos")||"[]")}catch(e){}var isFav=initialFavs.some(function(v){return String(v)===String(m.id)});fav.textContent=isFav?"★ Favorito":"☆ Favoritar";fav.classList.toggle("favoritado",isFav);fav.addEventListener("click",function(){if(typeof window.toggleFavorito==="function"){window.toggleFavorito(m.id);return;}var list=[];try{list=JSON.parse(localStorage.getItem("ps3mods_favoritos")||"[]")}catch(e){}var key=String(m.id),idx=list.findIndex(function(v){return String(v)===key});if(idx>=0)list.splice(idx,1);else list.push(m.id);localStorage.setItem("ps3mods_favoritos",JSON.stringify(list));document.querySelectorAll("[data-fav]").forEach(function(b){var active=list.some(function(v){return String(v)===String(b.getAttribute("data-fav"))});b.textContent=active?"★ Favorito":"☆ Favoritar";b.classList.toggle("favoritado",active)});});c.appendChild(fav);return c;}
(window.PS3MODS_COMMUNITY_PROMISE || fetch(API+"/api/mods").then(function(r){if(!r.ok)throw Error("A API respondeu com HTTP "+r.status);return r.json()}).then(function(data){return Array.isArray(data.items)?data.items:[]})).then(function(items){items=Array.isArray(items)?items:[];
var catParam=new URLSearchParams(location.search).get("categoria");if(catParam){items=items.filter(function(m){var all=[m.categoria].concat(Array.isArray(m.categorias)?m.categorias:[]);return all.some(function(c){return normCat(c)===normCat(catParam)||normCat(c).indexOf(normCat(catParam))!==-1;});});}var detail=document.getElementById("community-detail");if(detail){detail.textContent="";var id=new URLSearchParams(location.search).get("id"),m=items.find(function(x){return String(x.id)===String(id)});if(!m){detail.textContent="Mod não encontrado.";return;}
var seoDescription=String(m.descricao||"Mod de Skyrim Legendary Edition para PlayStation 3.").replace(/\s+/g," ").trim().slice(0,300);
var seoUrl="https://jogosmodsglobal.pages.dev/mod-comunidade.html?id="+encodeURIComponent(m.id);
document.title=m.nome+" para Skyrim PS3 | Jogos Mods Global";
function seoMeta(selector,attr,value){var node=document.head.querySelector(selector);if(!node){node=document.createElement("meta");var match=selector.match(/(?:name|property)="([^"]+)"/);node.setAttribute(selector.indexOf("property=")>=0?"property":"name",match[1]);document.head.appendChild(node);}node.setAttribute(attr,value);}
seoMeta('meta[name="description"]',"content",seoDescription);
seoMeta('meta[property="og:title"]',"content",document.title);
seoMeta('meta[property="og:description"]',"content",seoDescription);
seoMeta('meta[property="og:type"]',"content","article");
seoMeta('meta[property="og:url"]',"content",seoUrl);
if(m.imagem)seoMeta('meta[property="og:image"]',"content",new URL(m.imagem, "https://jogosmodsglobal.pages.dev/").href);
var canonical=document.head.querySelector('link[rel="canonical"]');if(!canonical){canonical=document.createElement("link");canonical.rel="canonical";document.head.appendChild(canonical);}canonical.href=seoUrl;
var schema=document.createElement("script");schema.type="application/ld+json";schema.id="community-mod-seo-schema";schema.textContent=JSON.stringify({"@context":"https://schema.org","@type":"SoftwareApplication","name":m.nome,"description":seoDescription,"applicationCategory":"Game","operatingSystem":"PlayStation 3","url":seoUrl,"image":m.imagem||undefined,"author":{"@type":"Organization","name":"Jogos Mods Global"}});document.head.appendChild(schema);
var shell=el("div","community-detail-layout");
var heading=el("header","detail-heading");
var headingTop=el("div","detail-heading-top");
headingTop.appendChild(el("span","detail-eyebrow","JOGOS MODS GLOBAL  /  COMUNIDADE"));
var categoryChip=el("span","detail-category-chip",m.genero==="Ambos"?"Armaduras (F/M)":(m.categoria||"Mod"));
headingTop.appendChild(categoryChip);
heading.appendChild(headingTop);
heading.appendChild(el("h1","",m.nome||"Mod sem nome"));
var headingMeta=el("div","detail-heading-meta");
var detailCount=el("span","detail-download-count");
detailCount.setAttribute("data-download-count","");
detailCount.setAttribute("data-mod-id",m.id);
setCommunityCount(detailCount,m.id,window.PS3MODS_DOWNLOAD_COUNTS||{});
headingMeta.appendChild(detailCount);
communityCountsPromise.then(function(data){setCommunityCount(detailCount,m.id,data.counts||{});});
var detailUpdatedAt=m.downloadUpdatedAt?Date.parse(m.downloadUpdatedAt):0;
if(detailUpdatedAt&&Date.now()-detailUpdatedAt<7*24*60*60*1000&&Date.now()>=detailUpdatedAt){var detailBadge=el("span","badge-mod-atualizado","DOWNLOAD ATUALIZADO");detailBadge.title="Link de download atualizado nos últimos 7 dias";headingMeta.appendChild(detailBadge);}
if(m.is18){var adult=el("span","badge-18","18+  CONTEÚDO ADULTO");headingMeta.appendChild(adult);}
heading.appendChild(headingMeta);
shell.appendChild(heading);

var hero=el("section","detail-hero");
var visual=el("div","detail-visual");
var coverButton=el("button","detail-cover-button");
coverButton.type="button";
coverButton.setAttribute("aria-label","Ampliar imagem principal de "+(m.nome||"mod"));
var im=el("img","community-cover");
var coverSources=[m.imagem].concat(Array.isArray(m.galeria)?m.galeria:[]).filter(function(v,i,a){return v&&a.indexOf(v)===i;}).map(jmgCommunityImageUrl);
var coverIndex=0;
im.alt=m.nome||"Imagem do mod";
im.loading="eager";
im.decoding="async";
im.fetchPriority="high";
im.onerror=function(){if(coverIndex<coverSources.length){this.src=coverSources[coverIndex++];return;}this.style.display="none";visual.classList.add("cover-unavailable");};
if(coverSources.length)im.src=coverSources[coverIndex++];
coverButton.appendChild(im);
var enlarge=el("span","detail-image-hint","⌕  Ampliar imagem");
coverButton.appendChild(enlarge);
visual.appendChild(coverButton);
coverButton.addEventListener("click",function(){openCommunityLightbox(coverSources[0]||jmgCommunityImageUrl(m.imagem),m.nome||"Imagem do mod");});
hero.appendChild(visual);

var summary=el("div","detail-summary");
summary.appendChild(el("span","detail-section-kicker","SOBRE ESTE MOD"));
summary.appendChild(el("p","community-desc",m.descricao||"Sem descrição informada."));
var quick=el("div","detail-quick-facts");
[
["AUTOR",m.autor||"Não informado"],
["VERSÃO",m.versao||"Não informada"],
["COMPATIBILIDADE",m.compatibilidade||"Skyrim Legendary Edition (PS3)"],
["PUBLICADO EM",m.data||"Não informada"]
].forEach(function(row){var fact=el("div","detail-fact");fact.appendChild(el("span","detail-fact-label",row[0]));fact.appendChild(el("strong","detail-fact-value",row[1]));quick.appendChild(fact);});
summary.appendChild(quick);
hero.appendChild(summary);
shell.appendChild(hero);

var gate=el("section","community-download-panel");
var downloadHead=el("div","download-panel-head");
var downloadTitle=el("div","download-panel-title");
downloadTitle.appendChild(el("span","detail-section-kicker","PRONTO PARA JOGAR?"));
downloadTitle.appendChild(el("h2","","Arquivos para download"));
downloadTitle.appendChild(el("p","","Entre na sua conta para liberar os links deste mod."));
downloadHead.appendChild(downloadTitle);
var downloadIcon=el("span","download-panel-icon","↓");
downloadIcon.setAttribute("aria-hidden","true");
downloadHead.appendChild(downloadIcon);
gate.appendChild(downloadHead);
var downloadActions=el("div","community-download-actions");
downloadActions.setAttribute("aria-live","polite");
gate.appendChild(downloadActions);
var token=localStorage.getItem("ps3member")||"";
function showDownloadLogin(message){downloadActions.innerHTML="";downloadActions.appendChild(el("p","download-login-message",message||"Faça login para acessar os arquivos deste mod."));var login=el("a","download-login-button","Entrar ou criar perfil");login.href="membro.html";downloadActions.appendChild(login);}
async function unlockCommunityDownloads(){
try{
if(!token){showDownloadLogin();return;}
var me=await fetch(API+"/api/auth/me",{headers:{"Authorization":"Bearer "+token}});
if(!me.ok)throw Error("Sua sessão expirou. Entre novamente para liberar os downloads.");
var res=await fetch(API+"/api/mods/"+encodeURIComponent(m.id)+"/downloads",{headers:{"Authorization":"Bearer "+token}});
var data=await res.json();
if(!res.ok)throw Error(data.error||"Não foi possível liberar os downloads.");
downloadActions.innerHTML="";
(data.downloads||[]).forEach(function(x,index){var a=el("a","community-download-button");a.setAttribute("data-monetag-download","1");a.setAttribute("data-mod-id",m.id);a.href=x.link;a.target="_blank";a.rel="noopener noreferrer";var number=el("span","download-button-number",String(index+1).padStart(2,"0"));var name=el("span","download-button-name",x.nome||"Download");var arrow=el("span","download-button-arrow","↗");a.append(number,name,arrow);downloadActions.appendChild(a);});
if(!data.downloads||!data.downloads.length)downloadActions.appendChild(el("p","download-login-message","Nenhum arquivo de download foi cadastrado para este mod."));
}catch(e){showDownloadLogin(e.message||"Não foi possível liberar os downloads.");}
}
shell.appendChild(gate);

var detailsRows=[
["Categoria",m.categoria],["Outras categorias",Array.isArray(m.categorias)?m.categorias.filter(function(c){return c!==m.categoria}).join(", "):""],
["Tipo",m.tipo],["Forjável",m.forjavel],["Corpo",m.corpo],["Quantidade",m.quantidade],["Escola",m.escola],
["Custo",m.custo],["Vendedor",m.vendedor],["Localização",m.localizacao],["Classe",m.classe],["Gênero",m.genero],["Casamento",m.casamento]
].filter(function(row){return row[1]!==undefined&&row[1]!==null&&String(row[1]).trim()!==""&&String(row[1])!=="N/A";});
if(detailsRows.length){var detailsSection=el("section","detail-specs");var sectionHead=el("div","detail-section-heading");sectionHead.appendChild(el("span","detail-section-kicker","DETALHES"));sectionHead.appendChild(el("h2","","Informações do mod"));detailsSection.appendChild(sectionHead);var specs=el("dl","detail-spec-grid");detailsRows.forEach(function(row){var item=el("div","detail-spec");item.appendChild(el("dt","",row[0]));item.appendChild(el("dd","",String(row[1])));specs.appendChild(item);});detailsSection.appendChild(specs);shell.appendChild(detailsSection);}

if(m.videoYoutube&&/^[A-Za-z0-9_-]{11}$/.test(String(m.videoYoutube))){var videoSection=el("section","detail-video-section");var videoTitle=el("div","detail-section-heading");videoTitle.appendChild(el("span","detail-section-kicker","ASSISTA ANTES DE INSTALAR"));videoTitle.appendChild(el("h2","","Veja o mod em ação"));videoSection.appendChild(videoTitle);var videoBox=el("div","community-video");var frame=document.createElement("iframe");frame.src="https://www.youtube-nocookie.com/embed/"+encodeURIComponent(m.videoYoutube);frame.title="Vídeo do mod "+(m.nome||"");frame.loading="lazy";frame.referrerPolicy="strict-origin-when-cross-origin";frame.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";frame.allowFullscreen=true;videoBox.appendChild(frame);videoSection.appendChild(videoBox);shell.appendChild(videoSection);}

detail.appendChild(shell);
unlockCommunityDownloads();

function openCommunityLightbox(src,alt){
if(!src)return;
var dialog=document.getElementById("community-image-lightbox");
if(!dialog){dialog=document.createElement("dialog");dialog.id="community-image-lightbox";dialog.className="community-image-lightbox";var close=el("button","lightbox-close","×");close.type="button";close.setAttribute("aria-label","Fechar imagem");var image=el("img","lightbox-image");image.alt="";dialog.append(close,image);close.addEventListener("click",function(){dialog.close();});dialog.addEventListener("click",function(event){if(event.target===dialog)dialog.close();});document.body.appendChild(dialog);}
var imageNode=dialog.querySelector("img");imageNode.src=src;imageNode.alt=alt||"Imagem do mod";if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");
}
if(Array.isArray(m.translationPatches)&&m.translationPatches.length){var patchStyle=document.createElement('style');patchStyle.textContent='.translation-patches{margin:24px 0;padding:18px;border:1px solid #344956;border-radius:13px;background:#101922}.translation-patches h2{margin:0 0 5px;color:#b8edf0}.translation-patches .patch-subtitle{color:#9eabba;font-size:12px;margin:0 0 14px}.translation-patch-card{padding:13px;margin:9px 0;border:1px solid #344956;border-radius:10px;background:#0b141d}.translation-patch-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.translation-patch-head strong{color:#eaf3f5}.translation-patch-meta{color:#9eabba;font-size:12px;line-height:1.7;margin:8px 0}.translation-patch-install{white-space:pre-wrap;color:#c4ceda;font-size:12px;line-height:1.6;margin:8px 0}.translation-patch-card a{display:inline-block;margin-top:4px}';document.head.appendChild(patchStyle);var patchSection=el('section','translation-patches');patchSection.appendChild(el('h2','','🌐 Traduções e patches'));patchSection.appendChild(el('p','patch-subtitle','Baixe o mod original acima e, se quiser, aplique apenas o patch do idioma desejado.'));var langLabels={'pt-BR':'🇧🇷 Português (Brasil)','en':'🇺🇸 English','es':'🇪🇸 Español','fr':'🇫🇷 Français','de':'🇩🇪 Deutsch','it':'🇮🇹 Italiano','ja':'🇯🇵 日本語','ru':'🇷🇺 Русский','zh':'🇨🇳 中文','pl':'🇵🇱 Polski','other':'🌐 Outro idioma'};m.translationPatches.forEach(function(p){if(!p||!/^https?:\/\//i.test(String(p.link||'')))return;var card=el('article','translation-patch-card'),head=el('div','translation-patch-head');head.appendChild(el('strong','',(langLabels[p.language]||'🌐 '+String(p.language||'Tradução'))));if(p.version)head.appendChild(el('span','badge-mod-atualizado','Patch '+p.version));card.appendChild(head);var meta=[];if(p.compatibleVersion)meta.push('Compatível com mod '+p.compatibleVersion);if(p.size)meta.push('Tamanho: '+p.size);if(p.author)meta.push('Tradutor: '+p.author);if(p.updatedAt){var date=new Date(p.updatedAt);if(!isNaN(date.getTime()))meta.push('Atualizado: '+date.toLocaleDateString('pt-BR'))}if(meta.length)card.appendChild(el('p','translation-patch-meta',meta.join(' · ')));if(p.instructions)card.appendChild(el('p','translation-patch-install','Instalação: '+p.instructions));var link=el('a','download','Baixar patch '+(langLabels[p.language]||p.language||'tradução'));link.href=p.link;link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('download','');card.appendChild(link);patchSection.appendChild(card)});shell.appendChild(patchSection);}
if(m.galeria&&m.galeria.length){var gallerySection=el("section","detail-gallery-section");var galleryHead=el("div","detail-section-heading");galleryHead.appendChild(el("span","detail-section-kicker","CAPTURAS DO JOGO"));galleryHead.appendChild(el("h2","","Galeria de imagens"));galleryHead.appendChild(el("p","","Toque em uma imagem para ampliar."));gallerySection.appendChild(galleryHead);var gal=el("div","community-gallery");m.galeria.forEach(function(src,index){var button=el("button","community-gallery-item");button.type="button";button.setAttribute("aria-label","Ampliar imagem "+(index+1));var im=el("img");im.src=src;im.alt=(m.nome||"Mod")+" — imagem "+(index+1);im.loading="lazy";im.decoding="async";button.appendChild(im);button.appendChild(el("span","gallery-zoom","↗"));button.addEventListener("click",function(){openCommunityLightbox(src,im.alt);});gal.appendChild(button)});gallerySection.appendChild(gal);shell.appendChild(gallerySection);}}
}).catch(function(e){
 console.warn("PS3ModsGlobal community API:",e);
 var detail=document.getElementById("community-detail");
 if(detail){
  detail.innerHTML="";
  detail.appendChild(el("h1","","Não foi possível carregar este mod"));
  detail.appendChild(el("p","community-desc","A conexão com o catálogo da comunidade falhou. Verifique sua internet e tente novamente."));
  var status=el("p","community-error",e&&e.message?e.message:"Erro desconhecido ao consultar a API.");
  status.setAttribute("role","status");
  detail.appendChild(status);
  var retry=el("button","download","Tentar novamente");
  retry.type="button";
  retry.addEventListener("click",function(){window.location.reload();});
  detail.appendChild(retry);
 }
});
})();