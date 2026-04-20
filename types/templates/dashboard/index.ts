import { QuizHost, Subscription, SubscriptionPlan, User } from "@/types";

export interface SuperadminDashboardStats {
    totalHosts: number;
    totalQuizzes: number;
    activeSubscribers: number;
    finalTotalRevenue: number;
    chartData: {
        distributions: { subscriptions: { name: string; count: number }[] };
        timelines: {
            revenue: { month: string; amount: number }[];
            hosts: { month: string; count: number }[];
        };
        ranking: { name: string; revenue: number }[];
    };
}


export type SubscriptionPlanWithDetails = SubscriptionPlan & {
    subscription: Subscription | null;
};

export interface ThemeSummary {
    id: string;
    name: string;
    primaryColor?: string | null;
    secondaryColor?: string | null;
    hasBgImage: boolean;
    isVideo: boolean;
}

export interface QuizSummary {
    id: string;
    title: string;
    isSample: boolean;
    createdAt: Date | string;
    questionDuration: number;
    _count?: { questions: number };
}

// Tipo esteso per includere le relazioni fornite dall'API
export type HostProfileWithRelations = QuizHost & {
    user?: Partial<User>;
    _count?: { quizzes: number };
    quizzes?: QuizSummary[];
    subscriptionPlans?: SubscriptionPlanWithDetails[];
};