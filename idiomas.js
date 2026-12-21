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
    "Últimos mods": "Latest Mods",
    // Auditoria de tradução 21/12/2026: textos que faltavam nas páginas e no JS.
    "Mods de Skyrim para PS3 e Xbox 360 - Download | Jogos Mods Global": "Skyrim Mods for PS3 and Xbox 360 - Download | Jogos Mods Global",
    "Todos os Mods de Skyrim para PS3 - Download Grátis | Jogos Mods Global": "All Skyrim Mods for PS3 - Free Download | Jogos Mods Global",
    "Navegação principal": "Main navigation",
    "Navegação": "Navigation",
    "Informações": "Information",
    "❤️ Apoiar": "❤️ Support",
    "Apoiar": "Support",
    "Categorias rápidas": "Quick categories",
    "Missões": "Quests",
    "Todas →": "All →",
    "Ver todas →": "View all →",
    "Mods convertidos, otimizados e testados para a melhor experiência nos consoles.": "Converted, optimized and tested mods for the best experience on consoles.",
    "Mods convertidos e otimizados para Skyrim Legendary Edition no PS3 e Xbox 360.": "Converted and optimized mods for Skyrim Legendary Edition on PS3 and Xbox 360.",
    "Mods convertidos e otimizados para Skyrim Legendary Edition no PlayStation 3.": "Converted and optimized mods for Skyrim Legendary Edition on PlayStation 3.",
    "Mods de Skyrim Legendary Edition convertidos para PlayStation 3 e Xbox 360, com download gratuito.": "Skyrim Legendary Edition mods converted for PlayStation 3 and Xbox 360, with free downloads.",
    "Painel administrativo": "Admin panel",
    "Favoritos": "Favorites",
    "Tutoriais": "Tutorials",
    "Contato": "Contact",
    "Mods em Destaque": "Featured Mods",
    "Últimos Mods": "Latest Mods",
    "VER MOD": "VIEW MOD",
    "Ler mais": "Read more",
    "Mostrar menos": "Show less",
    "Ver mod →": "View mod →",
    "NOVO": "NEW",
    "Novo": "New",
    "ATUALIZADO": "UPDATED",
    "☆ Favoritar": "☆ Favorite",
    "★ Favorito": "★ Favorited",
    "↗ Compartilhar": "↗ Share",
    "✓ Link copiado": "✓ Link copied",
    "✕ Fechar": "✕ Close",
    "⬇ Baixar mod": "⬇ Download mod",
    "Voltar ao topo": "Back to top",
    "Carregando mods": "Loading mods",
    "Carregando mods…": "Loading mods…",
    "Outros mods desta categoria": "Other mods in this category",
    "Sem acesso": "No access",
    "Armas": "Weapons",
    "Multi categoria": "Multi-category",
    "Gameplay": "Gameplay",
    "Texturas e modelos": "Textures & Models",
    "Sons e Músicas": "Sounds & Music",
    "Personalização": "Customization",
    "Dependências": "Dependencies",
    "Imersao": "Immersion",
    "Animacoes": "Animations",
    "Missoes e Aventuras": "Quests & Adventures",
    "Construcoes e Casas": "Buildings & Houses",
    "Graficos": "Graphics",
    "Racas e Habilidades": "Races & Skills",
    "Armaduras (F/M)": "Armor (F/M)",
    "Seguidores": "Followers",
    "Companheiros": "Companions",
    "Missões e aventuras": "Quests & Adventures",
    "Construções": "Buildings",
    "Casas": "Houses",
    "1 · PREPARANDO": "1 · PREPARING",
    "2 · LIBERAR": "2 · UNLOCK",
    "3 · BAIXAR": "3 · DOWNLOAD",
    "Quase lá!": "Almost there!",
    "Seu link está sendo preparado.": "Your link is being prepared.",
    "❤️ Apoiar PIX": "❤️ Support via PIX",
    "💛 Bloqueador de anúncios detectado": "💛 Ad blocker detected",
    "Os anúncios leves desta tela ajudam a manter o site no ar. Se puder, desative o bloqueador aqui — seu download": "The light ads on this screen help keep the site online. If you can, disable your ad blocker here — your download",
    "não": "won't",
    "fica travado de qualquer forma.": "be blocked either way.",
    "Agora não": "Not now",
    "Bloqueador de anúncios detectado": "Ad blocker detected",
    "Os anúncios leves desta tela ajudam a manter o Jogos Mods Global no ar e trazer mais mods. Para continuar para o download, desative o bloqueador de anúncios neste site.": "The light ads on this screen help keep Jogos Mods Global online and bring more mods. To continue to your download, disable your ad blocker on this site.",
    "1 · Desative o bloqueador de anúncios neste site": "1 · Disable your ad blocker on this site",
    "2 · Recarregue a página para liberar o download": "2 · Reload the page to unlock your download",
    "✅ Já desativei, recarregar": "✅ I disabled it, reload",
    "O download libera automaticamente ao fim da contagem.": "The download unlocks automatically when the countdown ends.",
    "CONTINUAR PARA O DOWNLOAD": "CONTINUE TO DOWNLOAD",
    "Download registrado! Abrindo o arquivo…": "Download registered! Opening the file…",
    "Pronto! O link original do download está liberado.": "Done! The original download link is unlocked.",
    "Link de download inválido ou ausente. Volte à página do mod e tente novamente.": "Invalid or missing download link. Go back to the mod page and try again.",
    "Não foi possível confirmar sua sessão para registrar a contagem. O download será aberto.": "We couldn't confirm your session to register the count. The download will open anyway.",
    "Não foi possível registrar este download.": "We couldn't register this download.",
    "Abrir anúncio patrocinado em nova aba": "Open sponsored ad in a new tab",
    "Voltar aos mods": "Back to mods",
    "Apoiar o projeto — Jogos Mods Global": "Support the project — Jogos Mods Global",
    "❤️ Apoiar o projeto": "❤️ Support the project",
    "O Jogos Mods Global é mantido pela comunidade. Qualquer valor via PIX ajuda a manter o site e trazer mais mods. Obrigado!": "Jogos Mods Global is maintained by the community. Any amount via PIX helps keep the site running and bring more mods. Thank you!",
    "Nome:": "Name:",
    "Copiar chave PIX": "Copy PIX key",
    "✅ Chave copiada!": "✅ Key copied!",
    "← Voltar ao site": "← Back to the site",
    "Etapas do envio": "Submission steps",
    "Selecione a categoria...": "Select a category...",
    "Outra (criar)": "Other (create)",
    "Nome da nova categoria": "New category name",
    "Escolha uma categoria existente para evitar duplicadas. Se nenhuma servir, use “Outra (criar)”.": "Choose an existing category to avoid duplicates. If none fits, use “Other (create)”.",
    "Buscar categoria": "Search category",
    "Buscar nos meus envios...": "Search my submissions...",
    "Buscar nos meus envios": "Search my submissions",
    "Filtrar por status": "Filter by status",
    "Todos os status": "All statuses",
    "Rejeitado": "Rejected",
    "Mostrar mais": "Show more",
    "A galeria aceita no máximo 8 imagens somando arquivos e links.": "The gallery accepts at most 8 images, counting files and links.",
    "Adicione pelo menos um link de download.": "Add at least one download link.",
    "Cada link precisa pertencer a uma plataforma selecionada.": "Each link must belong to a selected platform.",
    "Com dublagem PT-BR": "With PT-BR voice acting",
    "Sem dublagem": "No voice acting",
    "Confira os links de download.": "Check the download links.",
    "Confira os links dos patches: use um endereço HTTP ou HTTPS válido.": "Check the patch links: use a valid HTTP or HTTPS address.",
    "ENVIANDO...": "SENDING...",
    "Entre no perfil para consultar seus envios.": "Sign in to your profile to check your submissions.",
    "Entre ou crie um perfil antes de enviar.": "Sign in or create a profile before submitting.",
    "Enviando imagens...": "Uploading images...",
    "Enviando seu mod...": "Submitting your mod...",
    "Escolha uma imagem de capa ou informe o link.": "Choose a cover image or provide the link.",
    "Este envio não foi aprovado. Confira as orientações ou fale com a administração.": "This submission was not approved. Check the guidelines or contact the administration.",
    "Este mod já foi aprovado e está disponível conforme a publicação.": "This mod has already been approved and is available as published.",
    "Falha ao buscar categorias": "Failed to load categories",
    "Idioma / país": "Language / country",
    "Informe nome e senha.": "Enter your username and password.",
    "Link da imagem da galeria": "Gallery image link",
    "Mod enviado para aprovação! Ele aparecerá publicamente depois da revisão do ADM.": "Mod submitted for approval! It will appear publicly after admin review.",
    "Mod sem nome": "Unnamed mod",
    "Nenhuma categoria parecida encontrada.": "No similar category found.",
    "Nome do botão": "Button name",
    "Não encontramos uma categoria parecida. Se ela realmente for diferente, você pode usar este nome como nova categoria.": "We didn't find a similar category. If it really is different, you can use this name as a new category.",
    "Não foi possível carregar seus envios.": "We couldn't load your submissions.",
    "Não foi possível consultar seus envios.": "We couldn't check your submissions.",
    "Não foi possível entrar.": "We couldn't sign you in.",
    "Não foi possível enviar as imagens": "We couldn't upload the images",
    "Não foi possível publicar": "We couldn't publish",
    "O limite é de 8 imagens na galeria.": "The gallery limit is 8 images.",
    "Perfil criado com sucesso!": "Profile created successfully!",
    "Plataforma deste link *": "Platform for this link *",
    "Se o problema continuar, saia do perfil e entre novamente.": "If the problem continues, sign out and sign in again.",
    "Selecione ou informe a categoria principal.": "Select or enter the main category.",
    "Selecione pelo menos uma plataforma.": "Select at least one platform.",
    "Seu mod foi recebido e está aguardando a análise da administração.": "Your mod was received and is awaiting admin review.",
    "Título do detalhe (ex.: Instalação)": "Detail title (e.g.: Installation)",
    "Verifique sua conexão e tente novamente.": "Check your connection and try again.",
    "Versão do patch": "Patch version",
    "Você selecionou mais de 8 imagens. Remova alguns arquivos ou links.": "You selected more than 8 images. Remove some files or links.",
    "Nenhum arquivo selecionado ainda.": "No file selected yet.",
    "Consultando...": "Checking...",
    "Buscando seus mods...": "Loading your mods...",
    "🌐 Outro idioma": "🌐 Other language",
    "Entrar / Criar perfil": "Sign in / Create profile",
    "Fazer login novamente": "Sign in again",
    "Faça login para liberar os links de download.": "Sign in to unlock the download links.",
    "Entre na sua conta para liberar os downloads.": "Sign in to your account to unlock the downloads.",
    "Sua sessão expirou. Entre novamente.": "Your session expired. Sign in again.",
    "Sessão expirada": "Session expired",
    "Escolha a plataforma para baixar": "Choose the platform to download",
    "Plataforma do download": "Download platform",
    "Nenhum download cadastrado para esta plataforma.": "No download registered for this platform.",
    "Não foi possível liberar os downloads.": "We couldn't unlock the downloads.",
    "Não foi possível carregar": "We couldn't load",
    "Não foi possível carregar este mod": "We couldn't load this mod",
    "Erro desconhecido ao consultar a API.": "Unknown error while contacting the API.",
    "A conexão com o catálogo da comunidade falhou. Verifique sua internet e tente novamente.": "The connection to the community catalog failed. Check your internet and try again.",
    "Tentar novamente": "Try again",
    "Imagem ampliada": "Enlarged image",
    "Próxima foto": "Next photo",
    "Foto anterior": "Previous photo",
    "Cor do site:": "Site color:",
    "Digite o que você quer que o mod faça.": "Type what you want the mod to do.",
    "Limpar busca e filtros": "Clear search and filters",
    "Nenhum mod encontrado para essa busca/filtro.": "No mods found for this search/filter.",
    "Mais baixados": "Most downloaded",
    "Data (mais novos)": "Date (newest first)",
    "Link de download atualizado nos últimos 7 dias": "Download link updated in the last 7 days",
    "Mod de Skyrim Legendary Edition para PlayStation 3.": "Skyrim Legendary Edition mod for PlayStation 3.",
    "Atualizado:": "Updated:",
    "Tamanho:": "Size:",
    "Compatível com mod": "Compatible with mod",
    "🌐 Traduções e patches": "🌐 Translations & patches",
    "Tradução": "Translation",
    "Baixar patch": "Download patch",
    "Baixe o mod original acima e aplique somente o patch do idioma desejado.": "Download the original mod above and apply only the patch for your language.",
    "Baixe o mod original acima e, se quiser, aplique apenas o patch do idioma desejado.": "Download the original mod above and, if you want, apply only the patch for your language.",
    "⚠️ Requisitos antes de instalar": "⚠️ Requirements before installing",
    "Este mod depende dos seguintes arquivos. Instale-os primeiro para evitar erros ou incompatibilidades:": "This mod depends on the following files. Install them first to avoid errors or incompatibilities:",
    "O aviso é informativo; o download do mod continua disponível.": "This notice is informational; the mod download remains available.",
    "Instalação:": "Installation:",
    "Vídeo do mod": "Mod video",
    "Tipo": "Type",
    "Forjável": "Forgeable",
    "Corpo": "Body",
    "Quantidade": "Quantity",
    "Escola": "School",
    "Custo": "Cost",
    "Vendedor": "Vendor",
    "Classe": "Class",
    "+18 • CONTEÚDO ADULTO": "+18 • ADULT CONTENT",
    "Contagens indisponíveis": "Counts unavailable",
    "Qual é a sua plataforma?": "What is your platform?",
    "Selecionar plataforma": "Select platform",
    "Todas as plataformas": "All platforms",
    "🔒 Acesso ao catálogo": "🔒 Catalog access",
    "Digite a senha encontrada no vídeo": "Enter the password from the video",
    "Desbloquear catálogo": "Unlock catalog",
    "Senha incorreta": "Incorrect password",
    "Verificando senha…": "Checking password…",
    "Falha ao verificar senha": "Failed to verify password",
    "Não foi possível consultar o bloqueio": "We couldn't check the lock",
    "PARTICIPE DA COMUNIDADE": "JOIN THE COMMUNITY",
    "Participar agora": "Join now",
    "Queremos saber sua opinião! Vote na enquete do Jogos Mods Global.": "We want your opinion! Vote in the Jogos Mods Global poll.",
    "Escolha uma opção e confirme seu voto.": "Choose an option and confirm your vote.",
    "Selecione uma opção antes de votar.": "Select an option before voting.",
    "Ver resultados": "See results",
    "Não foi possível carregar a enquete agora.": "We couldn't load the poll right now.",
    "Não foi possível votar.": "We couldn't register your vote.",
    "Novidade no Jogos Mods Global": "News from Jogos Mods Global",
    "Permissão de notificação não concedida.": "Notification permission not granted.",
    "Notificações push ainda não estão configuradas no servidor.": "Push notifications are not set up on the server yet.",
    "Não foi possível remover o registro deste aparelho.": "We couldn't remove this device's registration.",
    "✈️ Entrar no Telegram": "✈️ Join on Telegram",
    "▶️ YouTube @jogos-mods-global": "▶️ YouTube @jogos-mods-global",
    "💬 Entrar no grupo do WhatsApp": "💬 Join the WhatsApp group",
    "Assistir: Como instalar mods no PS3": "Watch: How to install mods on PS3",
    "Assistir: Configurações essenciais dos programas": "Watch: Essential program settings",
    "Assistir: Como otimizar seus mods pro PS3": "Watch: How to optimize your mods for PS3",
    "Assistir: Como converter vozes, sons e animações": "Watch: How to convert voices, sounds and animations",
    "Assistir: Como converter mods com arquivos LIP soltos": "Watch: How to convert mods with loose LIP files",
    "Assistir: Como extrair arquivos BSA": "Watch: How to extract BSA files",
    "Assistir: Como usar o TS5 para converter mods": "Watch: How to use TS5 to convert mods",
    "Assistir: Converter os mods": "Watch: Converting the mods",
    "Inicio": "Home",
    "Raças": "Races",
    "Ganho de FPS": "FPS gain",
    "Perfil": "Profile",
    "⌂ Início": "⌂ Home",
    "Cabelos": "Hair", "Maga": "Mage", "Guerreira": "Warrior", "Arqueira": "Archer", "Nórdica": "Nord",
    "Leve": "Light", "Pesada": "Heavy", "Roupa": "Clothing", "Armadura leve": "Light armor", "Armadura pesada": "Heavy armor",
    "Alteração": "Alteration", "Conjuração": "Conjuration", "Destruição": "Destruction", "Restauração": "Restoration", "Ilusão": "Illusion",
    "Como usar": "How to use", "Efeito": "Effect", "Requisitos": "Requirements", "Fabricação": "Crafting", "Como obter": "How to obtain",
    "Onde comprar": "Where to buy", "Onde encontrar": "Where to find", "Localização": "Location", "Localizacao": "Location",
    "Gênero": "Gender", "Genero": "Gender", "Forjável": "Forgeable", "Forjavel": "Forgeable", "Duração": "Duration", "Duracao": "Duration",
    "Também aparece em": "Also appears in", "Detalhes": "Details", "Tipo": "Type", "Classe": "Class", "Casamento": "Marriage",
    "Sim": "Yes", "Não": "No", "Feminino": "Female", "Masculino": "Male", "Ambos": "Both",
    "Não foi possível liberar os downloads": "We couldn't unlock the downloads"
  };
  // Textos dinâmicos com números/nomes no meio (contadores, saudações, avisos).
  var PATTERN_TRANSLATIONS = [
    [/^Mostrando (\d+) de (\d+) mods · continue rolando$/, "Showing $1 of $2 mods · keep scrolling"],
    [/^(\d+) mod\(s\) encontrado\(s\)$/, "$1 mod(s) found"],
    [/^(\d+) arquivo\(s\) selecionado\(s\)\.$/, "$1 file(s) selected."],
    [/^Enviado em: (.+)$/, "Submitted on: $1"],
    [/^Olá, (.+)!$/, "Hello, $1!"],
    [/^Categoria selecionada: (.+)$/, "Selected category: $1"],
    [/^Usar “(.+)” como nova categoria$/, "Use “$1” as a new category"],
    [/^Campos de (.+)$/, "Fields for $1"],
    [/^\(filtrado de (\d+)\)$/, "(filtered from $1)"],
    [/^Novo mod publicado: (.+)$/, "New mod published: $1"],
    [/^Mod atualizado: (.+)$/, "Updated mod: $1"],
    [/^Não foi possível registrar este aparelho \(HTTP (.+)\)\.$/, "We couldn't register this device (HTTP $1)."],
    [/\(\s*convertido por:?\s*([^)]*)\)/i, "(converted by: $1)"],
    [/convertido por:?\s+(.+)$/i, "converted by $1"],
    [/^Não foi possível atualizar a contagem \((.+)\)\. Abrindo o arquivo…$/, "We couldn't update the count ($1). Opening the file…"]
  ];
  function translateKnown(text) {
    var key = String(text || "").trim();
    if (Object.prototype.hasOwnProperty.call(STATIC_TRANSLATIONS, key)) return STATIC_TRANSLATIONS[key];
    for (var i = 0; i < PATTERN_TRANSLATIONS.length; i++) {
      if (PATTERN_TRANSLATIONS[i][0].test(key)) return key.replace(PATTERN_TRANSLATIONS[i][0], PATTERN_TRANSLATIONS[i][1]);
    }
    return null;
  }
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
    var knownStatic = translateKnown(key);
    if (isEnglish() && knownStatic) { applyTarget(target, key, knownStatic); return; }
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
    var isModDetail = !!(detailNode && detailNode.closest && detailNode.closest("#mod-detalhes-adicionais,.mod-detalhes-adicionais,.tabela-mod,.mod-detail-breadcrumb,.community-desc"));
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
    if (!isEnglish() || !node) return false;
    var translated = translateKnown(original);
    if (!translated) return false;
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
        var knownAttr = value && isEnglish() ? translateKnown(value) : null;
        if (knownAttr) {
          var translatedNames = translatedAttributes.get(element) || new Set();
          translatedNames.add(name);
          translatedAttributes.set(element, translatedNames);
          element.setAttribute(name, knownAttr);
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
        if (!Object.prototype.hasOwnProperty.call(STATIC_TRANSLATIONS, source)) cache[entry.source_text] = translated;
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