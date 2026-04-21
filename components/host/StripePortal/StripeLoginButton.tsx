'use client';

import { useState } from "react";
import { Link } from "@/lib/navigation";
import { CreditCard, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface StripeLoginButtonProps {
    hostId: string;
    className?: string;
}

export function StripeLoginButton({ hostId, className }: StripeLoginButtonProps) {
    const [loading, setLoading] = useState(false);

    const handleManageBilling = async (e: React.MouseEvent) => {
        // Impediamo la navigazione immediata per creare la sessione
        e.preventDefault();
        if (loading) return;

        setLoading(true);
        try {
            const response = await fetch(`/api/stripe/create-portal?hostId=${hostId}`, {
                method: "POST",
            });

            const data = await response.json();

            if (data.url) {
                // Reindirizzamento manuale all'URL fornito da Stripe
              window.open(data.url, '_blank', 'noopener,noreferrer');
            } else {
                console.error("Errore:", data.error);
                alert("Non è stato possibile accedere alla gestione pagamenti.");
            }
        } catch (error) {
            console.error("Errore nella richiesta:", error);
            alert("Errore di connessione.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Link
            href="#" // Placeholder obbligatorio per Link
            onClick={handleManageBilling}
            className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg font-bold transition-all",
                "text-custom-dark/60 dark:text-custom-cream/60 hover:bg-custom-dark/5 dark:hover:bg-custom-cream/5 hover:text-custom-dark dark:hover:text-white",
                loading && "opacity-50 pointer-events-none",
                className
            )}
        >
            {loading ? (
                <Loader2 size={20} className="animate-spin text-custom-purple dark:text-custom-cyan" />
            ) : (
                <CreditCard size={20} />
            )}
            <span>Manage Account</span>
        </Link>
    );
}