'use client';

import { useRouter } from '@/lib/navigation';
import { QuizLimitModal } from '@/components/QuizLimitModal';

interface QuizLimitModalWrapperProps {
    isOpen: boolean;
    currentCount: number;
    maxCount: number;
}

export function QuizLimitModalWrapper({ isOpen, currentCount, maxCount }: QuizLimitModalWrapperProps) {
    const router = useRouter();

    return (
        <QuizLimitModal 
            isOpen={isOpen} 
            onClose={() => router.push('/dashboard' as any)} 
            currentCount={currentCount} 
            maxCount={maxCount} 
        />
    );
}
