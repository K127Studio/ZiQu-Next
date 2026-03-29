const fs = require('fs'), path = require('path');
const dir = 'messages';
const fixes = {
  'it': "Smetti di pagare centinaia di euro a servizi esterni. ZiQu offre un'esperienza professionale a una frazione del costo, gestibile interamente da te.",
  'en': "Stop paying hundreds to external quiz agencies. ZiQu offers a professional-grade experience for a fraction of the cost, fully managed by you.",
  'fr': "Arrêtez de payer des centaines d'euros à des agences externes. ZiQu offre une expérience professionnelle pour une fraction du coût, entièrement gérée par vous.",
  'es': "Deja de pagar cientos de euros a agencias externas. ZiQu ofrece una experiencia profesional por una fracción del costo, gestionada íntegramente por ti.",
  'de': "Sparen Sie Hunderte von Euro für externe Quizagenturen. ZiQu bietet ein professionelles Erlebnis zu einem Bruchteil der Kosten, vollständig von Ihnen verwaltet.",
  'zh': "不再向外部问答机构支付数百欧元的费用。ZiQu 以极低的成本提供专业级的体验，完全由您自己管理。",
  'ja': "外部のクイズ企画会社に数百ユーロもの費用を払うのはやめましょう。ZiQu はプロ級の体験をわずかな費用で提供し、すべて自分たちで管理できます。",
  'ko': "외부 퀴즈 대행 업체에 수백 유로를 지불하지 마세요. ZiQu는 전문가 수준의 경험을 훨씬 저렴한 비용으로 제공하며, 귀하가 직접 관리할 수 있습니다."
};
fs.readdirSync(dir).filter(f => f.endsWith('.json')).forEach(file => {
  const lang = file.replace('.json','');
  const fp = path.join(dir, file);
  const c = JSON.parse(fs.readFileSync(fp,'utf8'));
  if (c.WhyZiQu && c.WhyZiQu.sections && c.WhyZiQu.sections.affordable && fixes[lang]) {
    c.WhyZiQu.sections.affordable.desc = fixes[lang];
    fs.writeFileSync(fp, JSON.stringify(c, null, 2), 'utf8');
    console.log('Fixed ' + file);
  }
});
