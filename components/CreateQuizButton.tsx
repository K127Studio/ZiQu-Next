"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { QuizLimitModal } from "@/components/QuizLimitModal";
import Link from "next/link";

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
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="bg-custom-purple text-white px-8 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-custom-cyan transition-all shadow-lg active:scale-95 flex items-center gap-2"
                >
                    <Plus size={16} /> {t}
                </button>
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
        <Link
            href={`/${locale}/dashboard/create`}
            className="bg-custom-purple text-white px-8 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-custom-cyan transition-all shadow-lg active:scale-95 flex items-center gap-2"
        >
            <Plus size={16} /> {t}
        </Link>
    );
}
