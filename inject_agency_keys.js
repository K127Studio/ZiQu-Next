const fs = require('fs'), path = require('path');
const dir = 'messages';

const keys = {
  it: {
    hasAgencyToggle: "🎭 Offri già serate quiz?",
    hasAgencyDesc: "Usi un'agenzia esterna o un animatore",
    agencyCostLabel: "💸 Costo agenzia per serata",
    agencyCostSuffix: "/ serata",
    chartAgency: "Con agenzia esterna",
    chartZiquNet: "ZiQu (Netto, Plan Basic)",
    explanationTitle: "Abbatti i costi, massimizza il coinvolgimento.",
    explanationText: "Le normali agenzie quiz con animatore e pulsantiere possono costare dai 50 ai 350 {currency} a serata. ZiQu elimina questi costi permettendo al tuo stesso staff di condurre il gioco con un semplice tablet, offrendo al contempo un'esperienza infinitamente più coinvolgente.\n\nGrazie all'interfaccia da videogioco, soundtrack immersive e avatar personalizzati, il pubblico non sarà mai stato così partecipe: i giocatori esulteranno vedendo il proprio avatar festeggiare sullo schermo per una risposta esatta, o rideranno quando si arrabbierà per un errore. Un livello di interattività che nessuna agenzia tradizionale può offrirti."
  },
  en: {
    hasAgencyToggle: "🎭 Already hosting quizzes?",
    hasAgencyDesc: "Using an external agency or host",
    agencyCostLabel: "💸 Agency cost per night",
    agencyCostSuffix: "/ night",
    chartAgency: "With external agency",
    chartZiquNet: "ZiQu (Net, Basic Plan)",
    explanationTitle: "Cut costs, maximize engagement.",
    explanationText: "Standard quiz agencies with a host and physical keypads can cost between 50 and 350 {currency} per night. ZiQu eliminates these costs by allowing your own staff to run the game from a tablet, while offering a vastly more engaging experience.\n\nWith a video-game-like interface, immersive soundtracks, and custom avatars, your audience will be instantly hooked: players will cheer when their avatar celebrates on the big screen, and laugh when it looks angry after a wrong answer. A level of interactivity that no traditional agency can match."
  },
  fr: {
    hasAgencyToggle: "🎭 Vous proposez déjà des quiz ?",
    hasAgencyDesc: "Utilisation d'une agence externe",
    agencyCostLabel: "💸 Coût de l'agence par soirée",
    agencyCostSuffix: "/ soirée",
    chartAgency: "Avec agence externe",
    chartZiquNet: "ZiQu (Net, Plan Basic)",
    explanationTitle: "Réduisez les coûts, maximisez l'engagement.",
    explanationText: "Les agences de quiz traditionnelles avec animateurs peuvent coûter entre 50 et 350 {currency} par soirée. ZiQu supprime ces coûts en permettant à votre personnel de gérer le jeu, tout en offrant une expérience bien plus captivante.\n\nAvec une interface façon jeu vidéo, des bandes-son immersives et des avatars personnalisés, le public sera conquis. Les joueurs exulteront en voyant leur avatar célébrer une victoire ou riront de ses grimaces après une erreur. Une interactivité inégalée par les agences classiques."
  },
  es: {
    hasAgencyToggle: "🎭 ¿Ya ofreces noches de quiz?",
    hasAgencyDesc: "Usando una agencia externa o animador",
    agencyCostLabel: "💸 Coste de agencia por noche",
    agencyCostSuffix: "/ noche",
    chartAgency: "Con agencia externa",
    chartZiquNet: "ZiQu (Neto, Plan Basic)",
    explanationTitle: "Reduce costes, maximiza la participación.",
    explanationText: "Las agencias de quiz tradicionales pueden costar entre 50 y 350 {currency} por noche. ZiQu elimina estos gastos permitiendo que tu propio personal dirija el juego, ofreciendo al mismo tiempo una experiencia mucho más inmersiva.\n\nCon una interfaz tipo videojuego, bandas sonoras y avatares personalizados, el público estará cautivado: los jugadores celebrarán al ver su avatar festejar en pantalla, o reirán cuando se enfade por un error. Un nivel de interactividad que ninguna agencia te puede ofrecer."
  },
  de: {
    hasAgencyToggle: "🎭 Bieten Sie bereits Quizze an?",
    hasAgencyDesc: "Nutzung einer externen Agentur",
    agencyCostLabel: "💸 Agenturkosten pro Abend",
    agencyCostSuffix: "/ Abend",
    chartAgency: "Mit externer Agentur",
    chartZiquNet: "ZiQu (Netto, Plan Basic)",
    explanationTitle: "Kosten senken, Engagement maximieren.",
    explanationText: "Normale Quiz-Agenturen mit Moderator können zwischen 50 und 350 {currency} pro Abend kosten. ZiQu eliminiert diese Kosten: Ihr eigenes Personal kann das Spiel leiten, während das Erlebnis viel mitreißender wird.\n\nMit einer Videospiel-ähnlichen Oberfläche, Soundtracks und Avataren wird das Publikum begeistert sein. Spieler jubeln, wenn ihr Avatar auf dem Bildschirm feiert, oder lachen, wenn er sich nach einer falschen Antwort ärgert. Eine Interaktivität, die keine traditionelle Agentur bieten kann."
  },
  zh: {
    hasAgencyToggle: "🎭 已经提供问答活动？",
    hasAgencyDesc: "使用外部机构或主持人",
    agencyCostLabel: "💸 每晚机构成本",
    agencyCostSuffix: "/ 晚",
    chartAgency: "使用外部机构",
    chartZiquNet: "ZiQu (净额，基础计划)",
    explanationTitle: "降低成本，最大化互动。",
    explanationText: "传统的问答机构每晚可能花费 50 到 350 {currency}。ZiQu 允许您的员工通过平板电脑主持游戏，从而消除这些成本，同时提供更吸引人的体验。\n\n凭借类似视频游戏的界面、沉浸式配乐和自定义头像，玩家在看到自己的头像在屏幕上庆祝或因答错而生气时会感到兴奋。这是传统机构无法提供的互动水平。"
  },
  ja: {
    hasAgencyToggle: "🎭 すでにクイズを提供していますか？",
    hasAgencyDesc: "外部機関や司会者を利用している",
    agencyCostLabel: "💸 1泊あたりの機関費用",
    agencyCostSuffix: "/ 夜",
    chartAgency: "外部機関を利用",
    chartZiquNet: "ZiQu（ネット、ベーシックプラン）",
    explanationTitle: "コストを削減し、エンゲージメントを最大化します。",
    explanationText: "従来のクイズ企画会社は1晩あたり50〜350{currency}の費用がかかります。ZiQuでは、スタッフがタブレットからゲームを進行できるため、これらのコストを削減しつつ、はるかに没入感のある体験を提供できます。\n\nビデオゲームのようなUI、サウンドトラック、カスタムアバターにより、プレイヤーは自分のアバターが画面で喜んだり、間違えて怒ったりするのを見て熱狂します。従来の会社にはないインタラクティブな体験です。"
  },
  ko: {
    hasAgencyToggle: "🎭 이미 퀴즈 이벤트를 하고 있나요?",
    hasAgencyDesc: "외부 업체 또는 진행자 이용 중",
    agencyCostLabel: "💸 1회당 대행 비용",
    agencyCostSuffix: "/ 회",
    chartAgency: "외부 업체 이용 시",
    chartZiquNet: "ZiQu (순수익, 베이직 플랜)",
    explanationTitle: "비용은 줄이고, 참여도는 극대화하세요.",
    explanationText: "일반적인 퀴즈 대행업체는 1회당 50~350 {currency}의 비용이 듭니다. ZiQu는 매장 직원이 직접 게임을 진행할 수 있게 하여 이 비용을 없애는 동시에 훨씬 더 몰입감 있는 경험을 제공합니다.\n\n비디오 게임 같은 인터페이스, 사운드트랙, 맞춤형 아바타를 통해 플레이어는 자신의 아바타가 화면에서 기뻐하거나 틀려서 화내는 모습을 보며 열광할 것입니다. 전통적인 업체에서는 경험할 수 없는 상호작용입니다."
  }
};

fs.readdirSync(dir).filter(f => f.endsWith('.json')).forEach(file => {
  const lang = file.replace('.json','');
  const fp = path.join(dir, file);
  const c = JSON.parse(fs.readFileSync(fp,'utf8'));
  if (c.Calculator && keys[lang]) Object.assign(c.Calculator, keys[lang]);
  fs.writeFileSync(fp, JSON.stringify(c,null,2),'utf8');
  console.log('updated ' + file);
});
