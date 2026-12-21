/*
 * Moldura de imagem completa do Jogos Mods Global.
 *
 * A foto principal usa object-fit: contain (nunca corta nem deforma).
 * Atrás dela, a mesma imagem aparece ampliada, escurecida e desfocada,
 * preenchendo as sobras da moldura. O observador cobre cards, capas e
 * galerias criados depois do carregamento inicial da página.
 */
(function () {
  if (window.__jmgImageFrame) return;
  window.__jmgImageFrame = true;

  var SELECTOR = [
    ".card-home > img",
    ".card-mod > img",
    ".ultimo-card > img",
    ".related-mod-card > img",
    ".capa-mod",
    ".community-cover",
    ".galeria > img",
    ".community-gallery > img",
    ".jmg-gal-main",
    ".jmg-gal-thumbs > img"
  ].join(",");

  function sourceOf(img) {
    return img.currentSrc || img.src || img.getAttribute("src") || "";
  }

  function syncBackground(img) {
    var frame = img.parentElement;
    if (!frame || !frame.classList.contains("jmg-img-frame")) return;
    var src = sourceOf(img);
    if (src) {
      frame.style.setProperty("--jmg-img", "url(" + JSON.stringify(src) + ")");
    } else {
      frame.style.removeProperty("--jmg-img");
    }
  }

  function frameImage(img) {
    if (!img || img.tagName !== "IMG") return;
    if (img.parentElement && img.parentElement.classList.contains("jmg-img-frame")) {
      syncBackground(img);
      return;
    }
    if (!img.parentNode) return;

    var frame = document.createElement("span");
    frame.className = "jmg-img-frame";
    frame.setAttribute("aria-hidden", "false");
    img.parentNode.insertBefore(frame, img);
    frame.appendChild(img);
    img.dataset.jmgFramed = "1";
    syncBackground(img);
  }

  function scan(root) {
    if (!root) return;
    if (root.nodeType === 1 && root.matches && root.matches(SELECTOR)) {
      frameImage(root);
    }
    if (root.querySelectorAll) {
      root.querySelectorAll(SELECTOR).forEach(frameImage);
    }
  }

  function start() {
    scan(document);

    if (!window.MutationObserver || !document.documentElement) return;
    var observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        if (mutation.type === "attributes") {
          var img = mutation.target;
          if (img && img.tagName === "IMG") {
            if (img.dataset.jmgFramed === "1") syncBackground(img);
            else if (img.matches && img.matches(SELECTOR)) frameImage(img);
          }
          return;
        }
        mutation.addedNodes.forEach(function (node) {
          if (node.nodeType === 1) scan(node);
        });
      });
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["src", "srcset"]
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
