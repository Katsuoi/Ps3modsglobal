(function () {
  "use strict";
  var KEY = "jmg_language_preference";
  var LANGUAGES = [["auto", "Automático"], ["pt", "Português"], ["en", "English"]];
  function browserLanguage() {
    return (navigator.languages || [navigator.language || "pt"])
      .some(function (value) { return String(value).toLowerCase().indexOf("en") === 0; }) ? "en" : "pt";
  }
  function selectedLanguage() {
    var saved = "auto";
    try { saved = localStorage.getItem(KEY) || "auto"; } catch (e) {}
    return saved === "auto" ? browserLanguage() : (saved === "en" ? "en" : "pt");
  }
  function addSelector() {
    var header = document.querySelector(".topo .container") || document.querySelector("header");
    if (!header || document.getElementById("jmg-language-select")) return;
    var wrap = document.createElement("label");
    wrap.className = "jmg-language-wrap";
    wrap.appendChild(document.createTextNode("Idioma "));
    var select = document.createElement("select");
    select.id = "jmg-language-select";
    select.setAttribute("aria-label", "Idioma do site");
    LANGUAGES.forEach(function (entry) {
      var option = document.createElement("option");
      option.value = entry[0]; option.textContent = entry[1]; select.appendChild(option);
    });
    try { select.value = localStorage.getItem(KEY) || "auto"; } catch (e) { select.value = "auto"; }
    select.addEventListener("change", function () {
      try { localStorage.setItem(KEY, select.value); } catch (e) {}
      location.reload();
    });
    wrap.appendChild(select); header.appendChild(wrap);
    var style = document.createElement("style");
    style.textContent = ".jmg-language-wrap{display:flex;align-items:center;gap:6px;margin:10px 0;color:#a9c4c9;font-size:12px;font-weight:700;white-space:nowrap}.jmg-language-wrap select{max-width:145px;padding:7px 9px;border:1px solid #48616b;border-radius:8px;background:#10212a;color:#eef7f7;font:inherit;cursor:pointer}@media(max-width:700px){.jmg-language-wrap{justify-content:center;margin:8px auto}.jmg-language-wrap select{max-width:180px}}";
    document.head.appendChild(style);
  }
  window.JMGLanguage = { get: selectedLanguage, isEnglish: function () { return selectedLanguage() === "en"; } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addSelector, { once: true });
  else addSelector();
})();