(function(){
  "use strict";
  var KEY="jmg_platform_preference_v1";
  var labels={ps3:"PlayStation 3",xbox:"Xbox 360"};
  function normalize(value){
    var v=String(value||"").toLowerCase();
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
  function matches(mod){return getModPlatforms(mod).indexOf(get())!==-1;}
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
  function mount(){
    var host=document.querySelector(".topo .container")||document.querySelector("header .container")||document.querySelector("header");
    if(host&&!host.querySelector(".jmg-platform-switch")){
      var wrap=document.createElement("label");
      wrap.className="jmg-platform-switch";
      var caption=document.createElement("span");caption.textContent="Plataforma";
      var select=document.createElement("select");select.setAttribute("aria-label","Selecionar plataforma");
      ["ps3","xbox"].forEach(function(key){var option=document.createElement("option");option.value=key;option.textContent=labels[key];select.appendChild(option);});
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
      ["ps3","xbox"].forEach(function(key){var button=document.createElement("button");button.type="button";button.textContent=labels[key];button.addEventListener("click",function(){try{localStorage.setItem(KEY,key);}catch(e){}backdrop.remove();var s=document.querySelector(".jmg-platform-switch select");if(s)s.value=key;window.location.reload();});actions.appendChild(button);});
      card.append(eyebrow,title,copy,actions);backdrop.appendChild(card);document.body.appendChild(backdrop);
    }
  }
  var style=document.createElement("style");
  style.textContent=".jmg-platform-switch{display:flex;align-items:center;gap:8px;margin:8px 0 8px auto;padding:7px 10px;border:1px solid rgba(142,216,223,.25);border-radius:9px;background:rgba(10,20,27,.72);color:#b9d0d4;font-size:11px;font-weight:800}.jmg-platform-switch select{max-width:155px;padding:7px 9px;border:1px solid #3b5961;border-radius:7px;background:#101d24;color:#eaf5f5;font-weight:800}.jmg-platform-badges{display:flex;flex-wrap:wrap;gap:5px;margin:7px 0}.jmg-platform-badge{display:inline-flex;align-items:center;padding:4px 7px;border-radius:5px;font-size:9px;font-weight:900;letter-spacing:.3px;background:#173b34;color:#a6e3cb;border:1px solid #2c6657}.jmg-platform-xbox{background:#173b2c;color:#a6e3b5;border-color:#34744e}.jmg-platform-welcome{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:18px;background:rgba(3,8,12,.86);backdrop-filter:blur(8px)}.jmg-platform-welcome-card{width:min(100%,440px);padding:28px;border:1px solid #3b5961;border-radius:18px;background:linear-gradient(145deg,#172d37,#0d171e);color:#edf6f7;text-align:center;box-shadow:0 24px 80px #0009}.jmg-platform-welcome-card>span{font-size:10px;letter-spacing:2px;color:#8ed8df;font-weight:900}.jmg-platform-welcome-card h2{margin:12px 0 8px;font-size:25px}.jmg-platform-welcome-card p{color:#b6c8cc;font-size:13px;line-height:1.6}.jmg-platform-welcome-actions{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:20px}.jmg-platform-welcome-actions button{padding:13px 10px;border:1px solid #5b9298;border-radius:9px;background:#8ed8df;color:#0b171b;font-weight:900;cursor:pointer}@media(max-width:760px){.jmg-platform-switch{margin:10px 0 0;width:100%;justify-content:space-between}.jmg-platform-switch select{flex:1;max-width:none}.topo .container{flex-wrap:wrap}}";
  document.head.appendChild(style);
  window.JMGPlatform={get:get,set:set,matches:matches,getModPlatforms:getModPlatforms,badgeNode:badgeNode,labels:labels};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount();
})();