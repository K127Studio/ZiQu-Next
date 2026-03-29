const fs = require('fs');
const path = require('path');

const locales = ['de', 'en', 'es', 'fr', 'it', 'ja', 'ko', 'zh'];
const messagesDir = path.join(__dirname, 'messages');

const newTranslations = {
    en: { transactionId: "Transaction ID", invoiceSent: "Invoice Sent", discountCode: "Discount Code", stripeInfo: "Stripe Information", stripeSubId: "Stripe Subscription ID", stripeCustomerId: "Stripe Customer ID", stripeSessionId: "Stripe Checkout Session ID", paidAmount: "Paid Amount", currency: "Currency", confirmDeleteTitle: "Delete Subscription Plan", confirmDeleteMessage: "Are you sure you want to delete this active plan? If linked to Stripe, the subscription will be cancelled immediately.", delete: "Delete" },
    it: { transactionId: "ID Transazione", invoiceSent: "Fattura Inviata", discountCode: "Codice Sconto", stripeInfo: "Informazioni Stripe", stripeSubId: "Stripe Subscription ID", stripeCustomerId: "Stripe Customer ID", stripeSessionId: "ID Sessione Checkout Stripe", paidAmount: "Importo Pagato", currency: "Valuta", confirmDeleteTitle: "Elimina Piano", confirmDeleteMessage: "Sei sicuro di voler eliminare questo piano? Se collegato a Stripe, l'abbonamento verrà cancellato.", delete: "Elimina" },
    es: { transactionId: "ID de Transacción", invoiceSent: "Factura Enviada", discountCode: "Código de Descuento", stripeInfo: "Información de Stripe", stripeSubId: "Stripe Subscription ID", stripeCustomerId: "Stripe Customer ID", stripeSessionId: "ID de Sesión de Pago", paidAmount: "Monto Pagado", currency: "Moneda", confirmDeleteTitle: "Eliminar Plan", confirmDeleteMessage: "¿Estás seguro de que deseas eliminar este plan? Si está vinculado a Stripe, la suscripción se cancelará.", delete: "Eliminar" },
    fr: { transactionId: "ID de Transaction", invoiceSent: "Facture Envoyée", discountCode: "Code de Réduction", stripeInfo: "Informations Stripe", stripeSubId: "Stripe Subscription ID", stripeCustomerId: "Stripe Customer ID", stripeSessionId: "ID de Session de Paiement", paidAmount: "Montant Payé", currency: "Devise", confirmDeleteTitle: "Supprimer le plan", confirmDeleteMessage: "Êtes-vous sûr de vouloir supprimer ce plan ? S'il est lié à Stripe, l'abonnement sera annulé.", delete: "Supprimer" },
    de: { transactionId: "Transaktions-ID", invoiceSent: "Rechnung Gesendet", discountCode: "Rabattcode", stripeInfo: "Stripe-Informationen", stripeSubId: "Stripe Subscription ID", stripeCustomerId: "Stripe Customer ID", stripeSessionId: "Zahlungssitzungs-ID", paidAmount: "Bezahlter Betrag", currency: "Währung", confirmDeleteTitle: "Plan Löschen", confirmDeleteMessage: "Möchten Sie diesen Plan wirklich löschen? Wenn er mit Stripe verknüpft ist, wird das Abonnement storniert.", delete: "Löschen" },
    zh: { transactionId: "交易ID", invoiceSent: "已发送发票", discountCode: "折扣码", stripeInfo: "Stripe信息", stripeSubId: "Stripe订阅ID", stripeCustomerId: "Stripe客户ID", stripeSessionId: "Stripe支付会话ID", paidAmount: "已付金额", currency: "货币", confirmDeleteTitle: "删除订阅计划", confirmDeleteMessage: "您确定要删除此有效计划吗？如果链接到Stripe，订阅将立即取消。", delete: "删除" },
    ja: { transactionId: "トランザクションID", invoiceSent: "請求書送信済み", discountCode: "割引コード", stripeInfo: "Stripe情報", stripeSubId: "StripeサブスクリプションID", stripeCustomerId: "Stripe顧客ID", stripeSessionId: "StripeチェックアウトセッションID", paidAmount: "支払金額", currency: "通貨", confirmDeleteTitle: "プランを削除", confirmDeleteMessage: "このアクティブなプランを削除してもよろしいですか？ Stripeにリンクされている場合、サブスクリプションは直ちにキャンセルされます。", delete: "削除" },
    ko: { transactionId: "트랜잭션 ID", invoiceSent: "청구서 발송됨", discountCode: "할인 코드", stripeInfo: "Stripe 정보", stripeSubId: "Stripe 구독 ID", stripeCustomerId: "Stripe 고객 ID", stripeSessionId: "Stripe 체크아웃 세션 ID", paidAmount: "결제 금액", currency: "통화", confirmDeleteTitle: "계획 삭제", confirmDeleteMessage: "이 활성 플랜을 삭제하시겠습니까? Stripe에 연결된 경우 구독이 즉시 취소됩니다.", delete: "삭제" }
};

for (const lang of locales) {
    const filePath = path.join(messagesDir, `${lang}.json`);
    if (fs.existsSync(filePath)) {
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        
        // Ensure SubscriptionPlanModal exists
        if (!data.SubscriptionPlanModal) {
            data.SubscriptionPlanModal = {};
        }

        const trans = newTranslations[lang] || newTranslations['en'];
        
        for (const [key, val] of Object.entries(trans)) {
            data.SubscriptionPlanModal[key] = val;
        }

        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
        console.log(`Updated ${lang}.json`);
    }
}
