const fs = require('fs');
const path = require('path');

const localesDir = path.join(__dirname, 'messages');

const translations = {
  'es': {
      title: "Ingresos Extra Generados",
      subtitle: "Descubre cuánto valor aporta la App a tu negocio.",
      monthly: "¡En este mes has jugado {sessions} partidas con una afluencia de {players} jugadores, generando un ingreso extra de {revenue}€!",
      semestral: "¡En estos seis meses has jugado {sessions} partidas con una afluencia de {players} jugadores, generando un ingreso extra de {revenue}€!",
      annual: "¡En este año has jugado {sessions} partidas con una afluencia de {players} jugadores, generando un ingreso extra de {revenue}€!",
      newCustomers: "Ingresos de Nuevos Clientes",
      upselling: "Upselling a Existentes",
      extraHours: "Tiempo Extra",
      totalExtraRevenue: "Ingresos Extra Totales"
  },
  'fr': {
      title: "Revenus Supplémentaires Générés",
      subtitle: "Découvrez la valeur que l'application apporte à votre entreprise.",
      monthly: "Ce mois-ci, vous avez joué {sessions} parties avec un afflux de {players} joueurs, générant {revenue}€ de revenus supplémentaires !",
      semestral: "Au cours de ces six mois, vous avez joué {sessions} parties avec un afflux de {players} joueurs, générant {revenue}€ de revenus supplémentaires !",
      annual: "Cette année, vous avez joué {sessions} parties avec un afflux de {players} joueurs, générant {revenue}€ de revenus supplémentaires !",
      newCustomers: "Revenus de Nouveaux Clients",
      upselling: "Vente Incitative",
      extraHours: "Temps Supplémentaire",
      totalExtraRevenue: "Revenus Supplémentaires Totaux"
  },
  'de': {
      title: "Zusätzliche Einnahmen",
      subtitle: "Entdecken Sie den Mehrwert, den die App für Ihr Geschäft bringt.",
      monthly: "In diesem Monat haben Sie {sessions} Spiele mit einem Zustrom von {players} Spielern gespielt und {revenue}€ zusätzliche Einnahmen generiert!",
      semestral: "In diesen sechs Monaten haben Sie {sessions} Spiele mit {players} Spielern gespielt und {revenue}€ zusätzliche Einnahmen generiert!",
      annual: "In diesem Jahr haben Sie {sessions} Spiele mit {players} Spielern gespielt und {revenue}€ zusätzliche Einnahmen generiert!",
      newCustomers: "Einnahmen Neukunden",
      upselling: "Upselling",
      extraHours: "Extra Verweildauer",
      totalExtraRevenue: "Gesamtzusätzliche Einnahmen"
  },
  'zh': {
      title: "产生的额外收入",
      subtitle: "了解该应用程序为您的业务带来的价值。",
      monthly: "这个月你玩了 {sessions} 场比赛，吸引了 {players} 名玩家，产生了 {revenue} 欧元的额外收入！",
      semestral: "在这六个月里，你玩了 {sessions} 场比赛，吸引了 {players} 名玩家，产生了 {revenue} 欧元的额外收入！",
      annual: "今年你玩了 {sessions} 场比赛，吸引了 {players} 名玩家，产生了 {revenue} 欧元的额外收入！",
      newCustomers: "新客户收入",
      upselling: "向现有客户追加销售",
      extraHours: "额外参与时间",
      totalExtraRevenue: "总额外收入"
  },
  'ja': {
      title: "生み出された追加収益",
      subtitle: "アプリがビジネスにもたらす価値を発見しましょう。",
      monthly: "今月は {sessions} 回のセッションをプレイし、{players} 人のプレイヤーが流入し、{revenue}ユーロの追加収益を生み出しました！",
      semestral: "この6ヶ月間で {sessions} 回のセッションをプレイし、{players} 人のプレイヤーが流入し、{revenue}ユーロの追加収益を生み出しました！",
      annual: "今年 {sessions} 回のセッションをプレイし、{players} 人のプレイヤーが流入し、{revenue}ユーロの追加収益を生み出しました！",
      newCustomers: "新規顧客収益",
      upselling: "既存顧客へのアップセル",
      extraHours: "追加のエンゲージメント時間",
      totalExtraRevenue: "総追加収益"
  },
  'ko': {
      title: "창출된 추가 수익",
      subtitle: "앱이 비즈니스에 가져다주는 가치를 알아보세요.",
      monthly: "이번 달에 {sessions}번의 세션을 플레이하여 {players}명의 플레이어가 유입되었고, {revenue}유로의 추가 수익이 발생했습니다!",
      semestral: "지난 6개월 동안 {sessions}번의 세션을 플레이하여 {players}명의 플레이어가 유입되었고, {revenue}유로의 추가 수익이 발생했습니다!",
      annual: "올해 {sessions}번의 세션을 플레이하여 {players}명의 플레이어가 유입되었고, {revenue}유로의 추가 수익이 발생했습니다!",
      newCustomers: "신규 고객 수익",
      upselling: "기존 고객 업셀링",
      extraHours: "추가 참여 시간",
      totalExtraRevenue: "총 추가 수익"
  }
};

for (const [locale, data] of Object.entries(translations)) {
  const filePath = path.join(localesDir, `${locale}.json`);
  if (fs.existsSync(filePath)) {
    const fileData = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (fileData.Dashboard) {
      fileData.Dashboard.revenue = data;
      fs.writeFileSync(filePath, JSON.stringify(fileData, null, 2), 'utf8');
      console.log(`Updated ${locale}.json`);
    }
  }
}
