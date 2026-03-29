const fs = require('fs');
const path = require('path');

const locales = ['de', 'en', 'es', 'fr', 'it', 'ja', 'ko', 'zh'];
const messagesDir = path.join(__dirname, 'messages');

const newTranslations = {
    en: "Discover our subscription plans",
    it: "Scopri i nostri piani di abbonamento",
    es: "Descubre nuestros planes de suscripción",
    fr: "Découvrez nos forfaits d'abonnement",
    de: "Entdecken Sie unsere Abonnements",
    zh: "探索我们的订阅计划",
    ja: "サブスクリプションプランを見る",
    ko: "우리의 구독 요금제를 확인하세요"
};

for (const lang of locales) {
    const filePath = path.join(messagesDir, `${lang}.json`);
    if (fs.existsSync(filePath)) {
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        
        // Add to Dashboard
        if (!data.Dashboard) data.Dashboard = {};
        data.Dashboard.viewPlans = newTranslations[lang] || newTranslations['en'];
        
        // Add to Settings
        if (!data.Settings) data.Settings = {};
        data.Settings.viewPlans = newTranslations[lang] || newTranslations['en'];

        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
        console.log(`Updated ${lang}.json`);
    }
}
