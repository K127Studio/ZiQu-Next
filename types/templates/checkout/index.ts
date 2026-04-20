import { QuizHost, User } from "@/types";

/**
 * UserProfile derivato direttamente dai modelli Prisma.
 * Usiamo Pick per prendere i campi dall'Host e aggiungiamo 
 * quelli che risiedono sul modello User (name, email).
 */
export interface UserProfile extends Pick<QuizHost, 'phone' | 'country' | 'city' | 'street' | 'zipCode'> {
    name: string;  // Da User.name
    email: string; // Da User.email
}

/**
 * PlanDetails rappresenta i dati del piano Stripe 
 * necessari per il checkout.
 */
export interface PlanDetails {
    id: string;
    amount: number;
    currency: string;
    interval: string;
    productName: string;
}

/**
 * Props per il componente CheckoutForm
 */
export interface CheckoutFormProps {
    initialProfile: UserProfile;
    plan: PlanDetails;
}

/**
 * Risposta dell'API per la verifica dei Coupon/Promo Codes
 */
export interface PromoVerifyResponse {
    stripePromotionCodeId: string;
    percentOff: number;
    name: string;
    error?: string;
}


export interface CreateSubscriptionRequest {
    priceId: string;
    locale?: string;
    promoCodeId?: string | null;
}


/**
 * Risposta dell'API per la creazione della Subscription su Stripe
 */
export interface SubscriptionResponse {
    clientSecret: string;
    subscriptionId: string;
    error?: string;
}

export  interface CheckoutFormProps {
    initialProfile: UserProfile;
    plan: PlanDetails;
}