const fs = require('fs');
const path = require('path');

const files = ['it.json', 'en.json', 'es.json', 'fr.json', 'de.json', 'ja.json', 'ko.json', 'zh.json'];
const messagesDir = path.join(__dirname, '..', 'messages');

files.forEach(file => {
    const filePath = path.join(messagesDir, file);
    console.log(`Processing ${file}...`);
    
    let content = fs.readFileSync(filePath, 'utf8');
    
    // 1. Remove BOM if present
    if (content.charCodeAt(0) === 0xFEFF) {
        content = content.slice(1);
    }
    
    // 2. Fix missing commas after strings that are followed by a key
    // Matches: "value" \n "key":
    content = content.replace(/"\s*\n\s*"/g, '",\n  "');
    
    // 3. Fix missing commas after } followed by "Key":
    content = content.replace(/}\s*\n\s*"/g, '},\n  "');
    
    // 4. Fix potential double commas introduced by the above
    content = content.replace(/",\s*,\s*\n\s*"/g, '",\n  "');
    content = content.replace(/},\s*,\s*\n\s*"/g, '},\n  "');

    // Special fix for it.json/en.json where checkout was nested
    // (Ensuring top-level keys are properly separated)
    
    try {
        JSON.parse(content);
        console.log(`✅ ${file} is now valid!`);
    } catch (e) {
        console.warn(`⚠️ ${file} still has issues: ${e.message}`);
        // We will still write it, but the logs will help
    }
    
    fs.writeFileSync(filePath, content, 'utf8');
});
