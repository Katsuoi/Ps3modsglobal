/* Envio automático de páginas alteradas ao IndexNow.
   O endpoint Pages Functions mantém a chamada ao mecanismo no servidor. */
(function(){
  "use strict";
  var API="/api/indexnow";
  function validUrl(value){
    try{
      var u=new URL(value,location.origin);
      return u.origin==="https://jogosmodsglobal.pages.dev" &&
        (u.pathname==="/" ||
         u.pathname==="/mods/index.html" ||
         (u.pathname==="/mods/mod.html" && /^\d+$/.test(u.searchParams.get("id")||"")) ||
         (u.pathname==="/mod-comunidade.html" && !!u.searchParams.get("id")));
    }catch(e){return false;}
  }
  async function submit(urls){
    var list=Array.from(new Set((Array.isArray(urls)?urls:[]).filter(validUrl)));
    if(!list.length)return {ok:false,skipped:true};
    try{
      var response=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({urls:list})});
      var data={};try{data=await response.json()}catch(e){}
      if(!response.ok)throw new Error(data.error||("IndexNow HTTP "+response.status));
      return {ok:true,status:data.status||response.status,submitted:data.submitted||list.length};
    }catch(error){
      console.warn("[IndexNow] Não foi possível notificar as URLs:",error);
      return {ok:false,error:error.message};
    }
  }
  window.JMGIndexNow={
    community:function(id){return submit(["https://jogosmodsglobal.pages.dev/mod-comunidade.html?id="+encodeURIComponent(String(id))]);},
    legacy:function(id){return submit(["https://jogosmodsglobal.pages.dev/mods/mod.html?id="+encodeURIComponent(String(id))]);},
    home:function(){return submit(["https://jogosmodsglobal.pages.dev/","https://jogosmodsglobal.pages.dev/mods/index.html"]);},
    submit:submit
  };
})();