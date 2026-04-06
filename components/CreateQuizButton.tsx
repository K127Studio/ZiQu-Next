"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { QuizLimitModal } from "@/components/QuizLimitModal";
import {Button} from "@/components/common/button";

interface CreateQuizButtonProps {
    locale: string;
    t: any;
    quizCount: number;
    maxQuizzes: number | null;
}

export function CreateQuizButton({ locale, t, quizCount, maxQuizzes }: CreateQuizButtonProps) {
    const [isModalOpen, setIsModalOpen] = useState(false);

    const isLimitReached = maxQuizzes !== null && quizCount >= maxQuizzes;

    if (isLimitReached) {
        return (
            <>
                <Button
                    onClick={() => setIsModalOpen(true)}
                    variant="primary"
                    size="md"
                    icon={<Plus size={16} />}
                >
                    {t}
                </Button>
                <QuizLimitModal 
                    isOpen={isModalOpen} 
                    onClose={() => setIsModalOpen(false)} 
                    currentCount={quizCount} 
                    maxCount={maxQuizzes || 0} 
                />
            </>
        );
    }

    return (
                <Button
                   href={`/dashboard/create`}
                    variant="primary"
                    size="md"
                    icon={<Plus size={16} />}
                >
                    {t}
                </Button>
    );
}
