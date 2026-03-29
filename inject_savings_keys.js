const fs = require('fs'), path = require('path');
const dir = 'messages';

const keys = {
  it: { agencySavings: "Con ZiQu risparmi {amount}/mese sui costi d'agenzia!" },
  en: { agencySavings: "Save {amount}/month on agency costs with ZiQu!" },
  fr: { agencySavings: "Économisez {amount}/mois sur les frais d'agence avec ZiQu !" },
  es: { agencySavings: "¡Ahorra {amount}/mes en costos de agencia con ZiQu!" },
  de: { agencySavings: "Sparen Sie {amount}/Monat an Agenturkosten mit ZiQu!" },
  zh: { agencySavings: "使用 ZiQu 每月节省 {amount} 的机构费用！" },
  ja: { agencySavings: "ZiQuで毎月{amount}の代理店費用を節約！" },
  ko: { agencySavings: "ZiQu와 함께 대행사 비용 매월 {amount} 절약!" }
};

fs.readdirSync(dir).filter(f => f.endsWith('.json')).forEach(file => {
  const lang = file.replace('.json','');
  const fp = path.join(dir, file);
  const c = JSON.parse(fs.readFileSync(fp,'utf8'));
  if (c.Calculator && keys[lang]) Object.assign(c.Calculator, keys[lang]);
  fs.writeFileSync(fp, JSON.stringify(c,null,2),'utf8');
});
