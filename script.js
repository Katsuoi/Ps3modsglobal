(function(){if(document.querySelector('script[data-ps3-notifications]'))return;var s=document.createElement("script");s.src="/notifications.js?v=20261213-images-2";s.defer=true;s.setAttribute("data-ps3-notifications","1");document.head.appendChild(s);})();
// Cache público curto para que a troca entre páginas não espere a API a cada visita.
function ps3modsCachedJson(path, key, fallback) {
    var storageKey = "ps3mods_cache_v2_" + key;
    var cached = null;
    try {
        cached = JSON.parse(localStorage.getItem(storageKey) || "null");
    } catch (e) {}
    function save(data) {
        try { localStorage.setItem(storageKey, JSON.stringify({time: Date.now(), data: data})); } catch (e) {}
    }
    if (cached && Object.prototype.hasOwnProperty.call(cached, "data") && Date.now() - Number(cached.time || 0) < 90000) {
        return Promise.resolve(cached.data);
    }
    // A API não pode impedir o catálogo estático de aparecer se o proxy ficar lento.
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timeoutId;
    var request = fetch((window.PS3MODS_API_URL || "") + path, controller ? {signal: controller.signal} : {})
        .then(function(r) { if (!r.ok) throw new Error("Falha ao carregar " + path + " (HTTP " + r.status + ")"); return r.json(); })
        .then(function(data) { save(data); return data; })
        .finally(function() { if (timeoutId) clearTimeout(timeoutId); });
    var timeout = new Promise(function(resolve) {
        timeoutId = setTimeout(function() {
            if (controller) controller.abort();
            console.warn("Tempo limite ao carregar " + path + "; usando catálogo local.");
            resolve(fallback);
        }, 5000);
    });
    request.catch(function() {});
    if (cached && Object.prototype.hasOwnProperty.call(cached, "data")) {
        // Exibe os dados locais imediatamente e atualiza em segundo plano.
        request.catch(function(e) { console.warn("Atualização de cache adiada:", e); });
        return Promise.resolve(cached.data);
    }
    return Promise.race([request, timeout]).catch(function(e) {
        console.warn("Não foi possível carregar " + path, e);
        return fallback;
    });
}

// Uma única consulta compartilhada entre script.js e community.js.
window.PS3MODS_COMMUNITY_PROMISE = (function() {
    try { var c = JSON.parse(sessionStorage.getItem("jmg-mods-cache") || "null");
        if (c && Date.now() - c.t < 60000 && Array.isArray(c.items)) return Promise.resolve(c.items); } catch (e) {}
    return fetch((window.PS3MODS_API_URL || "") + "/api/mods")
        .then(function(r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function(d) { var items = Array.isArray(d.items) ? d.items : [];
            try { sessionStorage.setItem("jmg-mods-cache", JSON.stringify({t: Date.now(), items: items})); } catch (e) {}
            return items; })
        .catch(function(e) { console.warn("Falha ao atualizar mods da comunidade:", e); return []; });
})();

// Utilidades compartilhadas: escape p/ innerHTML, limpeza de marcação interna
// das descrições e lightbox simples da galeria.
function jmgEscapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function(c) {
        return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
}
function jmgLimparDescricao(value) {
    var text = String(value == null ? "" : value)
        .replace(/\s*\[\[JMG_[\s\S]*$/, "");
    // Traduções salvas de mods antigos ainda trazem o download em partes
    // (links .zNN já apagados). Remove só esse trecho, sem tocar no resto
    // da descrição nem em links normais.
    // Se houver link de parte, tudo do anúncio "download em X partes"
    // em diante é resíduo do download antigo: corta dali pro fim.
    var corte = text.search(/\b(?:download|baix\w*|descarg\w*)[^.!?\n]{0,80}?\b(?:in|em|en)\s+\d+\s+(?:parts?|partes?)\b/i);
    if (corte >= 0 && /\.z\d{2}\b/i.test(text)) text = text.slice(0, corte);
    text = text
        // "Part 6:" / "Parte 7 (extract by this):" colados ou não no link.
        .replace(/\s*\b(?:part|parte)\s*\d+\s*(?:\([^)]{0,40}\))?\s*:\s*/gi, " ")
        // URLs de partes do MediaFire (.z01, .z12...) e resíduos de código.
        .replace(/https?:\/\/[^\s]*?\.z\d{2}\b[^\s]*/gi, " ")
        .replace(/\b(?=[A-Z0-9]*\d)[A-Z0-9]{8,}\b(?=\s*$)/, "")
        .replace(/[ \t]{2,}/g, " ")
        .replace(/\s+([.!?])/g, "$1")
        .trim();
    return text;
}
window.jmgLimparDescricao = jmgLimparDescricao;

// Descrição longa na página do mod: recolhida com "Ler mais / Mostrar menos".
// Só aparece se o texto passar de ~6 linhas; botão traduzido via idiomas.js.
if (!window.jmgDescricaoRecolhivel) window.jmgDescricaoRecolhivel = function (el) {
  if (!el || el.dataset.jmgRecolhivel) return;
  var texto = String(el.textContent || "").trim();
  if (texto.length < 420) return;
  el.dataset.jmgRecolhivel = "1";
  el.classList.add("desc-recolhida");
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn-ler-mais";
  btn.textContent = "Ler mais";
  btn.setAttribute("aria-expanded", "false");
  btn.addEventListener("click", function () {
    var recolhida = el.classList.toggle("desc-recolhida");
    btn.textContent = recolhida ? "Ler mais" : "Mostrar menos";
    btn.setAttribute("aria-expanded", recolhida ? "false" : "true");
  });
  el.insertAdjacentElement("afterend", btn);
};


// Tradução salva (EN) só vale se foi feita da descrição PT atual.
// O backend grava em translations.en.sourceHash o JSON-fonte
// {nome,categoria,descricao} em base64 (ver translation/worker.js).
// Se o PT mudou depois (ex.: links de partes removidos), a tradução
// velha é ignorada: fica o PT e o idiomas.js retraduz na tela.
// Sem sourceHash decodificável, mantém o comportamento antigo.
function jmgTraducaoAtual(mod, translated) {
    if (!mod || !translated || !translated.sourceHash) return true;
    try {
        var bin = atob(String(translated.sourceHash).replace(/-/g, "+").replace(/_/g, "/"));
        var src = JSON.parse(decodeURIComponent(escape(bin)));
        var norm = function(v) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim(); };
        return norm(src.nome) === norm(mod.nome)
            && norm(src.descricao) === norm(mod.descricao);
    } catch (e) { return true; }
}
window.jmgTraducaoAtual = jmgTraducaoAtual;
// Nome de exibição canônico da categoria (não altera valor salvo/filtro).
var JMG_CATEGORIAS_CANONICAS = {
    "construcoes e casas": "Construções e Casas",
    "missoes e aventuras": "Missões e Aventuras",
    "imersao": "Imersão",
    "animacoes": "Animações",
    "mods grafico": "Gráficos",
    "mods graficos": "Gráficos",
    "graficos": "Gráficos",
    "otimizacao": "Otimização",
    "racas e habilidades": "Raças e Habilidades",
    "mods engracados": "Mods Engraçados"
};
window.jmgNomeCategoria = function(valor) {
    var nome = String(valor == null ? "" : valor).trim();
    var chave = nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ");
    return JMG_CATEGORIAS_CANONICAS[chave] || nome;
};
// Compartilhar com fallback de copiar link (retorna Promise<boolean>).
window.jmgCompartilhar = function(titulo, url) {
    var link = url || window.location.href;
    if (navigator.share) {
        return navigator.share({title: titulo || document.title, url: link}).then(function() { return true; }).catch(function() { return false; });
    }
    function copiado() { return true; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(link).then(copiado).catch(function() { return false; });
    }
    var campo = document.createElement("textarea");
    campo.value = link; campo.style.position = "fixed"; campo.style.opacity = "0";
    document.body.appendChild(campo); campo.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    campo.remove();
    return Promise.resolve(ok);
};
window.jmgPlaceholderImagem = function(img) {
    if (img.dataset.jmgPlaceholder === "1") { img.style.display = "none"; return; }
    img.dataset.jmgPlaceholder = "1";
    img.src = "/imagens/banner.jpg";
};
window.jmgAbrirLightbox = function(src, alt) {
    var old = document.getElementById("jmg-lightbox");
    if (old) old.remove();
    var box = document.createElement("div");
    box.id = "jmg-lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", alt || "Imagem ampliada");
    box.style.cssText = "position:fixed;inset:0;z-index:2147483001;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(4,7,12,.92);cursor:zoom-out";
    var img = document.createElement("img");
    img.src = src; img.alt = alt || "";
    img.style.cssText = "max-width:96vw;max-height:92vh;object-fit:contain;border-radius:10px;box-shadow:0 24px 70px rgba(0,0,0,.7)";
    var fechar = document.createElement("button");
    fechar.type = "button"; fechar.textContent = "✕ Fechar";
    fechar.style.cssText = "position:absolute;top:16px;right:16px;padding:10px 16px;border:1px solid rgba(255,255,255,.35);border-radius:8px;background:rgba(10,16,24,.85);color:#fff;font-weight:800;cursor:pointer";
    function fecharBox() { box.remove(); document.removeEventListener("keydown", onKey); }
    function onKey(e) { if (e.key === "Escape") fecharBox(); }
    box.addEventListener("click", fecharBox);
    document.addEventListener("keydown", onKey);
    box.appendChild(img); box.appendChild(fechar);
    document.body.appendChild(box);
    fechar.focus();
};

document.addEventListener("DOMContentLoaded", async function() {
    // Dispara as três consultas em paralelo. Se houver cache, nenhuma delas bloqueia a tela.
    var overridePromise = (typeof mods !== "undefined")
        ? (document.getElementById("titulo-mod")
            ? fetch((window.PS3MODS_API_URL || "") + "/api/legacy-overrides?refresh=" + Date.now(), {cache: "no-store"}).then(function(r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).catch(function() { return {items: {}}; })
            : ps3modsCachedJson("/api/legacy-overrides", "overrides", {items: {}}))
        : Promise.resolve({items: {}});
    // As contagens precisam ser consultadas sem o cache local de 90 segundos.
    var countsPromise = fetch((window.PS3MODS_API_URL || "") + "/api/download-counts", {cache: "no-store"})
        .then(function(response) { if (!response.ok) throw new Error("HTTP " + response.status); return response.json(); })
        .catch(function(error) { console.warn("Não foi possível atualizar as contagens de downloads:", error); return {counts: {}}; });
    // Traduções dos 61 mods antigos ficam em tabela separada; carrega-as para que cartões, filtros e páginas individuais usem os mesmos textos já salvos.
    var savedTranslationPromise = window.JMGLanguage && window.JMGLanguage.get() === "en"
        ? fetch("https://jmg-translation.madarauchiha76189.workers.dev/catalog", {cache: "no-store"})
            .then(function(response) { if (!response.ok) throw new Error("HTTP " + response.status); return response.json(); })
            .then(function(data) { return Array.isArray(data.items) ? data.items : []; })
            .catch(function(error) { console.warn("Traduções salvas do catálogo indisponíveis:", error); return []; })
        : Promise.resolve([]);
    // A tela inicial nunca deve depender da resposta da API para renderizar o catálogo local.
    function aguardarComLimite(promise, fallback, ms, label) {
        return Promise.race([
            Promise.resolve(promise),
            new Promise(function(resolve) {
                setTimeout(function() {
                    console.warn("Tempo limite ao carregar " + label + "; exibindo os dados locais disponíveis.");
                    resolve(fallback);
                }, ms);
            })
        ]);
    }
    var results = await Promise.all([
        aguardarComLimite(window.PS3MODS_COMMUNITY_PROMISE, [], 3500, "mods da comunidade"),
        aguardarComLimite(overridePromise, {items: {}}, 3500, "edições administrativas"),
        aguardarComLimite(countsPromise, {counts: {}}, 3500, "contagem de downloads"),
        aguardarComLimite(savedTranslationPromise, [], 3500, "traduções salvas dos mods")
    ]);
    var comunidadeMods = results[0];
    var catalogoMods = (typeof mods !== "undefined" ? mods.slice() : []).concat(comunidadeMods.map(function(item) {
        var mod = Object.assign({}, item); mod.__community = true; return mod;
    }));
    // Aplica os dados administrativos em memória, sem uma segunda espera de rede.
    var overrideData = results[1] || {items: {}};
    var categoryPrerequisiteConfig = {};
    try { var savedCategoryConfig = (overrideData.items || {})["2147483647"] || {}; var parsedCategoryConfig = JSON.parse(savedCategoryConfig.descricao || "{}"); categoryPrerequisiteConfig = parsedCategoryConfig && parsedCategoryConfig.categories && typeof parsedCategoryConfig.categories === "object" ? parsedCategoryConfig.categories : {}; } catch (e) { categoryPrerequisiteConfig = {}; }
    if (typeof mods !== "undefined") {
        Object.keys(overrideData.items || {}).forEach(function(id) {
            var target = mods.find(function(item) { return Number(item.id) === Number(id); });
            if (target) Object.assign(target, overrideData.items[id]);
        });
    }
    var savedTranslations = results[3] || [];
    if (window.JMGLanguage && window.JMGLanguage.get() === "en") {
        var CATEGORY_EN = {
            "Companions":"Companions","Armaduras":"Armor","Armaduras Femininas":"Female Armor",
            "Armaduras Masculinas":"Male Armor","Magias":"Magic","Arqueiria":"Archery",
            "Efeitos Visuais":"Visual Effects","Raças e Habilidades":"Races & Skills",
            "Construções e Casas":"Buildings & Houses","Missões e Aventuras":"Quests & Adventures",
            "Gráficos":"Graphics","Interface/Menu":"Interface / Menu","Interface / Menu":"Interface / Menu",
            "Otimização":"Optimization","Otimizado":"Optimized","Criaturas":"Creatures",
            "Vampiros":"Vampires","Lobisomem":"Werewolves","Sons":"Sounds","Animações":"Animations",
            "Animacoes":"Animations","Montarias":"Mounts","Utilidades":"Utilities",
            "Combate e Dificuldade":"Combat & Difficulty","Imersão":"Immersion",
            "Mods Engraçados":"Funny Mods","Gameplay":"Gameplay","Armas":"Weapons",
            "Raças":"Races","Administração":"Administration","Female armor":"Female Armor",
            "Magician":"Magic","Archaeology":"Archery","Armored":"Armor","The visual effects":"Visual Effects"
        };
        var LEGACY_MOD_TRANSLATION_FIXES = {
            3:{descricao:"Meet Misty, a beautiful Nord half-elf and scholar of magic at the College of Winterhold."},
            4:{descricao:"We present Rebecca, an elegant and deadly follower with a striking appearance. Perfect for anyone who wants style and power by their side during adventures in Skyrim."},
            6:{descricao:"Meet Lili, a cute and loyal follower, ready to accompany you on any journey through Skyrim."},
            10:{descricao:"Ariel is a determined young mermaid who left Atlantis in search of adventure and her true love."},
            14:{descricao:"Vilja is a young, fully voiced bard who can accompany the player in Skyrim. The mod goes far beyond adding an ordinary follower, offering a long questline, dialogue, interactions, optional romance, her own horse, and various behavior systems."},
            15:{descricao:"Adds Dinok, a Nordic Dragon Priest, as a recruitable follower in Windhelm. He has his own equipment, mask, spells, and shouts, and is essential and marriageable."},
            18:{descricao:"Dramatically expands Serana's character, adding thousands of fully voiced lines, new quest dialogue, location comments, romance, interactions with other NPCs, and various new follower features."},
            19:{descricao:"Sofia is a fully voiced follower with her own personality, an advanced dialogue system, and many comments about the player, quests, and surroundings. She also has her own relationship, drinking, singing, horse, and storage systems."},
            24:{descricao:"Adds a set of female armor inspired by a succubus/Lilith theme, with a sensual look and details such as horns, wings, and high heels."},
            32:{descricao:"Adds a succubus-themed female armor set with wings and stockings, originally created for CBBEv3M. The set is craftable and includes options to remove the wings and change some appearance elements."},
            36:{descricao:"Adds a light armor set for female rogues, thieves, outlaws, and adventurers. The set is standalone, compatible with any race, and has a leather-inspired look with balanced stats."},
            41:{descricao:"Adds a large set of medieval/forest-style light armor with a hunter/archer look. The set is highly modular, with 17 main pieces, 6 leather accessories, a wig for the hood, and six different colors."},
            43:{descricao:"Adds a female assassin/rogue-style armor set inspired by artwork and games such as Assassin's Creed. It features high-definition textures, different versions for female bodies, and color variations."},
            50:{nome:"MGO – Magical Gameplay Overhaul",categoria:"Magic"},
            53:{descricao:"Mysticism reworks Skyrim's magic system, fixing issues with the original magic and filling progression gaps. It also adds spells inspired by other games in The Elder Scrolls series while preserving the game's aesthetics and mechanics."},
            55:{descricao:"Completely overhauls Skyrim's perk trees, adding hundreds of creative and balanced new abilities. The system provides much deeper and more varied character progression."},
            57:{descricao:"Adds a special power that can summon four Dark Brotherhood assassins for a limited time. The assassins are trained, have male and female versions, and level up automatically with the player."},
            58:{descricao:"Adds 43 new Restoration spells for paladin-style characters. The pack combines melee combat, defense, protection, healing, and holy punishment powers."},
            59:{categoria:"Archery",descricao:"Combines magic and stealth to create an arcane assassin playstyle. The mod lets players channel magical energy through bows and arrows, creating new possibilities for stealth characters."}
        };
        function applyEnglishFields(target, translated) {
            if (!target || !translated || translated.status === "pending") return;
            if (!jmgTraducaoAtual(target, translated)) return; // PT mudou: tradução velha fora
            // Guarda a categoria cadastrada em português antes de trocar os textos exibidos.
            // Isso mantém links, filtros e contagens independentes do idioma escolhido.
            if (!Object.prototype.hasOwnProperty.call(target, "__categoriaOriginal")) target.__categoriaOriginal = target.categoria || "";
            if (!Array.isArray(target.__categoriasOriginais)) target.__categoriasOriginais = Array.isArray(target.categorias) ? target.categorias.slice() : [];
            ["nome", "categoria", "descricao"].forEach(function(key) {
                if (typeof translated[key] === "string" && translated[key]) target[key] = key === "descricao" ? jmgLimparDescricao(translated[key]) : translated[key];
            });
            if (target.categoria && CATEGORY_EN[target.categoria]) target.categoria = CATEGORY_EN[target.categoria];
            if (Array.isArray(target.categorias)) target.categorias = target.categorias.map(function(category) { return CATEGORY_EN[category] || category; });
            var curated = !target.__community && LEGACY_MOD_TRANSLATION_FIXES[Number(target.id)];
            if (curated) Object.keys(curated).forEach(function(key) { target[key] = curated[key]; });
        }
        savedTranslations.forEach(function(item) {
            var target = typeof mods !== "undefined" ? mods.find(function(mod) { return Number(mod.id) === Number(item.id); }) : null;
            applyEnglishFields(target, item.translations && item.translations.en);
        });
        comunidadeMods.forEach(function(mod) {
            applyEnglishFields(mod, mod.translations && mod.translations.en);
        });
        catalogoMods.forEach(function(mod) {
            if (mod.__community) {
                applyEnglishFields(mod, mod.translations && mod.translations.en);
                return;
            }
            var saved = savedTranslations.find(function(item) { return Number(item.id) === Number(mod.id); });
            applyEnglishFields(mod, saved && saved.translations && saved.translations.en);
        });
    }

    if (window.JMGPlatform) catalogoMods = catalogoMods.filter(window.JMGPlatform.matches);
    var countData = results[2] || {counts: {}};
    var downloadCounts = countData.counts || {};
    function somarContagensDownloads(counts) {
        return Object.keys(counts || {}).reduce(function(soma, id) {
            return soma + Math.max(0, Number(counts[id]) || 0);
        }, 0);
    }
    // A API entrega o total agregado do banco; use-o como fonte oficial.
    var totalDownloads = Number.isFinite(Number(countData.total))
        ? Math.max(0, Number(countData.total))
        : somarContagensDownloads(downloadCounts);
    window.PS3MODS_DOWNLOAD_COUNTS = downloadCounts;

    var POR_PAGINA = 20;
    var paginaAtual = 1;
    var listaAtual = [];
    var containerLista = null;
    var listaBase = [];
    function formatarContagemDownloads(valor) {
        return new Intl.NumberFormat("pt-BR").format(Math.max(0, Number(valor) || 0));
    }
    function platformBadgeHtml(mod) {
        if (!window.JMGPlatform) return "";
        return '<span class="jmg-platform-badges">' + window.JMGPlatform.getModPlatforms(mod).map(function(key) {
            var label = window.JMGPlatform.labels[key] || key;
            return '<span class="jmg-platform-badge jmg-platform-' + key + '">' + label + '</span>';
        }).join("") + '</span>';
    }
    function atualizarContagensDownloads() {
        document.querySelectorAll("[data-download-count]").forEach(function(el) {
            var id = el.getAttribute("data-mod-id");
            var total = Number(downloadCounts[String(id)] || 0);
            el.textContent = "↓ " + formatarContagemDownloads(total) + " downloads";
        });
        var statDownloads = document.getElementById("stat-downloads");
        if (statDownloads) {
            statDownloads.textContent = formatarContagemDownloads(totalDownloads);
        }
    }

    // Reconsulta somente o total persistido, independentemente das outras APIs da página.
    // Isso recupera o número mesmo quando a consulta inicial atingiu o tempo limite.
    var totalDownloadsSyncBusy = false;
    async function sincronizarTotalDownloadsPersistido() {
        if (totalDownloadsSyncBusy || !document.getElementById("stat-downloads")) return;
        totalDownloadsSyncBusy = true;
        try {
            var response = await fetch((window.PS3MODS_API_URL || "") + "/api/download-counts?refresh=" + Date.now(), {
                cache: "no-store",
                headers: {"Cache-Control": "no-cache"}
            });
            if (!response.ok) throw new Error("HTTP " + response.status);
            var data = await response.json();
            var persistedTotal = Number(data && data.total);
            if (!Number.isFinite(persistedTotal) || persistedTotal < 0) {
                throw new Error("A API não retornou um total válido");
            }
            // Nunca regride o número já confirmado nesta sessão por uma resposta antiga.
            totalDownloads = Math.max(totalDownloads, persistedTotal);
            if (data.counts && typeof data.counts === "object") {
                downloadCounts = data.counts;
                window.PS3MODS_DOWNLOAD_COUNTS = downloadCounts;
            }
            atualizarContagensDownloads();
        } catch (error) {
            console.warn("Não foi possível sincronizar o total geral de downloads:", error);
        } finally {
            totalDownloadsSyncBusy = false;
        }
    }
    function registrarCliqueDownload(modId) {
        var token = localStorage.getItem("ps3member") || "";
        if (!token) return;
        fetch(window.PS3MODS_API_URL + "/api/download-counts/" + encodeURIComponent(modId), {
            method: "POST",
            headers: {"Authorization": "Bearer " + token},
            keepalive: true
        }).then(function(response) {
            if (!response.ok) return null;
            return response.json();
        }).then(function(data) {
            if (!data || !data.ok) return;
            downloadCounts[String(modId)] = Number(data.count) || 0;
            totalDownloads += 1;
            window.PS3MODS_DOWNLOAD_COUNTS = downloadCounts;
            atualizarContagensDownloads();
        }).catch(function(error) {
            console.warn("Não foi possível registrar este download.", error);
        });
    }


    function getFavoritos() {
        try { return JSON.parse(localStorage.getItem("ps3mods_favoritos") || "[]"); }
        catch (e) { return []; }
    }
    function salvarFavoritos(lista) {
        localStorage.setItem("ps3mods_favoritos", JSON.stringify(lista));
    }
    window.toggleFavorito = function(id) {
        var favs = getFavoritos().map(String);
        id = String(id);
        var index = favs.indexOf(id);
        if (index === -1) favs.push(id);
        else favs.splice(index, 1);
        salvarFavoritos(favs);
        atualizarBotoesFavorito();
    };
    function atualizarBotoesFavorito() {
        var favs = getFavoritos().map(String);
        document.querySelectorAll("[data-fav]").forEach(function(btn) {
            var id = String(btn.getAttribute("data-fav"));
            if (favs.indexOf(id) !== -1) {
                btn.textContent = "★ Favorito";
                btn.classList.add("favoritado");
            } else {
                btn.textContent = "☆ Favoritar";
                btn.classList.remove("favoritado");
            }
        });
    }

    function labelCategoria(mod) {
        var principal = String(mod && mod.categoria || "").trim();
        // Só exibe o selo F/M quando a categoria principal for realmente armadura.
        // Ter várias categorias não transforma o mod em armadura.
        var principalNormalizada = normalizarBusca(principal);
        var catsNorm = (Array.isArray(mod && mod.categorias) ? mod.categorias : []).map(normalizarBusca);
        if (mod && mod.genero === "Ambos" &&
            (principalNormalizada === "armadura" || principalNormalizada === "armaduras" ||
             (catsNorm.indexOf("armaduras femininas") !== -1 && catsNorm.indexOf("armaduras masculinas") !== -1))) {
            return "Armaduras (F/M)";
        }
        return window.jmgNomeCategoria(principal || (Array.isArray(mod && mod.categorias) ? mod.categorias[0] || "" : ""));
    }

    function normalizarCategoria(valor) {
        return String(valor || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    }

    var GRUPOS_BUSCA = [
        ["follower","followers","companion","companions","compenion","seguidor","seguidores","seguidora","seguidoras","aliado","aliados","npc aliado","npc companheiro"],
        ["armor","armour","armadura","armaduras"],
        ["weapon","weapons","arma","armas"],
        ["spell","spells","magic","magia","magias","feitiço","feitico","feitiços","feiticos"],
        ["house","houses","home","homes","casa","casas","construção","construcao","construcoes"],
        ["quest","quests","mission","missions","missão","missao","missoes","aventura","aventuras"],
        ["graphics","graphic","visual","gráfico","grafico","graficos"],
        ["creature","creatures","monster","monsters","criatura","criaturas","monstro","monstros"],
        ["horse","horses","mount","mounts","montaria","montarias","cavalo","cavalos"],
        ["archery","bow","bows","arco","arcos","arqueiria"]
    ];

    function distanciaEdicao(a, b) {
        if (Math.abs(a.length - b.length) > 2) return 99;
        var prev = [];
        for (var j = 0; j <= b.length; j++) prev[j] = j;
        for (var i = 1; i <= a.length; i++) {
            var cur = [i], min = i;
            for (var k = 1; k <= b.length; k++) {
                cur[k] = Math.min(cur[k - 1] + 1, prev[k] + 1, prev[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1));
                if (cur[k] < min) min = cur[k];
            }
            if (min > 2) return 99;
            prev = cur;
        }
        return prev[b.length];
    }

    function normalizarBusca(valor) {
        return String(valor || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
            .replace(/[^a-z0-9]+/g, " ").trim();
    }

    function palavrasEquivalentes(a, b) {
        if (a === b) return true;
        // Aceita apenas a variação simples singular/plural; não confunde prefixos
        // semanticamente diferentes, como "arma" e "armadura".
        if (a.length > 3 && a.charAt(a.length - 1) === "s") return a.slice(0, -1) === b;
        if (b.length > 3 && b.charAt(b.length - 1) === "s") return b.slice(0, -1) === a;
        return false;
    }

    function tokenCombina(token, palavras) {
        if (palavras.some(function(p) { return palavrasEquivalentes(p, token); })) return true;
        if (token.length >= 5 && palavras.some(function(p) {
            return p.length >= 5 && distanciaEdicao(token, p) <= (token.length >= 9 ? 2 : 1);
        })) return true;
        for (var i = 0; i < GRUPOS_BUSCA.length; i++) {
            var grupo = GRUPOS_BUSCA[i].map(function(alias) { return normalizarBusca(alias); });
            var consultaNoGrupo = grupo.some(function(alias) {
                return palavrasEquivalentes(alias, token) ||
                    (token.length >= 5 && alias.length >= 5 && distanciaEdicao(token, alias) <= 1);
            });
            if (consultaNoGrupo && grupo.some(function(alias) {
                return palavras.some(function(p) { return palavrasEquivalentes(p, alias); });
            })) return true;
        }
        return false;
    }

    function modCombinaBusca(mod, consulta) {
        var q = normalizarBusca(consulta);
        if (!q) return true;
        var dados = [mod.nome, mod.descricao, mod.categoria, mod.autor, mod.classe, mod.localizacao,
            mod.tipo, mod.genero, mod.escola, mod.vendedor, mod.casamento, mod.categorias || []].join(" ");
        var palavras = normalizarBusca(dados).split(/\s+/).filter(Boolean);
        var tokens = q.split(/\s+/).filter(Boolean);
        return tokens.every(function(token) { return tokenCombina(token, palavras); });
    }

    function chaveCanonicaCategoria(valor) {
        return normalizarBusca(valor).split(/\s+/).filter(function(palavra) {
            return palavra && !/^(de|da|do|das|dos)$/.test(palavra);
        }).map(function(palavra) {
            if (palavra.length > 4 && palavra.slice(-3) === "oes") return palavra.slice(0, -3) + "ao";
            if (palavra.length > 3 && palavra.slice(-1) === "s") return palavra.slice(0, -1);
            return palavra;
        }).join(" ");
    }

    function categoriasEquivalentes(a, b) {
        a = normalizarBusca(a);
        b = normalizarBusca(b);
        if (!a || !b) return false;
        if (chaveCanonicaCategoria(a) === chaveCanonicaCategoria(b)) return true;
        if (palavrasEquivalentes(a, b)) return true;
        // Sinônimos são aceitos somente quando o nome inteiro da categoria
        // corresponde a um alias; nunca por coincidência de prefixo.
        for (var i = 0; i < GRUPOS_BUSCA.length; i++) {
            var grupo = GRUPOS_BUSCA[i].map(function(alias) { return normalizarBusca(alias); });
            if (grupo.some(function(alias) { return palavrasEquivalentes(alias, a); }) &&
                grupo.some(function(alias) { return palavrasEquivalentes(alias, b); })) return true;
        }
        return false;
    }

    function matchCategoria(mod, categoria) {
        var busca = normalizarBusca(categoria);
        if (!busca) return false;
        // Os filtros sempre usam os nomes originais; a tradução é apenas visual.
        var categoriaBase = Object.prototype.hasOwnProperty.call(mod, "__categoriaOriginal") ? mod.__categoriaOriginal : mod.categoria;
        var categoriasBase = Array.isArray(mod.__categoriasOriginais) ? mod.__categoriasOriginais : (Array.isArray(mod.categorias) ? mod.categorias : []);
        var categoriasMod = [categoriaBase].concat(categoriasBase);
        // Também aceita nomes exibidos em inglês, inclusive em links antigos.
        var categoriasExibidas = [mod.categoria].concat(Array.isArray(mod.categorias) ? mod.categorias : []);
        if (categoriasExibidas.some(function(valor) { return normalizarBusca(valor) === busca; })) return true;
        var encontrou = categoriasMod.some(function(valor) {
            var nome = normalizarBusca(valor);
            if (!nome) return false;
            if (categoriasEquivalentes(nome, busca)) return true;

            // "Armaduras" pode funcionar como categoria-pai de "Armaduras Femininas"
            // e "Armaduras Masculinas", sem alcançar a categoria "Armas".
            if ((busca === "armadura" || busca === "armaduras") &&
                /^armaduras? (femininas|masculinas)$/.test(nome)) return true;
            return false;
        });
        if (encontrou) return true;

        // Mods marcados para ambos os gêneros só entram nas subcategorias de
        // armadura quando sua categoria principal também é de armaduras.
        var categoriaPrincipal = normalizarBusca(Object.prototype.hasOwnProperty.call(mod, "__categoriaOriginal") ? mod.__categoriaOriginal : mod.categoria);
        return mod.genero === "Ambos" &&
            (busca === "armadura feminina" || busca === "armaduras femininas" ||
             busca === "armadura masculina" || busca === "armaduras masculinas") &&
            (categoriaPrincipal === "armadura" || categoriaPrincipal === "armaduras");
    }

    function contarCategorias() {
        var contagem = {};
        if (!catalogoMods.length) return contagem;
        catalogoMods.forEach(function(mod) {
            var set = {};
            var categoriaBase = Object.prototype.hasOwnProperty.call(mod, "__categoriaOriginal") ? mod.__categoriaOriginal : mod.categoria;
            var categoriasBase = Array.isArray(mod.__categoriasOriginais) ? mod.__categoriasOriginais : (Array.isArray(mod.categorias) ? mod.categorias : []);
            if (categoriaBase) set[categoriaBase] = true;
            categoriasBase.forEach(function(c) { if (c) set[c] = true; });
            var categoriaPrincipal = normalizarBusca(categoriaBase);
            if (mod.genero === "Ambos" &&
                (categoriaPrincipal === "armadura" || categoriaPrincipal === "armaduras")) {
                set["Armaduras Femininas"] = true;
                set["Armaduras Masculinas"] = true;
            }
            Object.keys(set).forEach(function(c) {
                contagem[c] = (contagem[c] || 0) + 1;
            });
        });
        return contagem;
    }

    function qtdDaCategoria(contagem, nomeBusca) {
        if (!nomeBusca) return 0;
        var busca = nomeBusca.toLowerCase();
        return catalogoMods.filter(function(mod) { return matchCategoria(mod, busca); }).length;
    }

    function aplicarContagemCategorias() {
        var contagem = contarCategorias();
        document.querySelectorAll("a[href*='categoria=']").forEach(function(a) {
            try {
                var url = new URL(a.href, window.location.href);
                var cat = url.searchParams.get("categoria");
                if (!cat) return;
                var qtd = qtdDaCategoria(contagem, cat);
                var base = a.getAttribute("data-cat-nome") || a.textContent.replace(/\\s*\\(\\d+\\)\\s*$/, "").replace(/\\d+\\s*mods?/i, "").trim() || cat;
                a.setAttribute("data-cat-nome", base);
                if (a.closest(".categorias-grid")) {
                    var zeroClass = qtd === 0 ? " zero" : "";
                    a.innerHTML = '<span class="cat-nome">' + jmgEscapeHtml(base) + '</span><span class="cat-badge' + zeroClass + '">' + qtd + ' mod' + (qtd === 1 ? '' : 's') + '</span>';
                } else {
                    var zeroClass2 = qtd === 0 ? " zero" : "";
                    a.innerHTML = '<span class="cat-nome-side">' + jmgEscapeHtml(base) + '</span><span class="side-count' + zeroClass2 + '">' + qtd + '</span>';
                }
            } catch (e) {}
        });

        // A contagem inclui as categorias fixas da navegação e as novas categorias
        // que já foram atribuídas a mods do catálogo ou da comunidade.
        var unicas = Object.create(null);
        function incluirCategoria(nome) {
            nome = String(nome || "").trim();
            var chave = normalizarBusca(nome);
            if (chave && chave !== "sem categoria") unicas[chave] = true;
        }
        document.querySelectorAll("a[href*='categoria=']").forEach(function(a) {
            try { incluirCategoria(new URL(a.href, window.location.href).searchParams.get("categoria")); } catch (e) {}
        });
        Object.keys(contagem).forEach(incluirCategoria);
        if (unicas.armaduras && (unicas["armaduras femininas"] || unicas["armaduras masculinas"])) delete unicas.armaduras;
        var statCategories = document.getElementById("stat-categories");
        if (statCategories) statCategories.textContent = String(Object.keys(unicas).length);
    }

    var carregamentoObserver = null;
    var carregamentoBusy = false;
    function carregarProximaPagina() {
        if (carregamentoBusy || paginaAtual * POR_PAGINA >= listaAtual.length) return;
        carregamentoBusy = true;
        if (carregamentoObserver) carregamentoObserver.disconnect();
        paginaAtual++;
        renderPagina(false);
        carregamentoBusy = false;
    }

    function garantirBotaoMais() {
        if (!containerLista || !containerLista.parentNode) return;
        var wrap = document.createElement("div");
        wrap.id = "wrap-carregar-mais";
        wrap.style.cssText = "grid-column:1/-1;text-align:center;padding:18px 10px 22px;";
        var info = document.createElement("p");
        info.id = "info-paginacao";
        info.setAttribute("aria-live", "polite");
        info.style.cssText = "margin:0;color:#8b95a5;font-size:12px;";
        var sentinel = document.createElement("div");
        sentinel.id = "mods-scroll-sentinel";
        sentinel.setAttribute("aria-hidden", "true");
        sentinel.style.cssText = "height:2px;width:100%;";
        wrap.appendChild(info);
        wrap.appendChild(sentinel);
        containerLista.appendChild(wrap);

        if ("IntersectionObserver" in window) {
            if (!carregamentoObserver) {
                carregamentoObserver = new IntersectionObserver(function(entries) {
                    if (entries.some(function(entry) { return entry.isIntersecting; })) carregarProximaPagina();
                }, {root:null,rootMargin:"500px 0px",threshold:0});
            }
            carregamentoObserver.observe(sentinel);
        } else {
            // O listener consulta o sentinel atual, mesmo depois de uma nova página ser anexada.
            if (!window.__jmgModsScrollFallback) {
                window.__jmgModsScrollFallback = function() {
                    var activeSentinel = document.getElementById("mods-scroll-sentinel");
                    if (activeSentinel && activeSentinel.getBoundingClientRect().top < window.innerHeight + 500) {
                        carregarProximaPagina();
                    }
                };
                window.addEventListener("scroll", window.__jmgModsScrollFallback, {passive:true});
                window.addEventListener("resize", window.__jmgModsScrollFallback);
            }
        }
    }

    function atualizarInfoPaginacao() {
        var info = document.getElementById("info-paginacao");
        var wrap = document.getElementById("wrap-carregar-mais");
        if (!info || !wrap) return;
        var total = listaAtual.length;
        var mostrando = Math.min(paginaAtual * POR_PAGINA, total);
        wrap.style.display = "block";
        info.textContent = mostrando >= total
            ? "Todos os " + total + " mods foram carregados."
            : "Mostrando " + mostrando + " de " + total + " mods · continue rolando";
        if (mostrando >= total && carregamentoObserver) carregamentoObserver.disconnect();
    }

    function criarCard(mod) {
        var card = document.createElement("article");
        card.className = "card-mod" + (mod.__community ? " card-comunidade" : "");
        var img = document.createElement("img");
        img.src = mod.imagem || ""; img.alt = mod.nome || "Mod";
        img.loading = "lazy"; img.decoding = "async";
        img.onerror = function() { window.jmgPlaceholderImagem(this); };
        card.appendChild(img);
        var cat = document.createElement("span");
        cat.className = "categoria"; cat.textContent = labelCategoria(mod) || "Comunidade";
        card.appendChild(cat);
        if (window.JMGPlatform) card.appendChild(window.JMGPlatform.badgeNode(mod));
        var updatedAt = mod.downloadUpdatedAt ? Date.parse(mod.downloadUpdatedAt) : 0;
        if (updatedAt && Date.now() - updatedAt < 7 * 24 * 60 * 60 * 1000 && Date.now() >= updatedAt) { var updateBadge=document.createElement("span"); updateBadge.className="badge-mod-atualizado"; updateBadge.textContent="ATUALIZADO"; updateBadge.title="Link de download atualizado nos últimos 7 dias"; card.appendChild(updateBadge); }
        var title = document.createElement("h3"); title.textContent = mod.nome || "Mod sem nome"; card.appendChild(title);
        var desc = document.createElement("p"); desc.textContent = jmgLimparDescricao(mod.descricao); card.appendChild(desc);
        // Exibe a contagem para mods do catálogo e da comunidade usando o mesmo endpoint.
        var count = document.createElement("span");
        count.className = "download-count"; count.setAttribute("data-download-count", "");
        count.setAttribute("data-mod-id", mod.id);
        count.textContent = "↓ " + formatarContagemDownloads(downloadCounts[String(mod.id)] || 0) + " downloads";
        card.appendChild(count);
        var link = document.createElement("a"); link.className = "download";
        link.href = mod.__community ? "../mod-comunidade.html?id=" + encodeURIComponent(mod.id) : "mod.html?id=" + encodeURIComponent(mod.id);
        link.textContent = "Ver Mod"; card.appendChild(link);
        var fav = document.createElement("button"); fav.className = "btn-fav";
        fav.type = "button"; fav.setAttribute("data-fav", mod.id); fav.textContent = "☆ Favoritar";
        fav.addEventListener("click", function() { window.toggleFavorito(mod.id); });
        card.appendChild(fav);
        return card;
    }

    function renderPagina(reset) {
        if (!containerLista) return;
        if (reset) {
            containerLista.innerHTML = "";
            paginaAtual = 1;
        }
        var wrap = document.getElementById("wrap-carregar-mais");
        if (wrap) wrap.remove();
        if (carregamentoObserver) carregamentoObserver.disconnect();
        if (listaAtual.length === 0) {
            containerLista.innerHTML = "";
            var vazio = document.createElement("div");
            vazio.style.cssText = "grid-column:1/-1;text-align:center;color:#8b95a5;padding:40px;";
            var vazioTexto = document.createElement("p");
            vazioTexto.textContent = "Nenhum mod encontrado para essa busca/filtro.";
            var vazioBotao = document.createElement("button");
            vazioBotao.type = "button";
            vazioBotao.className = "download";
            vazioBotao.textContent = "Limpar busca e filtros";
            vazioBotao.addEventListener("click", function() {
                var limpar = document.getElementById("ba-limpar");
                if (limpar) { limpar.click(); return; }
                document.querySelectorAll(".search input, #pesquisa, #ba-texto").forEach(function(i) { i.value = ""; });
                renderMods(listaBase.length ? listaBase : catalogoMods, containerLista);
            });
            vazio.appendChild(vazioTexto); vazio.appendChild(vazioBotao);
            containerLista.appendChild(vazio);
            return;
        }
        var inicio = (paginaAtual - 1) * POR_PAGINA;
        var fim = paginaAtual * POR_PAGINA;
        listaAtual.slice(inicio, fim).forEach(function(mod) {
            containerLista.appendChild(criarCard(mod));
        });
        garantirBotaoMais();
        atualizarInfoPaginacao();
        atualizarBotoesFavorito();
        atualizarContagensDownloads();
    }

    function renderMods(listaMods, container) {
        containerLista = container;
        listaAtual = listaMods.slice();
        renderPagina(true);
    }

    // Busca por intenção: expressões comuns em PT/EN/ES convergem para conceitos
    // encontrados nas descrições do catálogo, sem depender do nome exato do mod.
    var INTENCOES_BUSCA = [
        {p:["voar","voando","fly","flying","volar","volando","flight","vôo","vuelo"],k:["voar","voo","asas","flying","flight","levitar"]},
        {p:["casar","casamento","marriage","marry","romance","casarse","boda","esposa","wife","husband"],k:["casamento","casar","marriage","marry","romance","esposa","marido","wife","husband"]},
        {p:["seguidor","seguidores","companheiro","companheira","follower","followers","companion","companions","seguidor","seguidores","acompanante","acompanantes"],k:["seguidor","followers","companion","companheira","companheiro","npc","aliado"]},
        {p:["curar","cura","healer","healing","heal","sanador","sanar","curandero"],k:["curar","cura","healer","healing","restoration","restauração","restauracao"]},
        {p:["construir","construcao","build","building","construir","construccion","casa","house","home"],k:["casa","house","construir","build","construção","construcao","player home"]},
        {p:["melhorar graficos","graficos","graphics","visuals","textures","texturas","mejorar graficos","grafico","gráficos"],k:["gráfico","graficos","graphics","visual","textura","texture","enb","lighting","iluminação","iluminacao"]},
        {p:["armas","weapon","weapons","weaponry","armas nuevas","nuevas armas"],k:["arma","weapon","sword","espada","bow","arco","dagger","machado","axe"]},
        {p:["armadura","armaduras","armor","armour","armors","armaduras nuevas"],k:["armadura","armor","armour","outfit","roupa","clothing","vestimenta"]},
        {p:["magia","magias","spell","spells","magic","hechizo","hechizos"],k:["magia","spell","feitiço","feitico","magic","conjuration","destruction","restoration"]},
        {p:["montaria","montarias","cavalo","cavalos","horse","horses","mount","mounts","caballo","caballos"],k:["cavalo","horse","montaria","mount","saddle"]},
        {p:["mudar clima","clima","weather","rain","lluvia","chuva","snow","neve"],k:["clima","weather","chuva","rain","snow","neve","storm","tempestade"]},
        {p:["furtividade","stealth","sneak","sigilo","sigilo"],k:["furtividade","stealth","sneak","invisible","invisibilidade"]},
        {p:["dificuldade","difficulty","harder","easy","combate","combat","combate"],k:["combate","combat","damage","dano","difficulty","dificuldade","enemy","inimigo"]},
        {p:["som","sons","sound","sounds","audio","musica","music","sonido"],k:["som","sound","audio","music","musica","música","voice","voz"]},
        {p:["animacao","animations","animation","animaciones","movimento","movement"],k:["animacao","animation","movimento","movement","idle","walk","walking"]},
        {p:["seguidores que curam","follower who heals","healing follower","seguidor curandeiro","sanador acompañante"],k:["follower","seguidor","healer","curador","restoration","cura","healing"]},
        {p:["teleport","teletransporte","fast travel","viajar rapido","viaje rapido"],k:["teleport","teletransporte","fast travel","travel","viagem"]},
        {p:["companions fight","seguidores lutam","companeros luchan"],k:["follower","companion","combat","fight","fighting","luta","combate"]},
        {p:["crafting","fabricar","craft","crear objetos","criar itens"],k:["crafting","craft","smithing","forja","fabricar","alquimia"]},
        {p:["new quests","novas missoes","nuevas misiones","quest","quests"],k:["quest","mission","missoes","misiones","aventura","story"]},
        {p:["interface better","melhor interface","mejor interfaz","ui","hud"],k:["interface","menu","hud","ui","display"]},
        {p:["more enemies","mais inimigos","mas enemigos","creatures"],k:["enemy","enemies","inimigo","criatura","monster","monstro"]},
        {p:["francais","frances","german","alemao","deutsch","italiano","italian"],k:["language","idioma","translation","traducao","traduccion","patch"]},
        {p:["lightning","raios","electric","eletrico","electricidad"],k:["lightning","electric","shock","raio","eletrico","destruction"]},
        {p:["companions outfit","roupa de seguidores","ropa de seguidores"],k:["follower","companion","outfit","clothing","armadura","roupa"]}
    ];
    function traduzirIntencaoBusca(query){
        var q=normalizarBusca(query),extra=[];
        if(!q)return "";
        INTENCOES_BUSCA.forEach(function(group){
            if(group.p.some(function(phrase){var normalized=normalizarBusca(phrase);return q===normalized||(" "+q+" ").indexOf(" "+normalized+" ")!==-1;})){
                extra=extra.concat(group.k);
            }
        });
        return normalizarBusca(q+" "+extra.join(" "));
    }
    function buscarPorDescricaoIntencao(query){
        var translated=traduzirIntencaoBusca(query),stop=/^(the|and|for|with|that|want|need|make|does|what|que|para|por|una|uno|los|las|del|das|dos|con|como|quiero|busco|mais|meu|uma|uns|des|une|avec|pour|und|der|die|das|ein|mit)$/;
        var tokens=translated.split(/\s+/).filter(function(t,i,a){return t.length>2&&!stop.test(t)&&a.indexOf(t)===i;});
        if(!tokens.length)return [];
        var source=(catalogoMods.length?catalogoMods:listaBase).slice();
        function field(mod,key){return normalizarBusca(Array.isArray(mod[key])?mod[key].join(" "):(mod[key]||""));}
        return source.map(function(mod){
            var fields=[{text:field(mod,"nome"),weight:2.6},{text:field(mod,"descricao"),weight:1.5},{text:field(mod,"detalhesEspecificos")||field(mod,"detalhes"),weight:1.4},{text:field(mod,"categoria")+" "+field(mod,"categorias"),weight:.65}],hits=0,weighted=0;
            tokens.forEach(function(token){var best=0;fields.forEach(function(f){if(f.text.split(/\s+/).some(function(word){return palavrasEquivalentes(word,token)||word.indexOf(token)===0||(token.length>=5&&word.length>=5&&word.indexOf(token.slice(0,5))===0);}))best=Math.max(best,f.weight);});if(best){hits++;weighted+=best;}});
            var coverage=hits/(tokens.length||1);return {mod:mod,hits:hits,coverage:coverage,score:coverage*(weighted/(hits||1))};
        }).filter(function(row){return row.hits>0&&row.coverage>=.30;}).sort(function(a,b){return b.score-a.score||b.coverage-a.coverage||b.hits-a.hits;}).map(function(row){return row.mod;});
    }

    function dataDoMod(mod) {
        var bruto = mod && (mod.createdAt || mod.created_at || mod.data);
        if (!bruto) return 0;
        var texto = String(bruto).trim();
        var br = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
        if (br) return new Date(Number(br[3]), Number(br[2]) - 1, Number(br[1])).getTime();
        var t = Date.parse(texto);
        return isNaN(t) ? 0 : t;
    }

    function montarBuscaAvancada() {
        if (!containerLista) return;
        if (document.getElementById("busca-avancada")) return;
        var host = containerLista.parentNode;
        if (!host) return;

        var box = document.createElement("section");
        box.id = "busca-avancada";
        box.className = "busca-catalogo";
        box.innerHTML =
            '<div class="busca-principal"><label for="ba-texto">Pesquisar mods</label>' +
            '<input id="ba-texto" type="search" placeholder="Nome, descrição ou autor..." autocomplete="off">' +
            '<button type="button" id="ba-filtrar">Pesquisar</button></div>' +
            '<details class="busca-intencao"><summary>🔎 Busca por descrição <span>Pesquise o que você quer que o mod faça · PT / EN / ES</span></summary>' +'\n' +
            '<div class="busca-principal"><label for="ba-intencao">O que você quer que o mod faça?</label>' +
            '<input id="ba-intencao" type="search" placeholder="Ex.: quero voar, novos seguidores, improve graphics..." autocomplete="off">' +
            '<button type="button" id="ba-intencao-filtrar">Buscar por função</button></div>' +
            '<p class="busca-info">Busca discreta e separada. Entende intenções comuns em português, inglês e espanhol, usando a descrição dos mods.</p></details>' +
            '<details class="filtros-avancados"><summary>Filtros avançados <span>Categoria, gênero e mais</span></summary>' +
            '<div class="filtros-grid">' +
            '<label>Categoria<select id="ba-cat"><option value="">Todas as categorias</option></select></label>' +
            '<label>Ordenar por<select id="ba-ordem"><option value="recentes">Mais recentes</option><option value="antigos">Mais antigos</option><option value="az">Nome: A–Z</option><option value="za">Nome: Z–A</option><option value="downloads">Mais baixados</option><option value="data">Data (mais novos)</option></select></label>' +
            '<label>Gênero<select id="ba-genero"><option value="">Qualquer</option><option value="Feminino">Feminino</option><option value="Masculino">Masculino</option><option value="Ambos">Ambos (F/M)</option></select></label>' +
            '<label>Casamento<select id="ba-casamento"><option value="">Qualquer</option><option value="sim">Sim</option><option value="nao">Não</option></select></label>' +
            '</div><div class="filtros-acoes"><button type="button" id="ba-limpar" class="btn-limpar">Limpar filtros</button></div></details>' +
            '<p id="ba-info" class="busca-info" aria-live="polite"></p>';

        host.insertBefore(box, containerLista);

        var sel = document.getElementById("ba-cat");
        var cats = {};
        if (catalogoMods.length) {
            catalogoMods.forEach(function(m) {
                var categoriaBase = Object.prototype.hasOwnProperty.call(m, "__categoriaOriginal") ? m.__categoriaOriginal : m.categoria;
                var categoriasBase = Array.isArray(m.__categoriasOriginais) ? m.__categoriasOriginais : (Array.isArray(m.categorias) ? m.categorias : []);
                [categoriaBase].concat(categoriasBase).forEach(function(nome) {
                    var label = String(nome || "").trim(), key = chaveCanonicaCategoria(label);
                    if (!label || !key) return;
                    var atual = cats[key];
                    if (!atual || (label.length > atual.length && label.indexOf(" de ") !== -1 && atual.indexOf(" de ") === -1)) cats[key] = label;
                });
            });
        }
        Object.keys(cats).sort(function(a,b) { return cats[a].localeCompare(cats[b], "pt-BR"); }).forEach(function(key) {
            var c = cats[key];
            if (normalizarBusca(c) === "armaduras") return;
            var opt = document.createElement("option");
            opt.value = c;
            opt.textContent = (typeof CATEGORY_EN !== "undefined" && CATEGORY_EN[c]) ? CATEGORY_EN[c] : window.jmgNomeCategoria(c);
            sel.appendChild(opt);
        });

        var params = new URLSearchParams(window.location.search);
        var catUrl = params.get("categoria");
        ["ordem", "genero", "casamento"].forEach(function(chave) {
            var valor = params.get(chave);
            var campo = document.getElementById("ba-" + chave);
            if (valor && campo && Array.from(campo.options).some(function(o) { return o.value === valor; })) campo.value = valor;
        });
        if (catUrl) {
            for (var i = 0; i < sel.options.length; i++) {
                if (categoriasEquivalentes(sel.options[i].value, catUrl)) {
                    sel.value = sel.options[i].value;
                    break;
                }
            }
        }

        function aplicarFiltroAvancado() {
            var texto = (document.getElementById("ba-texto").value || "").toLowerCase().trim();
            var cat = document.getElementById("ba-cat").value;
            var genero = document.getElementById("ba-genero").value;
            var casamento = document.getElementById("ba-casamento").value;
            var ordem = document.getElementById("ba-ordem").value;
            // A página pode ter sido aberta por um link de categoria. Ao alterar
            // o filtro, recomeça do catálogo completo para não combinar dois filtros
            // incompatíveis (categoria da URL + categoria escolhida no seletor).
            var result = catalogoMods.slice();

            if (cat) result = result.filter(function(m) { return matchCategoria(m, cat); });
            if (texto) {
                result = result.filter(function(m) {
                    return modCombinaBusca(m, texto);
                });
            }
            if (genero) {
                result = result.filter(function(m) {
                    var g = String(m.genero || "").toLowerCase();
                    if (genero === "Ambos") return g === "ambos" || (m.categorias && m.categorias.length > 1);
                    return g === genero.toLowerCase();
                });
            }
            if (casamento) {
                result = result.filter(function(m) {
                    var c = String(m.casamento || "").toLowerCase();
                    if (casamento === "sim") return c.indexOf("sim") !== -1;
                    if (casamento === "nao") return c.indexOf("nao") !== -1 || c.indexOf("não") !== -1;
                    return true;
                });
            }
            if (ordem === "recentes") result.sort(function(a, b) { return (b.id || 0) - (a.id || 0); });
            if (ordem === "antigos") result.sort(function(a, b) { return (a.id || 0) - (b.id || 0); });
            if (ordem === "az") result.sort(function(a, b) { return String(a.nome || "").localeCompare(String(b.nome || "")); });
            if (ordem === "za") result.sort(function(a, b) { return String(b.nome || "").localeCompare(String(a.nome || "")); });
            if (ordem === "downloads") result.sort(function(a, b) { return (Number(downloadCounts[String(b.id)] || 0) - Number(downloadCounts[String(a.id)] || 0)) || (Number(b.id) - Number(a.id)); });
            if (ordem === "data") result.sort(function(a, b) { return (dataDoMod(b) - dataDoMod(a)) || (Number(b.id) - Number(a.id)); });

            document.getElementById("ba-info").textContent = result.length + " mod(s) encontrado(s)";
            renderMods(result, containerLista);
            sincronizarUrlCatalogo();
        }

        function sincronizarUrlCatalogo(extra) {
            try {
                var url = new URL(window.location.href);
                var valores = {
                    busca: document.getElementById("ba-texto").value.trim(),
                    categoria: document.getElementById("ba-cat").value,
                    ordem: document.getElementById("ba-ordem").value === "recentes" ? "" : document.getElementById("ba-ordem").value,
                    genero: document.getElementById("ba-genero").value,
                    casamento: document.getElementById("ba-casamento").value
                };
                Object.keys(valores).forEach(function(chave) {
                    if (valores[chave]) url.searchParams.set(chave, valores[chave]);
                    else url.searchParams.delete(chave);
                });
                if (extra) Object.keys(extra).forEach(function(chave) {
                    if (extra[chave]) url.searchParams.set(chave, extra[chave]);
                    else url.searchParams.delete(chave);
                });
                window.history.replaceState(null, "", url);
            } catch (e) {}
        }

        document.getElementById("ba-intencao-filtrar").onclick=function(){
            var query=document.getElementById("ba-intencao").value.trim();
            if(!query){document.getElementById("ba-info").textContent="Digite o que você quer que o mod faça.";return;}
            var result=buscarPorDescricaoIntencao(query);
            document.getElementById("ba-info").textContent=result.length+" mod(s) relacionado(s) à descrição. Os resultados mais próximos aparecem primeiro.";
            renderMods(result,containerLista);
            sincronizarUrlCatalogo({descricao: query});
        };
        document.getElementById("ba-intencao").addEventListener("keydown",function(e){if(e.key==="Enter")document.getElementById("ba-intencao-filtrar").click();});
        document.getElementById("ba-filtrar").onclick = aplicarFiltroAvancado;
        document.getElementById("ba-limpar").onclick = function() {
            document.getElementById("ba-texto").value = "";
            document.getElementById("ba-cat").value = "";
            document.getElementById("ba-genero").value = "";
            document.getElementById("ba-casamento").value = "";
            document.getElementById("ba-ordem").value = "recentes";
            document.getElementById("ba-info").textContent = "";
            document.getElementById("ba-intencao").value = "";
            renderMods(catalogoMods.slice().sort(function(a, b) { return (b.id || 0) - (a.id || 0); }), containerLista);
            sincronizarUrlCatalogo({descricao: ""});
        };
        document.getElementById("ba-texto").addEventListener("keydown", function(e) {
            if (e.key === "Enter") aplicarFiltroAvancado();
        });
        // Filtros aplicam na hora, sem precisar clicar em Pesquisar.
        ["ba-cat", "ba-ordem", "ba-genero", "ba-casamento"].forEach(function(id) {
            document.getElementById(id).addEventListener("change", aplicarFiltroAvancado);
        });
        var baTextoTimer = null;
        document.getElementById("ba-texto").addEventListener("input", function() {
            clearTimeout(baTextoTimer);
            baTextoTimer = setTimeout(aplicarFiltroAvancado, 300);
        });

        // Recupera a pesquisa enviada pela página inicial ou por um link compartilhado.
        var buscaUrl = params.get("busca") || "";
        if (buscaUrl) document.getElementById("ba-texto").value = buscaUrl;
        var descricaoUrl = params.get("descricao") || "";
        if (descricaoUrl) {
            document.getElementById("ba-intencao").value = descricaoUrl;
            document.getElementById("ba-intencao-filtrar").click();
        } else if (buscaUrl || catUrl || params.get("ordem") || params.get("genero") || params.get("casamento")) {
            aplicarFiltroAvancado();
        }
    }

    function adicionarCategoriasComunidade() {
        // Usa o catálogo completo (mods legados + comunidade), não apenas os envios
        // da comunidade. Assim, qualquer categoria nova aparece automaticamente.
        var hosts = [document.querySelector(".categorias-grid"), document.querySelector(".side-cats")].filter(Boolean);
        var known = {};
        hosts.forEach(function(host) {
            host.querySelectorAll('a[href*="categoria="]').forEach(function(a) {
                try {
                    var atual = new URL(a.href, window.location.href).searchParams.get("categoria");
                    if (atual) known[chaveCanonicaCategoria(atual)] = true;
                } catch (e) {}
            });
        });
        var categorias = {};
        var categoriasDisponiveis = {};
        catalogoMods.forEach(function(mod) {
            var categoriaBase = Object.prototype.hasOwnProperty.call(mod, "__categoriaOriginal") ? mod.__categoriaOriginal : mod.categoria;
            var categoriasBase = Array.isArray(mod.__categoriasOriginais) ? mod.__categoriasOriginais : (Array.isArray(mod.categorias) ? mod.categorias : []);
            [categoriaBase].concat(categoriasBase).forEach(function(nome) {
                var key = chaveCanonicaCategoria(String(nome || "").trim());
                if (key) categoriasDisponiveis[key] = true;
            });
            var categoriaBase = Object.prototype.hasOwnProperty.call(mod, "__categoriaOriginal") ? mod.__categoriaOriginal : mod.categoria;
            var categoriasBase = Array.isArray(mod.__categoriasOriginais) ? mod.__categoriasOriginais : (Array.isArray(mod.categorias) ? mod.categorias : []);
            [categoriaBase].concat(categoriasBase).forEach(function(nome) {
                var label = String(nome || "").trim();
                var key = chaveCanonicaCategoria(label);
                if (label && key) {
                    var atualLabel = categorias[key];
                    if (!atualLabel || (label.indexOf(" de ") !== -1 && atualLabel.indexOf(" de ") === -1) ||
                        (label.length > atualLabel.length && /s$/.test(normalizarBusca(label)) && !/s$/.test(normalizarBusca(atualLabel)))) {
                        categorias[key] = label;
                    }
                }
            });
        });
        hosts.forEach(function(host) {
            host.querySelectorAll('a[href*="categoria="]').forEach(function(a) {
                try {
                    var category = new URL(a.href, window.location.href).searchParams.get("categoria");
                    var visible = !!categoriasDisponiveis[chaveCanonicaCategoria(category)];
                    a.style.display = visible ? "" : "none";
                    if (visible) a.removeAttribute("aria-hidden"); else a.setAttribute("aria-hidden", "true");
                } catch (e) {}
            });
        });
        Object.keys(categorias).sort(function(a,b) { return categorias[a].localeCompare(categorias[b], "pt-BR"); }).forEach(function(key) {
            if (known[key]) return;
            var label = categorias[key];
            hosts.forEach(function(host) {
                var a = document.createElement("a");
                a.textContent = window.jmgNomeCategoria(label);
                a.href = (host.classList.contains("categorias-grid") ? "index.html?categoria=" : "mods/index.html?categoria=") + encodeURIComponent(label);
                host.appendChild(a);
            });
            known[key] = true;
        });
    }
    adicionarCategoriasComunidade();

    // LISTA DE MODS
    var lista = document.getElementById("todos-mods") || document.getElementById("lista-mods");
    if (lista && typeof mods !== "undefined") {
        var params = new URLSearchParams(window.location.search);
        var categoria = params.get("categoria");
        if (categoria) {
            listaBase = catalogoMods.filter(function(m) { return matchCategoria(m, categoria); });
            var titulo = document.querySelector(".hero-content h2, .banner-pequeno h2");
            if (titulo) titulo.textContent = categoria;
        } else {
            listaBase = catalogoMods.slice();
        }
        renderMods(listaBase, lista);
        montarBuscaAvancada();
    }

    // PAGINA DO MOD
    var params2 = new URLSearchParams(window.location.search);
    var id = parseInt(params2.get("id"), 10);
    if (id && document.getElementById("titulo-mod") && typeof mods !== "undefined") {
        var mod = mods.find(function(m) { return m.id === id; });
        if (mod) {
            var elNome = document.getElementById("nome");
            var elTitulo = document.getElementById("titulo-mod");
            var elDesc = document.getElementById("descricao");
            var elCat = document.getElementById("categoria-mod");
            var elAutor = document.getElementById("autor-mod");
            var elVersao = document.getElementById("versao-mod");
                      var elData = document.getElementById("data-mod");
            var elCatBanner = document.getElementById("categoria");

            // Decode HTML/Markdown-escaped legacy markers before extracting the packed detail JSON.
            var rawModDescription = String(mod.descricao || "");
            var markerProbe = rawModDescription
                .replace(/&#91;|&lbrack;/gi, "[")
                .replace(/&#93;|&rbrack;/gi, "]")
                .replace(/\\_/g, "_");
            var markerStart = markerProbe.search(/\[\s*JMG_DETAILS\s*:/i);
            if (markerStart >= 0) {
                var markerTail = markerProbe.slice(markerStart).replace(/^\[\s*JMG_DETAILS\s*:/i, "");
                markerTail = markerTail.replace(/\]\s*\]\s*$/, "]");
                try {
                    var packedDetails = JSON.parse(markerTail);
                    if (!Array.isArray(packedDetails)) {
                        if (packedDetails && typeof packedDetails === "object") {
                            packedDetails = [{
                                titulo: packedDetails.titulo || packedDetails.title || packedDetails.name || "Detalhes",
                                descricao: packedDetails.descricao || packedDetails.describe || packedDetails.description || ""
                            }];
                        } else packedDetails = [];
                    } else {
                        packedDetails = packedDetails.map(function(detail) {
                            if (!detail || typeof detail !== "object") return detail;
                            return {
                                titulo: detail.titulo || detail.title || detail.name || "Detalhes",
                                descricao: detail.descricao || detail.describe || detail.description || ""
                            };
                        });
                    }
                    mod.detalhesCategoria = packedDetails;
                    mod.descricao = markerProbe.slice(0, markerStart).trim();
                } catch (e) {
                    // Keep technical storage markers out of the public description even if malformed.
                    mod.descricao = markerProbe.slice(0, markerStart).trim();
                }
            }
            if (elNome) elNome.textContent = mod.nome;
            if (elTitulo) elTitulo.textContent = mod.nome;
            if (elTitulo && window.JMGPlatform) elTitulo.insertAdjacentElement("afterend", window.JMGPlatform.badgeNode(mod));
            var detailUpdatedAt=mod.downloadUpdatedAt?Date.parse(mod.downloadUpdatedAt):0;if(detailUpdatedAt&&Date.now()-detailUpdatedAt<7*24*60*60*1000&&Date.now()>=detailUpdatedAt&&elTitulo){var detailBadge=document.createElement("span");detailBadge.className="badge-mod-atualizado";detailBadge.textContent="ATUALIZADO";detailBadge.title="Link de download atualizado nos últimos 7 dias";elTitulo.insertAdjacentElement("afterend",detailBadge);}
            if (elDesc) { elDesc.textContent = jmgLimparDescricao(mod.descricao); window.jmgDescricaoRecolhivel(elDesc); }
            if (elTitulo && !document.getElementById("mod-acoes")) {
                var acoes = document.createElement("div");
                acoes.id = "mod-acoes"; acoes.className = "mod-acoes";
                var favBtn = document.createElement("button");
                favBtn.type = "button"; favBtn.className = "btn-fav";
                favBtn.setAttribute("data-fav", mod.id); favBtn.textContent = "☆ Favoritar";
                favBtn.addEventListener("click", function() { window.toggleFavorito(mod.id); });
                var shareBtn = document.createElement("button");
                shareBtn.type = "button"; shareBtn.textContent = "↗ Compartilhar";
                shareBtn.addEventListener("click", function() {
                    window.jmgCompartilhar(mod.nome + " | Jogos Mods Global").then(function(ok) {
                        shareBtn.textContent = ok && !navigator.share ? "✓ Link copiado" : "↗ Compartilhar";
                        setTimeout(function() { shareBtn.textContent = "↗ Compartilhar"; }, 2500);
                    });
                });
                acoes.appendChild(favBtn); acoes.appendChild(shareBtn);
                elTitulo.insertAdjacentElement("afterend", acoes);
                atualizarBotoesFavorito();
            }
            if (elCat) elCat.textContent = labelCategoria(mod);
            if (elCatBanner) elCatBanner.textContent = labelCategoria(mod);
            if (elAutor) elAutor.textContent = mod.autor || "Desconhecido";
            if (elVersao) elVersao.textContent = mod.versao || "-";
                      if (elData) elData.textContent = mod.data || "-";

            // SEO dinâmico: cada mod do catálogo recebe metadados próprios.
            (function aplicarSeoDoMod(item) {
                var description = String(jmgLimparDescricao(item.descricao) || "Mod de Skyrim Legendary Edition para PlayStation 3.").replace(/\s+/g, " ").trim().slice(0, 300);
                var pageUrl = "https://jogosmodsglobal.pages.dev/mods/mod.html?id=" + encodeURIComponent(item.id);
                document.title = String(item.nome || "Mod") + " para Skyrim PS3 | Jogos Mods Global";
                function setMeta(selector, attribute, value) {
                    var node = document.head.querySelector(selector);
                    if (!node) {
                        node = document.createElement("meta");
                        var match = selector.match(/(?:name|property)="([^"]+)"/);
                        node.setAttribute(selector.indexOf("property=") !== -1 ? "property" : "name", match[1]);
                        document.head.appendChild(node);
                    }
                    node.setAttribute(attribute, value);
                }
                setMeta('meta[name="description"]', "content", description);
                setMeta('meta[property="og:title"]', "content", document.title);
                setMeta('meta[property="og:description"]', "content", description);
                setMeta('meta[property="og:type"]', "content", "article");
                setMeta('meta[property="og:url"]', "content", pageUrl);
                var imagePath = String(item.imagem || "../imagens/banner.jpg").replace(/^\.\.\//, "");
                setMeta('meta[property="og:image"]', "content", new URL(imagePath, "https://jogosmodsglobal.pages.dev/").href);
                var canonical = document.head.querySelector('link[rel="canonical"]');
                if (!canonical) { canonical = document.createElement("link"); canonical.rel = "canonical"; document.head.appendChild(canonical); }
                canonical.href = pageUrl;
                var oldSchema = document.getElementById("mod-seo-schema");
                if (oldSchema) oldSchema.remove();
                var schema = document.createElement("script");
                schema.type = "application/ld+json";
                schema.id = "mod-seo-schema";
                schema.textContent = JSON.stringify({
                    "@context": "https://schema.org", "@type": "SoftwareApplication",
                    "name": item.nome, "description": description, "applicationCategory": "Game",
                    "operatingSystem": "PlayStation 3", "url": pageUrl,
                    "image": new URL(imagePath, "https://jogosmodsglobal.pages.dev/").href,
                    "author": {"@type":"Organization","name":"Jogos Mods Global"}
                });
                document.head.appendChild(schema);
            })(mod);

            var tabela = document.getElementById("tabela-mod");
            if (tabela) {
                var mapa = [
                    ["casamento", "Casamento"],
                    ["localizacao", "Localizacao"],
                    ["classe", "Classe"],
                    ["genero", "Genero"],
                    ["tipo", "Tipo"],
                    ["forjavel", "Forjavel"],
                    ["corpo", "Corpo"],
                    ["quantidade", "Quantidade"],
                    ["escola", "Escola"],
                    ["custo", "Custo"],
                    ["vendedor", "Vendedor"],
                    ["armazenamento", "Armazenamento"],
                    ["manequins", "Manequins"],
                    ["seguidores", "Seguidores"],
                    ["forja", "Forja"],
                    ["alquimia", "Alquimia"],
                    ["encantamento", "Encantamento"],
                    ["inicio", "Inicio"],
                    ["npc", "NPC"],
                    ["duracao", "Duracao"],
                    ["hostil", "Hostil"],
                    ["domesticavel", "Domesticavel"],
                    ["funcao", "Funcao"],
                    ["ganhoFPS", "Ganho de FPS"],
                    ["perdaVisual", "Perda visual"],
                    ["recomendado", "Recomendado"]
                ];
                mapa.forEach(function(item) {
                    var chave = item[0];
                    var label = item[1];
                    if (mod[chave] && String(mod[chave]).trim() !== "" && mod[chave] !== "N/A") {
                        var tr = document.createElement("tr");
                        var tdLabel = document.createElement("td"); tdLabel.textContent = label;
                        var tdValor = document.createElement("td"); tdValor.textContent = mod[chave];
                        tr.appendChild(tdLabel); tr.appendChild(tdValor);
                        tabela.appendChild(tr);
                    }
                });
            }

            var detailItems = Array.isArray(mod.detalhesCategoria) ? mod.detalhesCategoria : [];
            if (!detailItems.length && mod.detalheCategoria) detailItems = [{titulo:"Detalhes", descricao:String(mod.detalheCategoria)}];
            if (detailItems.length) {
                var detailSection = document.getElementById("mod-detalhes-adicionais");
                if (!detailSection) {
                    detailSection = document.createElement("section");
                    detailSection.id = "mod-detalhes-adicionais";
                    detailSection.style.cssText = "margin:18px 0;padding:14px;border:1px solid #34465a;border-radius:10px;background:#101925";
                    var heading = document.createElement("h2");
                    heading.textContent = window.JMGLanguage && window.JMGLanguage.isEnglish() ? "Details" : "Detalhes";
                    heading.style.cssText = "margin:0 0 12px;color:#8bd8ff;font-size:18px";
                    detailSection.appendChild(heading);
                    if (tabela && tabela.parentNode) tabela.parentNode.insertBefore(detailSection, tabela.nextSibling);
                }
                detailItems.forEach(function(item) {
                    if (!item || !(item.titulo || item.descricao)) return;
                    var block = document.createElement("div");
                    block.style.margin = "10px 0";
                    if (item.titulo) { var title = document.createElement("h3"); title.textContent = item.titulo; title.style.cssText = "font-size:14px;margin:0 0 5px;color:#e4c09e"; block.appendChild(title); }
                    if (item.descricao) { var paragraph = document.createElement("p"); paragraph.textContent = item.descricao; paragraph.style.cssText = "white-space:pre-wrap;margin:0;line-height:1.6"; block.appendChild(paragraph); }
                    detailSection.appendChild(block);
                });
                if (window.JMGLanguage && typeof window.JMGLanguage.refresh === "function") {
                    window.JMGLanguage.refresh();
                }
            }

            var capa = document.getElementById("capa");
            if (capa) {
                capa.onerror = function() { window.jmgPlaceholderImagem(this); };
                capa.src = mod.imagem;
                capa.alt = mod.nome;
                capa.loading = "lazy";
                capa.decoding = "async";
                capa.style.cursor = "zoom-in";
                capa.title = "Clique para ampliar";
                capa.onclick = function() { window.jmgAbrirLightbox(mod.imagem, mod.nome); };
            }

            var countLabel = document.getElementById("mod-download-count");
            if (countLabel) countLabel.setAttribute("data-mod-id", mod.id);
            atualizarContagensDownloads();

            var prerequisiteList = [];
            function addPrerequisiteLines(raw) { String(raw || "").split(/\r?\n/).forEach(function(line) { var parts = line.split("|").map(function(x) { return x.trim(); }); if (parts.length >= 2 && parts[0] && /^https?:\/\//i.test(parts[1])) { var item = {name: parts[0], link: parts[1], note: parts.slice(2).join(" | ")}; var key = item.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() + "|" + item.link; if (!prerequisiteList.some(function(x) { return x.key === key; })) { item.key = key; prerequisiteList.push(item); } } }); }
            addPrerequisiteLines(mod.requiredModsText || "");
            var modCategories = [Object.prototype.hasOwnProperty.call(mod, "__categoriaOriginal") ? mod.__categoriaOriginal : mod.categoria].concat(Array.isArray(mod.__categoriasOriginais) ? mod.__categoriasOriginais : (Array.isArray(mod.categorias) ? mod.categorias : [])).filter(Boolean);
            // Barra lateral: lista compacta e atualizada mesmo quando a API da comunidade demora.
            function renderRelatedMods(currentMod, categories) {
                var host = document.getElementById("related-mods-list");
                var aside = document.getElementById("related-mods");
                if (!host || !aside) return;
                var crumbCategory = document.getElementById("mod-breadcrumb-category");
                var crumbName = document.getElementById("mod-breadcrumb-name");
                if (crumbCategory) {
                    crumbCategory.textContent = labelCategoria(currentMod) || "Mods";
                    if (crumbCategory.tagName === "A") crumbCategory.href = "index.html?categoria=" + encodeURIComponent(categories[0] || currentMod.categoria || "");
                }
                if (crumbName) crumbName.textContent = currentMod.nome || "Mod";
                function norm(value) {
                    var key = String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
                        .trim().toLowerCase().replace(/\s+/g, " ")
                        .replace(/\b([a-z]{4,})s\b/g, "$1");
                    var aliases = {"utilities":"utilidades","utility":"utilidades","magic":"magias","armor":"armaduras","female armor":"armaduras femininas","male armor":"armaduras masculinas","weapons":"armas","weapon":"armas","graphics":"graficos","interface / menu":"interface/menu","optimization":"otimizacao","creatures":"criaturas","vampires":"vampiros","werewolves":"lobisomem","sounds":"sons","animations":"animacoes","archery":"arqueiria","mounts":"montarias","races & skills":"racas e habilidades","combat & difficulty":"combate e dificuldade","visual effects":"efeitos visuais","immersion":"imersao","funny mods":"mods engracados","buildings & houses":"construcoes e casas","quests & adventures":"missoes e aventuras","companions":"companions","administration":"administracao"};
                    return aliases[key] || key;
                }
                var wanted = categories.map(norm).filter(Boolean);
                var related = catalogoMods.filter(function(candidate) {
                    if (!candidate || candidate === currentMod) return false;
                    var candidateCategories = [Object.prototype.hasOwnProperty.call(candidate, "__categoriaOriginal") ? candidate.__categoriaOriginal : candidate.categoria].concat(Array.isArray(candidate.__categoriasOriginais) ? candidate.__categoriasOriginais : (Array.isArray(candidate.categorias) ? candidate.categorias : []));
                    return candidateCategories.some(function(value) { return wanted.indexOf(norm(value)) !== -1; });
                });
                // Prioriza a categoria principal; mantém os demais em ordem estável.
                var primary = norm(currentMod.categoria || categories[0] || "");
                related.sort(function(a, b) {
                    var aMain = norm(a.categoria) === primary ? 1 : 0;
                    var bMain = norm(b.categoria) === primary ? 1 : 0;
                    return bMain - aMain;
                });
                related = related.slice(0, 7);
                host.innerHTML = "";
                if (!related.length) {
                    host.innerHTML = '<p class="related-empty">Ainda não há outros mods cadastrados nesta categoria.</p>';
                }
                related.forEach(function(item) {
                    var card = document.createElement("article"); card.className = "related-mod-card";
                    var image = document.createElement("img");
                    var rawImage = String(item.imagem || "").trim();
                    var fallbackImage = "/imagens/banner.jpg";
                    try {
                        image.src = rawImage ? new URL(rawImage, window.location.origin + "/").href : fallbackImage;
                    } catch (e) { image.src = fallbackImage; }
                    image.alt = item.nome || "Mod";
                    image.loading = "lazy";
                    image.decoding = "async";
                    image.onerror = function() {
                        if (this.dataset.fallbackApplied !== "1") {
                            this.dataset.fallbackApplied = "1";
                            this.src = fallbackImage;
                        } else {
                            this.style.visibility = "hidden";
                        }
                    };
                    card.appendChild(image);
                    var content = document.createElement("div"); content.className = "related-mod-card-content";
                    var title = document.createElement("h3"); title.textContent = item.nome || "Mod sem nome"; content.appendChild(title);
                    var count = document.createElement("span"); count.className = "related-count";
                    count.textContent = "↓ " + Math.max(0, Number(downloadCounts[String(item.id)]) || 0).toLocaleString("pt-BR") + " downloads";
                    content.appendChild(count);
                    var link = document.createElement("a"); link.className = "download"; link.textContent = "Ver mod →";
                    link.href = item.__community ? "../mod-comunidade.html?id=" + encodeURIComponent(item.id) : "mod.html?id=" + encodeURIComponent(item.id);
                    content.appendChild(link);
                    card.appendChild(content); host.appendChild(card);
                });
                var all = document.getElementById("related-mods-all");
                if (all) all.href = "index.html?categoria=" + encodeURIComponent(categories[0] || currentMod.categoria || "");
            }
            renderRelatedMods(mod, modCategories);
            // O limite de espera inicial não pode deixar a lateral permanentemente incompleta.
            window.PS3MODS_COMMUNITY_PROMISE.then(function(freshCommunity) {
                if (!Array.isArray(freshCommunity)) return;
                comunidadeMods = freshCommunity;
                catalogoMods = (typeof mods !== "undefined" ? mods.slice() : []).concat(freshCommunity.map(function(item) {
                    var copy = Object.assign({}, item); copy.__community = true; return copy;
                }));
                renderRelatedMods(mod, modCategories);
            });
            if (!mod.ignoreCategoryRequirements) Object.keys(categoryPrerequisiteConfig).forEach(function(categoryName) { var normalized = String(categoryName).normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase(); if (modCategories.some(function(value) { return String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase() === normalized; })) addPrerequisiteLines(categoryPrerequisiteConfig[categoryName]); });
            var prerequisiteNotice = document.getElementById("mod-prerequisites");
            if (prerequisiteNotice) { prerequisiteNotice.innerHTML = ""; if (prerequisiteList.length) { prerequisiteNotice.style.cssText = "margin:18px 0;padding:16px 18px;border:1px solid #b98b45;border-left:4px solid #e5b85c;border-radius:12px;background:#211b10;color:#f5e7c7"; var heading = document.createElement("h2"); heading.textContent = "⚠️ Requisitos antes de instalar"; heading.style.cssText = "margin:0 0 8px;color:#ffe0a0;font-size:18px"; prerequisiteNotice.appendChild(heading); var intro = document.createElement("p"); intro.textContent = "Este mod depende dos seguintes arquivos. Instale-os primeiro para evitar erros ou incompatibilidades:"; prerequisiteNotice.appendChild(intro); var list = document.createElement("ul"); list.style.cssText = "padding-left:22px;margin:10px 0"; prerequisiteList.forEach(function(item) { var li = document.createElement("li"); var a = document.createElement("a"); a.href = item.link; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = item.name; a.style.color = "#9ddcff"; li.appendChild(a); if (item.note) { var note = document.createElement("div"); note.textContent = item.note; note.style.cssText = "font-size:13px;color:#d4c6a8;margin:3px 0 8px"; li.appendChild(note); } list.appendChild(li); }); prerequisiteNotice.appendChild(list); var foot = document.createElement("p"); foot.textContent = "O aviso é informativo; o download do mod continua disponível."; foot.style.cssText = "font-size:12px;color:#d4c6a8;margin:8px 0 0"; prerequisiteNotice.appendChild(foot); document.addEventListener("click", function(event) { var anchor = event.target && event.target.closest ? event.target.closest("a[data-monetag-download]") : null; if (!anchor || anchor.dataset.prerequisitesConfirmed === "1") return; var names = prerequisiteList.map(function(x) { return x.name; }).join(", "); if (!window.confirm("Atenção: instale primeiro " + names + ". Você já instalou os requisitos?\n\nOK para continuar o download; Cancelar para voltar.")) { event.preventDefault(); event.stopImmediatePropagation(); } else { anchor.dataset.prerequisitesConfirmed = "1"; } }, true); } }
            var downloadBox = document.getElementById("download-box");
            if (downloadBox) {
                downloadBox.innerHTML = "";
                var token = localStorage.getItem("ps3member") || "";
                function showLogin(message) {
                    downloadBox.innerHTML = "";
                    var p = document.createElement("p");
                    p.textContent = message || "Faça login para liberar os links de download.";
                    downloadBox.appendChild(p);
                    var login = document.createElement("a");
                    login.className = "download";
                    login.href = "../membro.html";
                    login.textContent = "Entrar / Criar perfil";
                    downloadBox.appendChild(login);
                }
                if (!token) {
                    showLogin();
                } else {
                    fetch(window.PS3MODS_API_URL + "/api/auth/me", {headers: {"Authorization": "Bearer " + token}})
                    .then(function(r) { if (!r.ok) throw new Error("Sua sessão expirou. Entre novamente."); return r.json(); })
                    .then(function() {
                        return fetch(window.PS3MODS_API_URL + "/api/legacy-downloads/" + encodeURIComponent(mod.id), {headers: {"Authorization": "Bearer " + token}});
                    })
                    .then(function(r) { return r.json().then(function(d) { if (!r.ok) throw new Error(d.error || "Não foi possível liberar os downloads."); return d; }); })
                    .then(function(data) {
                        downloadBox.innerHTML = "";
                        var availablePlatforms = window.JMGPlatform ? window.JMGPlatform.getModPlatforms(mod) : ["ps3"];
                        var preferredPlatform = window.JMGPlatform ? window.JMGPlatform.get() : "ps3";
                        var selectedDownloadPlatform = availablePlatforms.indexOf(preferredPlatform) >= 0 ? preferredPlatform : availablePlatforms[0];
                        if (availablePlatforms.length > 1) {
                            var platformLabel = document.createElement("label");
                            platformLabel.textContent = "Escolha a plataforma para baixar";
                            platformLabel.style.cssText = "display:block;margin:8px 0;color:#b8c8ce;font-size:13px;font-weight:800";
                            var platformSelect = document.createElement("select");
                            platformSelect.setAttribute("aria-label", "Plataforma do download");
                            platformSelect.style.cssText = "display:block;width:100%;max-width:320px;margin:6px 0 12px;padding:10px;border:1px solid #40545d;border-radius:8px;background:#0b141d;color:#edf6f7";
                            availablePlatforms.forEach(function(key) {
                                var option = document.createElement("option");
                                option.value = key;
                                option.textContent = window.JMGPlatform.labels[key] || key;
                                platformSelect.appendChild(option);
                            });
                            platformSelect.value = selectedDownloadPlatform;
                            platformSelect.addEventListener("change", function() { selectedDownloadPlatform = this.value; renderPlatformDownloads(); });
                            downloadBox.append(platformLabel, platformSelect);
                        }
                        function renderPlatformDownloads() {
                            downloadBox.querySelectorAll("a[data-monetag-download], .platform-download-empty").forEach(function(node) { node.remove(); });
                            var filteredDownloads = (data.downloads || []).filter(function(item) {
                                var platform = String(item.platform || item.plataforma || "ps3").toLowerCase();
                                platform = platform.indexOf("xbox") === 0 ? "xbox" : "ps3";
                                return platform === selectedDownloadPlatform;
                            });
                            filteredDownloads.forEach(function(item) {
                                var a = document.createElement("a");
                                a.className = "download";
                                a.setAttribute("data-monetag-download", "1");
                                a.setAttribute("data-mod-id", mod.id);
                                a.href = item.link;
                                a.target = "_blank";
                                a.rel = "noopener noreferrer";
                                a.textContent = item.nome || "Download";
                                a.style.display = "inline-block";
                                a.style.margin = "6px 8px 6px 0";
                                a.addEventListener("click", function() { registrarCliqueDownload(mod.id); });
                                downloadBox.appendChild(a);
                            });
                            if (!filteredDownloads.length) {
                                var empty = document.createElement("p");
                                empty.className = "platform-download-empty";
                                empty.textContent = "Nenhum download cadastrado para esta plataforma.";
                                downloadBox.appendChild(empty);
                            }
                        }
                        renderPlatformDownloads();
                    })
                    .catch(function(err) { showLogin(err.message); });
                }
            }

            // Patches de tradução: arquivos pequenos e separados do mod original.
            if (Array.isArray(mod.translationPatches) && mod.translationPatches.length) {
                var patchStyle = document.createElement("style");
                patchStyle.textContent = ".translation-patches{margin:24px 0;padding:18px;border:1px solid #344956;border-radius:13px;background:#101922}.translation-patches h2{margin:0 0 5px;color:#b8edf0}.translation-patches .patch-subtitle{color:#9eabba;font-size:12px;margin:0 0 14px}.translation-patch-card{padding:13px;margin:9px 0;border:1px solid #344956;border-radius:10px;background:#0b141d}.translation-patch-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.translation-patch-head strong{color:#eaf3f5}.translation-patch-meta{color:#9eabba;font-size:12px;line-height:1.7;margin:8px 0}.translation-patch-install{white-space:pre-wrap;color:#c4ceda;font-size:12px;line-height:1.6;margin:8px 0}.translation-patch-card a{display:inline-block;margin-top:4px}";
                document.head.appendChild(patchStyle);
                var patchSection = document.createElement("section");
                patchSection.className = "translation-patches";
                var patchTitle = document.createElement("h2");
                patchTitle.textContent = "🌐 Traduções e patches";
                patchSection.appendChild(patchTitle);
                var patchIntro = document.createElement("p");
                patchIntro.className = "patch-subtitle";
                patchIntro.textContent = "Baixe o mod original acima e aplique somente o patch do idioma desejado.";
                patchSection.appendChild(patchIntro);
                var patchLanguageLabels = {"pt-BR":"🇧🇷 Português (Brasil)","en":"🇺🇸 English","es":"🇪🇸 Español","fr":"🇫🇷 Français","de":"🇩🇪 Deutsch","it":"🇮🇹 Italiano","ja":"🇯🇵 日本語","ru":"🇷🇺 Русский","zh":"🇨🇳 中文","pl":"🇵🇱 Polski","other":"🌐 Outro idioma"};
                mod.translationPatches.forEach(function(patch) {
                    if (!patch || !/^https?:\/\//i.test(String(patch.link || ""))) return;
                    var card = document.createElement("article");
                    card.className = "translation-patch-card";
                    var head = document.createElement("div");
                    head.className = "translation-patch-head";
                    var language = document.createElement("strong");
                    language.textContent = patchLanguageLabels[patch.language] || ("🌐 " + String(patch.language || "Tradução"));
                    head.appendChild(language);
                    if (patch.version) { var version = document.createElement("span"); version.className = "badge-mod-atualizado"; version.textContent = "Patch " + patch.version; head.appendChild(version); }
                    card.appendChild(head);
                    var meta = [];
                    if (patch.compatibleVersion) meta.push("Compatível com mod " + patch.compatibleVersion);
                    if (patch.size) meta.push("Tamanho: " + patch.size);
                    if (patch.author) meta.push("Tradutor: " + patch.author);
                    if (patch.updatedAt) { var date = new Date(patch.updatedAt); if (!isNaN(date.getTime())) meta.push("Atualizado: " + date.toLocaleDateString("pt-BR")); }
                    if (meta.length) { var metaNode = document.createElement("p"); metaNode.className = "translation-patch-meta"; metaNode.textContent = meta.join(" · "); card.appendChild(metaNode); }
                    if (patch.instructions) { var instructions = document.createElement("p"); instructions.className = "translation-patch-install"; instructions.textContent = "Instalação: " + patch.instructions; card.appendChild(instructions); }
                    var link = document.createElement("a"); link.className = "download"; link.textContent = "Baixar patch " + (patchLanguageLabels[patch.language] || patch.language || "de tradução"); link.href = patch.link; link.target = "_blank"; link.rel = "noopener noreferrer"; link.setAttribute("data-monetag-download","1"); link.setAttribute("data-mod-id",mod.id); card.appendChild(link);
                    patchSection.appendChild(card);
                });
                if (patchSection.children.length > 2) { var details = document.querySelector(".info-mod"); if (details) details.appendChild(patchSection); }
            }

            var galeria = document.getElementById("galeria");
            if (galeria && mod.galeria) {
                galeria.innerHTML = "";
                mod.galeria.forEach(function(src) {
                    var img = document.createElement("img");
                    img.src = src;
                    img.alt = mod.nome;
                    img.loading = "lazy";
                    img.decoding = "async";
                    img.style.cursor = "zoom-in";
                    img.title = "Clique para ampliar";
                    img.onerror = function() { window.jmgPlaceholderImagem(this); };
                    img.onclick = function() { window.jmgAbrirLightbox(src, mod.nome); };
                    galeria.appendChild(img);
                });
            }

            var videoSection = document.getElementById("video-mod");
            var videoFrameHost = document.getElementById("video-mod-frame");
            if (videoSection && videoFrameHost && mod.videoYoutube) {
                var videoId = String(mod.videoYoutube).trim();
                if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
                    try {
                        var videoUrl = new URL(videoId);
                        if (/(^|\.)youtu\.be$/i.test(videoUrl.hostname)) videoId = videoUrl.pathname.split("/").filter(Boolean)[0] || "";
                        else if (/(^|\.)youtube\.com$/i.test(videoUrl.hostname)) videoId = videoUrl.searchParams.get("v") || ((videoUrl.pathname.match(/^\/(?:embed|shorts)\/([^/?]+)/) || [])[1] || "");
                        else videoId = "";
                    } catch (e) { videoId = ""; }
                }
                if (/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
                    var iframe = document.createElement("iframe");
                    iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(videoId);
                    iframe.title = "Vídeo do mod " + (mod.nome || "");
                    iframe.loading = "lazy";
                    iframe.referrerPolicy = "strict-origin-when-cross-origin";
                    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
                    iframe.allowFullscreen = true;
                    iframe.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0";
                    videoFrameHost.appendChild(iframe);
                    videoSection.style.display = "block";
                }
            }

            var favBtn = document.getElementById("btn-favorito");
            if (favBtn) {
                favBtn.setAttribute("data-fav", mod.id);
                favBtn.onclick = function() { toggleFavorito(mod.id); };
            }
        }
        atualizarBotoesFavorito();
    }

    function seloNovoHtml(mod) {
        var raw = mod.reviewedAt || mod.created_at || mod.createdAt || mod.submittedAt || mod.published_at || "";
        var t = Date.parse(raw);
        if (isNaN(t) && Number(mod.id) > 100000000000) t = Number(mod.id);
        return (t && Date.now() - t < 14*24*60*60*1000 && t <= Date.now()) ? '<span class="selo-novo">Novo</span>' : '';
    }
    // HOME
    var statMods = document.getElementById("stat-mods");
    if (statMods) statMods.textContent = catalogoMods.length;
    atualizarContagensDownloads();
    // Faz uma segunda leitura independente após a renderização inicial e ao restaurar a página.
    sincronizarTotalDownloadsPersistido();
    window.setTimeout(sincronizarTotalDownloadsPersistido, 2000);
    window.addEventListener("pageshow", sincronizarTotalDownloadsPersistido);

    var destaques = document.getElementById("destaques");
    if (destaques && typeof mods !== "undefined") {
        destaques.innerHTML = "";
        mods.slice().filter(function(item) { return !window.JMGPlatform || window.JMGPlatform.matches(item); }).sort(function(a, b) { return (Number(downloadCounts[String(b.id)] || 0) - Number(downloadCounts[String(a.id)] || 0)) || (Number(b.id) - Number(a.id)); }).slice(0, 9).forEach(function(mod) {
            var img = String(mod.imagem || "").replace("../", "");
            destaques.innerHTML +=
                '<div class="card-home">' +
                '<img src="' + jmgEscapeHtml(img) + '" alt="' + jmgEscapeHtml(mod.nome) + '" loading="lazy" decoding="async" onerror="window.jmgPlaceholderImagem(this)">' +
                '<span class="categoria">' + jmgEscapeHtml(labelCategoria(mod)) + '</span>' +
                platformBadgeHtml(mod) + seloNovoHtml(mod) +
                '<h3>' + jmgEscapeHtml(mod.nome) + '</h3>' +
                '<p>' + jmgEscapeHtml(jmgLimparDescricao(mod.descricao).substring(0, 70)) + '...</p>' +
                '<span class="download-count" data-download-count data-mod-id="' + jmgEscapeHtml(mod.id) + '">↓ ' + formatarContagemDownloads(downloadCounts[String(mod.id)] || 0) + ' downloads</span>' +
                '<a class="download" href="mods/mod.html?id=' + encodeURIComponent(mod.id) + '">VER MOD</a>' +
                '<button class="btn-fav" data-fav="' + jmgEscapeHtml(mod.id) + '" onclick="toggleFavorito(' + Number(mod.id) + ')">☆ Favoritar</button>' +
                '</div>';
        });
        atualizarBotoesFavorito();
    }

    var ultimos = document.getElementById("ultimos");
    if (ultimos) {
        ultimos.innerHTML = "";
        function dataRecente(mod) {
            var raw = mod.reviewedAt || mod.created_at || mod.createdAt || mod.submittedAt || mod.published_at || "";
            var parsed = Date.parse(raw);
            if (!isNaN(parsed)) return parsed;
            var numericId = Number(mod.id) || 0;
            if (numericId > 100000000000) return numericId;
            var date = String(mod.data || "").match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
            return date ? new Date(Number(date[3]),Number(date[2])-1,Number(date[1])).getTime() : 0;
        }
        catalogoMods.slice().sort(function(a,b) { return dataRecente(b)-dataRecente(a) || Number(b.id)-Number(a.id); }).slice(0,6).forEach(function(mod) {
            var community = !!mod.__community;
            var img = String(mod.imagem || "").replace("../", "");
            var href = community ? "mod-comunidade.html?id=" + encodeURIComponent(mod.id) : "mods/mod.html?id=" + encodeURIComponent(mod.id);
            ultimos.innerHTML +=
                '<div class="card-home">' +
                '<img src="' + jmgEscapeHtml(img) + '" alt="' + jmgEscapeHtml(mod.nome) + '" loading="lazy" decoding="async" onerror="window.jmgPlaceholderImagem(this)">' +
                '<span class="categoria">' + jmgEscapeHtml(labelCategoria(mod)) + '</span>' +
                platformBadgeHtml(mod) + seloNovoHtml(mod) +
                '<h3>' + jmgEscapeHtml(mod.nome) + '</h3>' +
                '<p>' + jmgEscapeHtml(jmgLimparDescricao(mod.descricao).substring(0, 70)) + '...</p>' +
                '<span class="download-count" data-download-count data-mod-id="' + jmgEscapeHtml(mod.id) + '">↓ ' + formatarContagemDownloads(downloadCounts[String(mod.id)] || 0) + ' downloads</span>' +
                '<a class="download" href="' + href + '">VER MOD</a>' +
                '<button class="btn-fav" data-fav="' + jmgEscapeHtml(mod.id) + '" onclick="toggleFavorito(' + Number(mod.id) + ')">☆ Favoritar</button>' +
                '</div>';
        });
        atualizarBotoesFavorito();
    }
    var elUpdate = document.getElementById("stat-update");
    function parseDataEstatistica(value) {
        if (value === null || value === undefined || value === "") return 0;
        if (typeof value === "number" || /^\d{10,13}$/.test(String(value))) {
            var numeric = Number(value);
            return numeric < 100000000000 ? numeric * 1000 : numeric;
        }
        var text = String(value).trim();
        var br = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
        if (br) return new Date(Number(br[3]), Number(br[2])-1, Number(br[1])).getTime();
        var parsed = Date.parse(text);
        return isNaN(parsed) ? 0 : parsed;
    }
    function atualizarDataUltimaAtualizacao(lista, overrides) {
        if (!elUpdate) return;
        var latest = 0;
        (lista || []).forEach(function(mod) {
            [mod.updated_at, mod.updatedAt, mod.created_at, mod.createdAt, mod.published_at, mod.submittedAt, mod.data].forEach(function(value) {
                latest = Math.max(latest, parseDataEstatistica(value));
            });
        });
        var entries = overrides && overrides.items ? overrides.items : {};
        if (Array.isArray(entries)) {
            entries.forEach(function(entry) {
                latest = Math.max(latest, parseDataEstatistica(entry.updatedAt || entry.updated_at));
                var payload = entry.mod || entry;
                [payload.updated_at, payload.updatedAt, payload.data].forEach(function(value) {
                    latest = Math.max(latest, parseDataEstatistica(value));
                });
            });
        } else {
            Object.keys(entries).forEach(function(id) {
                var entry = entries[id] || {};
                latest = Math.max(latest, parseDataEstatistica(entry.updatedAt || entry.updated_at));
                var payload = entry.mod || entry;
                [payload.updated_at, payload.updatedAt, payload.created_at, payload.data].forEach(function(value) {
                    latest = Math.max(latest, parseDataEstatistica(value));
                });
            });
        }
        if (latest) {
            var date = new Date(latest);
            elUpdate.textContent = new Intl.DateTimeFormat("pt-BR", {day:"2-digit",month:"2-digit",year:"numeric"}).format(date);
        }
    }
    atualizarDataUltimaAtualizacao(catalogoMods, overrideData);

    // Atualiza os indicadores sem recarregar a página; pausa quando a aba está em segundo plano.
    var homeStatsRefreshBusy = false;
    async function atualizarEstatisticasAoVivo() {
        if (homeStatsRefreshBusy || document.hidden || !document.getElementById("stats-bar")) return;
        homeStatsRefreshBusy = true;
        try {
            var fresh = await Promise.all([
                fetch((window.PS3MODS_API_URL || "") + "/api/mods", {cache:"no-store"}).then(function(r){if(!r.ok)throw new Error("mods HTTP "+r.status);return r.json();}),
                fetch((window.PS3MODS_API_URL || "") + "/api/legacy-overrides", {cache:"no-store"}).then(function(r){if(!r.ok)throw new Error("overrides HTTP "+r.status);return r.json();}),
                fetch((window.PS3MODS_API_URL || "") + "/api/download-counts", {cache:"no-store"}).then(function(r){if(!r.ok)throw new Error("downloads HTTP "+r.status);return r.json();})
            ]);
            var freshCommunity = Array.isArray(fresh[0].items) ? fresh[0].items : [];
            var freshOverrides = fresh[1] || {items:{}};
            var freshCounts = fresh[2] && fresh[2].counts ? fresh[2].counts : {};
            var freshTotalDownloads = Number(fresh[2] && fresh[2].total);
            comunidadeMods = freshCommunity;
            catalogoMods = (typeof mods !== "undefined" ? mods.slice() : []).concat(freshCommunity.map(function(item){var mod=Object.assign({},item);mod.__community=true;return mod;}));
            if (typeof mods !== "undefined") {
                var overrideEntries = freshOverrides.items || {};
                if (Array.isArray(overrideEntries)) {
                    overrideEntries.forEach(function(entry) {
                        var target = mods.find(function(item){return Number(item.id)===Number(entry.id);});
                        if (target) Object.assign(target, entry.mod || entry);
                    });
                } else {
                    Object.keys(overrideEntries).forEach(function(id) {
                        var target = mods.find(function(item){return Number(item.id)===Number(id);});
                        if (target) Object.assign(target, overrideEntries[id].mod || overrideEntries[id]);
                    });
                }
            }
            downloadCounts = freshCounts;
            totalDownloads = Number.isFinite(freshTotalDownloads)
                ? Math.max(0, freshTotalDownloads)
                : somarContagensDownloads(downloadCounts);
            window.PS3MODS_DOWNLOAD_COUNTS = downloadCounts;
            var totalModsEl = document.getElementById("stat-mods");
            if (totalModsEl) totalModsEl.textContent = catalogoMods.length;
            atualizarContagensDownloads();
            aplicarContagemCategorias();
            atualizarDataUltimaAtualizacao(catalogoMods, freshOverrides);
        } catch (error) {
            console.warn("Não foi possível atualizar os indicadores da página inicial:", error);
        } finally {
            homeStatsRefreshBusy = false;
        }
    }
    if (document.getElementById("stats-bar")) {
        window.setInterval(atualizarEstatisticasAoVivo, 60000);
        document.addEventListener("visibilitychange", function() {
            if (!document.hidden) atualizarEstatisticasAoVivo();
        });
    }

    aplicarContagemCategorias();

    // PESQUISA HEADER
    var searchInput = document.querySelector(".search input, #pesquisa");
    if (searchInput) {
        searchInput.addEventListener("input", function() {
            var termo = this.value.toLowerCase().trim();
            if (containerLista && typeof mods !== "undefined" && (document.getElementById("todos-mods") || document.getElementById("lista-mods"))) {
                var baTexto = document.getElementById("ba-texto");
                if (baTexto) baTexto.value = this.value;
                var base = listaBase.length ? listaBase : catalogoMods;
                if (!termo) {
                    renderMods(base, containerLista);
                    return;
                }
                var filtrados = base.filter(function(m) {
                    return modCombinaBusca(m, termo);
                });
                renderMods(filtrados, containerLista);
                return;
            }
            document.querySelectorAll(".card-mod, .card-home, .ultimo-card").forEach(function(card) {
                var heading = card.querySelector("h3");
                var nome = heading ? heading.textContent : "";
                var mod = (typeof mods !== "undefined" ? mods : []).find(function(item) {
                    return String(item.nome || "").toLowerCase() === nome.toLowerCase();
                });
                var match = termo === "" || (mod ? modCombinaBusca(mod, termo) : normalizarBusca(card.textContent).indexOf(normalizarBusca(termo)) !== -1);
                card.style.display = match ? "" : "none";
            });
        });
    }


});

// Mantém posição de rolagem ao voltar do mod para o catálogo.
(function(){try{
 if('scrollRestoration' in history) history.scrollRestoration='manual';
 var key='jmg-scroll:'+location.pathname+location.search;
 var saved=sessionStorage.getItem(key);
 if(saved) requestAnimationFrame(function(){window.scrollTo(0,parseInt(saved,10)||0);});
 var t; addEventListener('scroll',function(){clearTimeout(t);t=setTimeout(function(){try{sessionStorage.setItem(key,String(window.scrollY));}catch(e){}},150);},{passive:true});
}catch(e){}})();

// Busca fixa no mobile + botão voltar ao topo
(function(){
    var btn=document.createElement("button");btn.id="btn-topo";btn.type="button";btn.textContent="↑";btn.setAttribute("aria-label","Voltar ao topo");
    btn.onclick=function(){window.scrollTo({top:0,behavior:"smooth"})};
    document.body.appendChild(btn);
    var ticking=false;
    function onScroll(){
        var y=window.scrollY||0;
        btn.classList.toggle("visivel",y>600);
        document.body.classList.toggle("busca-fixa",y>420);
        ticking=false;
    }
    window.addEventListener("scroll",function(){if(!ticking){ticking=true;requestAnimationFrame(onScroll)}},{passive:true});
    onScroll();
})();

// Interface profunda: galeria com setas/miniaturas, download fixo mobile, cor de destaque
(function(){
 try{
  var cores={dourado:"#c9a96b",roxo:"#9b6bff",azul:"#4da3ff"};
  var salva=localStorage.getItem("jmg-accent")||"dourado";
  function aplicar(nome){ if(!cores[nome]) nome="dourado"; document.documentElement.style.setProperty("--jmg-accent",cores[nome]); document.documentElement.dataset.accent=nome; try{localStorage.setItem("jmg-accent",nome)}catch(e){} }
  aplicar(salva);
  function picker(){
    if(document.getElementById("jmg-accent-picker")) return;
    var host=document.querySelector("footer .footer")||document.querySelector("footer"); if(!host) return;
    var wrap=document.createElement("div"); wrap.id="jmg-accent-picker";
    wrap.innerHTML='<span>Cor do site:</span>';
    Object.keys(cores).forEach(function(nome){
      var b=document.createElement("button"); b.type="button"; b.textContent=nome; b.dataset.cor=nome;
      b.style.setProperty("--cor",cores[nome]); b.setAttribute("aria-label","Cor "+nome);
      b.onclick=function(){aplicar(nome); pickerSync();}; wrap.appendChild(b);
    });
    host.appendChild(wrap); pickerSync();
  }
  function pickerSync(){ document.querySelectorAll("#jmg-accent-picker button").forEach(function(b){ b.classList.toggle("ativo",b.dataset.cor===document.documentElement.dataset.accent); }); }

  function galeria(host){
    if(!host||host.dataset.jmgGal) return;
    var imgs=Array.from(host.querySelectorAll("img")); if(imgs.length<2) return;
    host.dataset.jmgGal="1";
    var srcs=imgs.map(function(i){return i.src}), idx=0;
    host.innerHTML=""; host.classList.add("jmg-galeria");
    var main=document.createElement("img"); main.className="jmg-gal-main"; main.alt=imgs[0].alt||"";
    var prev=document.createElement("button"), next=document.createElement("button");
    prev.type=next.type="button"; prev.textContent="‹"; next.textContent="›";
    prev.className="jmg-gal-seta prev"; next.className="jmg-gal-seta next";
    prev.setAttribute("aria-label","Foto anterior"); next.setAttribute("aria-label","Próxima foto");
    var thumbs=document.createElement("div"); thumbs.className="jmg-gal-thumbs";
    function show(i){ idx=(i+srcs.length)%srcs.length; main.src=srcs[idx];
      thumbs.querySelectorAll("img").forEach(function(t,j){t.classList.toggle("ativa",j===idx)}); }
    srcs.forEach(function(s,i){ var t=document.createElement("img"); t.src=s; t.loading="lazy"; t.alt="";
      t.onclick=function(){show(i)}; thumbs.appendChild(t); });
    prev.onclick=function(){show(idx-1)}; next.onclick=function(){show(idx+1)};
    main.onclick=function(){ if(window.jmgAbrirLightbox) window.jmgAbrirLightbox(srcs[idx],main.alt); };
    var stage=document.createElement("div"); stage.className="jmg-gal-stage";
    stage.append(main,prev,next); host.append(stage,thumbs); show(0);
  }
  function stickyDownload(){
    // Botão fixo mobile: passa pela MESMA tela de anúncio dos botões normais
    // (data-monetag-download="1" -> monetag-download-gate.js -> download.html).
    // Nunca copiar o link direto sem a marca, senão pula o anúncio.
    var alvo=document.querySelector("a[data-monetag-download='1']");
    var existente=document.querySelector("#jmg-sticky-dl a");
    if(existente){ // mantém sincronizado (ex.: troca de plataforma)
      if(alvo){ existente.href=alvo.href;
        existente.setAttribute("data-mod-id",alvo.getAttribute("data-mod-id")||"");
        existente.setAttribute("data-download-name",(alvo.textContent||"Download").trim()); }
      return;
    }
    if(!alvo) return;
    var bar=document.createElement("div"); bar.id="jmg-sticky-dl";
    var a=document.createElement("a"); a.href=alvo.href; a.rel="noopener noreferrer";
    a.setAttribute("data-monetag-download","1");
    a.setAttribute("data-mod-id",alvo.getAttribute("data-mod-id")||"");
    a.setAttribute("data-download-name",(alvo.textContent||"Download").trim());
    a.textContent="⬇ Baixar mod"; bar.appendChild(a); document.body.appendChild(bar);
    document.body.classList.add("tem-sticky-dl");
  }
  var tries=0;
  var iv=setInterval(function(){ tries++; picker();
    galeria(document.getElementById("galeria"));
    galeria(document.querySelector(".community-gallery"));
    stickyDownload();
    if(tries>40) clearInterval(iv);
  },500);
 }catch(e){}
})();

// Catálogo: grade/lista + contador por categoria
(function(){
 try{
  var lista=document.getElementById("lista-mods")||document.getElementById("todos-mods");
  if(!lista) return;
  function aplicarView(v){ lista.classList.toggle("jmg-lista",v==="lista");
    document.querySelectorAll("#jmg-view-toggle button").forEach(function(b){b.classList.toggle("ativo",b.dataset.view===v)});
    try{localStorage.setItem("jmg-view",v)}catch(e){} }
  var tries=0, iv=setInterval(function(){ tries++;
    var box=document.getElementById("busca-avancada");
    if(box&&!document.getElementById("jmg-view-toggle")){
      var t=document.createElement("div"); t.id="jmg-view-toggle";
      t.innerHTML='<button type="button" data-view="grade">▦ Grade</button><button type="button" data-view="lista">☰ Lista</button>';
      t.querySelectorAll("button").forEach(function(b){b.onclick=function(){aplicarView(b.dataset.view)}});
      box.appendChild(t); aplicarView(localStorage.getItem("jmg-view")||"grade");
    }
    var sel=document.getElementById("ba-cat");
    if(sel&&sel.options.length>1&&!sel.dataset.jmgCounts){
      sel.dataset.jmgCounts="1";
      var base=(typeof mods!=="undefined"&&Array.isArray(mods))?mods.slice():[];
      fetch((window.PS3MODS_API_URL||"")+"/api/mods").then(function(r){return r.json()}).then(function(d){
        var all=base.concat(Array.isArray(d.items)?d.items:[]);
        Array.from(sel.options).forEach(function(opt){
          if(!opt.value){ opt.textContent=opt.textContent+" ("+all.length+")"; return; }
          var n=all.filter(function(m){ return [m.categoria].concat(m.categorias||[]).some(function(c){
            return String(c||"").toLowerCase()===opt.value.toLowerCase(); }); }).length;
          if(n) opt.textContent=opt.textContent+" ("+n+")";
        });
      }).catch(function(){});
    }
    if(tries>30) clearInterval(iv);
  },500);
 }catch(e){}
})();

// PWA: registra o service worker da raiz (Monetag + cache) sem pedir permissão.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').catch(function () {});
  });
}
