const fs = require('fs');
const path = require('path');

const messagesDir = path.join(__dirname, 'messages');
const files = fs.readdirSync(messagesDir).filter(f => f.endsWith('.json'));

const newKeys = {
    "en": "Why ZiQu?",
    "it": "Perché ZiQu?",
    "fr": "Pourquoi ZiQu ?",
    "es": "¿Por qué ZiQu?",
    "de": "Warum ZiQu?",
    "zh": "为什么选择 ZiQu？",
    "ja": "なぜ ZiQu なのか？",
    "ko": "왜 ZiQu인가요?"
};

files.forEach(file => {
    const lang = file.replace('.json', '');
    const filePath = path.join(messagesDir, file);
    const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    
    if (content.Landing) {
        content.Landing.whyLink = newKeys[lang] || newKeys['en'];
    }
    
    fs.writeFileSync(filePath, JSON.stringify(content, null, 2), 'utf8');
    console.log(`Updated ${file}`);
});
