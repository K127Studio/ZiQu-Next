const fs = require('fs');
const path = require('path');

const messagesDir = path.join(__dirname, 'messages');
const files = fs.readdirSync(messagesDir).filter(f => f.endsWith('.json'));

const newKeys = {
    "en": {
        "billing": {
            "title": "Billing Information",
            "subtitle": "These details are used for invoicing and official communications."
        },
        "brandingSection": "Branding & Identity"
    },
    "it": {
        "billing": {
            "title": "Informazioni di Fatturazione",
            "subtitle": "Questi dati sono necessari per la generazione delle fatture e le comunicazioni ufficiali."
        },
        "brandingSection": "Branding e Identità"
    },
    "es": {
        "billing": {
            "title": "Información de Facturazione",
            "subtitle": "Estos datos son necesarios para la generación de facturas e comunicazioni ufficiali."
        },
        "brandingSection": "Branding e Identità"
    },
    "fr": {
        "billing": {
            "title": "Informations de Facturation",
            "subtitle": "Ces informations sono necessarie per la génération des factures et les communications officielles."
        },
        "brandingSection": "Branding et Identité"
    },
    "de": {
        "billing": {
            "title": "Rechnungsinformationen",
            "subtitle": "Diese Daten werden für die Rechnungsstellung und offizielle Kommunikation verwendet."
        },
        "brandingSection": "Branding & Identität"
    },
    "ja": {
        "billing": {
            "title": "請求情報",
            "subtitle": "これらの詳細は、請求書の作成および公式な連絡に使用されます。"
        },
        "brandingSection": "ブランディングとアイデンティティ"
    },
    "zh": {
        "billing": {
            "title": "账单信息",
            "subtitle": "这些详细信息用于开具发票和官方通信。"
        },
        "brandingSection": "品牌与身份"
    },
    "ko": {
        "billing": {
            "title": "결제 정보",
            "subtitle": "이 세부 정보는 인보이스 발행 및 공식 커뮤니케이션에 사용됩니다."
        },
        "brandingSection": "브랜딩 및 아이덴티티"
    }
};

files.forEach(file => {
    const lang = file.replace('.json', '');
    const filePath = path.join(messagesDir, file);
    const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    
    if (content.Settings) {
        const keys = newKeys[lang] || newKeys['en'];
        content.Settings.billing = keys.billing;
        content.Settings.brandingSection = keys.brandingSection;
    }
    
    fs.writeFileSync(filePath, JSON.stringify(content, null, 2), 'utf8');
    console.log(`Updated ${file}`);
});
