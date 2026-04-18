const fs = require('fs');
const path = require('path');

const files = ['it.json', 'en.json', 'es.json', 'fr.json', 'de.json', 'ja.json', 'ko.json', 'zh.json'];
const messagesDir = path.join(__dirname, '..', 'messages');

files.forEach(file => {
    const filePath = path.join(messagesDir, file);
    try {
        const content = fs.readFileSync(filePath, 'utf8');
        JSON.parse(content);
        console.log(`✅ ${file} is valid`);
    } catch (e) {
        console.error(`❌ ${file} is INVALID: ${e.message}`);
        // Try to find the approximate line
        const content = fs.readFileSync(filePath, 'utf8');
        const lines = content.split('\n');
        // JSON.parse error often doesn't give line number directly in all environments
        // but we can try to guess or use the error object
    }
});
