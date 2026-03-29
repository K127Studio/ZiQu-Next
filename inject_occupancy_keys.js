const fs = require('fs'), path = require('path');
const dir = 'messages';

const keys = {
  it: {
    occupancyLabel: "📊 Affluenza Media (Serate Morte)",
    occupancySuffix: "% dei posti",
  },
  en: {
    occupancyLabel: "📊 Average Occupancy (Slow Nights)",
    occupancySuffix: "% of capacity",
  },
  fr: {
    occupancyLabel: "📊 Affluence Moyenne (Soirées Calmes)",
    occupancySuffix: "% de la capacité",
  },
  es: {
    occupancyLabel: "📊 Ocupación Media (Noches Flojas)",
    occupancySuffix: "% de capacidad",
  },
  de: {
    occupancyLabel: "📊 Durchschnittliche Auslastung (Ruhige Nächte)",
    occupancySuffix: "% der Kapazität",
  },
  zh: {
    occupancyLabel: "📊 平均入住率（淡季夜晚）",
    occupancySuffix: "% 容量",
  },
  ja: {
    occupancyLabel: "📊 平均稼働率（閑散期の夜）",
    occupancySuffix: "% 収容人数",
  },
  ko: {
    occupancyLabel: "📊 평균 점유율 (한산한 밤)",
    occupancySuffix: "% 수용 인원",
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
