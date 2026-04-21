const fs = require('fs');
const path = require('path');

const messagesDir = path.join(process.cwd(), 'messages');
const enPath = path.join(messagesDir, 'en.json');
const en = JSON.parse(fs.readFileSync(enPath, 'utf8'));

const remoteKeys = en.Join.remote;

const files = fs.readdirSync(messagesDir).filter(f => f.endsWith('.json') && f !== 'en.json' && f !== 'it.json');

files.forEach(file => {
    const filePath = path.join(messagesDir, file);
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    
    if (!data.Join) data.Join = {};
    data.Join.remote = remoteKeys;
    
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    console.log(`Synced ${file}`);
});
