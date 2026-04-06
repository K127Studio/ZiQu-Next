'use client';

import { useSession } from "next-auth/react";
import { LogIn } from "lucide-react";
import { useRouter } from "@/lib/navigation";
import { useState } from "react";
import {Button} from "@/components/common/button";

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
        <Button
            onClick={handleImpersonate}
            disabled={isLoading}
            variant="secondary"
            size="md"
            icon={<LogIn size={14} />}
        >
            {isLoading ? "..." : "Log in as host"}
        </Button>
    );
}
