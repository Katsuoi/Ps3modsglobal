/* Mantém o layout íntegro quando uma imagem externa ou antiga não carrega. */
(function(){
  function mark(img){
    if(!img||img.dataset.jmgFallback)return;
    img.dataset.jmgFallback="1";
    img.classList.add("jmg-image-failed");
    var host=img.parentElement;
    if(host && (host.classList.contains("card-mod")||host.classList.contains("card-home")||host.classList.contains("ultimo-card")||host.classList.contains("galeria"))) host.classList.add("image-fallback");
  }
  document.addEventListener("error",function(e){if(e.target&&e.target.tagName==="IMG")mark(e.target)},true);
  document.querySelectorAll("img").forEach(function(img){if(img.complete&&img.naturalWidth===0)mark(img)});
})();