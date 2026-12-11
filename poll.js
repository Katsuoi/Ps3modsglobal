(function(){
"use strict";
function init(){
 var host=document.getElementById("home-poll-content");if(!host)return;
 var key="jmg_poll_voter_v1",voterId=localStorage.getItem(key);
 if(!voterId){var bytes=new Uint8Array(24);if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(bytes);else for(var i=0;i<bytes.length;i++)bytes[i]=Math.floor(Math.random()*256);voterId=Array.from(bytes).map(function(x){return x.toString(16).padStart(2,"0")}).join("");localStorage.setItem(key,voterId);}
 var current=null,selected=-1;
 function el(tag,cls,txt){var n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
 function render(poll){
  host.innerHTML="";current=poll;selected=-1;
  if(!poll){host.append(el("p","poll-empty","Nenhuma enquete ativa no momento. Volte em breve!"));return;}
  host.append(el("h3","poll-question",poll.question));
  var total=Number(poll.totalVotes)||0,results=!!poll.hasVoted;
  var options=el("div","poll-options");
  (poll.options||[]).forEach(function(option,index){
   var wrap=el("div","poll-option");
   if(results){var top=el("div","poll-result-line");top.append(el("span","poll-option-label",option.label),el("strong","poll-option-votes",String(option.votes)+" ("+(total?Math.round(option.votes*100/total):0)+"%)"));var track=el("div","poll-track"),bar=el("span","poll-bar");bar.style.width=(total?option.votes*100/total:0)+"%";track.append(bar);wrap.append(top,track);}
   else{var button=el("button","poll-choice",option.label);button.type="button";button.setAttribute("aria-pressed","false");button.addEventListener("click",function(){selected=index;options.querySelectorAll(".poll-choice").forEach(function(x){x.classList.remove("selected");x.setAttribute("aria-pressed","false")});button.classList.add("selected");button.setAttribute("aria-pressed","true")});wrap.append(button);}
   options.append(wrap);
  });
  host.append(options);
  if(results){host.append(el("p","poll-foot",total+" voto(s) · Você já participou desta enquete."));}
  else{var vote=el("button","poll-vote","Votar");vote.type="button";var status=el("p","poll-foot","Escolha uma opção e confirme seu voto.");vote.addEventListener("click",async function(){if(selected<0){status.textContent="Selecione uma opção antes de votar.";return;}vote.disabled=true;status.textContent="Registrando voto…";try{var r=await fetch("/api/polls/vote",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pollId:poll.id,optionIndex:selected,voterId:voterId})}),d=await r.json();if(!r.ok)throw Error(d.error||"Não foi possível votar.");await load();}catch(e){status.textContent=e.message;vote.disabled=false;}});host.append(vote,status);}
 }
 async function load(){try{var r=await fetch("/api/polls?voterId="+encodeURIComponent(voterId),{cache:"no-store"}),d=await r.json();if(!r.ok)throw Error(d.error||"Falha ao carregar enquete.");render(d.poll||null);}catch(e){host.innerHTML="";host.append(el("p","poll-empty","Não foi possível carregar a enquete agora."));console.error("[JMG poll]",e);}}
 load();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();