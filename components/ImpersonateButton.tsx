'use client';

import { useSession } from "next-auth/react";
import { LogIn } from "lucide-react";
import { useRouter } from "@/lib/navigation";
import { useState } from "react";

interface ImpersonateButtonProps {
    hostId: string;
    hostName: string;
}

export function ImpersonateButton({ hostId, hostName }: ImpersonateButtonProps) {
    const { update } = useSession();
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);

    const handleImpersonate = async () => {
        setIsLoading(true);
        await update({
            impersonateUserId: hostId,
            impersonateName: hostName
        });
        router.push("/dashboard");
        router.refresh();
    };

    return (
        <button
            onClick={handleImpersonate}
            disabled={isLoading}
            className="flex items-center gap-2 px-6 py-3 bg-custom-purple/10 text-custom-purple dark:bg-custom-cyan/10 dark:text-custom-cyan rounded-lg font-bold text-xs uppercase tracking-widest hover:bg-custom-purple hover:text-white dark:hover:bg-custom-cyan dark:hover:text-custom-dark transition-all disabled:opacity-50"
        >
            <LogIn size={14} />
            {isLoading ? "..." : "Log in as host"}
        </button>
    );
}
