(function () {
  "use strict";

  var PREFERENCE_KEY = "jmg_language_preference";
  var CACHE_KEY = "jmg_translation_local_cache_v1";
  var API_URL = "https://jmg-translation.madarauchiha76189.workers.dev/translate-batch";
  var DICTIONARY_URL = "https://jmg-translation.madarauchiha76189.workers.dev/dictionary";
  var DICTIONARY_TIME_KEY = "jmg_translation_dictionary_time";
  var dictionaryReady = false;
  var LANGUAGES = [["auto", "Automático"], ["pt", "Português"], ["en", "English"]];
  var BATCH_SIZE = 16;
  var STATIC_TRANSLATIONS = {
    "Também aparecem em": "Also appears in",
    "Também aparece em": "Also appears in",
    "Como instalar": "How to install",
    "Como colocar": "How to install",
    "Detalhes": "Details",
    "Galeria": "Gallery",
    "gallery": "Gallery",
    "Categoria": "Category",
    "Autor": "Author",
    "Versão": "Version",
    "Data": "Date",
    "Ver todos os mods desta categoria": "View all mods in this category",
    "Voltar para os Mods": "Back to Mods",
    "Clique para ampliar": "Click to enlarge",
    "Desconhecido": "Unknown",
    "Carregando descrição...": "Loading description...",
    "Carregando downloads…": "Loading downloads…",
    "Idioma": "Language",
    "Jogos Mods Global": "Jogos Mods Global",
    "PS3": "PS3",
    "ps3": "PS3",
    "PlayStation 3": "PlayStation 3",
    "playstation 3": "PlayStation 3",
    "Xbox 360": "Xbox 360",
    "xbox 360": "Xbox 360",
    "Skyrim Legendary Edition": "Skyrim Legendary Edition",
    "SKYRIM LEGENDARY EDITION": "SKYRIM LEGENDARY EDITION",
    "Nenhuma enquete ativa no momento. Volte em breve!": "No active poll right now. Check back soon!",
    "Nenhuma enquete ativa no momento. Volte em breve.": "No active poll right now. Check back soon.",
    "Participe e ajude a escolher os próximos conteúdos.": "Vote and help choose upcoming content.",
    "COMUNIDADE": "COMMUNITY",
    "Enquete": "Poll",
    "Enquetes": "Polls",
    "Companions": "Companions",
    "Armaduras": "Armor",
    "Armaduras Femininas": "Female Armor",
    "Armaduras Masculinas": "Male Armor",
    "Magias": "Magic",
    "Arqueiria": "Archery",
    "Efeitos Visuais": "Visual Effects",
    "Raças e Habilidades": "Races & Skills",
    "Construções e Casas": "Buildings & Houses",
    "Missões e Aventuras": "Quests & Adventures",
    "Gráficos": "Graphics",
    "Interface/Menu": "Interface / Menu",
    "Otimização": "Optimization",
    "Criaturas": "Creatures",
    "Vampiros": "Vampires",
    "Lobisomem": "Werewolves",
    "Sons": "Sounds",
    "Animações": "Animations",
    "Montarias": "Mounts",
    "Utilidades": "Utilities",
    "Combate e Dificuldade": "Combat & Difficulty",
    "Imersão": "Immersion",
    "Mods Engraçados": "Funny Mods",
    "Pesquisar mods...": "Search mods...",
    "Enviar Mod": "Submit a Mod",
    "Enviar um Mod": "Submit a Mod",
    "Descrição": "Description",
    "Autor": "Author",
    "Versão": "Version",
    "Localização": "Location",
    "Todos os Mods": "All Mods",
    "Encontre todos os mods disponíveis.": "Find all available mods.",
    "Pesquisar mods": "Search for Mods",
    "Pesquisar mods": "Search for Mods",
    "Pesquisar": "Search",
    "Nome, descrição ou autor...": "Name, description, or author...",
    "🔎 Busca por descrição": "🔎 Search by description",
    "Busca por descrição": "Search by description",
    "Pesquise o que você quer que o mod faça · PT / EN / ES": "Search for what you want the mod to do · PT / EN / ES",
    "O que você quer que o mod faça?": "What do you want the mod to do?",
    "Ex.: quero voar, novos seguidores, improve graphics...": "E.g.: I want to fly, new followers, improved graphics...",
    "Buscar por função": "Search by feature",
    "Busca discreta e separada. Entende intenções comuns em português, inglês e espanhol, usando a descrição dos mods.": "Separate, discreet search. Understands common intentions in Portuguese, English, and Spanish using mod descriptions.",
    "Filtros avançados": "Advanced filters",
    "Categoria, gênero e mais": "Category, gender, and more",
    "Categoria": "Category",
    "Todas as categorias": "All categories",
    "Ordenar por": "Sort by",
    "Mais recentes": "Newest",
    "Mais antigos": "Oldest",
    "Nome: A–Z": "Name: A–Z",
    "Nome: Z–A": "Name: Z–A",
    "Gênero": "Gender",
    "Qualquer": "Any",
    "Feminino": "Female",
    "Masculino": "Male",
    "Ambos (F/M)": "Both (F/M)",
    "Casamento": "Marriage",
    "Sim": "Yes",
    "Não": "No",
    "Limpar filtros": "Clear filters",
    "Ver Mod": "View Mod",
    "Favoritar": "Add to Favorites",
    "Favorito": "Favorited",
    "Enviar": "Submit",
    "Aprovar": "Approve",
    "Rejeitar": "Reject",
    "Pendente": "Pending",
    "Aprovado": "Approved",
    "Mods em destaque": "Featured Mods",
    "Últimos mods": "Latest Mods",
    "Notificações": "Notifications",
    "Abrir notificações": "Open notifications",
    "Ativar notificações no celular": "Enable notifications on your phone",
    "Receba avisos mesmo quando não estiver com o site aberto.": "Receive alerts even when the site is closed.",
    "Carregando notificações...": "Loading notifications...",
    "Nenhuma notificação por enquanto.": "No notifications yet.",
    "Não foi possível carregar. Tente novamente.": "Could not load notifications. Please try again.",
    "Desativar notificações push": "Disable push notifications",
    "Push não disponível neste navegador": "Push notifications are not available in this browser",
    "Notificações desativadas neste aparelho.": "Notifications disabled on this device.",
    "Notificações ativadas neste aparelho.": "Notifications enabled on this device.",
    "Comunidade": "Community",
    "Administração": "Administration",
    "Downloads": "Downloads",
    "Ainda não há outros mods cadastrados nesta categoria.": "There are no other mods in this category yet.",
    "Mod não encontrado.": "Mod not found.",
    "Início": "Home",
    "Mods": "Mods",
    "Enviar mods": "Submit Mods",
    "Meus envios": "My Submissions",
    "Categorias": "Categories",
    "Enviar": "Submit",
    "Aprovar": "Approve",
    "Rejeitar": "Reject",
    "Pendente": "Pending",
    "Aprovado": "Approved",
    "Mods em destaque": "Featured Mods",
    "Últimos mods": "Latest Mods"
  };
  var queue = [];
  var queued = new Set();
  var completed = new Set();
  var nodesByText = new Map();
  var observer = null;
  var translatedNodes = new WeakSet();
  var translatedAttributes = new WeakMap();
  var retryTimer = null;
  var retryBlockedUntil = 0;
  var pumping = false;
  var cache = Object.create(null);

  function browserLanguage() {
    var first = (navigator.languages && navigator.languages[0]) || navigator.language || "pt";
    return /^en(?:-|$)/i.test(String(first)) ? "en" : "pt";
  }
  function preference() {
    try {
      var saved = localStorage.getItem(PREFERENCE_KEY) || "auto";
      return saved === "auto" || saved === "pt" || saved === "en" ? saved : "auto";
    } catch (_) { return "auto"; }
  }
  function selectedLanguage() {
    var pref = preference();
    return pref === "auto" ? browserLanguage() : (pref === "en" ? "en" : "pt");
  }
  function isEnglish() { return selectedLanguage() === "en"; }

  try {
    var stored = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}");
    if (stored && typeof stored === "object") cache = stored;
    // Remove corrupted AI placeholder translations already cached on visitors' devices.
    Object.keys(cache).forEach(function (key) {
      if (/^ZXQ[A-Z0-9]{6,}$/i.test(String(cache[key] || ""))) delete cache[key];
    });
  } catch (_) {}

  function saveCache() {
    try {
      var keys = Object.keys(cache);
      if (keys.length > 1500) {
        keys.slice(0, keys.length - 1500).forEach(function (key) { delete cache[key]; });
      }
      localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    } catch (_) {}
  }
  // Internal JMG_DETAILS metadata is not visitor-facing text and must never enter translation.
  function stripInternalMarker(value) {
    var text = String(value || '');
    var marker = /(?:&#91;|&lbrack;|\\?\[)\s*JMG\\?_DETAILS\s*:/i;
    var index = text.search(marker);
    return index >= 0 ? text.slice(0, index).replace(/\s+$/, '') : text;
  }
  function shouldTranslate(value) {
    var text = String(value || "").trim();
    if (text.length < 2 || text.length > 4500) return false;
    if (!/[A-Za-zÀ-ÿ]/.test(text)) return false;
    if (/^(?:https?:\/\/|www\.)/i.test(text)) return false;
    if (/^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(text)) return false;
    return true;
  }
  function excluded(element) {
    if (!element || !element.closest) return true;
    return !!element.closest(
      "script,style,noscript,pre,code,textarea,svg,math,iframe,canvas,object," +
      "[data-no-translate],[translate='no'],.jmg-language-wrap"
    );
  }
  function withWhitespace(original, translated) {
    var match = String(original).match(/^(\s*)([\s\S]*?)(\s*)$/);
    return (match ? match[1] : "") + translated + (match ? match[3] : "");
  }
  function addTarget(text, target) {
    var key = String(text || "").trim();
    if (!shouldTranslate(key)) return;
    if (isEnglish() && cache[key]) {
      if (/^ZXQ[A-Z0-9]{6,}$/i.test(String(cache[key]).trim())) {
        cache[key] = Object.prototype.hasOwnProperty.call(STATIC_TRANSLATIONS, key)
          ? STATIC_TRANSLATIONS[key] : key;
        saveCache();
      }
      applyTarget(target, key, cache[key]);
      return;
    }
    if (!nodesByText.has(key)) nodesByText.set(key, []);
    nodesByText.get(key).push(target);
    // Texto livre cadastrado pelo administrador na seção de detalhes pode não existir no dicionário.
    var detailNode = target && target.kind === "text" && target.node && target.node.parentElement;
    var isModDetail = !!(detailNode && detailNode.closest && detailNode.closest("#mod-detalhes-adicionais"));
    if (!cache[key] && isModDetail && !queued.has(key) && !completed.has(key)) {
      queued.add(key);
      queue.push(key);
      schedulePump();
    }
  }
  function applyTarget(target, original, translated) {
    if (!target || !translated) return;
    if (target.kind === "text") {
      if (target.node && target.node.isConnected && target.node.nodeValue === target.original) {
        translatedNodes.add(target.node);
        target.node.nodeValue = withWhitespace(target.original, translated);
      }
    } else if (target.kind === "attr") {
      if (target.element && target.element.isConnected &&
          target.element.getAttribute(target.name) === target.original) {
        var names = translatedAttributes.get(target.element) || new Set();
        names.add(target.name);
        translatedAttributes.set(target.element, names);
        target.element.setAttribute(target.name, translated);
      }
    } else if (target.kind === "title") {
      if (document.title === target.original) document.title = translated;
    }
  }
  function applyKnownText(node, original) {
    if (!isEnglish() || !node || !STATIC_TRANSLATIONS[String(original || "").trim()]) return false;
    var translated = STATIC_TRANSLATIONS[String(original || "").trim()];
    translatedNodes.add(node);
    node.nodeValue = withWhitespace(original, translated);
    return true;
  }
  function scanText(root) {
    if (root && root.nodeType === 3) {
      var cleanedSingle = stripInternalMarker(root.nodeValue || '');
      if (cleanedSingle !== root.nodeValue) { root.nodeValue = cleanedSingle; return; }
    }
    if (!root || !document.createTreeWalker) return;
    if (root.nodeType === 3) {
      if (root.parentElement && !excluded(root.parentElement)) {
        var singleText = root.nodeValue || "";
        if (applyKnownText(root, singleText)) return;
        if (shouldTranslate(singleText.trim())) {
          addTarget(singleText.trim(), { kind: "text", node: root, original: singleText });
        }
      }
      return;
    }
    var start = root.nodeType === 1 ? root : root.parentElement;
    if (start && excluded(start)) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) {
      if (!node.parentElement || excluded(node.parentElement)) continue;
      var raw = node.nodeValue || "";
      var cleaned = stripInternalMarker(raw);
      if (cleaned !== raw) { node.nodeValue = cleaned; continue; }
      var trimmed = raw.trim();
      if (applyKnownText(node, raw)) continue;
      if (shouldTranslate(trimmed)) addTarget(trimmed, { kind: "text", node: node, original: raw });
    }
  }
  function scanAttributes(root) {
    if (!root || root.nodeType !== 1) return;
    var elements = [root].concat(Array.from(root.querySelectorAll ? root.querySelectorAll("*") : []));
    var attrs = ["placeholder", "title", "aria-label", "alt"];
    elements.forEach(function (element) {
      if (excluded(element)) return;
      attrs.forEach(function (name) {
        var value = element.getAttribute && element.getAttribute(name);
        if (value && isEnglish() && STATIC_TRANSLATIONS[value]) {
          var translatedNames = translatedAttributes.get(element) || new Set();
          translatedNames.add(name);
          translatedAttributes.set(element, translatedNames);
          element.setAttribute(name, STATIC_TRANSLATIONS[value]);
        } else if (value && shouldTranslate(value)) {
          addTarget(value, { kind: "attr", element: element, name: name, original: value });
        }
      });
      var tag = String(element.tagName || "").toLowerCase();
      var type = String(element.getAttribute("type") || "").toLowerCase();
      if (tag === "input" && /^(button|submit|reset)$/.test(type)) {
        var value = element.getAttribute("value");
        if (value && shouldTranslate(value)) {
          addTarget(value, { kind: "attr", element: element, name: "value", original: value });
        }
      }
    });
  }
  function scan(root) {
    if (!root) return;
    scanText(root);
    if (root.nodeType === 1) scanAttributes(root);
  }
  function schedulePump() {
    if (!dictionaryReady || pumping || Date.now() < retryBlockedUntil) return;
    pumping = true;
    setTimeout(pump, 60);
  }
  function scheduleRetry(delay) {
    retryBlockedUntil = Math.max(retryBlockedUntil, Date.now() + delay);
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = setTimeout(function () {
      retryTimer = null;
      retryBlockedUntil = 0;
      nodesByText.forEach(function (_, original) {
        if (!cache[original] && !queued.has(original) && !completed.has(original)) {
          queued.add(original);
          queue.push(original);
        }
      });
      schedulePump();
    }, Math.max(1000, delay));
  }
  function millisecondsUntilUtcReset() {
    var now = new Date();
    return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 5) - now.getTime();
  }
  async function pump() {
    try {
      while (queue.length) {
        var batch = queue.splice(0, BATCH_SIZE);
        var items = batch.map(function (text, index) { return { id: index, text: text }; });
        try {
          var response = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ source_lang: "pt", target_lang: "en", items: items }),
            mode: "cors",
            credentials: "omit"
          });
          if (!response.ok) throw new Error("Translation HTTP " + response.status);
          var data = await response.json();
          var results = new Map((data.results || []).map(function (result) { return [Number(result.id), result]; }));
          var retryDelay = 0;
          batch.forEach(function (original, index) {
            queued.delete(original);
            var result = results.get(index);
            if (result && result.translated_text) {
              cache[original] = String(result.translated_text);
              (nodesByText.get(original) || []).forEach(function (target) {
                if (isEnglish()) applyTarget(target, original, cache[original]);
              });
              nodesByText.delete(original);
              completed.add(original);
            } else {
              var code = result && result.code;
              retryDelay = (code === "DAILY_BUDGET" || code === "CLOUDFLARE_DAILY_LIMIT")
                ? millisecondsUntilUtcReset() : 15000;
            }
          });
          saveCache();
          if (retryDelay) {
            // Não marca falhas/limites como concluídos: o texto pode ser traduzido depois.
            scheduleRetry(retryDelay);
            break;
          }
        } catch (_) {
          batch.forEach(function (text) { queued.delete(text); });
          scheduleRetry(15000);
          // Mantém os textos pendentes para tentar novamente sem bloquear a navegação.
          break;
        }
      }
    } finally {
      pumping = false;
      if (queue.length && Date.now() >= retryBlockedUntil) schedulePump();
    }
  }
  function addSelector() {
    var header = document.querySelector(".topo .container") ||
      document.querySelector("header") || document.querySelector(".admin-header") || document.body;
    if (!header || document.getElementById("jmg-language-select")) return;
    var wrap = document.createElement("label");
    wrap.className = "jmg-language-wrap";
    wrap.appendChild(document.createTextNode("Idioma "));
    var select = document.createElement("select");
    select.id = "jmg-language-select";
    select.setAttribute("aria-label", "Idioma do site");
    LANGUAGES.forEach(function (entry) {
      var option = document.createElement("option");
      option.value = entry[0];
      option.textContent = entry[1];
      select.appendChild(option);
    });
    select.value = preference();
    select.addEventListener("change", function () {
      try { localStorage.setItem(PREFERENCE_KEY, select.value); } catch (_) {}
      location.reload();
    });
    wrap.appendChild(select);
    if (header === document.body) {
      wrap.style.position = "fixed"; wrap.style.top = "8px"; wrap.style.right = "10px";
      wrap.style.zIndex = "99999"; wrap.style.padding = "7px 9px";
      wrap.style.border = "1px solid #48616b"; wrap.style.borderRadius = "9px";
      wrap.style.background = "#10212a";
    }
    header.appendChild(wrap);
    var style = document.createElement("style");
    style.textContent =
      ".jmg-language-wrap{display:flex;align-items:center;gap:6px;margin:10px 0;color:#a9c4c9;font-size:12px;font-weight:700;white-space:nowrap}" +
      ".jmg-language-wrap select{max-width:145px;padding:7px 9px;border:1px solid #48616b;border-radius:8px;background:#10212a;color:#eef7f7;font:inherit;cursor:pointer}" +
      "@media(max-width:700px){.jmg-language-wrap{justify-content:center;margin:8px auto}.jmg-language-wrap select{max-width:180px}}";
    document.head.appendChild(style);
  }

  window.JMGLanguage = {
    get: selectedLanguage,
    preference: preference,
    isEnglish: isEnglish,
    refresh: function () { scan(document.body); }
  };

  function applyDictionaryEntries(entries) {
    (entries || []).forEach(function (entry) {
      if (entry && typeof entry.source_text === "string" && typeof entry.translated_text === "string" && entry.source_text) {
        var source = entry.source_text.trim();
        var translated = entry.translated_text.trim();
        if (/^ZXQ[A-Z0-9]{6,}$/i.test(translated)) {
          translated = Object.prototype.hasOwnProperty.call(STATIC_TRANSLATIONS, source)
            ? STATIC_TRANSLATIONS[source] : source;
        }
        cache[entry.source_text] = translated;
      }
    });
    nodesByText.forEach(function (targets, original) {
      if (cache[original]) {
        if (isEnglish()) targets.forEach(function (target) { applyTarget(target, original, cache[original]); });
        nodesByText.delete(original);
      }
    });
    queue = queue.filter(function (original) { return !cache[original]; });
    saveCache();
  }
  function loadDictionary() {
    var timestamp = 0;
    try { timestamp = Number(localStorage.getItem(DICTIONARY_TIME_KEY) || 0); } catch (_) {}
    var fresh = timestamp && Date.now() - timestamp < 10 * 60 * 1000 && Object.keys(cache).length > 0;
    if (fresh) return Promise.resolve();
    return fetch(DICTIONARY_URL, { method: "GET", mode: "cors", credentials: "omit", cache: "no-store" })
      .then(function (response) { if (!response.ok) throw new Error("Dictionary HTTP " + response.status); return response.json(); })
      .then(function (data) {
        applyDictionaryEntries(data.entries || []);
        try { localStorage.setItem(DICTIONARY_TIME_KEY, String(Date.now())); } catch (_) {}
      })
      .catch(function () {
        // Sem o dicionário, o lote automático continua funcionando; o site permanece acessível.
      });
  }
  function start() {
    document.documentElement.lang = isEnglish() ? "en" : "pt-BR";
    addSelector();
    scan(document.body);
    if (document.title) addTarget(document.title, { kind: "title", original: document.title });
    if (window.MutationObserver && document.body) {
      observer = new MutationObserver(function (records) {
        records.forEach(function (record) {
          if (record.type === "characterData" && record.target && record.target.nodeType === 3) {
            var changed = record.target;
            if (translatedNodes.has(changed)) { translatedNodes.delete(changed); return; }
            if (changed.parentElement && !excluded(changed.parentElement)) {
              var value = changed.nodeValue || "";
              var cleaned = stripInternalMarker(value);
              if (cleaned !== value) { changed.nodeValue = cleaned; return; }
              if (shouldTranslate(value.trim())) addTarget(value.trim(), { kind: "text", node: changed, original: value });
            }
          }
          if (record.type === "attributes" && record.target && record.target.nodeType === 1) {
            var names = translatedAttributes.get(record.target);
            if (names && names.has(record.attributeName)) names.delete(record.attributeName);
            else scanAttributes(record.target);
          }
          record.addedNodes && record.addedNodes.forEach(function (node) {
            if (node.nodeType === 3) scanText(node);
            else if (node.nodeType === 1) scan(node);
          });
        });
      });
      observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "title", "aria-label", "alt", "value"] });
    }
    loadDictionary().finally(function () {
      dictionaryReady = true;
      scan(document.body);
      if (document.title) addTarget(document.title, { kind: "title", original: document.title });
      schedulePump();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();