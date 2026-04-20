// types/templates/dashboard/hosts/index.ts

import { Subscription } from "@/types"; // Assumendo che Subscription rimanga nel file principale

export interface HostListItem {
    id: string;
    userId: string;
    hasLogo: boolean;
    user: { 
        name: string | null; 
        email: string | null; 
    };
    subscription: { 
        name: string; 
    } | null;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
    revenue: number;
}

export interface AdminHostsResponse {
    hosts: HostListItem[];
    totalItems: number;
    totalPages: number;
    subscriptions: Subscription[];
}