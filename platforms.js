(function(){
  "use strict";
  var KEY="jmg_platform_preference_v1";
  var labels={all:"Todas as plataformas",ps3:"PlayStation 3",xbox:"Xbox 360"};
  function normalize(value){
    var v=String(value||"").toLowerCase();
    if(v==="all"||v==="todas"||v==="todas as plataformas")return "all";
    if(v==="ps3"||v.indexOf("playstation 3")!==-1||v==="playstation")return "ps3";
    if(v==="xbox"||v.indexOf("xbox")!==-1)return "xbox";
    return "";
  }
  function get(){
    try{return normalize(localStorage.getItem(KEY))||"ps3";}catch(e){return "ps3";}
  }
  function getModPlatforms(mod){
    var raw=mod&&(mod.platforms||mod.plataformas||mod.platform);
    var values=Array.isArray(raw)?raw:(raw?[raw]:[]);
    var result=values.map(normalize).filter(Boolean);
    // Compatibilidade com todo o catálogo legado: mods sem plataforma continuam PS3.
    return result.length?Array.from(new Set(result)):["ps3"];
  }
  function matches(mod){var selected=get();return selected==="all"||getModPlatforms(mod).indexOf(selected)!==-1;}
  function badgeNode(mod){
    var wrap=document.createElement("span");
    wrap.className="jmg-platform-badges";
    getModPlatforms(mod).forEach(function(key){
      var tag=document.createElement("span");
      tag.className="jmg-platform-badge jmg-platform-"+key;
      tag.textContent=labels[key];
      wrap.appendChild(tag);
    });
    return wrap;
  }
  function set(value){
    var next=normalize(value);
    if(!next)return;
    try{localStorage.setItem(KEY,next);}catch(e){}
    window.location.reload();
  }
  function bindSearch(){
    document.querySelectorAll(".search input").forEach(function(inp){
      if(inp.dataset.jmgBound)return;inp.dataset.jmgBound="1";
      inp.addEventListener("keydown",function(e){
        if(e.key!=="Enter")return;
        var form=inp.closest("form");
        if(form&&form.getAttribute("action"))return;
        e.preventDefault();
        var q=inp.value.trim();
        location.href="/mods/"+(q?"?busca="+encodeURIComponent(q):"");
      });
    });
  }
  function mount(){
    bindSearch();
    var host=document.querySelector(".topo .container")||document.querySelector("header .container")||document.querySelector("header");
    if(host&&!host.querySelector(".jmg-platform-switch")){
      var wrap=document.createElement("label");
      wrap.className="jmg-platform-switch";
      var caption=document.createElement("span");caption.textContent="Plataforma";
      var select=document.createElement("select");select.setAttribute("aria-label","Selecionar plataforma");
      ["all","ps3","xbox"].forEach(function(key){var option=document.createElement("option");option.value=key;option.textContent=labels[key];select.appendChild(option);});
      select.value=get();select.addEventListener("change",function(){set(this.value);});
      wrap.append(caption,select);host.appendChild(wrap);
    }
    var hasPreference=false;try{hasPreference=!!localStorage.getItem(KEY);}catch(e){}
    if(!hasPreference){
      var backdrop=document.createElement("div");backdrop.className="jmg-platform-welcome";
      var card=document.createElement("section");card.className="jmg-platform-welcome-card";
      var eyebrow=document.createElement("span");eyebrow.textContent="JOGOS MODS GLOBAL";
      var title=document.createElement("h2");title.textContent="Qual é a sua plataforma?";
      var copy=document.createElement("p");copy.textContent="Vamos mostrar os mods compatíveis com o console que você escolher. Você poderá trocar depois.";
      var actions=document.createElement("div");actions.className="jmg-platform-welcome-actions";
      ["ps3","xbox","all"].forEach(function(key){var button=document.createElement("button");button.type="button";button.textContent=labels[key];button.addEventListener("click",function(){try{localStorage.setItem(KEY,key);}catch(e){}backdrop.remove();var s=document.querySelector(".jmg-platform-switch select");if(s)s.value=key;window.location.reload();});actions.appendChild(button);});
      card.append(eyebrow,title,copy,actions);backdrop.appendChild(card);document.body.appendChild(backdrop);
    }
  }
  var style=document.createElement("style");
  style.textContent=".jmg-platform-switch{display:flex;align-items:center;gap:9px;margin:8px 0 8px auto;padding:8px 11px;width:max-content;max-width:100%;align-self:flex-end;justify-content:flex-end;border:1px solid rgba(142,216,223,.22);border-radius:12px;background:linear-gradient(135deg,rgba(20,39,49,.96),rgba(10,20,28,.96));color:#d5e6e9;font-size:11px;font-weight:800;box-shadow:0 5px 18px #0003}.jmg-platform-switch span{letter-spacing:.5px;text-transform:uppercase;color:#8faeb5}.jmg-platform-switch select{min-width:190px;max-width:220px;padding:8px 30px 8px 10px;border:1px solid #45616b;border-radius:8px;background:#0c1820;color:#f0f8f9;font-weight:800;outline:none}.jmg-platform-switch select:focus{border-color:#8ed8df;box-shadow:0 0 0 3px #8ed8df24}.jmg-platform-badges{display:flex;flex-wrap:wrap;gap:5px;margin:7px 0}.jmg-platform-badge{display:inline-flex;align-items:center;padding:4px 8px;border-radius:6px;font-size:9px;font-weight:900;letter-spacing:.3px;background:#173b34;color:#a6e3cb;border:1px solid #2c6657}.jmg-platform-xbox{background:#173b2c;color:#a6e3b5;border-color:#34744e}.jmg-platform-welcome{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:20px;background:rgba(3,8,13,.82);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);animation:jmgFadeIn .22s ease-out}.jmg-platform-welcome-card{position:relative;overflow:hidden;width:min(100%,410px);padding:30px 26px 25px;border:1px solid rgba(142,216,223,.3);border-radius:22px;background:linear-gradient(155deg,#1a303a 0%,#101c26 58%,#0b141d 100%);color:#edf6f7;text-align:center;box-shadow:0 28px 90px #000a, inset 0 1px #ffffff12}.jmg-platform-welcome-card:before{content:'';position:absolute;top:0;left:12%;right:12%;height:2px;background:linear-gradient(90deg,transparent,#8ed8df,transparent)}.jmg-platform-welcome-card>span{display:inline-flex;align-items:center;gap:7px;padding:6px 10px;border:1px solid #8ed8df35;border-radius:30px;background:#8ed8df12;font-size:9px;letter-spacing:1.8px;color:#a9e5e9;font-weight:900}.jmg-platform-welcome-card h2{margin:17px 0 9px;font-size:clamp(21px,6vw,26px);line-height:1.2;letter-spacing:-.5px}.jmg-platform-welcome-card p{max-width:310px;margin:0 auto;color:#afc2c9;font-size:13px;line-height:1.65}.jmg-platform-welcome-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-top:24px}.jmg-platform-welcome-actions button{min-width:0;min-height:54px;padding:12px 6px;border:1px solid #52747d;border-radius:11px;background:linear-gradient(180deg,#203c47,#172b35);color:#e8f6f7;font-size:13px;font-weight:900;cursor:pointer;transition:transform .16s,border-color .16s,background .16s}.jmg-platform-welcome-actions button:first-child{border-color:#8ed8df;background:linear-gradient(180deg,#a6e5e8,#72c6ce);color:#102127}.jmg-platform-welcome-actions button:hover{transform:translateY(-2px);border-color:#a8e9eb}.jmg-platform-welcome-actions button:focus-visible{outline:3px solid #8ed8df66;outline-offset:3px}@keyframes jmgFadeIn{from{opacity:0}to{opacity:1}}@media(max-width:760px){.jmg-platform-switch{margin:10px 0 0 auto;width:max-content;max-width:100%;justify-content:flex-end}.jmg-platform-switch select{flex:1;max-width:none}.topo .container{flex-wrap:wrap}}@media(max-width:380px){.jmg-platform-welcome-card{padding:25px 18px 20px}.jmg-platform-welcome-actions{gap:6px}.jmg-platform-welcome-actions button{font-size:12px}}@media(prefers-reduced-motion:reduce){.jmg-platform-welcome,.jmg-platform-welcome-actions button{animation:none;transition:none}}";
  document.head.appendChild(style);
  window.JMGPlatform={get:get,set:set,matches:matches,getModPlatforms:getModPlatforms,badgeNode:badgeNode,labels:labels};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount();
})();