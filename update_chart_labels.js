const fs = require('fs'), path = require('path');
const dir = 'messages';

const updates = {
  it: {
    chartTitle: "Stima revenues annue del tuo locale",
    chartWithout: "Senza Serate Quiz",
    chartAgency: "Con Agenzia Esterna",
    chartZiquNet: "Con ZiQu"
  },
  en: {
    chartTitle: "Estimated annual revenues of your venue",
    chartWithout: "Without Quiz Nights",
    chartAgency: "With External Agency",
    chartZiquNet: "With ZiQu"
  },
  fr: {
    chartTitle: "Revenus annuels estimés de votre établissement",
    chartWithout: "Sans soirées quiz",
    chartAgency: "Avec Agence Externe",
    chartZiquNet: "Avec ZiQu"
  },
  es: {
    chartTitle: "Ingresos anuales estimados de tu local",
    chartWithout: "Sin Noches de Quiz",
    chartAgency: "Con Agencia Externa",
    chartZiquNet: "Con ZiQu"
  },
  de: {
    chartTitle: "Geschätzte Jahresumsätze Ihres Lokals",
    chartWithout: "Ohne Quizabende",
    chartAgency: "Mit Externer Agentur",
    chartZiquNet: "Mit ZiQu"
  },
  zh: {
    chartTitle: "您的场馆预计年收入",
    chartWithout: "没有知识竞赛之夜",
    chartAgency: "使用外部机构",
    chartZiquNet: "使用 ZiQu"
  },
  ja: {
    chartTitle: "店舗の推定年間収益",
    chartWithout: "クイズナイトなし",
    chartAgency: "外部代理店を利用",
    chartZiquNet: "ZiQuを利用"
  },
  ko: {
    chartTitle: "귀하 매장의 예상 연간 수익",
    chartWithout: "퀴즈 나이트 없음",
    chartAgency: "외부 대행사 이용",
    chartZiquNet: "ZiQu 이용"
  }
};

fs.readdirSync(dir).filter(f => f.endsWith('.json')).forEach(file => {
  const lang = file.replace('.json','');
  const fp = path.join(dir, file);
  const c = JSON.parse(fs.readFileSync(fp,'utf8'));
  
  if (c.Calculator && updates[lang]) {
    Object.assign(c.Calculator, updates[lang]);
    fs.writeFileSync(fp, JSON.stringify(c, null, 2), 'utf8');
    console.log(`Updated ${file}`);
  }
});
