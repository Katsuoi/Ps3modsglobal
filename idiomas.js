(() => {
  "use strict";
  const API = "https://jmg-translation-test.madarauchiha76189.workers.dev/translate";
  const STORAGE_KEY = "jmg_language_preference";
  const LANGUAGES = [
    ["auto", "Automático"], ["pt", "Português"], ["en", "English"], ["es", "Español"],
    ["fr", "Français"], ["de", "Deutsch"], ["it", "Italiano"], ["nl", "Nederlands"],
    ["ru", "Русский"], ["uk", "Українська"], ["pl", "Polski"], ["tr", "Türkçe"],
    ["ar", "العربية"], ["he", "עברית"], ["hi", "हिन्दी"], ["bn", "বাংলা"],
    ["ja", "日本語"], ["ko", "한국어"], ["zh", "中文"], ["th", "ไทย"],
    ["vi", "Tiếng Việt"], ["id", "Bahasa Indonesia"], ["ms", "Bahasa Melayu"],
    ["sv", "Svenska"], ["no", "Norsk"], ["da", "Dansk"], ["fi", "Suomi"],
    ["el", "Ελληνικά"], ["cs", "Čeština"], ["ro", "Română"], ["hu", "Magyar"],
    ["bg", "Български"], ["hr", "Hrvatski"], ["sr", "Српски"], ["sk", "Slovenčina"],
    ["sl", "Slovenščina"], ["et", "Eesti"], ["lv", "Latviešu"], ["lt", "Lietuvių"],
    ["fa", "فارسی"], ["ur", "اردو"], ["sw", "Kiswahili"], ["af", "Afrikaans"],
    ["ca", "Català"], ["gl", "Galego"], ["cy", "Cymraeg"], ["ga", "Gaeilge"],
    ["is", "Íslenska"], ["eu", "Euskara"], ["az", "Azərbaycanca"], ["hy", "Հայերեն"],
    ["ka", "ქართული"], ["kk", "Қазақша"], ["uz", "Oʻzbekcha"], ["mn", "Монгол"],
    ["ne", "नेपाली"], ["si", "සිංහල"], ["ta", "தமிழ்"], ["te", "తెలుగు"],
    ["ml", "മലയാളം"], ["kn", "ಕನ್ನಡ"], ["mr", "मराठी"], ["gu", "ગુજરાતી"],
    ["pa", "ਪੰਜਾਬੀ"], ["or", "ଓଡ଼ିଆ"], ["my", "မြန်မာ"], ["km", "ខ្មែរ"],
    ["lo", "ລາວ"], ["am", "አማርኛ"], ["ha", "Hausa"], ["yo", "Yorùbá"],
    ["ig", "Igbo"], ["zu", "isiZulu"], ["xh", "isiXhosa"], ["so", "Soomaali"],
    ["sq", "Shqip"], ["bs", "Bosanski"], ["be", "Беларуская"], ["mk", "Македонски"],
    ["lb", "Lëtzebuergesch"], ["fy", "Frysk"], ["br", "Brezhoneg"], ["oc", "Occitan"],
    ["ht", "Kreyòl ayisyen"], ["ceb", "Cebuano"], ["jv", "Basa Jawa"], ["su", "Basa Sunda"],
    ["tl", "Filipino"], ["ilo", "Ilokano"], ["la", "Latina"], ["ps", "پښتو"],
    ["sd", "سنڌي"], ["ff", "Fulfulde"], ["ln", "Lingála"], ["mg", "Malagasy"],
    ["ba", "Башҡортса"], ["cv", "Чӑвашла"], ["yi", "ייִדיש"], ["tn", "Setswana"],
    ["ss", "siSwati"], ["ns", "Sepedi"], ["ast", "Asturianu"]
  ];
  const SUPPORTED = new Set(["af","am","ar","ast","az","ba","be","bg","bn","br","bs","ca","ceb","cs","cv","cy","da","de","el","en","es","et","fa","ff","fi","fr","fy","ga","gd","gl","gu","ha","he","hi","hr","ht","hu","hy","id","ig","ilo","is","it","ja","jv","ka","kk","km","kn","ko","lb","ln","lo","lt","lv","mg","mk","ml","mn","mr","ms","my","ne","nl","no","ns","oc","or","pa","pl","ps","pt","ro","ru","sd","si","sk","sl","so","sq","sr","ss","su","sv","sw","ta","th","tl","tn","tr","uk","ur","uz","vi","xh","yi","yo","zh"]);
  const browserLang = () => {
    for (const candidate of (navigator.languages || [navigator.language || "pt"])) {
      const code = String(candidate).toLowerCase().split("-")[0];
      if (SUPPORTED.has(code)) return code;
    }
    return "pt";
  };
  const getTarget = () => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved && saved !== "auto" ? saved : browserLang();
  };
  const addSelector = () => {
    const header = document.querySelector(".topo .container") || document.querySelector("header");
    if (!header || document.getElementById("jmg-language-select")) return;
    const wrap = document.createElement("label");
    wrap.className = "jmg-language-wrap";
    wrap.textContent = "Idioma ";
    const select = document.createElement("select");
    select.id = "jmg-language-select";
    select.setAttribute("aria-label", "Idioma do site");
    for (const [code, name] of LANGUAGES) {
      if (code !== "auto" && !SUPPORTED.has(code)) continue;
      const option = document.createElement("option");
      option.value = code;
      option.textContent = name;
      select.appendChild(option);
    }
    select.value = localStorage.getItem(STORAGE_KEY) || "auto";
    select.addEventListener("change", () => {
      localStorage.setItem(STORAGE_KEY, select.value);
      location.reload();
    });
    wrap.appendChild(select);
    header.appendChild(wrap);
    const style = document.createElement("style");
    style.textContent = ".jmg-language-wrap{display:flex;align-items:center;gap:6px;margin:10px 0;color:#a9c4c9;font-size:12px;font-weight:700;white-space:nowrap}.jmg-language-wrap select{max-width:145px;padding:7px 9px;border:1px solid #48616b;border-radius:8px;background:#10212a;color:#eef7f7;font:inherit;cursor:pointer}@media(max-width:700px){.jmg-language-wrap{justify-content:center;margin:8px auto}.jmg-language-wrap select{max-width:180px}}";
    document.head.appendChild(style);
  };
  const eligible = node => {
    const parent = node.parentElement;
    if (!parent || !node.nodeValue || !node.nodeValue.trim()) return false;
    // Não enviar números, símbolos, siglas ou fragmentos de 1–2 letras ao modelo:
    // o M2M100 pode responder com translated_text vazio para esses nós isolados.
    const letters = node.nodeValue.replace(/[^A-Za-zÀ-ÿ]/g, "");
    if (letters.length < 3) return false;
    if (/Jogos Mods Global/i.test(node.nodeValue)) return false;
    if (parent.closest("script,style,noscript,textarea,input,select,option,pre,code,svg,[translate='no'],[data-no-translate]")) return false;
    if (parent.isContentEditable) return false;
    return true;
  };
  // Cache local: textos já traduzidos não precisam esperar a IA novamente.
  const CACHE_PREFIX = "jmg_translation_cache_v2:";
  const CACHE_MAX = 500;
  const getCachedTranslation = (text, target) => {
    if (text.length > 500) return null;
    try {
      const key = CACHE_PREFIX + target + ":" + text;
      const value = localStorage.getItem(key);
      // Atualizar a posição da chave transforma a limpeza em LRU aproximado.
      if (value !== null) { localStorage.removeItem(key); localStorage.setItem(key, value); }
      return value;
    } catch { return null; }
  };
  const saveCachedTranslation = (original, translated, target) => {
    if (!original || original.length > 500 || !translated) return;
    try {
      const key = CACHE_PREFIX + target + ":" + original;
      localStorage.setItem(key, translated);
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const name = localStorage.key(i);
        if (name && name.startsWith(CACHE_PREFIX)) keys.push(name);
      }
      if (keys.length > CACHE_MAX) {
        keys.slice(0, keys.length - CACHE_MAX).forEach(name => localStorage.removeItem(name));
      }
    } catch {}
  };
  const seenNodes = new WeakSet();
  // Na primeira carga percorre a página inteira; depois, examina apenas os elementos novos.
  // Isso evita revarrer todo o site a cada atualização do catálogo ou carregamento dinâmico.
  const collectNodes = (root = document.body) => {
    const nodes = [];
    const add = node => {
      if (node && node.nodeType === Node.TEXT_NODE) {
        if (eligible(node) && !seenNodes.has(node)) {
          seenNodes.add(node);
          nodes.push(node);
        }
        return;
      }
      if (!node || !node.childNodes) return;
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const textNode = walker.currentNode;
        if (eligible(textNode) && !seenNodes.has(textNode)) {
          seenNodes.add(textNode);
          nodes.push(textNode);
        }
      }
    };
    if (Array.isArray(root)) root.forEach(add);
    else add(root);
    return nodes;
  };
  // Lotes maiores reduzem o número de chamadas à IA por página.
  // Mantemos margem abaixo do limite de 4500 caracteres do Worker.
  const chunksFor = nodes => {
    const chunks = [];
    let chunk = [];
    let length = 0;
    for (const node of nodes) {
      const value = node.nodeValue;
      if (value.length > 4000) continue;
      const next = value.length + 18;
      if (chunk.length && length + next > 4200) {
        chunks.push(chunk); chunk = []; length = 0;
      }
      chunk.push(node); length += next;
    }
    if (chunk.length) chunks.push(chunk);
    return chunks;
  };
  const requestTranslation = async (text, target) => {
    const response = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source_lang: "pt", target_lang: target, text })
    });
    const raw = await response.text();
    let data = {};
    try { data = JSON.parse(raw); } catch {}
    if (!response.ok) {
      const detail = [data.error, data.code, data.detail, raw && !data.error ? raw : ""].filter(Boolean).join(" — ") || response.statusText || "unknown error";
      throw new Error("HTTP " + response.status + ": " + String(detail).slice(0, 320));
    }
    const translated = String(data.translated_text || "").trim();
    if (!translated) throw new Error("Empty response from translation service: " + raw.slice(0, 180));
    return translated;
  };
  const translateChunk = async (nodes, target) => {
    const marker = i => "JMGX" + String(i).padStart(4, "0") + "X";
    const originals = nodes.map(n => n.nodeValue);
    const payload = originals.map((value, i) => marker(i) + value).join(" ");
    try {
      const translated = await requestTranslation(payload, target);
      const parts = translated.split(/JMGX(\d{4})X/g);
      const mapped = new Map();
      for (let i = 1; i < parts.length; i += 2) mapped.set(Number(parts[i]), parts[i + 1] || "");
      if (mapped.size === nodes.length && nodes.every((_, i) => mapped.has(i))) {
        nodes.forEach((node, i) => {
          const value = mapped.get(i);
          if (typeof value === "string" && value.trim()) {
            const translatedValue = value.trim();
            saveCachedTranslation(originals[i], translatedValue, target);
            node.nodeValue = translatedValue;
          }
        });
        return;
      }
    } catch (error) {
      console.warn("[JMG tradução] Lote sem resposta; dividindo em partes menores:", error);
    }

    // Se o modelo devolver texto vazio ou alterar os marcadores, divide o lote.
    // Assim um único bloco problemático não cancela a tradução do restante da página.
    if (nodes.length > 1) {
      const middle = Math.ceil(nodes.length / 2);
      await translateChunk(nodes.slice(0, middle), target);
      await translateChunk(nodes.slice(middle), target);
      return;
    }

    // Último recurso: traduzir o único trecho sem marcador.
    try {
      const value = await requestTranslation(originals[0], target);
      if (value) {
        saveCachedTranslation(originals[0], value, target);
        nodes[0].nodeValue = value;
      }
    } catch (error) {
      console.warn("[JMG tradução] Trecho individual mantido no idioma original:", error);
    }
  };
  let limitNoticeShown = false;
  let translationErrorShown = false;
  const showTranslationError = error => {
    if (translationErrorShown) return;
    translationErrorShown = true;
    const note = document.createElement("div");
    note.textContent = "A tradução não conseguiu concluir esta página. Motivo: " + String(error.message || error) + ". O conteúdo original foi mantido.";
    note.style.cssText = "position:fixed;bottom:12px;left:12px;z-index:99999;max-width:min(92vw,440px);padding:10px 12px;border:1px solid #9a7544;border-radius:9px;background:#241d12;color:#ffdfad;font:12px/1.45 sans-serif;box-shadow:0 4px 18px #0005";
    document.body.appendChild(note);
    setTimeout(() => note.remove(), 10000);
  };
  const showLimitNotice = () => {
    if (limitNoticeShown) return;
    limitNoticeShown = true;
    const note = document.createElement("div");
    note.className = "jmg-translation-note";
    note.textContent = "Alguns textos permaneceram em português porque o limite gratuito ou a disponibilidade da tradução foi atingido.";
    note.style.cssText = "position:fixed;bottom:12px;left:12px;z-index:99999;max-width:min(92vw,420px);padding:9px 12px;border:1px solid #48616b;border-radius:9px;background:#10212a;color:#d8e8e9;font:12px/1.4 sans-serif;box-shadow:0 4px 18px #0005";
    document.body.appendChild(note);
    setTimeout(() => note.remove(), 7000);
  };
  const processNewText = async (newRoots = null) => {
    const target = getTarget();
    const nodes = newRoots ? collectNodes(newRoots) : collectNodes();
    const pendingNodes = [];
    for (const node of nodes) {
      const cached = getCachedTranslation(node.nodeValue, target);
      if (cached) node.nodeValue = cached;
      else pendingNodes.push(node);
    }
    // Priorizar o que está na tela melhora a percepção de velocidade:
    // o visitante vê primeiro traduzidos o cabeçalho e o conteúdo visível.
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
    const priority = node => {
      const rect = node.parentElement?.getBoundingClientRect();
      if (!rect) return 1;
      const style = window.getComputedStyle(node.parentElement);
      if (style.display === "none" || style.visibility === "hidden") return 2;
      return rect.bottom >= 0 && rect.top <= viewportHeight ? 0 : 1;
    };
    pendingNodes.sort((a, b) => priority(a) - priority(b));
    const chunks = chunksFor(pendingNodes);
    // Concorrência mantida em 8 para evitar rajadas ainda maiores de chamadas.
    const concurrency = 8;
    for (let i = 0; i < chunks.length; i += concurrency) {
      const batch = chunks.slice(i, i + concurrency);
      const results = await Promise.allSettled(batch.map(chunk => translateChunk(chunk, target)));
      const failed = results.find(result => result.status === "rejected");
      if (failed) {
        const error = failed.reason;
        console.error("[JMG tradução] Falha ao traduzir:", error);
        if (String(error).includes("429")) showLimitNotice();
        else showTranslationError(error);
        break;
      }
    }
  };
  const start = async () => {
    addSelector();
    const target = getTarget();
    if (!target || target === "pt") return;
    document.documentElement.lang = target;
    await processNewText();
    let debounce;
    const observer = new MutationObserver(() => {
      clearTimeout(debounce);
      debounce = setTimeout(processNewText, 650);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    const onAddedNodes = records => {
      const roots = [];
      for (const record of records) {
        for (const node of record.addedNodes) roots.push(node);
      }
      if (!roots.length) return;
      clearTimeout(debounce);
      debounce = setTimeout(() => processNewText(roots), 180);
    };
    observer.disconnect();
    observer.observe(document.body, { childList: true, subtree: true });
    observer.takeRecords();
    observer.disconnect();
    const incrementalObserver = new MutationObserver(onAddedNodes);
    incrementalObserver.observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(start, 350), { once: true });
  else setTimeout(start, 1200);
})();