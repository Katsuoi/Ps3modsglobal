(function(){
"use strict";
function init(){
 var host=document.getElementById("home-poll-content");if(!host)return;
 var key="jmg_poll_voter_v1",voterId=localStorage.getItem(key);
 if(!voterId){var bytes=new Uint8Array(24);if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(bytes);else for(var i=0;i<bytes.length;i++)bytes[i]=Math.floor(Math.random()*256);voterId=Array.from(bytes).map(function(x){return x.toString(16).padStart(2,"0")}).join("");localStorage.setItem(key,voterId);}
 var selected=-1;
 function el(tag,cls,txt){var n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
 function closePopup(remember){var overlay=document.getElementById("jmg-poll-popup");if(!overlay)return;if(remember){try{sessionStorage.setItem("jmg_poll_popup_seen_"+overlay.dataset.pollId,"1")}catch(e){}}overlay.remove();}
 function showPopup(poll){
  var popupKey="jmg_poll_popup_seen_"+poll.id;try{if(sessionStorage.getItem(popupKey))return}catch(e){}
  var overlay=el("div","poll-popup-backdrop");overlay.id="jmg-poll-popup";overlay.dataset.pollId=String(poll.id);overlay.setAttribute("role","presentation");
  var card=el("section","poll-popup-card");card.setAttribute("role","dialog");card.setAttribute("aria-modal","true");card.setAttribute("aria-labelledby","jmg-poll-popup-title");
  var kicker=el("span","poll-popup-kicker","PARTICIPE DA COMUNIDADE");
  var title=el("h2","",poll.question);title.id="jmg-poll-popup-title";
  var description=el("p","",poll.hasVoted?"Você já participou desta enquete. Confira os resultados e veja a opinião da comunidade.":"Queremos saber sua opinião! Vote na enquete do Jogos Mods Global.");
  var actions=el("div","poll-popup-actions");
  var primary=el("button","poll-popup-primary",poll.hasVoted?"Ver resultados":"Participar agora");primary.type="button";
  var dismiss=el("button","poll-popup-close","Agora não");dismiss.type="button";
  primary.addEventListener("click",function(){closePopup(true);var section=document.getElementById("enquete");if(section)section.scrollIntoView({behavior:"smooth",block:"center"});});
  dismiss.addEventListener("click",function(){closePopup(true)});
  overlay.addEventListener("click",function(event){if(event.target===overlay)closePopup(true)});
  card.append(kicker,title,description,actions);actions.append(primary,dismiss);overlay.append(card);document.body.append(overlay);primary.focus();
  function escape(event){if(event.key==="Escape"){closePopup(true);document.removeEventListener("keydown",escape)}}
  document.addEventListener("keydown",escape);
 }
 function render(poll){
  host.innerHTML="";selected=-1;
  if(!poll){host.append(el("p","poll-empty","Nenhuma enquete ativa no momento. Volte em breve!"));return;}
  host.append(el("h3","poll-question",poll.question));
  var total=Number(poll.totalVotes)||0,results=!!poll.hasVoted,options=el("div","poll-options");
  (poll.options||[]).forEach(function(option,index){
   var wrap=el("div","poll-option");
   if(results){var top=el("div","poll-result-line");top.append(el("span","poll-option-label",option.label),el("strong","poll-option-votes",String(option.votes)+" ("+(total?Math.round(option.votes*100/total):0)+"%)"));var track=el("div","poll-track"),bar=el("span","poll-bar");bar.style.width=(total?option.votes*100/total:0)+"%";track.append(bar);wrap.append(top,track);}
   else{var button=el("button","poll-choice",option.label);button.type="button";button.setAttribute("aria-pressed","false");button.addEventListener("click",function(){selected=index;options.querySelectorAll(".poll-choice").forEach(function(x){x.classList.remove("selected");x.setAttribute("aria-pressed","false")});button.classList.add("selected");button.setAttribute("aria-pressed","true")});wrap.append(button);}
   options.append(wrap);
  });
  host.append(options);
  if(results){host.append(el("p","poll-foot",total+" voto(s) · Você já participou desta enquete."));}
  else{var vote=el("button","poll-vote","Votar");vote.type="button";var status=el("p","poll-foot","Escolha uma opção e confirme seu voto.");vote.addEventListener("click",async function(){if(selected<0){status.textContent="Selecione uma opção antes de votar.";return;}vote.disabled=true;status.textContent="Registrando voto…";try{var r=await fetch("/api/polls/vote",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pollId:poll.id,optionIndex:selected,voterId:voterId})}),d=await r.json();if(!r.ok)throw Error(d.error||"Não foi possível votar.");await load();}catch(e){status.textContent=e.message;vote.disabled=false;}});host.append(vote,status);}
  showPopup(poll);
 }
 async function load(){try{var r=await fetch("/api/polls?voterId="+encodeURIComponent(voterId),{cache:"no-store"}),d=await r.json();if(!r.ok)throw Error(d.error||"Falha ao carregar enquete.");render(d.poll||null);}catch(e){host.innerHTML="";host.append(el("p","poll-empty","Não foi possível carregar a enquete agora."));console.error("[JMG poll]",e);}}
 load();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();