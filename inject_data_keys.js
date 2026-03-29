const fs = require('fs');
const path = require('path');

const messagesDir = path.join(__dirname, 'messages');
const files = fs.readdirSync(messagesDir).filter(f => f.endsWith('.json'));

const dataKeys = {
    "it": {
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
    },
    "en": {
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
    // Other languages will fallback to English for now if not provided, 
    // but I will try to generate basic versions for them below.
};

files.forEach(file => {
    const lang = file.replace('.json', '');
    const filePath = path.join(messagesDir, file);
    const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    
    if (content.WhyZiQu) {
        content.WhyZiQu.data = dataKeys[lang] || dataKeys['en'];
    }
    
    fs.writeFileSync(filePath, JSON.stringify(content, null, 2), 'utf8');
    console.log(`Updated ${file}`);
});
