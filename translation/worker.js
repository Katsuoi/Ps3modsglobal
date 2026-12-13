const ALLOWED_ORIGIN = /^https:\/\/(?:[a-z0-9-]+\.)?jogosmodsglobal\.pages\.dev$/i;
const MAX_DAILY_NEURONS = 8000;
const NEURON_SCALE = 1000;
const MAX_TEXT_CHARS = 6000;
const allowed = origin => ALLOWED_ORIGIN.test(origin || "");
const cors = origin => ({
  "Access-Control-Allow-Origin": allowed(origin) ? origin : "null",
  "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});
const json = (data, status, origin) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors(origin) }
});
const encoder = new TextEncoder();
async function digest(value) {
  const bytes = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return [...new Uint8Array(bytes)].map(x => x.toString(16).padStart(2, "0")).join("");
}
function todayUtc() { return new Date().toISOString().slice(0, 10); }
function estimateUnits(text) {
  // Reserva conservadoramente 0,1 Neuron por caractere e reconcilia com o uso real.
  return Math.max(1, Math.ceil(String(text).length * 100));
}
function splitForModel(value, maximum) {
  const text = String(value || "");
  const pieces = [];
  let rest = text;
  while (rest.length > maximum) {
    let cut = maximum;
  const separators = ["\n\n", "\n", ". ", "! ", "? ", "; ", ", ", " "];
    let best = -1;
    for (const separator of separators) {
      const candidate = rest.lastIndexOf(separator, maximum);
      if (candidate > maximum * 0.45 && candidate > best) {
        best = candidate + separator.length;
      }
    }
    if (best > 0) cut = best;
    pieces.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  if (rest) pieces.push(rest);
  return pieces;
}
async function translateOne(env, text) {
  const source = "pt", target = "en";
  // Console/platform and proper product names are identifiers, not prose to translate.
  const protectedTerms = new Set(["PS3", "PlayStation 3", "Xbox 360", "Skyrim Legendary Edition", "SKYRIM LEGENDARY EDITION"]);
  if (protectedTerms.has(String(text).trim())) return { translated_text: String(text).trim(), cached: true, protected: true };
  const hash = await digest(source + "|" + target + "|" + text);
  const cached = await env.DB.prepare(
    "SELECT translated_text FROM jmg_translation_cache WHERE source_hash=?"
  ).bind(hash).first();
  if (cached && typeof cached.translated_text === "string" && cached.translated_text) {
    return { translated_text: cached.translated_text, cached: true };
  }
  if (text.length > 450) {
    const parts = splitForModel(text, 450);
    const translatedParts = [];
    let usedNeurons = 0;
    for (const part of parts) {
      const result = await translateOne(env, part);
      if (!result || result.pending || !result.translated_text) return result || { pending: true, code: "PART_FAILED" };
      translatedParts.push(result.translated_text);
      usedNeurons += Number(result.neurons || 0);
    }
    const combined = translatedParts.join(" ");
    const savedAt = new Date().toISOString();
    await env.DB.prepare(
      "INSERT INTO jmg_translation_cache(source_hash,source_lang,target_lang,source_text,translated_text,created_at,updated_at) " +
      "VALUES(?,?,?,?,?,?,?) ON CONFLICT(source_hash) DO UPDATE SET translated_text=excluded.translated_text,updated_at=excluded.updated_at"
    ).bind(hash, source, target, text, combined, savedAt, savedAt).run();
    return { translated_text: combined, cached: false, chunked: true, neurons: usedNeurons };
  }
  const day = todayUtc(), estimate = estimateUnits(text), now = new Date().toISOString();
  const reservation = await env.DB.prepare(
    "INSERT INTO jmg_translation_usage(day,reserved_units,calls,updated_at) VALUES(?,?,1,?) " +
    "ON CONFLICT(day) DO UPDATE SET reserved_units=reserved_units+excluded.reserved_units," +
    "calls=calls+1,updated_at=excluded.updated_at " +
    "WHERE reserved_units+excluded.reserved_units<=? RETURNING reserved_units"
  ).bind(day, estimate, now, MAX_DAILY_NEURONS * NEURON_SCALE).first();
  if (!reservation) return { pending: true, code: "DAILY_BUDGET", error: "Limite diário seguro de tradução atingido." };

  let reserved = true;
  try {
    const preserved = [];
    const prepared = text.replace(
      /(?:https?:\/\/|www\.)[^\s<>"']+|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|\b(?:PlayStation 3|PS3|Xbox 360|Skyrim(?: Legendary Edition)?|Fallout 4|GTA V|Nexus Mods|Monetag|Cloudflare)\b/gi,
      value => {
        const token = "ZXQJMGKEEP" + preserved.length + "QXZ";
        preserved.push({ token, value });
        return token;
      }
    );
    const output = await env.AI.run("@cf/meta/m2m100-1.2b", { text: prepared, source_lang: source, target_lang: target });
    let translated = String(output?.translated_text ?? output?.result?.translated_text ?? output?.answer ?? output?.result?.answer ?? output?.translation ?? "").trim();
    if (!translated) throw new Error("O modelo não retornou texto traduzido.");
    // Never persist the model's generic placeholder as if it were a translation.
    if (/^ZXQ[A-Z0-9]{6,}$/i.test(translated)) throw new Error("O modelo retornou um marcador inválido em vez da tradução.");
    preserved.forEach(item => {
      if (!translated.includes(item.token)) throw new Error("O modelo removeu um identificador protegido.");
      translated = translated.split(item.token).join(item.value);
    });
    const reported = Number(output?.usage?.neurons ?? output?.result?.usage?.neurons);
    const actualUnits = Number.isFinite(reported) && reported >= 0 ? Math.ceil(reported * NEURON_SCALE) : estimate;
    await env.DB.prepare(
      "UPDATE jmg_translation_usage SET reserved_units=MAX(0,reserved_units-?+?),updated_at=? WHERE day=?"
    ).bind(estimate, actualUnits, new Date().toISOString(), day).run();
    reserved = false;
    const savedAt = new Date().toISOString();
    await env.DB.prepare(
      "INSERT INTO jmg_translation_cache(source_hash,source_lang,target_lang,source_text,translated_text,created_at,updated_at) " +
      "VALUES(?,?,?,?,?,?,?) ON CONFLICT(source_hash) DO UPDATE SET translated_text=excluded.translated_text,updated_at=excluded.updated_at"
    ).bind(hash, source, target, text, translated, savedAt, savedAt).run();
    return { translated_text: translated, cached: false, neurons: Number.isFinite(reported) ? reported : null };
  } catch (error) {
    if (reserved) {
      try { await env.DB.prepare("UPDATE jmg_translation_usage SET reserved_units=MAX(0,reserved_units-?),updated_at=? WHERE day=?").bind(estimate, new Date().toISOString(), day).run(); } catch (_) {}
    }
    const message = String(error?.message || error), code = error?.code || error?.cause?.code || null;
    console.error("[JMG_TRANSLATION_AI_ERROR]", JSON.stringify({ message, code, textLength: text.length }));
    if (/3036|daily free allocation|used up|quota|neurons/i.test(message + " " + code)) {
      return { pending: true, code: "CLOUDFLARE_DAILY_LIMIT", error: "A franquia diária gratuita da Cloudflare foi atingida." };
    }
    return { pending: true, code: "AI_REQUEST_FAILED", error: "Não foi possível gerar a tradução agora." };
  }
}
const LEGACY_MOD_SEED = [{"id":1,"nome":"Follower Light And Shade","categoria":"Companions","descricao":"Uma guerreira enigmática e poderosa, pronta para acompanhar o Dovahkiin em qualquer aventura.."},{"id":2,"nome":"YuiH Standalone Follower - Sha","categoria":"Companions","descricao":"Adiciona Sha, uma seguidora personalizada localizada na Sleeping Giant Inn em Riverwood."},{"id":3,"nome":"Teyla - Nord Half-Elf","categoria":"Companions","descricao":"Conheça Misty, uma linda meio-elfa Nord e maga estudiosa do Colégio de Winterhold."},{"id":4,"nome":"Overknee Rebecca Follower","categoria":"Companions","descricao":"Apresentamos Rebecca, uma seguidora elegante e letal, com um visual marcante. Perfeita para quem quer estilo e poder ao lado durante as aventuras em Skyrim."},{"id":5,"nome":"Myrcella Standalone Healer Follower","categoria":"Companions","descricao":"Uma curandeira experiente e companheira leal, dedicada a proteger seus aliados com poderosas magias de Restauração."},{"id":6,"nome":"Lili Follower","categoria":"Companions","descricao":"Conheça Lili, uma seguidora fofa e leal, pronta para acompanhar você em qualquer jornada por Skyrim."},{"id":7,"nome":"box66followersLE","categoria":"Companions","descricao":"Cinco seguidoras independentes com visual UNPB, cada uma localizada em uma cidade diferente de Skyrim e prontas para acompanhar o Dovahkiin em suas aventuras"},{"id":8,"nome":"Frederica the Dragonslayer","categoria":"Companions","descricao":"Frederica é uma descendente de lendários caçadores de dragões, empunhando uma espada de duas mãos e treinada para derrotar as criaturas mais poderosas de Skyrim."},{"id":9,"nome":"Kaitlyn Follower","categoria":"Companions","descricao":"Kaitlyn é uma guerreira confiante e habilidosa, pronta para acompanhar o Dovahkiin em qualquer jornada. Sua aparência elegante contrasta com seu eficiente estilo de combate"},{"id":10,"nome":"Ariel Mermaid","categoria":"Companions","descricao":"Ariel é uma jovem sereia determinada que deixou Atlântica em busca de aventuras e do seu verdadeiro amor. Especialista em Conjuração, é uma companheira mágica e leal"},{"id":11,"nome":"Youko Follower","categoria":"Companions","descricao":"Uma seguidora Nord independente com visual inspirado em anime, criada para jogadores que procuram uma companheira forte e de aparência personalizada, sem adicionar missões ou histórias complexas"},{"id":12,"nome":"Snippy – Droid Follower","categoria":"Companions","descricao":"Um pequeno droide Dwemer inspirado no BB-8 de Star Wars que acompanha o jogador oferecendo diversas ferramentas úteis em vez de lutar."},{"id":13,"nome":"Ahsoka Tano Follower Star Wars","categoria":"Companions","descricao":"Adiciona Ahsoka Tano, de Star Wars: The Clone Wars, como uma seguidora personalizada"},{"id":14,"nome":"Vilja in Skyrim","categoria":"Companions","descricao":"Vilja é uma jovem barda totalmente dublada que pode acompanhar o jogador em Skyrim. O mod vai muito além de adicionar uma seguidora comum, oferecendo uma longa linha de quests, diálogos, interações, romance opcional, cavalo próprio e diversos sistemas de comportamento"},{"id":15,"nome":"Dinok Dragon Priest Follower","categoria":"Companions","descricao":"Adiciona Dinok, um Sacerdote Dragão nórdico, como seguidor recrutável em Windhelm. Ele possui equipamentos, máscara, magias e gritos próprios, além de ser essencial e casável"},{"id":16,"nome":"Leticia follower","categoria":"Companions","descricao":"Adiciona a seguidora feminina Leticia, criada com High Poly Head, ao Skyrim. Ela pode ser encontrada na hospedaria Bannered Mare, em Whiterun"},{"id":17,"nome":"follower Hanako and Nanako","categoria":"Companions","descricao":"Adiciona duas seguidoras independentes, Hanako e Nanako, com estética japonesa/anime. Ambas são essenciais, podem ser recrutadas em Dragon Bridge e podem se casar com o jogador"},{"id":18,"nome":"Serena dialogue add-on","categoria":"Companions","descricao":"Expande drasticamente a personagem Serana, adicionando milhares de novas falas totalmente dubladas, novos diálogos durante quests, comentários sobre locais, romance, interações com outros NPCs e diversas novas funcionalidades de seguidora"},{"id":19,"nome":"Sofia - The Funny Fully Voiced Follower","categoria":"Companions","descricao":"Sofia é uma seguidora totalmente dublada, com personalidade própria, sistema de diálogo avançado e muitos comentários sobre o jogador, quests e ambientes. Ela também possui sistemas próprios de relacionamento, bebida, canto, cavalo e armazenamento."},{"id":20,"nome":"Verity Follower CBBE","categoria":"Companions","descricao":"Adiciona a seguidora Verity ao Skyrim, com versões para diferentes corpos e suporte a High Poly Head/RaceMenu. O mod também inclui um preset de RaceMenu da personagem."},{"id":21,"nome":"Mango Follower","categoria":"Companions","descricao":"Adiciona Mango, uma seguidora feminina independente, que foi capturada por bandidos e está presa em Embershard Mine"},{"id":22,"nome":"Seraphine armor","categoria":"Armaduras Femininas","descricao":"Adiciona ao Skyrim a armadura Seraphine, baseada na armadura do jogo Hunted: The Demon's Forge. É uma armadura leve para personagens femininas, com versões para CBBE e UNP."},{"id":23,"nome":"Demon Hunter armor v2","categoria":"Armaduras Femininas","descricao":"Adiciona a segunda versão da armadura de Demon Hunter inspirada na arte conceitual da Demon Hunter feminina de Diablo III. A armadura é feminina, pode ser fabricada, aprimorada e encantada."},{"id":24,"nome":"Dark Lilith Sexy Armor for CBBE","categoria":"Armaduras Femininas","descricao":"Adiciona um conjunto de armadura feminina inspirado em uma temática de súcubo/Lilith, com visual bastante sensual e elementos como chifres, asas e salto alto. O conjunto foi criado para CBBE e é uma armadura leve."},{"id":25,"nome":"Alyn Shir Armor","categoria":"Armaduras Femininas","descricao":"Adiciona ao Skyrim a armadura usada por Alyn Shir em Kingdoms of Amalur: Reckoning. É uma armadura leve feminina com versões para CBBE e unp"},{"id":26,"nome":"R18Pn Set - Inner Wear Set for CBBEV3","categoria":"Armaduras Femininas","descricao":"Adiciona um conjunto de roupas íntimas femininas ao Skyrim, desenvolvido para os corpos UNP e CBBE V3"},{"id":27,"nome":"Gatti 03 Evilrose Armor","categoria":"Armaduras Femininas","descricao":"Conjunto de armadura feminina em estilo bondage/latex, com visual vermelho e preto."},{"id":28,"nome":"Dynasty White Armor - CBBE v2","categoria":"Armaduras Femininas","descricao":"Adiciona ao Skyrim a Dynasty Armor para personagens femininas usando CBBE, com várias versões de cobertura, incluindo a original, skimpy e super skimpy."},{"id":29,"nome":"Demon Hunter Armor","categoria":"Armaduras Femininas","descricao":"Adiciona uma armadura feminina de caçadora de demônios, com versões leve e pesada. O mod possui suporte para vários corpos, incluindo UNP e CBBE"},{"id":30,"nome":"Gatti 04 Satsuki Armor","categoria":"Armaduras Femininas","descricao":"Adiciona ao Skyrim uma armadura feminina inspirada em Satsuki, da obra Kikou Shoujo wa Kizutsukanai / Valkyrie Complex? A fonte histórica identifica o conjunto como Gatti 04 Satsuki Armor e confirma que é uma armadura feminina CBBE para Skyrim LE."},{"id":31,"nome":"R18Pn 01 - Eisen Platte Armor for UNP and CBBE","categoria":"Armaduras Femininas","descricao":"Armadura feminina pesada inspirada em equipamentos de Final Fantasy XI, com aparência medieval/fantástica e várias opções de configuração"},{"id":32,"nome":"Succubus armor by hentai","categoria":"Armaduras Femininas","descricao":"Adiciona ao Skyrim uma armadura feminina temática de súcubo, com asas e meias, criada originalmente para CBBEv3M. O conjunto é craftável e possui opções para remover as asas e alterar alguns elementos da aparência"},{"id":33,"nome":"Katarina armor","categoria":"Armaduras Femininas","descricao":"Adiciona ao Skyrim uma armadura feminina inspirada na Katarina de League of Legends. A versão original para LE foi criada para o corpo UNP e é uma armadura leve."},{"id":34,"nome":"Medusa Drakul armors and Thanatos dragon","categoria":"Armaduras Femininas","descricao":"Adiciona dois conjuntos de armadura pesada em alta resolução: Medusa, exclusiva para personagens femininas, e Drakul, exclusiva para personagens masculinos. Também adiciona o dragão Thanatos, que substitui o Odahviing"},{"id":35,"nome":"Angel Vixen Armor - CBBEv3 Curvy","categoria":"Armaduras Femininas","descricao":"Adiciona duas armaduras femininas de fantasia ao Skyrim, ambas desenvolvidas para o corpo CBBEv3 Curvy. Cada conjunto possui diferentes variações de aparência e cobertura, permitindo escolher entre estilos mais completos ou mais reveladores."},{"id":36,"nome":"Rogue armor","categoria":"Armaduras","descricao":"Adiciona um conjunto de armadura leve para ladinas, ladras, foras da lei e aventureiras. O conjunto é standalone, compatível com qualquer raça e possui visual baseado em equipamentos de couro, com estatísticas equilibradas."},{"id":37,"nome":"Ashtoreth Ahlanna Armor","categoria":"Armaduras Femininas","descricao":"Adiciona um conjunto de armadura leve de couro feminina, composto por 19 peças e disponível em 6 cores diferentes."},{"id":38,"nome":"Midnight Breed Armor","categoria":"Armaduras Femininas","descricao":"Adiciona uma armadura feminina modular inspirada em um traje de fantasia/combate, com várias peças que podem ser combinadas livremente"},{"id":39,"nome":"LustDesign - Sovngarde Steel Armor v2","categoria":"Armaduras Femininas","descricao":"Adiciona um conjunto completo de armadura pesada de aço inspirada em Sovngarde, com visual nórdico/fantástico e várias peças complementares. A V2 adiciona novas malhas e texturas, corrige problemas de crafting e inclui espada, escudo, capa e amuleto junto da armadura"},{"id":40,"nome":"Layer Bikini - UNP and CBBE","categoria":"Armaduras Femininas","descricao":"Adiciona um conjunto de bikini/roupa íntima feminina em camadas, desenvolvido para UNP e CBBE."},{"id":41,"nome":"Ashara's Princes of the Woods","categoria":"Armaduras","descricao":"Adiciona um grande conjunto de armaduras leves de estilo medieval/florestal, com aparência de caçadora/arqueira. O conjunto é altamente modular, possui 17 peças principais, 6 complementos de pele e uma peruca para o capuz, além de seis cores diferentes."},{"id":42,"nome":"Wine Duchess - LE by Xtudo","categoria":"Armaduras Femininas","descricao":"Adiciona um conjunto de armadura e roupas femininas inspirado no mod Wine Duchess de SmolSaltLemon. A versão LE possui 14 itens"},{"id":43,"nome":"Scarlet Dawn Armor","categoria":"Armaduras Femininas","descricao":"Adiciona uma armadura feminina de estilo assassina/ladina, com visual inspirado em trabalhos artísticos e jogos como Assassin's Creed. O conjunto possui texturas em alta definição e diferentes versões para corpos femininos, além de variações de cores."},{"id":44,"nome":"One-Winged Swift Outfit","categoria":"Armaduras Femininas","descricao":"Adiciona uma nova roupa/armadura feminina inspirada em equipamento de espionagem do Thalmor."},{"id":45,"nome":"Colovian Leather Armor v2","categoria":"Armaduras Femininas","descricao":"Adiciona um conjunto de armadura de couro feminina inspirado na estética Coloviana, com versões de armadura e roupa e diversas peças modulares. A versão 2 possui 15 itens disponíveis no jogo, incluindo opções com/sem ombreiras e com/sem saia."},{"id":46,"nome":"Tes4Mod for Skyrim","categoria":"Armaduras Femininas","descricao":"Pacote que converte para Skyrim vários equipamentos originalmente criados para TES IV: Oblivion, reunindo armaduras, roupas, vestidos e capas em um único mod. A versão LE é voltada principalmente para CBBE, embora a maioria das peças possa ser usada com UNP."},{"id":47,"nome":"Gatti 07 Siggy Armor for CBBEv3 Royal ReTexture","categoria":"Armaduras Femininas","descricao":"Adiciona a Gatti 07 Siggy Armor, uma armadura feminina leve para CBBEv3, com suporte ao Weight Slider e diversas peças de equipamento. O mod também inclui a Royal ReTexture, que oferece uma aparência alternativa e mais refinada para o conjunto original, mantendo seus modelos e características."},{"id":48,"nome":"Ivory Hunter Armor and Weapon cbbe","categoria":"Armaduras Femininas","descricao":"Adiciona o conjunto Ivory Hunter Armor, uma armadura feminina de fantasia acompanhada de uma espada de uma mão e asas."},{"id":49,"nome":"Shadow Ranger Gear","categoria":"Armaduras","descricao":"Adiciona um conjunto de equipamentos independente voltado para personagens do tipo ranger e arqueiros. O conjunto não substitui as armaduras vanilla"},{"id":50,"nome":"MGO – Revisão da Jogabilidade Mágica","categoria":"Magias","descricao":"O MGO (Magical Gameplay Overhaul) reformula profundamente o sistema de magia de Skyrim. As magias se tornam mais impactantes, o combate mágico fica mais dinâmico e as escolas de magia ganham maior utilidade."},{"id":51,"nome":"Ace Blood Magic","categoria":"Magias","descricao":"Adiciona um sistema de magia de sangue que permite utilizar a própria vida para lançar poderosos feitiços. Possui os caminhos Blood Knight, Vampire Hunter e Blood Mage, além de 30 magias exclusivas."},{"id":52,"nome":"Blood Magic Evolved","categoria":"Magias","descricao":"Permite utilizar poderes de magia de sangue enquanto estiver em forma humana. As habilidades, feitiços e vantagens consomem saúde ou poder vital, incluindo efeitos como Blood Drain e Blood Cloud."},{"id":53,"nome":"Mysticism","categoria":"Magias","descricao":"Mysticism reformula o sistema de magia de Skyrim, corrigindo problemas das magias originais e preenchendo lacunas de progressão. Também adiciona feitiços inspirados em outros jogos da série Elder Scrolls, mantendo a estética e a mecânica do jogo."},{"id":54,"nome":"Phenderix Magic Evolved","categoria":"Magias","descricao":"Adiciona mais de 400 novos feitiços únicos para diferentes escolas de magia. O mod oferece estilos variados, incluindo magia elemental, controle, manipulação, teletransporte e poderes relacionados ao tempo."},{"id":55,"nome":"Ordinator – Perks of Skyrim","categoria":"Raças e Habilidades","descricao":"Reformula completamente as árvores de vantagens de Skyrim, adicionando centenas de novas habilidades criativas e equilibradas. O sistema proporciona uma progressão de personagem muito mais profunda e diversificada."},{"id":56,"nome":"Apocalypse – Magic of Skyrim","categoria":"Magias","descricao":"Adiciona cerca de 175 novos feitiços únicos e de alta qualidade ao Skyrim. As magias possuem efeitos visuais personalizados e foram desenvolvidas para se integrar ao sistema mágico original do jogo."},{"id":57,"nome":"Call Assassins","categoria":"Magias","descricao":"Adiciona um poder especial capaz de invocar quatro assassinos da Irmandade Sombria por tempo limitado. Os assassinos são treinados, possuem versões masculinas e femininas e evoluem automaticamente com o jogador."},{"id":58,"nome":"Paladin Spell Pack","categoria":"Magias","descricao":"Adiciona 43 novos feitiços de Restauração voltados para personagens com estilo de paladino. O pacote combina combate corpo a corpo, defesa, proteção, cura e poderes de punição sagrada."},{"id":59,"nome":"Arcane Assassin","categoria":"Arqueiria","descricao":"Combina magia e furtividade para criar um estilo de assassino arcano. O mod permite canalizar energia mágica através do arco e das flechas, criando novas possibilidades para personagens furtivos."},{"id":60,"nome":"Eo Geom Summon Swords V1.2 – Lightning Order","categoria":"Magias","descricao":"Adiciona poderes de invocação de espadas mágicas inspirados no estilo de combate Eo Geom. O mod permite utilizar armas conjuradas e efeitos mágicos para criar um estilo de batalha único."},{"id":61,"nome":"Sima Mod – Better Lighting V1.6","categoria":"Efeitos Visuais","descricao":" O Better Lighting (Sima Mod) aprimora a iluminação de personagens e NPCs, adicionando luzes sutis e dinâmicas que destacam o rosto e o corpo, dando um visual mais realista e cinematográfico."}];
const UI_WARM_PHRASES = ["Enviar","Aprovar","Rejeitar","Pendente","Aprovado","Comunidade","Mods em destaque","Últimos mods","Pesquisar mods...","Pesquisar mods","Nome, descrição ou autor...","Busca por descrição","Pesquise o que você quer que o mod faça · PT / EN / ES","Filtros avançados","Categoria, gênero e mais","Todas as categorias","Ordenar por","Mais recentes","Mais antigos","Nome: A–Z","Nome: Z–A","Gênero","Qualquer","Feminino","Masculino","Ambos (F/M)","Casamento","Sim","Não","Limpar filtros","Ver Mod","Favoritar","Favorito","Downloads","Início","Mods","Enviar Mod","Enviar mods","Meus envios","Perfil","Categorias","Tutoriais","Contato","Biblioteca","Todos os Mods","Encontre todos os mods disponíveis.","Modo administrador","Editar mods do catálogo","Gerenciar mods da comunidade","Navegação","Informações","Ler mais","Requisitos antes de instalar","Instalação","Download","Versão","Compatibilidade","Localização","Autor","Descrição","Plataforma","PlayStation 3","Xbox 360","Aguarde...","Carregando...","Nenhum mod encontrado","Nenhum resultado encontrado","Voltar","Salvar","Cancelar","Editar","Excluir","Confirmar","Enviar","Aprovar","Rejeitar","Pendente","Aprovado","Comunidade","Administração","Mods em destaque","Últimos mods","Jogos Mods Global | Mods de Skyrim para PS3","Jogos Mods Global","Skyrim Legendary Edition","Favoritos","Admin","SKYRIM LEGENDARY EDITION","Mods para","Mods convertidos, otimizados e testados para a melhor experiência no PS3.","EXPLORAR MODS","Mods Disponíveis","Downloads realizados","Só Legendary Edition","Última atualização","COMUNIDADE","Enquete","Participe e ajude a escolher os próximos conteúdos.","Carregando enquete…","Companions","Armaduras Masculinas","Armaduras Femininas","Armas","Magias","Construções e Casas","Missões e Aventuras","Gráficos","Interface/Menu","Otimização","Criaturas","Vampiros","Lobisomem","Sons","Animações","Arqueiria","Montarias","Utilidades","Raças e Habilidades","Combate e Dificuldade","Efeitos Visuais","Imersão","Mods Engraçados","Ver todas →","Mods em Destaque","Ver todos","Últimos Mods","Mods convertidos e otimizados para Skyrim Legendary Edition no PlayStation 3.","Painel administrativo","© 2026 Jogos Mods Global","Todos os Mods de Skyrim para PS3 | Jogos Mods Global","BIBLIOTECA","✏️ Editar mods do catálogo","Categorias de Mods de Skyrim para PS3 | Jogos Mods Global","EXPLORAR","Escolha uma categoria para navegar pelos mods.","Pesquisar","Categoria","Mods desta categoria.","Mods de Skyrim para PS3 | Jogos Mods Global","MOD","← Voltar para os Mods","✏️ Editar este mod (admin)","⌂ Início","Mod","Carregando descrição...","Data","↓ 0 downloads","Galeria","Vídeo do mod","★ Outros mods desta categoria","Carregando mods relacionados...","Ver todos os mods desta categoria →","Enviar Mod | Jogos Mods Global","Enviar um Mod","Envie seu mod em etapas simples. Depois do envio, você poderá acompanhar a análise e a aprovação em “Meus envios”.","1. Dados","2. Imagens","3. Downloads","4. Detalhes","Seu perfil na comunidade","Entre ou crie um perfil para enviar mods. Seus envios ficarão aguardando aprovação.","Nome de usuário","Senha (mínimo 8 caracteres)","Escolha seu avatar","Entrar","Criar perfil","Aqui você acompanha cada mod que enviou, confere se foi aprovado ou se precisa de alguma revisão.","Acompanhar meus envios","Sair do perfil","📦 Histórico de mods enviados","Toque em “Acompanhar meus envios” para consultar suas publicações.","1. Dados do mod","Plataformas disponíveis *","Marque todas as plataformas que possuem uma versão deste mod. Cada link de download será associado a uma plataforma.","Nome do mod","Categoria principal","Sugestões de categorias parecidas","Digite para encontrar categorias existentes.","Escolha uma sugestão para evitar criar uma categoria duplicada. Se nenhuma servir, você poderá cadastrar uma nova.","＋ Outras categorias (opcional)","Selecione apenas categorias extras; a principal é automática.","Autor original","Preenchida automaticamente com a data do envio.","Este mod contém conteúdo +18","Marque esta opção se o mod tiver nudez, conteúdo sexual ou material adulto. O aviso +18 será exibido no catálogo e na página do mod.","2. Imagens e capa","Selecionar capa do celular","Ou link da imagem de capa","Você pode escolher uma imagem da galeria do celular ou colar um link. JPG, PNG, WebP e GIF; até 8 MB por imagem.","Galeria de imagens","Adicione imagens do celular ou links individuais. Máximo de 8 imagens.","＋ Selecionar imagens","＋ Adicionar link","Nenhum arquivo selecionado ainda.","A capa e as imagens escolhidas serão enviadas diretamente para o armazenamento do site.","Escolha um modelo rápido ou adicione os links individualmente.","1 link","Com dublagem / Sem dublagem","+ Link","− Link","4. Detalhes específicos","Selecione uma categoria para mostrar os campos específicos.","Detalhes extras do mod","Adicione quantos itens quiser, cada um com título e explicação.","＋ Adicionar detalhe","🌐 Patches de tradução","Envie o link do patch separado. O visitante baixa o mod original à parte.","＋ Adicionar patch","Classe","Disponível para","Só feminina","Feminina e masculina","Tipo","Forjável","Corpo","Só masculina","Quantidade","Escola","Custo","Vendedor","Tipo / detalhe extra","PUBLICAR MOD","Seu nome","Sua senha","Ex.: Rogue Armor","Comece a digitar (ex.: armadura, magia...)","Buscar categoria...","Nome do criador","DD/MM/AAAA","Explique o que o mod adiciona ou altera...","https://...","Sim / Não","Guerreira","Whiterun","Leve / Pesada","CBBE / UNP","Vanilla / outro","Informação adicional (opcional)","Perfil da Comunidade | Jogos Mods Global","Perfil da comunidade","Entrar ou criar perfil","Use um nome e uma senha. Não é necessário informar e-mail.","Avatar","Acompanhe aqui a situação dos seus mods enviados.","Atualizar","Enviar novo mod","Sair","Mods da Comunidade | Jogos Mods Global","Carregando mod...","Tutoriais - Jogos Mods Global","APRENDA","Aprenda a instalar e usar mods no Skyrim LE do PS3.","Como instalar mods no PS3","Tutorial completo explicando como instalar mods convertidos no Skyrim Legendary Edition do PlayStation 3 usando FTP (opcional) e Multiman.","▶ Assistir tutorial no YouTube","Configurações essenciais dos programas","Configurações essenciais para todos os programas funcionarem corretamente (não necessário se você usa PC).","Como otimizar seus mods pro PS3","Aprenda a otimizar os mods para funcionar melhor no PlayStation 3.","Como converter vozes, sons e animações","Tutorial de como converter vozes, sons e animações para o PS3.","Como converter mods com arquivos LIP soltos","Aprenda a converter mods que possuem arquivos LIP soltos.","Como extrair arquivos BSA","Tutorial de como extrair arquivos BSA dos mods.","Como usar o TS5 para converter mods","O TS5 pode não conseguir converter alguns mods. O Archive Tools ainda é a melhor ferramenta, mas o TS5 pode ser útil em alguns casos (principalmente mods da Anniversary Edition).","Converter os mods","Tutorial geral de conversão de mods para PS3.","Contato - Jogos Mods Global","FALE CONOSCO","Entre em contato para dúvidas, sugestões ou envio de mods.","Como falar conosco","Por enquanto o contato é feito através das redes sociais e comunidades.","Telegram","(onde os mods são postados primeiro)","https://t.me/+vSYbhGszZMg3M2Vh","YouTube","youtube.com/@jogos-mods-global","WhatsApp","Entrar no grupo","Você também pode enviar mods convertidos ou sugerir melhorias para o site.","Preparando seu download | Jogos Mods Global","JOGOS MODS GLOBAL","Seu download está quase pronto","Estamos preparando o link do mod. Aguarde a contagem terminar e toque no botão para continuar.","Aguarde","segundos…","Aguarde…","Abrir anúncio patrocinado (opcional)","O anúncio patrocinado é opcional. Você pode continuar para o arquivo sem clicar nele.","Favoritos - Jogos Mods Global","SEUS MODS","Mods que você salvou neste navegador.","Você ainda não favoritou nenhum mod.","Ver todos os mods →","Gerador de Mods - Jogos Mods Global","Gerador de Mods","Preencha e gere o codigo. Capa e pasta sao automaticas.","Nome *","Categoria *","Selecione...","Construcoes e Casas","Missoes e Aventuras","Graficos","Otimizacao","Animacoes","Racas e Habilidades","Imersao","Mods Engracados","ID *","Versao","Se vazio: Convertido por Jogos Mods Global","Descricao *","Capa","Automatico pelo ID","Pasta da galeria","Automatico pelo nome","Dublagem / Sem","- Link","4. Extras da categoria","Escolha a categoria para ver os campos.","Localizacao","Disponivel para *","So feminina","Se escolher \"Feminina e masculina\", o mod aparece nas duas categorias","Forjavel","So masculina","Tipo / detalhe extra (opcional)","Codigo gerado","Copiar codigo","Copiado!","Gerar codigo","Rogue armor","O que o mod faz...","mod25.jpg","rogue-armor","Sim / Nao","Opcional","Painel ADM | Jogos Mods Global","Voltar ao site","Painel ADM","Acesso administrativo","Central de administração","Gerencie os envios da comunidade, os membros e as configurações do site. Escolha uma seção abaixo para começar; o conteúdo só aparece quando você abrir a respectiva aba.","Todos os mods","Aguardando aprovação","Aprovados","Rejeitados","Atualizar lista","Pendentes: —","Aprovados: —","Rejeitados: —","Membros: —","Mods da comunidade","Membros","Avisos e mensagens","Enquetes","Bloqueio do catálogo","Publique avisos, consulte os já enviados e apague os que não devem mais aparecer.","Publique um aviso no sininho e tente enviá-lo também como notificação ao celular dos membros inscritos.","Título","Mensagem","Link ao tocar (opcional)","Enviar notificação","Mensagens publicadas","Atualizar avisos","Entre no painel para carregar os avisos.","Crie uma enquete para os visitantes. Cada navegador pode registrar um voto por enquete. Ao publicar, a enquete anterior será encerrada e uma notificação será enviada pelo sininho.","Pergunta","Opções (uma por linha, de 2 a 8)","Publicar enquete","Enquetes recentes","Atualizar enquetes","Entre no painel para carregar as enquetes.","Aviso do vídeo e senha para liberar o catálogo","Configuração exclusiva do site de teste. A página de enviar mods continua acessível sem desbloqueio.","Ativar aviso e senha no catálogo","Link do vídeo do canal","Senha que aparece no vídeo","Mensagem para os visitantes","O navegador lembra o desbloqueio para o mesmo link/senha. Ao trocar o vídeo ou a senha, o site pedirá a nova senha.","Salvar aviso e senha","Apagar mensagem personalizada","Apaga somente o texto exibido na tela de bloqueio; o bloqueio, o vídeo e a senha continuam configurados.","Gerenciar categorias","Organize as categorias do catálogo original e da comunidade sem sair do Painel ADM. Renomear ou remover uma categoria não apaga os mods nem suas imagens e downloads.","Categoria atual","Carregando categorias…","Novo nome","Renomear em todos os mods","Remover categoria dos mods","Requisitos de instalação por categoria","Selecione uma categoria","Mods necessários","Salvar requisitos da categoria","Mods pendentes ou sem categoria","Atribua uma categoria existente ou crie uma nova diretamente para cada mod.","Carregando fila…","Mods do catálogo original e envios da comunidade reunidos nesta lista. A origem aparece em cada item; os comandos de edição respeitam o tipo de cadastro.","Gerenciar membros","Pesquise contas, confira quando foram criadas e remova perfis quando necessário. Os mods publicados são preservados.","Atualizar membros","Carregando membros…","Usuário (Katsuo ou Ln)","Senha administrativa","Buscar por nome, autor, ID ou categoria","Ex.: Novo mod disponível","Escreva o aviso","https://jogosmodsglobal.pages.dev/","Ex.: Qual jogo você gostaria de ver no site?","Skyrim\\nGTA V\\nFallout 4","https://www.youtube.com/watch?v=...","Nova senha (vazio mantém a atual)","Assista ao vídeo e encontre a senha para liberar os mods.","Digite o novo nome","RaceCompatibility | https://link-de-download | Instale antes das raças","Buscar membro por nome ou ID","Editar catálogo | Jogos Mods Global","Editor do catálogo","Editar qualquer mod do catálogo","As alterações são salvas separadamente do arquivo original do catálogo. Você pode editar mods antigos sem recadastrá-los.","Gerenciar nomes das categorias","Renomeia uma categoria em todos os mods do catálogo antigo e da comunidade. As imagens, downloads e demais informações não são alterados.","Novo nome da categoria","Renomear categoria em todos os mods","Excluir categoria sem apagar mods","Requisitos para uma categoria inteira","Cadastre aqui os mods que precisam ser instalados antes dos mods desta categoria. Um por linha, no formato:","Nome | link de download | observação",". O aviso aparecerá na página de cada mod e antes do download, sem bloquear o acesso.","Fila de mods pendentes / sem categoria","Mods pendentes da comunidade e mods que ficaram sem categoria após uma exclusão aparecem aqui. Atribua uma categoria existente ou crie uma nova sem apagar o mod nem seus arquivos.","Enviar aviso aos visitantes","O aviso aparece no sininho e também é enviado por push para quem ativou as notificações.","Link ao abrir (opcional)","Avisos publicados","Carregando avisos…","Editar mod","Fechar","Informações do mod","Os campos aparecem em uma coluna no celular para facilitar a edição. Campos não preenchidos permanecem vazios.","Imagem de capa","Você pode trocar a capa enviando uma imagem do aparelho. Máximo de 8 MB.","Adicionar imagens à galeria","JPG, PNG, WebP ou GIF. Até 9 imagens por envio, 8 MB cada.","Salvar alterações","Cancelar edição","RaceCompatibility All-in-One | https://exemplo.com/download | Instale antes de qualquer raça","Ex.: Novidades no site","Escreva o aviso para os visitantes.","Ativar acesso administrativo | Jogos Mods Global","Ativar acesso administrativo","Este convite é individual e pode ser usado uma única vez. Crie uma senha própria e configure a verificação em duas etapas.","Crie uma senha (mínimo de 12 caracteres)","Confirme a senha","Ativar conta","Configure seu autenticador","Abra o Google Authenticator, Microsoft Authenticator ou outro app TOTP e adicione uma conta usando a chave abaixo.","Chave secreta:","Mostrar URI de configuração manual","Código de 6 dígitos","Concluir ativação","Conta ativada","Guarde estes códigos de recuperação em local seguro. Cada código só pode ser usado uma vez.","Usuário: Ln","Ir para o painel administrativo","000000"];
const UI_WARM_VERSION = "html-ui-seed-v3-468";
function isAlreadyEnglishModName(value) {
  const text = String(value || "");
  return !/[áàâãéêíóôõúüç]/i.test(text) &&
    !/\b(armadura|armaduras|magia|magias|revisao|revisão|jogabilidade|seguidora|seguidor|seguidores|espada|espadas|roupa|roupas|poder|poderes|feitiço|feitico|feitiços|feiticos|casa|casas|missão|missao|missões|missoes|melhor|melhores|novo|nova|novos|novas|de|da|do|das|dos|para|com|sem|uma|um)\b/i.test(text);
}
async function translateFields(env, source) {
  const translated = {};
  for (const key of ["nome","categoria","descricao"]) {
    const value = String(source[key] || "");
    if (!value || (key === "nome" && isAlreadyEnglishModName(value))) { translated[key] = value; continue; }
    const result = await translateOne(env, value);
    if (!result || result.pending || !result.translated_text) return result || {pending:true,code:"FIELD_FAILED"};
    translated[key] = result.translated_text;
  }
  return {translated};
}
async function runBackground(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS jmg_legacy_mod_translations(id INTEGER PRIMARY KEY,source_hash TEXT NOT NULL,source_json TEXT NOT NULL,translated_json TEXT,status TEXT NOT NULL DEFAULT 'pending',updated_at TEXT NOT NULL)").run();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS jmg_translation_meta(key TEXT PRIMARY KEY,value TEXT NOT NULL)").run();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS jmg_notification_translations(id INTEGER PRIMARY KEY,source_json TEXT NOT NULL,translated_json TEXT,status TEXT NOT NULL DEFAULT 'pending',updated_at TEXT NOT NULL)").run();
  const seedVersion = await env.DB.prepare("SELECT value FROM jmg_translation_meta WHERE key='legacy_seed_version'").first();
  if (!seedVersion || seedVersion.value !== "modsjs-v2-61-preserve-english-names") {
    const statements = [];
    for (const mod of LEGACY_MOD_SEED) {
      const source = {nome:mod.nome,categoria:mod.categoria,descricao:mod.descricao};
      const sourceJson = JSON.stringify(source), sourceHash = await digest("modsjs-v2-61-preserve-english-names|" + sourceJson);
      statements.push(env.DB.prepare(
        "INSERT INTO jmg_legacy_mod_translations(id,source_hash,source_json,translated_json,status,updated_at) VALUES(?,?,?,NULL,'pending',?) " +
        "ON CONFLICT(id) DO UPDATE SET source_hash=excluded.source_hash,source_json=excluded.source_json," +
        "translated_json=CASE WHEN jmg_legacy_mod_translations.source_hash<>excluded.source_hash THEN NULL ELSE jmg_legacy_mod_translations.translated_json END," +
        "status=CASE WHEN jmg_legacy_mod_translations.source_hash<>excluded.source_hash THEN 'pending' ELSE jmg_legacy_mod_translations.status END,updated_at=excluded.updated_at"
      ).bind(mod.id,sourceHash,sourceJson,new Date().toISOString()));
    }
    statements.push(env.DB.prepare("INSERT INTO jmg_translation_meta(key,value) VALUES('legacy_seed_version','modsjs-v2-61-preserve-english-names') ON CONFLICT(key) DO UPDATE SET value=excluded.value"));
    await env.DB.batch(statements);
  }

  const seedVersionGuard = await env.DB.prepare("SELECT value FROM jmg_translation_meta WHERE key='legacy_seed_version'").first();
  const pendingLegacyGuard = await env.DB.prepare("SELECT COUNT(*) AS total FROM jmg_legacy_mod_translations WHERE status<>'done'").first();
  const pendingCommunityGuard = await env.DB.prepare("SELECT id FROM mods WHERE json_extract(payload,'$.translations.en.status') IS NOT 'done' LIMIT 1").first();
  const pendingNoticeGuard = await env.DB.prepare("SELECT n.id FROM notifications n LEFT JOIN jmg_notification_translations t ON t.id=n.id WHERE t.id IS NULL OR t.source_json<>json_object('title',n.title,'body',n.body) LIMIT 1").first();
  const uiStateGuard = await env.DB.prepare("SELECT value FROM jmg_translation_meta WHERE key='ui_warm_cursor'").first();
  if (seedVersionGuard && seedVersionGuard.value === "modsjs-v2-61-preserve-english-names" && Number(pendingLegacyGuard.total||0)===0 && !pendingCommunityGuard && !pendingNoticeGuard && Number(uiStateGuard && uiStateGuard.value || 0)>=UI_WARM_PHRASES.length) return {idle:true,legacyRemaining:0};
  // Recupera um mod comunitário cuja tradução ficou pendente ou foi interrompida.
  const community = await env.DB.prepare(
    "SELECT id,payload FROM mods WHERE json_extract(payload,'$.translations.en.status') IS NOT 'done' ORDER BY id ASC LIMIT 1"
  ).first();
  if (community) {
    const mod = JSON.parse(community.payload || "{}");
    const source = {nome:mod.nome||"",categoria:mod.categoria||"",descricao:mod.descricao||""};
    const result = await translateFields(env,source);
    if (result.pending) return {communityPending:true,code:result.code};
    mod.translations = mod.translations || {};
    mod.translations.en = {status:"done",sourceHash:btoa(unescape(encodeURIComponent(JSON.stringify(source)))),translatedAt:new Date().toISOString(),...result.translated};
    await env.DB.prepare("UPDATE mods SET payload=? WHERE id=?").bind(JSON.stringify(mod),community.id).run();
  }

  // Processa até três mods antigos por execução; os campos concluídos ficam no cache D1.
  // Tradução antecipada dos avisos escritos no painel administrativo.
  let legacyDone = 0;
  let notificationDone = false;
  const notification = await env.DB.prepare(
    "SELECT n.id,n.title,n.body FROM notifications n LEFT JOIN jmg_notification_translations t ON t.id=n.id " +
    "WHERE t.id IS NULL OR t.source_json<>json_object('title',n.title,'body',n.body) ORDER BY n.id LIMIT 1"
  ).first();
  if (notification) {
    const titleResult = notification.title ? await translateOne(env,notification.title) : {translated_text:""};
    if (titleResult.pending) return {legacyDone,notificationPending:true,code:titleResult.code};
    const bodyResult = notification.body ? await translateOne(env,notification.body) : {translated_text:""};
    if (bodyResult.pending) return {legacyDone,notificationPending:true,code:bodyResult.code};
    const sourceJson = JSON.stringify({title:notification.title||"",body:notification.body||""});
    const translatedJson = JSON.stringify({title:titleResult.translated_text||"",body:bodyResult.translated_text||""});
    await env.DB.prepare(
      "INSERT INTO jmg_notification_translations(id,source_json,translated_json,status,updated_at) VALUES(?,?,?,'done',?) " +
      "ON CONFLICT(id) DO UPDATE SET source_json=excluded.source_json,translated_json=excluded.translated_json,status='done',updated_at=excluded.updated_at"
    ).bind(notification.id,sourceJson,translatedJson,new Date().toISOString()).run();
    notificationDone = true;
  }

  if (!community) {
    for (let n=0; n<5; n++) {
      const legacy = await env.DB.prepare("SELECT id,source_hash,source_json FROM jmg_legacy_mod_translations WHERE status<>'done' ORDER BY id LIMIT 1").first();
      if (!legacy) break;
      const source = JSON.parse(legacy.source_json);
      const result = await translateFields(env,source);
      if (result.pending) return {legacyDone,legacyPending:true,code:result.code};
      await env.DB.prepare("UPDATE jmg_legacy_mod_translations SET translated_json=?,source_json='{}',status='done',updated_at=? WHERE id=? AND source_hash=?")
        .bind(JSON.stringify(result.translated),new Date().toISOString(),legacy.id,legacy.source_hash).run();
      legacyDone++;
    }
  }

  const uiVersion = await env.DB.prepare("SELECT value FROM jmg_translation_meta WHERE key='ui_warm_version'").first();
  if (uiVersion?.value !== UI_WARM_VERSION) {
    await env.DB.prepare("INSERT INTO jmg_translation_meta(key,value) VALUES('ui_warm_cursor','0') ON CONFLICT(key) DO UPDATE SET value='0'").run();
    await env.DB.prepare("INSERT INTO jmg_translation_meta(key,value) VALUES('ui_warm_version',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(UI_WARM_VERSION).run();
  }
  // Pré-aquece as frases fixas do site, sem depender da visita de um usuário.
  const meta = await env.DB.prepare("SELECT value FROM jmg_translation_meta WHERE key='ui_warm_cursor'").first();
  let cursor = Math.max(0,Number(meta?.value || 0)), warmed = 0;
  for (let i=0; i<5 && cursor<UI_WARM_PHRASES.length; i++) {
    const phrase = UI_WARM_PHRASES[cursor];
    const result = await translateOne(env,phrase);
    if (result.pending) return {legacyDone,uiWarmed:warmed,code:result.code};
    cursor = cursor + 1;
    warmed++;
  }
  await env.DB.prepare("INSERT INTO jmg_translation_meta(key,value) VALUES('ui_warm_cursor',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(cursor)).run();
  const remaining = await env.DB.prepare("SELECT COUNT(*) AS total FROM jmg_legacy_mod_translations WHERE status<>'done'").first();
  return {communityDone:!!community,legacyDone,notificationDone,uiWarmed:warmed,legacyRemaining:Number(remaining?.total||0)};
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "jmg-translation", provider: "Cloudflare Workers AI", model: "@cf/meta/m2m100-1.2b", languages: ["pt","en"], persistent_cache: "D1", daily_neuron_hard_stop: MAX_DAILY_NEURONS }, 200, origin);
    }
    if (!allowed(origin)) return json({ error: "Origin not allowed" }, 403, origin);
    if (request.method === "GET" && url.pathname === "/notifications") {
      if (!env.DB) return json({ items: [] }, 200, origin);
      const rows = await env.DB.prepare("SELECT id,translated_json FROM jmg_notification_translations WHERE status='done' ORDER BY id DESC LIMIT 100").all();
      return json({ items: (rows.results || []).map(row => ({ id: Number(row.id), status: "done", ...JSON.parse(row.translated_json || "{}") })) }, 200, origin);
    }
    if (request.method === "GET" && url.pathname === "/catalog") {
      if (!env.DB) return json({ error: "Translation storage is not configured." }, 503, origin);
      const rows = await env.DB.prepare("SELECT id,translated_json FROM jmg_legacy_mod_translations WHERE status='done' ORDER BY id").all();
      return json({ items: (rows.results || []).map(row => ({ id: Number(row.id), translations: { en: { status: "done", ...JSON.parse(row.translated_json || "{}") } } })) }, 200, origin);
    }
    if (request.method === "GET" && url.pathname === "/dictionary") {
      if (!env.DB) return json({ error: "Translation storage is not configured." }, 503, origin);
      const rows = await env.DB.prepare("SELECT source_text,translated_text FROM jmg_translation_cache WHERE source_lang='pt' AND target_lang='en' ORDER BY updated_at DESC LIMIT 5000").all();
      return json({ entries: rows.results || [] }, 200, origin);
    }
    if (request.method !== "POST" || !["/translate","/translate-batch"].includes(url.pathname)) return json({ error: "Not found" }, 404, origin);
    if (!env.DB || !env.AI) return json({ error: "Translation service is not configured." }, 503, origin);
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400, origin); }
    const source = String(body?.source_lang || "pt").toLowerCase().split("-")[0], target = String(body?.target_lang || "en").toLowerCase().split("-")[0];
    if (source !== "pt" || target !== "en") return json({ error: "Somente tradução de português para inglês está habilitada." }, 400, origin);
    if (url.pathname === "/translate") {
      const text = String(body?.text || "").trim();
      if (!text || text.length > MAX_TEXT_CHARS) return json({ error: "Text must contain 1 to " + MAX_TEXT_CHARS + " characters" }, 413, origin);
      const result = await translateOne(env, text);
      return json(result, result.pending ? 429 : 200, origin);
    }
    const items = Array.isArray(body?.items) ? body.items : [];
    if (!items.length || items.length > 16) return json({ error: "Envie de 1 a 16 textos por lote." }, 400, origin);
    const clean = []; let total = 0;
    for (let i = 0; i < items.length; i++) {
      const text = String(items[i]?.text || "").trim();
      if (!text || text.length > MAX_TEXT_CHARS) { clean.push({ id: items[i]?.id ?? i, pending: true, code: "INVALID_TEXT" }); continue; }
      total += text.length; clean.push({ id: items[i]?.id ?? i, text });
    }
    if (total > 16000) return json({ error: "O lote excede 16.000 caracteres." }, 413, origin);
    const results = [];
    for (const item of clean) {
      if (!item.text) { results.push(item); continue; }
      const result = await translateOne(env, item.text);
      results.push({ id: item.id, ...result });
      if (result.code === "DAILY_BUDGET" || result.code === "CLOUDFLARE_DAILY_LIMIT") {
        for (const pending of clean.slice(results.length)) results.push({ id: pending.id, pending: true, code: result.code, error: result.error });
        break;
      }
    }
    return json({ results }, 200, origin);
  },
  async scheduled(event, env) {
    const startedAt = new Date().toISOString();
    await env.DB.prepare("INSERT INTO jmg_translation_meta(key,value) VALUES('last_cron_started',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(startedAt).run();
    console.log("[JMG_TRANSLATION_BACKGROUND_START]", event.cron, new Date(event.scheduledTime).toISOString());
    try {
      const result = await runBackground(env);
      await env.DB.prepare("INSERT INTO jmg_translation_meta(key,value) VALUES('last_cron_result',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(JSON.stringify(result || {})).run();
      console.log("[JMG_TRANSLATION_BACKGROUND_DONE]", JSON.stringify(result || {}));
    } catch (error) {
      await env.DB.prepare("INSERT INTO jmg_translation_meta(key,value) VALUES('last_cron_error',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(error?.stack || error).slice(0,1500)).run();
      throw error;
    }
  }
};