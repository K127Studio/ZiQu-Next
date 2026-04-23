import { QuizHost, Subscription } from "@/types";

export interface QuizHostListItem extends QuizHost {
    hasLogo: boolean;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
    revenue: number;
}

export interface AdminHostsResponse {
    hosts: QuizHostListItem[];
    totalItems: number;
    totalPages: number;
    subscriptions: Subscription[];
}