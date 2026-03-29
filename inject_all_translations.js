const fs = require('fs');
const path = require('path');

const messagesDir = path.join(__dirname, 'messages');
const files = fs.readdirSync(messagesDir).filter(f => f.endsWith('.json'));

const whyZiQuTranslations = {
    "it": {
        "title": "Perché Scegliere ZiQu?",
        "subtitle": "Trasforma il tuo locale in un'arena di gioco interattiva e aumenta i tuoi ricavi.",
        "heroDesc": "ZiQu è la piattaforma all-in-one pensata per i proprietari di bar e ristoranti che vogliono offrire un'esperienza indimenticabile senza lo stress dell'organizzazione manuale.",
        "whyLink": "Perché ZiQu?",
        "sections": {
            "value": {
                "title": "Valore Aggiunto Reale",
                "desc": "Aumenta la fidelizzazione e lo scontrino medio. Una serata quiz spinge i clienti a restare più a lungo, ordinando più drink e cibo mentre competono."
            },
            "noPaper": {
                "title": "Addio a Fogli e Presentazioni",
                "desc": "Dimentica la sbattenza di creare Powerpoint complicati o stampare centinaia di fogli di carta. Il nostro sistema digitale gestisce tutto in tempo reale."
            },
            "affordable": {
                "title": "Costi Abbattuti",
                "desc": "Smetti di pagare migliaia di euro a servizi esterni. ZiQu offre un'esperienza professionale a una frazione del costo, gestibile interamente da te."
            },
            "aiPower": {
                "title": "L'AI al tuo Servizio",
                "desc": "Con il piano Ultimate, non devi nemmeno pensare alle domande. Fornisci un argomento e pochi parametri: l'AI scriverà quiz completi di alta qualità per te."
            },
            "immersive": {
                "title": "Un'Esperienza da Videogame",
                "desc": "Porta l'atmosfera di un videogioco nel tuo locale. Con pressure questions, soundtrack, animazioni e avatar personalizzati, i clienti vivranno un'esperienza immersiva unica mentre mangiano e bevono."
            }
        },
        "cta": "Lancia il Tuo Primo Quiz",
        "data": {
            "title": "Dati di Settore 2025-2026",
            "intro": "Statistiche reali sull'impatto dei quiz digitali nei locali.",
            "footfall": {
                "title": "Affluenza e Permanenza",
                "traffic": "+20% / +40%",
                "trafficDesc": "Incremento medio di traffico riscontrato nelle serate infrasettimanali.",
                "dwell": "+100%",
                "dwellDesc": "Il tempo di permanenza raddoppia, passando da 60 a 120 minuti.",
                "loyalty": "60-70%",
                "loyaltyDesc": "Degli utenti diventano frequentatori abituali delle serate quiz."
            },
            "consumption": {
                "title": "Consumi (Food & Drink)",
                "totalIncrease": "+25%",
                "totalIncreaseDesc": "Aumento medio delle vendite totali. Casi di successo arrivano a triplicare il fatturato.",
                "drinks": "+15-25%",
                "drinksDesc": "La natura a turni del gioco incentiva l'ordinazione di nuove bevande.",
                "avgCheck": "€40-45",
                "avgCheckDesc": "Scontrino medio per tavolo/gruppo stimato per il 2025."
            }
        }
    },
    "en": {
        "title": "Why Choose ZiQu?",
        "subtitle": "Transform your venue into an interactive gaming arena and boost your revenue.",
        "heroDesc": "ZiQu is the all-in-one platform designed for bar and restaurant owners who want to offer an unforgettable experience without the stress of manual organization.",
        "whyLink": "Why ZiQu?",
        "sections": {
            "value": {
                "title": "Unmatched Value",
                "desc": "Boost customer retention and increase average spend. A trivia night keeps people at their tables longer, ordering more drinks and food while they compete."
            },
            "noPaper": {
                "title": "Zero Stress, Zero Paper",
                "desc": "Forget about creating complex PowerPoint presentations or printing hundreds of answer sheets. Our digital system handles everything in real-time."
            },
            "affordable": {
                "title": "Budget Friendly",
                "desc": "Stop paying thousands to external quiz agencies. ZiQu offers a professional-grade experience for a fraction of the cost, fully managed by you."
            },
            "aiPower": {
                "title": "AI Content Creation",
                "desc": "With our Ultimate Plan, you don't even need to write questions. Just pick a topic, and our AI will generate a complete, high-quality quiz in seconds."
            },
            "immersive": {
                "title": "The Videogame Experience",
                "desc": "Bring the excitement of a videogame to your bar. With pressure questions, cinematic soundtracks, smooth animations, and custom avatars, your customers will be fully immersed."
            }
        },
        "cta": "Start Your First Quiz Now",
        "data": {
            "title": "Industry Data 2025-2026",
            "intro": "Real-world statistics on the impact of digital quizzes in venues.",
            "footfall": {
                "title": "Footfall & Dwell Time",
                "traffic": "+20% / +40%",
                "trafficDesc": "Average increase in traffic observed during midweek nights.",
                "dwell": "+100%",
                "dwellDesc": "Dwell time doubles, increasing from 60 to 120 minutes.",
                "loyalty": "60-70%",
                "loyaltyDesc": "Participants likely to become regulars for quiz nights."
            },
            "consumption": {
                "title": "Consumption (Food & Drink)",
                "totalIncrease": "+25%",
                "totalIncreaseDesc": "Average increase in total sales. Top-tier cases can triple the turnover.",
                "drinks": "+15-25%",
                "drinksDesc": "The round-based nature encourages groups to order new drinks.",
                "avgCheck": "€40-45",
                "avgCheckDesc": "Average check per table/group estimated for 2025."
            }
        }
    },
    "fr": {
        "title": "Pourquoi Choisir ZiQu ?",
        "subtitle": "Transformez votre établissement en arène de jeu interactive et boostez vos revenus.",
        "heroDesc": "ZiQu est la plateforme tout-en-un conçue pour les propriétaires de bars et restaurants qui souhaitent offrir une expérience inoubliable sans le stress de l'organisation manuelle.",
        "whyLink": "Pourquoi ZiQu ?",
        "sections": {
            "value": {
                "title": "Valeur Inégalée",
                "desc": "Améliorez la fidélisation des clients et augmentez le panier moyen. Une soirée quiz incite à rester plus longtemps, commandant davantage de boissons et nourriture."
            },
            "noPaper": {
                "title": "Zéro Stress, Zéro Papier",
                "desc": "Oubliez la création de présentations complexes ou l'impression de centaines de feuilles de réponses. Notre système numérique gère tout en temps réel."
            },
            "affordable": {
                "title": "Budget Maîtrisé",
                "desc": "Arrêtez de payer des milliers d'euros à des agences externes. ZiQu offre une expérience professionnelle pour une fraction du coût, entièrement gérée par vous."
            },
            "aiPower": {
                "title": "Création de Contenu par IA",
                "desc": "Avec notre Plan Ultimate, plus besoin d'écrire des questions. Choisissez un sujet, et notre IA générera un quiz complet de haute qualité en quelques secondes."
            },
            "immersive": {
                "title": "L'Expérience Jeu Vidéo",
                "desc": "Apportez l'excitation d'un jeu vidéo dans votre bar. Avec des questions à pression, des bandes sonores, des animations et des avatars personnalisés, vos clients seront totalement immergés."
            }
        },
        "cta": "Lancez votre premier Quiz",
        "data": {
            "title": "Données du Secteur 2025-2026",
            "intro": "Statistiques réelles sur l'impact des quiz numériques dans les établissements.",
            "footfall": {
                "title": "Fréquentation et Durée",
                "traffic": "+20% / +40%",
                "trafficDesc": "Augmentation moyenne de la fréquentation lors des soirées en semaine.",
                "dwell": "+100%",
                "dwellDesc": "La durée de séjour double, passant de 60 à 120 minutes.",
                "loyalty": "60-70%",
                "loyaltyDesc": "Les participants tendent à devenir des réguliers des soirées quiz."
            },
            "consumption": {
                "title": "Consommation (F&B)",
                "totalIncrease": "+25%",
                "totalIncreaseDesc": "Augmentation moyenne des ventes totales. Les meilleurs cas peuvent tripler le chiffre d'affaires.",
                "drinks": "+15-25%",
                "drinksDesc": "La nature par manches incite les groupes à commander de nouvelles boissons.",
                "avgCheck": "40-45 €",
                "avgCheckDesc": "Panier moyen par table/groupe estimé pour 2025."
            }
        }
    },
    "es": {
        "title": "¿Por qué elegir ZiQu?",
        "subtitle": "Transforma tu local in un arena de juego interactiva y aumenta tus ingresos.",
        "heroDesc": "ZiQu es la plataforma todo-en-uno diseñada para dueños de bares y restaurantes che vogliono ofrecer una experiencia inolvidable sin el estrés de la organización manual.",
        "whyLink": "¿Por qué ZiQu?",
        "sections": {
            "value": {
                "title": "Valor Inigualable",
                "desc": "Mejora la fidelización de clientes y aumenta el gasto medio. Una noche de trivia mantiene a la gente más tiempo a sus mesas, pidiendo más bebidas y comida."
            },
            "noPaper": {
                "title": "Cero Estrés, Cero Papel",
                "desc": "Olvídate de crear presentaciones complejas o imprimir cientos de hojas de respuestas. Nuestro sistema digital gestiona todo en tiempo real."
            },
            "affordable": {
                "title": "Presupuesto Amigable",
                "desc": "Deja de pagar miles de euros a agencias externas. ZiQu ofrece una experiencia profesional por una fracción del costo, gestionada íntegramente por ti."
            },
            "aiPower": {
                "title": "Creación por IA",
                "desc": "Con nuestro Plan Ultimate, no necesitas escribir preguntas. Elige un tema y nuestra IA generará un quiz completo de alta calidad en segundos."
            },
            "immersive": {
                "title": "Experiencia de Videojuego",
                "desc": "Lleva la emoción de un videojuego a tu bar. Con preguntas de presión, bandas sonoras, animaciones y avatares personalizados, tus clientes estarán totalmente inmersos."
            }
        },
        "cta": "Lanza tu primer Quiz",
        "data": {
            "title": "Datos del Sector 2025-2026",
            "intro": "Estadísticas reales sobre el impacto de los quizzes digitales en los locales.",
            "footfall": {
                "title": "Afluencia y Estancia",
                "traffic": "+20% / +40%",
                "trafficDesc": "Incremento medio de tráfico observado en noches de entre semana.",
                "dwell": "+100%",
                "dwellDesc": "El tiempo de estancia se duplica, pasando de 60 a 120 minutos.",
                "loyalty": "60-70%",
                "loyaltyDesc": "Los participantes suelen convertirse en habituales de las noches de quiz."
            },
            "consumption": {
                "title": "Consumo (F&B)",
                "totalIncrease": "+25%",
                "totalIncreaseDesc": "Incremento medio en ventas totales. Casos de éxito logran triplicar la facturación.",
                "drinks": "+15-25%",
                "drinksDesc": "La dinámica por rondas incentiva a los grupos a pedir nuevas bebidas.",
                "avgCheck": "40-45 €",
                "avgCheckDesc": "Ticket medio por mesa/grupo estimado para 2025."
            }
        }
    },
    "de": {
        "title": "Warum ZiQu wählen?",
        "subtitle": "Verwandeln Sie Ihren Standort in eine interaktive Spielearena und steigern Sie Ihren Umsatz.",
        "heroDesc": "ZiQu ist die All-in-One-Plattform für Bar- und Restaurantbesitzer, die ein unvergessliches Erlebnis ohne den Stress der manuellen Organisation bieten möchten.",
        "whyLink": "Warum ZiQu?",
        "sections": {
            "value": {
                "title": "Unschlagbarer Wert",
                "desc": "Steigern Sie die Kundenbindung und den durchschnittlichen Pro-Kopf-Umsatz. Ein Quizabend hält die Gäste länger an den Tischen und führt zu mehr Bestellungen."
            },
            "noPaper": {
                "title": "Null Stress, Null Papier",
                "desc": "Vergessen Sie komplexe Präsentationen oder das Drucken von Hunderten von Antwortbögen. Unser digitales System erledigt alles in Echtzeit."
            },
            "affordable": {
                "title": "Budgetfreundlich",
                "desc": "Sparen Sie Tausende von Euro für externe Quizagenturen. ZiQu bietet ein professionelles Erlebnis zu einem Bruchteil der Kosten, vollständig von Ihnen verwaltet."
            },
            "aiPower": {
                "title": "KI-Inhaltserstellung",
                "desc": "Mit dem Ultimate-Plan müssen Sie keine Fragen mehr schreiben. Thema wählen, und unsere KI erstellt in Sekunden ein komplettes, hochwertiges Quiz."
            },
            "immersive": {
                "title": "Das Videospiel-Erlebnis",
                "desc": "Bringen Sie die Spannung eines Videospiels in Ihre Bar. Mit Zeitdruck-Fragen, Soundtracks, Animationen und Avataren tauchen Ihre Kunden voll ein."
            }
        },
        "cta": "Starten Sie Ihr erstes Quiz",
        "data": {
            "title": "Branchendaten 2025-2026",
            "intro": "Echte Statistiken über den Einfluss digitaler Quizzes auf Standorte.",
            "footfall": {
                "title": "Frequenz & Verweildauer",
                "traffic": "+20% / +40%",
                "trafficDesc": "Durchschnittlicher Frequenzanstieg an Wochentagen.",
                "dwell": "+100%",
                "dwellDesc": "Die Verweildauer verdoppelt sich von 60 auf 120 Minuten.",
                "loyalty": "60-70%",
                "loyaltyDesc": "Teilnehmer werden häufig zu Stammgästen für Quizabende."
            },
            "consumption": {
                "title": "Konsum (F&B)",
                "totalIncrease": "+25%",
                "totalIncreaseDesc": "Durchschnittliche Umsatzsteigerung. Erfolgreiche Fälle verdreifachen den Umsatz.",
                "drinks": "+15-25%",
                "drinksDesc": "Der rundenbasierte Ablauf animiert Gruppen zu neuen Getränkebestellungen.",
                "avgCheck": "40-45 €",
                "avgCheckDesc": "Durchschnittlicher Bon pro Tisch/Gruppe für 2025 geschätzt."
            }
        }
    },
    "zh": {
        "title": "为什么选择 ZiQu？",
        "subtitle": "将您的场所转变为互动游戏竞技场，提升您的收入。",
        "heroDesc": "ZiQu 是为您设计的全方位平台，让酒吧和餐厅业主能够提供难忘的体验，而无需操心手动组织的压力。",
        "whyLink": "为什么选择 ZiQu？",
        "sections": {
            "value": {
                "title": "无与伦比的价值",
                "desc": "提高客户留存率并增加平均消费。益智问答之夜让人们在桌旁停留更久，在比赛的同时点更多的饮品和食物。"
            },
            "noPaper": {
                "title": "零压力，零纸张",
                "desc": "告别制作复杂的 PPT 或打印数百张答题纸。我们的数字化系统实时处理一切。"
            },
            "affordable": {
                "title": "高性价比",
                "desc": "不再向外部问答机构支付数千欧元的费用。ZiQu 提供专业级的体验，费用仅为前者的一小部分，完全由您管理。"
            },
            "aiPower": {
                "title": "AI 内容创作",
                "desc": "使用我们的旗舰计划，您无需编写任何问题。只需选定主题，我们的 AI 就会在几秒钟内生成完整且高质量的问答游戏。"
            },
            "immersive": {
                "title": "游戏化体验",
                "desc": "将电子游戏的快感带入您的酒吧。通过限时问题、电影级配乐、流畅动画和自定义头像，让您的客户完全沉浸其中。"
            }
        },
        "cta": "现在开启您的首场问答",
        "data": {
            "title": "行业数据 2025-2026",
            "intro": "数字问答对经营场所影响的真实统计数据。",
            "footfall": {
                "title": "客流量与停留时间",
                "traffic": "+20% / +40%",
                "trafficDesc": "周中晚上的客流量平均增长。",
                "dwell": "+100%",
                "dwellDesc": "停留时间翻倍，从 60 分钟增加到 120 分钟。",
                "loyalty": "60-70%",
                "loyaltyDesc": "参与者倾向于成为问答之夜的常客。"
            },
            "consumption": {
                "title": "消费统计 (餐饮)",
                "totalIncrease": "+25%",
                "totalIncreaseDesc": "总销售额平均增长。成功案例的营业额甚至能翻三倍。",
                "drinks": "+15-25%",
                "drinksDesc": "游戏的回合制性质鼓励顾客在休息期间点新饮品。",
                "avgCheck": "€40-45",
                "avgCheckDesc": "2025 年估计的每桌/每组平均消费额。"
            }
        }
    },
    "ja": {
        "title": "なぜ ZiQu なのか？",
        "subtitle": "あなたのお店をインタラクティブなゲームアリーナに変え、収益を最大化しましょう。",
        "heroDesc": "ZiQu は、手動での運営にストレスを感じることなく、忘れられない体験を提供したいバーやレストランのオーナー向けに設計されたオールインワン・プラットフォームです。",
        "whyLink": "なぜ ZiQu なのか？",
        "sections": {
            "value": {
                "title": "比類なき価値",
                "desc": "リピーター率の向上と客単価のアップ。クイズナイトは滞在時間を延ばし、競い合いながらドリンクやフードの注文を促します。"
            },
            "noPaper": {
                "title": "ストレスゼロ、ペーパーレス",
                "desc": "複雑なプレゼン資料の作成や、何百枚もの解答用紙の印刷はもう不要です。デジタルシステムがすべてをリアルタイムで処理します。"
            },
            "affordable": {
                "title": "圧倒的なコストパフォーマンス",
                "desc": "外部のクイズ企画会社に高額な費用を払うのはやめましょう。ZiQu はプロ級の体験をわずかな費用で提供し、すべて自分たちで管理できます。"
            },
            "aiPower": {
                "title": "AI によるコンテンツ作成",
                "desc": "Ultimate プランなら、問題作成も不要です。テーマを指定するだけで、AI が数秒で高品質なクイズを自動生成します。"
            },
            "immersive": {
                "title": "ビデオゲームのような没入感",
                "desc": "お店にビデオゲームの興奮を。プレッシャー問題、サウンドトラック、アニメーション、カスタムアバターにより、お客様は完全に没入します。"
            }
        },
        "cta": "最初のクイズを開始する",
        "data": {
            "title": "業界データ 2025-2026",
            "intro": "デジタルクイズが店舗に与える影響に関する実データ。",
            "footfall": {
                "title": "客数と滞在時間",
                "traffic": "+20% / +40%",
                "trafficDesc": "平日の夜間の客数の平均増加率。",
                "dwell": "+100%",
                "dwellDesc": "滞在時間が 60 分から 120 分へと倍増。",
                "loyalty": "60-70%",
                "loyaltyDesc": "参加者がクイズナイトの常連客になる割合。"
            },
            "consumption": {
                "title": "消費データ (飲食)",
                "totalIncrease": "+25%",
                "totalIncreaseDesc": "全体の売上の平均増加。成功事例では売上が 3 倍になることも。",
                "drinks": "+15-25%",
                "drinksDesc": "ラウンド制のゲーム進行により、休憩中の追加注文を促進。",
                "avgCheck": "€40-45",
                "avgCheckDesc": "2025 年の 1 テーブル/グループあたりの平均客単価予測。"
            }
        }
    },
    "ko": {
        "title": "왜 ZiQu인가요?",
        "subtitle": "매장을 인터랙티브 게임 아레나로 바꾸고 매출을 증대시키세요.",
        "heroDesc": "ZiQu는 복잡한 수동 준비 없이도 잊지 못할 경험을 선사하고 싶은 바와 레스토랑 운영자를 위해 설계된 올인원 플랫폼입니다.",
        "whyLink": "왜 ZiQu인가요?",
        "sections": {
            "value": {
                "title": "비교할 수 없는 가치",
                "desc": "고객 유지율과 평균 객단가를 높이세요. 퀴즈 이벤트는 고객들이 테이블에 더 오래 머물며 음료와 음식을 더 많이 주문하게 만듭니다."
            },
            "noPaper": {
                "title": "스트레스 제로, 종이 제로",
                "desc": "복잡한 발표 자료를 만들거나 수백 장의 답안지를 인쇄할 필요가 없습니다. 디지털 시스템이 실시간으로 모든 것을 처리합니다."
            },
            "affordable": {
                "title": "합리적인 비용",
                "desc": "외부 퀴즈 대행 업체에 큰 비용을 지불하지 마세요. ZiQu는 전문가 수준의 경험을 훨씬 저렴한 비용으로 제공하며, 귀하가 직접 관리할 수 있습니다."
            },
            "aiPower": {
                "title": "AI 콘텐츠 제작",
                "desc": "Ultimate 플랜을 사용하면 문제를 직접 작성할 필요가 없습니다. 주제만 정하면 AI가 몇 초 만에 고품질의 퀴즈 세트를 생성합니다."
            },
            "immersive": {
                "title": "비디오 게임과 같은 몰입감",
                "desc": "매장에 비디오 게임의 짜릿함을 더하세요. 긴박한 문제, 배경 음악, 애니메이션, 커스텀 아바타를 통해 고객들은 완전히 몰입하게 됩니다."
            }
        },
        "cta": "첫 번째 퀴즈 시작하기",
        "data": {
            "title": "업계 데이터 2025-2026",
            "intro": "디지털 퀴즈가 매장에 미치는 영향에 대한 실제 통계.",
            "footfall": {
                "title": "객수 및 체류 시간",
                "traffic": "+20% / +40%",
                "trafficDesc": "주중 저녁 시간대의 평균 유동 인구 증가율.",
                "dwell": "+100%",
                "dwellDesc": "체류 시간이 60분에서 120분으로 두 배 증가.",
                "loyalty": "60-70%",
                "loyaltyDesc": "참가자들이 퀴즈 이벤트의 단골 고객이 될 확률."
            },
            "consumption": {
                "title": "소비 통계 (식음료)",
                "totalIncrease": "+25%",
                "totalIncreaseDesc": "전체 매출의 평균 증가율. 성공적인 사례의 경우 매출이 3배까지 증가.",
                "drinks": "+15-25%",
                "drinksDesc": "라운드 시스템이 휴식 시간 중 새로운 음료 주문을 유도.",
                "avgCheck": "€40-45",
                "avgCheckDesc": "2025년 기준 테이블/그룹당 예상 평균 결제 금액."
            }
        }
    }
};

files.forEach(file => {
    const lang = file.replace('.json', '');
    const filePath = path.join(messagesDir, file);
    const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    
    // Assign the translations directly
    const translations = whyZiQuTranslations[lang] || whyZiQuTranslations['en'];
    
    content.WhyZiQu = translations;
    
    // Also update current whyLink if it exists in Landing
    if (content.Landing && translations.whyLink) {
        content.Landing.whyLink = translations.whyLink;
    }
    
    fs.writeFileSync(filePath, JSON.stringify(content, null, 2), 'utf8');
    console.log(`Updated ${file}`);
});
