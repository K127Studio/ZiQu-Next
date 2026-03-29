const fs = require('fs');
const path = require('path');

const locales = ['de', 'en', 'es', 'fr', 'it', 'ja', 'ko', 'zh'];
const messagesDir = path.join(__dirname, 'messages');

const translations = {
    Common: {
        copyLink: {
            en: "Copy Link",
            it: "Copia Link",
            es: "Copiar Enlace",
            fr: "Copier le Lien",
            de: "Link Kopieren",
            zh: "复制链接",
            ja: "リンクをコピー",
            ko: "링크 복사"
        },
        copied: {
            en: "Copied!",
            it: "Copiato!",
            es: "¡Copiado!",
            fr: "Copié !",
            de: "Kopiert!",
            zh: "已复制！",
            ja: "コピーしました！",
            ko: "복사됨!"
        }
    }
};

for (const lang of locales) {
    const filePath = path.join(messagesDir, `${lang}.json`);
    if (fs.existsSync(filePath)) {
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        
        if (!data.Common) data.Common = {};
        
        data.Common.copyLink = translations.Common.copyLink[lang] || translations.Common.copyLink['en'];
        data.Common.copied = translations.Common.copied[lang] || translations.Common.copied['en'];

        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
        console.log(`Updated ${lang}.json`);
    }
}
