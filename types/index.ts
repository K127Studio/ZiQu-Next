/**
 * ZIQU.app - Centralized Type Definitions
 * Based on Prisma Schema
 */

// --- ENUMS ---

export enum UserRole {
  SUPERUSER = "SUPERUSER",
  QUIZ_HOST = "QUIZ_HOST",
}

export enum QuestionType {
  TEXT = "TEXT",
  IMAGE = "IMAGE",
  PRESSURE = "PRESSURE",
}

export enum ScoringType {
  SINGLE = "SINGLE",
  SEMI = "SEMI",
  PENALTY = "PENALTY",
}

export enum PromoterType {
  INTERNAL = "INTERNAL",
  INFLUENCER = "INFLUENCER",
  SALES_AGENT = "SALES_AGENT",
  PARTNER = "PARTNER",
  EMPLOYEE = "EMPLOYEE",
  VIP_CUSTOMER = "VIP_CUSTOMER",
}

export enum DiscountDuration {
  ONCE = "ONCE",
  FOREVER = "FOREVER",
  REPEATING = "REPEATING",
}

// --- INTERFACES ---

export interface User {
  id: string;
  name?: string | null;
  email?: string | null;
  emailVerified?: Date | null;
  image?: string | null;
  password?: string | null;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
  accounts?: Account[];
  hostProfile?: QuizHost | null;
  sessions?: Session[];
}

export interface Account {
  id: string;
  userId: string;
  type: string;
  provider: string;
  providerAccountId: string;
  refresh_token?: string | null;
  access_token?: string | null;
  expires_at?: number | null;
  token_type?: string | null;
  scope?: string | null;
  id_token?: string | null;
  session_state?: string | null;
  user?: User;
}

export interface Session {
  id: string;
  sessionToken: string;
  userId: string;
  expires: Date;
  user?: User;
}

export interface QuizHost {
  id: string;
  userId: string;
  phone?: string | null;
  subscriptionId?: string | null;
  logo?: Buffer | Uint8Array | null; // Bytes in Prisma mapping
  banner?: Buffer | Uint8Array | null;
  bestScore: number;
  totalPlayers: number;
  city?: string | null;
  country?: string | null;
  street?: string | null;
  zipCode?: string | null;
  createdAt: Date;
  updatedAt: Date;
  lastActiveSession?: Date | null;
  quizzes?: Quiz[];
  subscription?: Subscription | null;
  user?: User;
  subscriptionPlans?: SubscriptionPlan[];
  discountClicks?: DiscountClick[];
}

export interface Quiz {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  hostId?: string | null;
  questionDuration: number;
  themeId?: string | null;
  isSample: boolean;
  questions?: Question[];
  host?: QuizHost | null;
  theme?: Theme | null;
}

export interface Question {
  id: string;
  text: string;
  quizId: string;
  order: number;
  scoringType: ScoringType;
  type: QuestionType;
  image?: Buffer | Uint8Array | null;
  answers?: Answer[];
  quiz?: Quiz;
}

export interface Answer {
  id: string;
  text: string;
  isCorrect: boolean;
  questionId: string;
  points: number;
  question?: Question;
}

export interface Subscription {
  id: string;
  name: string;
  priceMonthly: number;
  priceSemestral: number;
  priceAnnual: number;
  stripePriceIdMonthly?: string | null;
  stripePriceIdSemestral?: string | null;
  stripePriceIdAnnual?: string | null;
  maxQuizzes: number;
  maxSessionsPerMonth: number;
  hasAiAssistant: boolean;
  createdAt: Date;
  updatedAt: Date;
  hosts?: QuizHost[];
  subscriptionPlans?: SubscriptionPlan[];
  themes?: Theme[];
}

export interface Theme {
  id: string;
  name: string;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  fontFamily?: string | null;
  isSample: boolean;
  createdAt: Date;
  updatedAt: Date;
  soundtrack?: Buffer | Uint8Array | null;
  bgImage?: Buffer | Uint8Array | null;
  bgMediaType?: string | null;
  soundtrackName?: string | null;
  quizzes?: Quiz[];
  subscriptions?: Subscription[];
  hasSoundtrack?: boolean; // UI helper
}

export interface SubscriptionPlan {
  id: string;
  hostId: string;
  subscriptionId: string;
  startDate: Date;
  endDate: Date;
  duration?: string | null;
  transactionId?: string | null;
  invoiceSent: boolean;
  paidAmount: number;
  discountCode?: string | null;
  stripeSubscriptionId?: string | null;
  stripeCustomerId?: string | null;
  stripeCheckoutSessionId?: string | null;
  currency: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  sessionsLeft: number;
  host?: QuizHost;
  subscription?: Subscription;
}

export interface Promoter {
  id: string;
  name: string;
  type: PromoterType;
  email?: string | null;
  commissionRate?: number | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
  promoCodes?: PromoCode[];
}

export interface DiscountRule {
  id: string;
  stripeCouponId: string;
  name: string;
  percentOff: number;
  duration: DiscountDuration;
  durationInMonths?: number | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
  promoCodes?: PromoCode[];
}

export interface PromoCode {
  id: string;
  stripePromotionCodeId: string;
  code: string;
  promoterId: string;
  discountRuleId: string;
  expiresAt?: Date | null;
  maxRedemptions?: number | null;
  firstTimeTransaction: boolean;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
  promoter?: Promoter;
  discountRule?: DiscountRule;
}

export interface PartnerDiscount {
  id: string;
  title: string;
  description?: string | null;
  discountCode?: string | null;
  affiliateUrl: string;
  logo?: Buffer | Uint8Array | null;
  requiredMonths: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  clicks?: DiscountClick[];
}

export interface DiscountClick {
  id: string;
  discountId: string;
  hostId: string;
  createdAt: Date;
  userAgent?: string | null;
  ipAddress?: string | null;
  discount?: PartnerDiscount;
  host?: QuizHost;
}

// --- UTILITY TYPES (Helper per il Frontend) ---

// Esempio: Quiz con domande incluse per la view del gioco
export type QuizWithQuestions = Quiz & {
  questions: (Question & {
    answers: Answer[];
  })[];
};

// Esempio: User con il suo profilo Host
export type FullUser = User & {
  hostProfile: QuizHost | null;
};

export interface AuthenticatedUser extends Pick<User, 'id' | 'email' | 'name' | 'role'> {
  id: string; // Garantiamo che l'ID sia presente
}