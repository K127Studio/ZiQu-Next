const fs = require('fs');
const path = require('path');
const dir = path.join(process.cwd(), 'messages');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'));

const translations = {
  it: {
    paramsTitle: 'Parametri Locale',
    eventsTitle: 'Eventi / Mese',
    optionsTitle: 'Opzioni',
    calcResultMonth: 'Risultato Extra Calcolato (Mese)',
    grossPerNights: 'Lordo, per {nights} serate',
    ziquCostExcluded: 'Costo ZiQu escluso dall\'ammontare',
    whyZiquWins: 'Perché ZiQu sbanca rispetto alle Agenzie?',
    explanationTextDynamic: 'I normali servizi quiz con animatore esterno e pulsantiere in affitto chiedono in media dai {minCost} ai {maxCost} {sym} a serata. ZiQu abbatte alla radice questi costi offrendo un\'esperienza immensamente più coinvolgente: può essere il tuo stesso staff a condurre dal banco, infiammando l\'entusiasmo della tua vera clientela! Le animazioni, gli avatar sullo schermo, i meme reattivi e la colonna sonora da videogioco trattengono le persone molto più a lungo di un vecchio quiz testuale, traducendosi in scontrini medi sbalorditivi.',
    sourceNoteMath: '* Le stime sono proiezioni matematiche e possono variare in base al listino specifico.'
  },
  en: {
    paramsTitle: 'Venue Parameters',
    eventsTitle: 'Events / Month',
    optionsTitle: 'Options',
    calcResultMonth: 'Estimated Extra Revenue (Monthly)',
    grossPerNights: 'Gross, for {nights} nights',
    ziquCostExcluded: 'ZiQu cost excluded from the amount',
    whyZiquWins: 'Why does ZiQu crush external agencies?',
    explanationTextDynamic: 'Standard quiz services with an external host and rented buzzers typically ask for {minCost} to {maxCost} {sym} per night on average. ZiQu completely eliminates these costs by offering a vastly more engaging experience: your own staff can host from the counter, setting your actual customers on fire! The animations, on-screen avatars, reactive memes, and videogame soundtracks keep people hooked for much longer than a boring text quiz, leading to jaw-dropping average checks.',
    sourceNoteMath: '* Estimates are mathematical projections and may vary depending on the specific menu.'
  },
  es: {
    paramsTitle: 'Parámetros del Local',
    eventsTitle: 'Eventos / Mes',
    optionsTitle: 'Opciones',
    calcResultMonth: 'Ingreso Extra Estimado (Mensual)',
    grossPerNights: 'Bruto, por {nights} noches',
    ziquCostExcluded: 'Costo de ZiQu excluido del total',
    whyZiquWins: '¿Por qué ZiQu arrasa con las agencias externas?',
    explanationTextDynamic: 'Los servicios de quiz normales con un presentador externo y pulsadores alquilados piden de media entre {minCost} y {maxCost} {sym} por noche. ZiQu elimina estos costos de raíz ofreciendo una experiencia inmensamente más atractiva: ¡tu propio personal puede presentar desde la barra, encendiendo el entusiasmo de tus verdaderos clientes! Las animaciones, los avatares en pantalla, los memes reactivos y la banda sonora de videojuego retienen a las personas mucho más tiempo que un viejo quiz de texto, traduciéndose en tickets medios asombrosos.',
    sourceNoteMath: '* Las estimaciones son proyecciones matemáticas y pueden variar según el listado específico.'
  },
  fr: {
    paramsTitle: 'Paramètres du Lieu',
    eventsTitle: 'Événements / Mois',
    optionsTitle: 'Options',
    calcResultMonth: 'Revenu Supplémentaire Estimé (Mensuel)',
    grossPerNights: 'Brut, pour {nights} soirées',
    ziquCostExcluded: 'Coût ZiQu exclu du montant',
    whyZiquWins: 'Pourquoi ZiQu surpasse-t-il les agences externes ?',
    explanationTextDynamic: 'Les services de quiz standards avec un animateur externe et des buzzers en location demandent en moyenne de {minCost} à {maxCost} {sym} par soirée. ZiQu supprime radicalement ces coûts en offrant une expérience immensément plus captivante : c\'est votre propre personnel qui peut animer depuis le comptoir, enflammant l\'enthousiasme de votre vraie clientèle ! Les animations, les avatars à l\'écran, les mèmes réactifs et la bande-son de jeu vidéo retiennent les gens beaucoup plus longtemps qu\'un vieux quiz textuel, se traduisant par des additions moyennes stupéfiantes.',
    sourceNoteMath: '* Les estimations sont des projections mathématiques et peuvent varier selon la carte spécifique.'
  },
  de: {
    paramsTitle: 'Veranstaltungsort-Parameter',
    eventsTitle: 'Events / Monat',
    optionsTitle: 'Optionen',
    calcResultMonth: 'Geschätzter Extra-Umsatz (Monatlich)',
    grossPerNights: 'Brutto, für {nights} Nächte',
    ziquCostExcluded: 'ZiQu-Kosten nicht im Betrag enthalten',
    whyZiquWins: 'Warum stellt ZiQu externe Agenturen in den Schatten?',
    explanationTextDynamic: 'Normale Quiz-Dienste mit externem Moderator und gemieteten Buzzern verlangen im Durchschnitt {minCost} bis {maxCost} {sym} pro Abend. ZiQu beseitigt diese Kosten komplett und bietet ein ungemein fesselnderes Erlebnis: Ihr eigenes Personal kann vom Tresen aus moderieren und die Begeisterung Ihrer echten Kundschaft entfachen! Die Animationen, On-Screen-Avatare, reaktiven Memes und der Videospiel-Soundtrack fesseln die Leute viel länger als ein altes Text-Quiz, was zu atemberaubenden Durchschnittsbons führt.',
    sourceNoteMath: '* Schätzungen sind mathematische Projektionen und können je nach spezifischer Preisliste variieren.'
  },
  ja: {
    paramsTitle: '会場パラメータ',
    eventsTitle: 'イベント / 月',
    optionsTitle: 'オプション',
    calcResultMonth: '推定追加収益（月間）',
    grossPerNights: '総額、{nights}夜間',
    ziquCostExcluded: 'ZiQuの費用は金額から除外されています',
    whyZiquWins: 'ZiQuが外部エージェンシーを圧倒する理由とは？',
    explanationTextDynamic: '外部の司会者やレンタルブザーを使用する通常のクイズサービスは、1晩あたり平均で{minCost}〜{maxCost}{sym}を請求します。ZiQuはこれらのコストを根本から削減し、圧倒的に魅力的な体験を提供します。あなた自身のスタッフがカウンターから進行を務め、本当の顧客の熱狂に火をつけることができます！アニメーション、画面上のアバター、反応するミーム、ビデオゲームのサウンドトラックは、古いテキストクイズよりもはるかに長く人々を引き留め、驚くべき平均客単価につながります。',
    sourceNoteMath: '* 見積もりは数学的な予測であり、特定のメニュー価格によって異なる場合があります。'
  },
  zh: {
    paramsTitle: '场地参数',
    eventsTitle: '每月活动',
    optionsTitle: '选项',
    calcResultMonth: '预计额外收入（每月）',
    grossPerNights: '总计，对于 {nights} 晚',
    ziquCostExcluded: 'ZiQu 的费用未包含在金额中',
    whyZiquWins: '为什么 ZiQu 能击败外部代理商？',
    explanationTextDynamic: '配备外部主持人和租用抢答器的常规测验服务平均每晚收费 {minCost} 到 {maxCost} {sym}。ZiQu 从根本上削减了这些成本，同时提供了更具吸引力的体验：您自己的员工可以在吧台前主持，点燃您真正客户的热情！动画、屏幕上的化身、交互式模因和电子游戏配乐能吸引人们比老式文本测验停留更长的时间，从而带来惊人的平均客单价。',
    sourceNoteMath: '* 估算为数学预测，可能会因具体菜单价格而异。'
  },
  ko: {
    paramsTitle: '매장 매개변수',
    eventsTitle: '이벤트 / 월',
    optionsTitle: '옵션',
    calcResultMonth: '예상 추가 수익 (월간)',
    grossPerNights: '총액, {nights}일 밤 동안',
    ziquCostExcluded: '총액에서 ZiQu 비용 제외',
    whyZiquWins: 'ZiQu가 외부 대행사를 압도하는 이유는 무엇일까요?',
    explanationTextDynamic: '외부 진행자와 대여용 버저를 사용하는 일반 퀴즈 서비스는 하룻밤에 평균 {minCost} ~ {maxCost}{sym}를 요구합니다. ZiQu는 이러한 비용을 근본적으로 낮추면서 훨씬 더 매력적인 경험을 제공합니다. 여러분의 직원이 직접 카운터에서 진행하여 실제 고객의 열광을 이끌어낼 수 있습니다! 애니메이션, 화면 상의 아바타, 반응형 밈, 비디오 게임 사운드트랙은 오래된 텍스트 퀴즈보다 훨씬 더 오랫동안 사람들의 발길을 머물게 하여 놀라운 평균 객단가로 이어집니다.',
    sourceNoteMath: '* 추정치는 수학적 예측이며 특정 메뉴 가격에 따라 다를 수 있습니다.'
  }
};

for (const f of files) {
  const p = path.join(dir, f);
  const data = JSON.parse(fs.readFileSync(p, 'utf8'));
  const loc = f.replace('.json', '');
  const t = translations[loc] || translations['en'];
  
  if (data.Calculator) {
    data.Calculator.paramsTitle = t.paramsTitle;
    data.Calculator.eventsTitle = t.eventsTitle;
    data.Calculator.optionsTitle = t.optionsTitle;
    data.Calculator.calcResultMonth = t.calcResultMonth;
    data.Calculator.grossPerNights = t.grossPerNights;
    data.Calculator.ziquCostExcluded = t.ziquCostExcluded;
    data.Calculator.whyZiquWins = t.whyZiquWins;
    data.Calculator.explanationTextDynamic = t.explanationTextDynamic;
    data.Calculator.sourceNoteMath = t.sourceNoteMath;
  }
  
  fs.writeFileSync(p, JSON.stringify(data, null, 2) + '\n');
}

console.log('Update Complete!');
