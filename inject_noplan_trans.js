const fs = require('fs');
const path = require('path');

const locales = ['de', 'en', 'es', 'fr', 'it', 'ja', 'ko', 'zh'];
const messagesDir = path.join(__dirname, 'messages');

const translations = {
    QuizLimitModal: {
        noPlanTitle: {
            en: "Unlock Your Potential! 🚀",
            it: "Sblocca il tuo potenziale! 🚀",
            es: "¡Desbloquea tu potencial! 🚀",
            fr: "Libérez votre potentiel ! 🚀",
            de: "Entfalten Sie Ihr Potenzial! 🚀",
            zh: "释放您的潜力！ 🚀",
            ja: "ポテンシャルを引き出そう！ 🚀",
            ko: "잠재력 발휘! 🚀"
        },
        noPlanSubtitle: {
            en: "Get started with your first plan",
            it: "Inizia con il tuo primo piano",
            es: "Empieza con tu primer plan",
            fr: "Commencez avec votre premier forfait",
            de: "Starten Sie mit Ihrem ersten Plan",
            zh: "开始您的第一个订阅计划",
            ja: "最初のプランを始めましょう",
            ko: "첫 번째 요금제로 시작하세요"
        },
        noPlanMessage: {
            en: "You don't have an active subscription plan yet. Subscribe now to create amazing, interactive quizzes and engage your audience like never before!",
            it: "Non hai ancora un piano di abbonamento attivo. Abbonati ora per creare quiz incredibili e interattivi e stupire il tuo pubblico come mai prima d'ora!",
            es: "Aún no tienes un plan de suscripción activo. ¡Suscríbete ahora para crear increíbles cuestionarios interactivos!",
            fr: "Vous n'avez pas encore d'abonnement actif. Abonnez-vous dès maintenant pour créer des quiz incroyables !",
            de: "Sie haben noch kein aktives Abonnement. Abonnieren Sie jetzt, um tolle interaktive Quizze zu erstellen!",
            zh: "您目前没有有效的订阅计划。立即订阅以创建令人惊叹的互动测验！",
            ja: "現在有効なサブスクリプションがありません。今すぐ登録して、素晴らしいクイズを作成しましょう！",
            ko: "아직 활성 구독 플랜이 없습니다. 지금 구독하여 놀라운 퀴즈를 만들어보세요!"
        },
        firstPlanBtn: {
            en: "Explore Plans",
            it: "Esplora i Piani",
            es: "Explorar Planes",
            fr: "Voir les Forfaits",
            de: "Pläne Ansehen",
            zh: "查看计划",
            ja: "プランを見る",
            ko: "요금제 확인하기"
        }
    }
};

for (const lang of locales) {
    const filePath = path.join(messagesDir, `${lang}.json`);
    if (fs.existsSync(filePath)) {
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        
        if (!data.QuizLimitModal) data.QuizLimitModal = {};
        
        data.QuizLimitModal.noPlanTitle = translations.QuizLimitModal.noPlanTitle[lang] || translations.QuizLimitModal.noPlanTitle['en'];
        data.QuizLimitModal.noPlanSubtitle = translations.QuizLimitModal.noPlanSubtitle[lang] || translations.QuizLimitModal.noPlanSubtitle['en'];
        data.QuizLimitModal.noPlanMessage = translations.QuizLimitModal.noPlanMessage[lang] || translations.QuizLimitModal.noPlanMessage['en'];
        data.QuizLimitModal.firstPlanBtn = translations.QuizLimitModal.firstPlanBtn[lang] || translations.QuizLimitModal.firstPlanBtn['en'];

        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
        console.log(`Updated QuizLimitModal in ${lang}.json`);
    }
}
