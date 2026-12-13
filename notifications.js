(function(){
"use strict";
function init(){
 if(document.getElementById("ps3-notification-root"))return;
 // Use the same-origin Pages Function proxy. The upstream Worker only trusts
 // the proxy's configured origin; direct browser requests from pages.dev fail.
 var API="/api";
 var header=document.querySelector("header.topo .container")||document.querySelector("header .container")||document.querySelector("header");
 if(!header){console.warn("[PS3 notifications] Cabeçalho não encontrado.");return;}
 var style=document.createElement("style");
 style.textContent=".ps3-notification-root{position:relative;display:inline-flex;vertical-align:middle;margin:6px 4px;z-index:1000}.ps3-notification-bell{position:relative;border:1px solid #40516a;border-radius:10px;background:#151e2b;color:#f2f6fc;padding:9px 12px;font-size:20px;line-height:1.2;cursor:pointer}.ps3-notification-count{position:absolute;top:-6px;right:-6px;min-width:17px;height:17px;padding:0 4px;border-radius:10px;background:#d83d54;color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center}.ps3-notification-count[hidden]{display:none}.ps3-notification-panel{position:fixed;z-index:99999;top:120px;right:12px;width:min(420px,calc(100vw - 24px));box-sizing:border-box;max-height:calc(100vh - 145px);max-height:calc(100dvh - 145px);overflow-x:hidden;overflow-y:auto;background:#101722;border:1px solid #344055;border-radius:14px;box-shadow:0 12px 35px #0008;padding:14px;color:#edf3fa;overflow-wrap:anywhere}.ps3-notification-panel>strong{display:block;font-size:16px;margin:2px 2px 8px}.ps3-notification-panel>div{min-width:0}.ps3-notification-copy{min-width:0;overflow-wrap:anywhere}.ps3-notification-item strong{font-size:13px;line-height:1.4;overflow-wrap:anywhere;word-break:normal}.ps3-notification-item span{font-size:12px;line-height:1.5;overflow-wrap:anywhere;word-break:normal}.ps3-notification-panel[hidden]{display:none}.ps3-notification-item{display:grid;grid-template-columns:minmax(0,1fr);gap:11px;align-items:center;padding:12px 4px;border-top:1px solid #2a3749;color:inherit;text-decoration:none;border-radius:8px}.ps3-notification-item.has-image{grid-template-columns:68px minmax(0,1fr)}.ps3-notification-item:hover{background:#172332}.ps3-notification-thumb{width:68px;height:68px;object-fit:cover;border-radius:9px;background:#1b2938;border:1px solid #344055}.ps3-notification-copy{min-width:0}.ps3-notification-item strong,.ps3-notification-item span,.ps3-notification-item time{display:block}.ps3-notification-item span{font-size:12px;color:#c1ccda;margin-top:4px;line-height:1.45}.ps3-notification-item time{font-size:10px;color:#8d9bb0;margin-top:5px}.ps3-push-toggle{width:100%;margin:10px 0 4px;padding:9px;border:1px solid #40516a;border-radius:8px;background:#182638;color:#dceeff;font-weight:700;cursor:pointer}.ps3-push-status{font-size:11px;color:#9eabba;margin:4px 0 8px}";
 style.textContent += ".ps3-notification-panel{width:min(420px,calc(100vw - 24px))!important;max-width:calc(100vw - 24px)!important;box-sizing:border-box!important}.ps3-notification-panel .ps3-notification-item{display:flex!important;align-items:flex-start!important;gap:12px!important;width:100%!important;min-width:0!important;box-sizing:border-box!important;white-space:normal!important}.ps3-notification-panel .ps3-notification-item:not(.has-image){display:block!important}.ps3-notification-panel .ps3-notification-copy{display:block!important;flex:1 1 0!important;width:100%!important;min-width:0!important;max-width:100%!important;white-space:normal!important;word-break:normal!important;overflow-wrap:break-word!important}.ps3-notification-panel .ps3-notification-item strong,.ps3-notification-panel .ps3-notification-item span{display:block!important;width:100%!important;max-width:100%!important;white-space:normal!important;word-break:normal!important;overflow-wrap:break-word!important;line-height:1.5!important}.ps3-notification-panel .ps3-notification-thumb{flex:0 0 68px!important;width:68px!important;height:68px!important;max-width:68px!important}" .ps3-notification-panel{width:min(440px,calc(100vw - 24px))!important;padding:14px!important;background:linear-gradient(155deg,#172433,#0d151f)!important;border:1px solid #405366!important}.ps3-notification-panel .ps3-notification-item{display:flex!important;align-items:stretch!important;gap:12px!important;padding:12px!important;margin:8px 0!important;border:1px solid #2a3b4d!important;border-radius:12px!important;background:linear-gradient(145deg,#182635,#111b27)!important;box-shadow:0 5px 16px #0003!important;overflow:hidden!important}.ps3-notification-panel .ps3-notification-item:hover{border-color:#8ed8df!important;background:#1b2d3d!important}.ps3-notification-panel .ps3-notification-thumb,.ps3-notification-panel .ps3-notification-art{flex:0 0 92px!important;width:92px!important;height:76px!important;max-width:92px!important;object-fit:cover!important;border-radius:8px!important;background:#253747!important}.ps3-notification-panel .ps3-notification-art{display:grid;place-items:center;color:#d7c18b;font-size:18px;font-weight:900;letter-spacing:2px;background:linear-gradient(135deg,#31495a,#172432)!important;border:1px solid #52677a}.ps3-notification-panel .ps3-notification-copy{flex:1 1 0!important;width:auto!important;min-width:0!important}.ps3-notification-panel .ps3-notification-copy strong{font-size:13px!important;color:#f1d69b!important;line-height:1.35!important}.ps3-notification-panel .ps3-notification-copy span{font-size:12px!important;color:#d1dbe4!important;line-height:1.5!important;margin-top:5px!important}.ps3-notification-panel .ps3-notification-copy time{font-size:10px!important;color:#8fa2b5!important;margin-top:7px!important} @media(max-width:480px){.ps3-notification-panel{right:8px!important;width:calc(100vw - 16px)!important;max-width:calc(100vw - 16px)!important}}; document.head.appendChild(style);
 var root=document.createElement("div");root.id="ps3-notification-root";root.className="ps3-notification-root";
 var bell=document.createElement("button");bell.type="button";bell.className="ps3-notification-bell";bell.setAttribute("aria-label","Abrir notificações");bell.title="Notificações";bell.textContent="🔔";
 var count=document.createElement("span");count.className="ps3-notification-count";count.hidden=true;bell.appendChild(count);
 var panel=document.createElement("section");panel.className="ps3-notification-panel";panel.hidden=true;
 var isEnglish=window.JMGLanguage&&window.JMGLanguage.get()==="en";var heading=document.createElement("strong");heading.textContent=isEnglish?"Notifications":"Notificações";
 var push=document.createElement("button");push.type="button";push.className="ps3-push-toggle";push.textContent=isEnglish?"Enable push notifications":"Ativar notificações no celular";
 var status=document.createElement("p");status.className="ps3-push-status";status.textContent=isEnglish?"Receive alerts even when the site is closed.":"Receba avisos mesmo quando não estiver com o site aberto.";
 var list=document.createElement("div");list.textContent=isEnglish?"Loading notifications...":"Carregando notificações...";
 panel.append(heading,push,status,list);root.append(bell);document.body.appendChild(panel);
 var nav=header.querySelector("nav");if(nav)nav.appendChild(root);else header.appendChild(root);
 var storageKey="ps3mods_notifications_last_seen";
 function bytes(v){var s=v.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";var b=atob(s),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a;}
 async function load(){
  try{
   var res=await fetch(API+"/notifications",{cache:"no-store"});
   if(!res.ok)throw Error("HTTP "+res.status);
   var data=await res.json(),items=Array.isArray(data.items)?data.items:[];
   // Keep the original admin notice intact and overlay its saved translation per visitor.
   if(window.JMGLanguage&&window.JMGLanguage.get()==="en"){
    try{
     var translatedResponse=await fetch("https://jmg-translation.madarauchiha76189.workers.dev/notifications",{cache:"no-store"});
     if(translatedResponse.ok){
      var translatedData=await translatedResponse.json(),translatedItems=Array.isArray(translatedData.items)?translatedData.items:[];
      var byId=new Map(translatedItems.map(function(x){return [String(x.id),x];}));
      items=items.map(function(item){
       var translated=byId.get(String(item.id));
       return translated&&translated.status==="done"?Object.assign({},item,{title:translated.title||item.title,body:translated.body||item.body}):item;
      });
     }
    }catch(translationError){console.warn("[PS3 notifications] Saved translations not available yet:",translationError);}
   }
   var seen=Number(localStorage.getItem(storageKey)||0),highest=items.reduce(function(m,x){return Math.max(m,Number(x.id)||0);},0),unread=items.filter(function(x){return Number(x.id)>seen;}).length;
   count.textContent=unread>9?"9+":String(unread);count.hidden=!unread;list.innerHTML="";
   async function resolveImage(item){
    var direct=item.image||item.image_url||item.imageUrl||item.cover||item.coverImage||"";
    if(direct)return direct;
    try{
     var target=new URL(item.url||"/",window.location.origin),id=target.searchParams.get("id");
     if(!id)return "";
     if(target.pathname.endsWith("/mod-comunidade.html")){
      if(!window.__jmgNoticeModsPromise)window.__jmgNoticeModsPromise=fetch(API+"/mods",{cache:"no-store"}).then(function(r){if(!r.ok)throw Error("mods");return r.json()}).then(function(d){return Array.isArray(d.items)?d.items:[]}).catch(function(){return []});
      var community=await window.__jmgNoticeModsPromise,found=community.find(function(m){return String(m.id)===String(id)});
      return found&&found.imagem||"";
     }
     if(typeof mods!=="undefined"&&Array.isArray(mods)){var legacy=mods.find(function(m){return String(m.id)===String(id)});if(legacy&&legacy.imagem)return new URL(legacy.imagem,window.location.origin+"/").href;}
    }catch(e){}
    return "";
   }
   if(!items.length){list.textContent=isEnglish?"No notifications yet.":"Nenhuma notificação por enquanto.";}
   else{
    var cards=await Promise.all(items.map(async function(item){
     var a=document.createElement("a");a.className="ps3-notification-item";a.href=item.url||"/";
     var imageUrl=await resolveImage(item);
     if(imageUrl){
      a.classList.add("has-image");
      var img=document.createElement("img");img.className="ps3-notification-thumb";img.src=imageUrl;img.alt="";img.loading="lazy";img.decoding="async";
      img.onerror=function(){img.remove();a.classList.remove("has-image");a.classList.add("no-image");};
      a.appendChild(img);
     }else{a.classList.add("no-image");var art=document.createElement("div");art.className="ps3-notification-art";art.textContent="JMG";a.appendChild(art);}
     var copy=document.createElement("div");copy.className="ps3-notification-copy";
     var t=document.createElement("strong");t.textContent=item.title|| (isEnglish?"News from Jogos Mods Global":"Novidade no Jogos Mods Global");
     var b=document.createElement("span");b.textContent=item.body||"";
     var d=document.createElement("time");d.textContent=item.createdAt?new Date(item.createdAt).toLocaleString(isEnglish?"en-US":"pt-BR"):"";
     copy.append(t,b,d);a.appendChild(copy);return a;
    }));
    cards.forEach(function(card){list.appendChild(card);});
   }
   panel.dataset.maxId=String(highest);
  }catch(e){list.textContent=isEnglish?"Could not load notifications. Try again.":"Não foi possível carregar. Tente novamente.";console.error("[PS3 notifications]",e);}
 }
 async function pushState(){try{if(!("serviceWorker"in navigator)||!("PushManager"in window)||!("Notification"in window)){push.disabled=true;push.textContent="Push não disponível neste navegador";return;}var reg=await navigator.serviceWorker.getRegistration("/push/"),sub=reg&&await reg.pushManager.getSubscription();push.textContent=sub?(isEnglish?"Disable push notifications":"Desativar notificações push"):(isEnglish?"Enable push notifications":"Ativar notificações no celular");}catch(e){}}
 async function togglePush(){push.disabled=true;try{var kr=await fetch(API+"/push/public-key",{cache:"no-store"}),kd=await kr.json();if(!kr.ok||!kd.enabled||!kd.publicKey)throw Error(kd.reason||"Notificações push ainda não estão configuradas no servidor.");var reg=await navigator.serviceWorker.register("/push/push-sw.js",{scope:"/push/"}),sub=await reg.pushManager.getSubscription();if(sub){var removed=await fetch(API+"/push/subscribe",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({endpoint:sub.endpoint})});if(!removed.ok)throw Error("Não foi possível remover o registro deste aparelho.");await sub.unsubscribe();status.textContent=isEnglish?"Notifications disabled on this device.":"Notificações desativadas neste aparelho.";push.textContent=isEnglish?"Enable push notifications":"Ativar notificações no celular";return;}var permission=await Notification.requestPermission();if(permission!=="granted")throw Error("Permissão de notificação não concedida.");sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(kd.publicKey)});var saved=await fetch(API+"/push/subscribe",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({subscription:sub.toJSON()})});if(!saved.ok)throw Error("Não foi possível registrar este aparelho (HTTP "+saved.status+").");status.textContent=isEnglish?"Notifications enabled on this device.":"Notificações ativadas neste aparelho.";push.textContent=isEnglish?"Disable push notifications":"Desativar notificações push";}catch(e){status.textContent=e.message||"Erro ao ativar notificações.";console.error("[PS3 push]",e);}finally{push.disabled=false;}}
 bell.addEventListener("click",function(){panel.hidden=!panel.hidden;if(!panel.hidden){panel.style.top=Math.max(8,header.getBoundingClientRect().bottom+8)+"px";load();pushState();}});
 push.addEventListener("click",togglePush);
 panel.addEventListener("click",function(e){if(e.target.closest("a")){localStorage.setItem(storageKey,panel.dataset.maxId||"0");count.hidden=true;}});
 document.addEventListener("click",function(e){if(!root.contains(e.target)&&!panel.contains(e.target))panel.hidden=true;});
 load();setInterval(load,120000);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();