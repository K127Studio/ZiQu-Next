const fs = require('fs');
const path = require('path');

const messagesDir = path.join(__dirname, 'messages');
const files = fs.readdirSync(messagesDir).filter(f => f.endsWith('.json'));

// Extra keys to add to WhyZiQu namespace
const extraKeys = {
    "en": {
        "badge": "For Venue Owners",
        "dataBadge": "Verified Data — Industry 2025-2026",
        "featuresTitle": "Everything you need.",
        "featuresHighlight": "Nothing more.",
        "viewPlansBtn": "View Plans",
        "startFree": "Start for Free",
        "navPlans": "Plans",
        "stats": {
            "footfall": "Footfall",
            "dwellTime": "Dwell Time",
            "revenue": "Revenue",
            "loyalty": "Loyalty"
        },
        "footfallLabels": {
            "traffic": "Increased Footfall",
            "dwell": "Dwell Time",
            "loyalty": "Customer Loyalty"
        },
        "consumptionLabels": {
            "total": "Total Sales",
            "drinks": "Drink Sales",
            "avgCheck": "Avg. Check / Table"
        },
        "cta2": {
            "headline": "Ready to",
            "headlineHighlight": "Start?",
            "desc": "Join hundreds of venues already transforming their nights with ZiQu.",
            "startFree": "Start for Free",
            "viewPlans": "View Plans",
            "guarantee1": "5-min setup",
            "guarantee2": "No hardware",
            "guarantee3": "Cancel anytime"
        }
    },
    "it": {
        "badge": "Per i Proprietari di Locali",
        "dataBadge": "Dato Vero — Industry Data 2025-2026",
        "featuresTitle": "Tutto quello che ti serve.",
        "featuresHighlight": "Niente di più.",
        "viewPlansBtn": "Vedi i Piani",
        "startFree": "Inizia Gratis",
        "navPlans": "Piani",
        "stats": {
            "footfall": "Affluenza",
            "dwellTime": "Permanenza",
            "revenue": "Ricavi",
            "loyalty": "Fidelizzazione"
        },
        "footfallLabels": {
            "traffic": "Incremento Affluenza",
            "dwell": "Tempo di Permanenza",
            "loyalty": "Fidelizzazione Clienti"
        },
        "consumptionLabels": {
            "total": "Vendite Totali",
            "drinks": "Vendita Bevande",
            "avgCheck": "Scontrino Medio / Tavolo"
        },
        "cta2": {
            "headline": "Pronto a",
            "headlineHighlight": "Iniziare?",
            "desc": "Unisciti a centinaia di locali che stanno già trasformando le loro serate con ZiQu.",
            "startFree": "Inizia Gratuitamente",
            "viewPlans": "Vedi i Piani",
            "guarantee1": "Setup in 5 minuti",
            "guarantee2": "Nessun hardware",
            "guarantee3": "Cancella quando vuoi"
        }
    },
    "fr": {
        "badge": "Pour les Propriétaires",
        "dataBadge": "Données vérifiées — Industrie 2025-2026",
        "featuresTitle": "Tout ce dont vous avez besoin.",
        "featuresHighlight": "Rien de plus.",
        "viewPlansBtn": "Voir les Plans",
        "startFree": "Commencer Gratuitement",
        "navPlans": "Plans",
        "stats": {
            "footfall": "Fréquentation",
            "dwellTime": "Durée",
            "revenue": "Revenus",
            "loyalty": "Fidélité"
        },
        "footfallLabels": {
            "traffic": "Hausse de Fréquentation",
            "dwell": "Durée de Séjour",
            "loyalty": "Fidélisation Client"
        },
        "consumptionLabels": {
            "total": "Ventes Totales",
            "drinks": "Ventes Boissons",
            "avgCheck": "Panier Moyen / Table"
        },
        "cta2": {
            "headline": "Prêt à",
            "headlineHighlight": "Commencer?",
            "desc": "Rejoignez des centaines d'établissements qui transforment déjà leurs soirées avec ZiQu.",
            "startFree": "Commencer Gratuitement",
            "viewPlans": "Voir les Plans",
            "guarantee1": "Mise en place en 5 min",
            "guarantee2": "Aucun matériel",
            "guarantee3": "Annulez à tout moment"
        }
    },
    "es": {
        "badge": "Para Dueños de Locales",
        "dataBadge": "Dato Verificado — Industria 2025-2026",
        "featuresTitle": "Todo lo que necesitas.",
        "featuresHighlight": "Nada más.",
        "viewPlansBtn": "Ver Planes",
        "startFree": "Empieza Gratis",
        "navPlans": "Planes",
        "stats": {
            "footfall": "Afluencia",
            "dwellTime": "Estancia",
            "revenue": "Ingresos",
            "loyalty": "Fidelización"
        },
        "footfallLabels": {
            "traffic": "Incremento de Afluencia",
            "dwell": "Tiempo de Estancia",
            "loyalty": "Fidelización de Clientes"
        },
        "consumptionLabels": {
            "total": "Ventas Totales",
            "drinks": "Venta de Bebidas",
            "avgCheck": "Ticket Medio / Mesa"
        },
        "cta2": {
            "headline": "¿Listo para",
            "headlineHighlight": "Empezar?",
            "desc": "Únete a cientos de locales que ya están transformando sus noches con ZiQu.",
            "startFree": "Empieza Gratuitamente",
            "viewPlans": "Ver Planes",
            "guarantee1": "Configuración en 5 min",
            "guarantee2": "Sin hardware",
            "guarantee3": "Cancela cuando quieras"
        }
    },
    "de": {
        "badge": "Für Gastronomiebetriebe",
        "dataBadge": "Verifizierte Daten — Branche 2025-2026",
        "featuresTitle": "Alles, was Sie brauchen.",
        "featuresHighlight": "Nicht mehr.",
        "viewPlansBtn": "Pläne ansehen",
        "startFree": "Kostenlos starten",
        "navPlans": "Pläne",
        "stats": {
            "footfall": "Frequenz",
            "dwellTime": "Verweildauer",
            "revenue": "Umsatz",
            "loyalty": "Treue"
        },
        "footfallLabels": {
            "traffic": "Frequenzanstieg",
            "dwell": "Verweildauer",
            "loyalty": "Kundentreue"
        },
        "consumptionLabels": {
            "total": "Gesamtumsatz",
            "drinks": "Getränkeumsatz",
            "avgCheck": "Ø Bon / Tisch"
        },
        "cta2": {
            "headline": "Bereit zum",
            "headlineHighlight": "Loslegen?",
            "desc": "Schließen Sie sich Hunderten von Venues an, die ihre Abende mit ZiQu bereits transformieren.",
            "startFree": "Kostenlos starten",
            "viewPlans": "Pläne ansehen",
            "guarantee1": "Setup in 5 Min.",
            "guarantee2": "Keine Hardware",
            "guarantee3": "Jederzeit kündbar"
        }
    },
    "zh": {
        "badge": "为场所业主而生",
        "dataBadge": "真实数据 — 行业 2025-2026",
        "featuresTitle": "所有您需要的功能。",
        "featuresHighlight": "仅此而已。",
        "viewPlansBtn": "查看方案",
        "startFree": "免费开始",
        "navPlans": "方案",
        "stats": {
            "footfall": "客流量",
            "dwellTime": "停留时间",
            "revenue": "收入",
            "loyalty": "忠诚度"
        },
        "footfallLabels": {
            "traffic": "客流量增长",
            "dwell": "停留时间",
            "loyalty": "客户忠诚度"
        },
        "consumptionLabels": {
            "total": "总销售额",
            "drinks": "饮品销售",
            "avgCheck": "桌均消费"
        },
        "cta2": {
            "headline": "准备好了吗",
            "headlineHighlight": "开始吧！",
            "desc": "加入数百家已经通过 ZiQu 改变夜晚的场所。",
            "startFree": "免费开始",
            "viewPlans": "查看方案",
            "guarantee1": "5分钟内完成设置",
            "guarantee2": "无需任何硬件",
            "guarantee3": "随时取消订阅"
        }
    },
    "ja": {
        "badge": "店舗オーナー向け",
        "dataBadge": "公式データ — 業界 2025-2026",
        "featuresTitle": "必要なものはすべて揃っています。",
        "featuresHighlight": "それだけです。",
        "viewPlansBtn": "プランを見る",
        "startFree": "無料で始める",
        "navPlans": "プラン",
        "stats": {
            "footfall": "来客数",
            "dwellTime": "滞在時間",
            "revenue": "売上",
            "loyalty": "リピート率"
        },
        "footfallLabels": {
            "traffic": "来客数の増加",
            "dwell": "滞在時間",
            "loyalty": "顧客ロイヤルティ"
        },
        "consumptionLabels": {
            "total": "総売上",
            "drinks": "ドリンク売上",
            "avgCheck": "1テーブルあたりの平均"
        },
        "cta2": {
            "headline": "始める準備は",
            "headlineHighlight": "できていますか？",
            "desc": "すでにZiQuで夜のイベントを変革している数百の店舗に参加しましょう。",
            "startFree": "無料で始める",
            "viewPlans": "プランを見る",
            "guarantee1": "5分でセットアップ",
            "guarantee2": "ハードウェア不要",
            "guarantee3": "いつでもキャンセル可"
        }
    },
    "ko": {
        "badge": "매장 운영자를 위해",
        "dataBadge": "검증된 데이터 — 업계 2025-2026",
        "featuresTitle": "필요한 모든 것이 있습니다.",
        "featuresHighlight": "그 이상은 없습니다.",
        "viewPlansBtn": "플랜 보기",
        "startFree": "무료로 시작하기",
        "navPlans": "플랜",
        "stats": {
            "footfall": "방문객 수",
            "dwellTime": "체류 시간",
            "revenue": "매출",
            "loyalty": "충성도"
        },
        "footfallLabels": {
            "traffic": "방문객 수 증가",
            "dwell": "체류 시간",
            "loyalty": "고객 충성도"
        },
        "consumptionLabels": {
            "total": "총 매출",
            "drinks": "음료 판매",
            "avgCheck": "테이블 평균 결제액"
        },
        "cta2": {
            "headline": "시작할 준비가",
            "headlineHighlight": "되셨나요?",
            "desc": "이미 ZiQu로 저녁 이벤트를 바꾸고 있는 수백 개의 매장에 합류하세요.",
            "startFree": "무료로 시작하기",
            "viewPlans": "플랜 보기",
            "guarantee1": "5분 내 설정 완료",
            "guarantee2": "하드웨어 불필요",
            "guarantee3": "언제든지 취소 가능"
        }
    }
};

files.forEach(file => {
    const lang = file.replace('.json', '');
    const filePath = path.join(messagesDir, file);
    const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    
    const extra = extraKeys[lang] || extraKeys['en'];
    
    if (content.WhyZiQu) {
        content.WhyZiQu = { ...content.WhyZiQu, ...extra };
    }
    
    fs.writeFileSync(filePath, JSON.stringify(content, null, 2), 'utf8');
    console.log(`Updated ${file}`);
});
