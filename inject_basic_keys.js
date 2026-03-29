const fs = require('fs'), path = require('path');
const dir = 'messages';

const keys = {
  it: { basicPlanNote: "* Dati calcolati sul piano Basic" },
  en: { basicPlanNote: "* Data calculated on the Basic plan" },
  fr: { basicPlanNote: "* Données calculées sur le plan Basic" },
  es: { basicPlanNote: "* Datos calculados en el plan Basic" },
  de: { basicPlanNote: "* Daten basieren auf dem Basic-Plan" },
  zh: { basicPlanNote: "* 数据基于基础计划计算" },
  ja: { basicPlanNote: "* データはBasicプランに基づいています" },
  ko: { basicPlanNote: "* 기본 플랜을 기준으로 계산된 데이터입니다" }
};

fs.readdirSync(dir).filter(f => f.endsWith('.json')).forEach(file => {
  const lang = file.replace('.json','');
  const fp = path.join(dir, file);
  const c = JSON.parse(fs.readFileSync(fp,'utf8'));
  if (c.Calculator && keys[lang]) Object.assign(c.Calculator, keys[lang]);
  fs.writeFileSync(fp, JSON.stringify(c,null,2),'utf8');
});
