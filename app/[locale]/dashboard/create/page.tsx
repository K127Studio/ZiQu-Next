'use client';

import { useEffect, useState } from 'react';
import { QuizForm } from '@/components/QuizForm';
import { QuizLimitModal } from '@/components/QuizLimitModal';
import { useRouter } from '@/lib/navigation';

export default function CreateQuizPage() {
    const [themes, setThemes] = useState<any[]>([]);
    const [quota, setQuota] = useState<{ current: number, max: number | null }>({ current: 0, max: null });
    const [isLimitReached, setIsLimitReached] = useState(false);
    const router = useRouter();

    useEffect(() => {
        fetch('/api/host/themes')
            .then(res => res.json())
            .then(data => setThemes(Array.isArray(data) ? data : []))
            .catch(err => console.error('Fetch themes error:', err));

        // Fetch current quiz count and limit from host profile
        fetch('/api/host/profile')
            .then(res => res.json())
            .then(data => {
                if (data) {
                    const activePlan = data.subscriptionPlans?.[0];
                    const current = data._count?.quizzes || 0;
                    const max = activePlan?.subscription?.maxQuizzes ?? 0;
                    setQuota({ current, max });
                    
                    if (!activePlan || (max !== null && current >= max)) {
                        setIsLimitReached(true);
                    }
                }
            })
            .catch(err => console.error('Fetch profile error:', err));
    }, []);

    return (
        <>
            <QuizForm mode="CREATE" availableThemes={themes} />
            <QuizLimitModal 
                isOpen={isLimitReached} 
                onClose={() => router.push('/dashboard')} 
                currentCount={quota.current} 
                maxCount={quota.max || 0} 
            />
        </>
    );
}
