const fs = require('fs');
const path = require('path');

const messagesDir = path.join(__dirname, 'messages');
const files = fs.readdirSync(messagesDir).filter(f => f.endsWith('.json'));

const newKeys = {
    "en": {
        "WhyZiQu": {
            "title": "Why Choose ZiQu?",
            "subtitle": "Transform your venue into an interactive gaming arena and boost your revenue.",
            "heroDesc": "ZiQu is the all-in-one platform designed for bar and restaurant owners who want to offer an unforgettable experience without the stress of manual organization.",
            "sections": {
                "value": {
                    "title": "Unmatched Value",
                    "desc": "Boost customer retention and increase average spend. A trivia night keeps people at their tables longer, ordering more drinks and food while they compete."
                },
                "noPaper": {
                    "title": "Zero Stress, Zero Paper",
                    "desc": "Forget about creating complex PowerPoint presentations or printing hundreds of answer sheets. Our digital system handles everything in real-time."
                },
                "affordable": {
                    "title": "Budget Friendly",
                    "desc": "Stop paying thousands to external quiz agencies. ZiQu offers a professional-grade experience for a fraction of the cost, fully managed by you."
                },
                "aiPower": {
                    "title": "AI Content Creation",
                    "desc": "With our Ultimate Plan, you don't even need to write questions. Just pick a topic, and our AI will generate a complete, high-quality quiz in seconds."
                },
                "immersive": {
                    "title": "The Videogame Experience",
                    "desc": "Bring the excitement of a videogame to your bar. With pressure questions, cinematic soundtracks, smooth animations, and custom avatars, your customers will be fully immersed."
                }
            },
            "cta": "Start Your First Quiz Now"
        }
    },
    "it": {
        "WhyZiQu": {
            "title": "Perché Scegliere ZiQu?",
            "subtitle": "Trasforma il tuo locale in un'arena di gioco interattiva e aumenta i tuoi ricavi.",
            "heroDesc": "ZiQu è la piattaforma all-in-one pensata per i proprietari di bar e ristoranti che vogliono offrire un'esperienza indimenticabile senza lo stress dell'organizzazione manuale.",
            "sections": {
                "value": {
                    "title": "Valore Aggiunto Reale",
                    "desc": "Aumenta la fidelizzazione e lo scontrino medio. Una serata quiz spinge i clienti a restare più a lungo, ordinando più drink e cibo mentre competono."
                },
                "noPaper": {
                    "title": "Addio a Fogli e Presentazioni",
                    "desc": "Dimentica la sbattenza di creare Powerpoint complicati o stampare centinaia di fogli di carta. Il nostro sistema digitale gestisce tutto in tempo reale."
                },
                "affordable": {
                    "title": "Costi Abbattuti",
                    "desc": "Smetti di pagare migliaia di euro a servizi esterni. ZiQu offre un'esperienza professionale a una frazione del costo, gestibile interamente da te."
                },
                "aiPower": {
                    "title": "L'AI al tuo Servizio",
                    "desc": "Con il piano Ultimate, non devi nemmeno pensare alle domande. Fornisci un argomento e pochi parametri: l'AI scriverà quiz completi di alta qualità per te."
                },
                "immersive": {
                    "title": "Un'Esperienza da Videogame",
                    "desc": "Porta l'atmosfera di un videogioco nel tuo locale. Con pressure questions, soundtrack, animazioni e avatar personalizzati, i clienti vivranno un'esperienza immersiva unica mentre mangiano e bevono."
                }
            },
            "cta": "Lancia il Tuo Primo Quiz"
        }
    }
};

files.forEach(file => {
    const lang = file.replace('.json', '');
    const filePath = path.join(messagesDir, file);
    const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    
    // Default to 'en' for other languages for now, or use existing logic
    content.WhyZiQu = newKeys[lang] || newKeys['en'];
    
    fs.writeFileSync(filePath, JSON.stringify(content, null, 2), 'utf8');
    console.log(`Updated ${file}`);
});
