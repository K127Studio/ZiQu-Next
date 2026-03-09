'use client';

import { AVAILABLE_AVATARS } from '@/lib/types';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { useTranslations } from 'next-intl';

interface AvatarSelectorProps {
    selectedAvatar: string;
    onSelect: (avatar: string) => void;
}

export function AvatarSelector({ selectedAvatar, onSelect }: AvatarSelectorProps) {
    const t = useTranslations('Join');

    return (
        <div className="grid grid-cols-4 gap-4 max-w-sm mx-auto">
            {AVAILABLE_AVATARS.map((avatar) => (
                <button
                    key={avatar}
                    type="button"
                    onClick={() => onSelect(avatar)}
                    className={cn(
                        "relative aspect-square rounded-xl overflow-hidden border-4 transition-all hover:scale-105",
                        selectedAvatar === avatar
                            ? "border-primary scale-110"
                            : "border-transparent opacity-60 grayscale-[0.5]"
                    )}
                >
                    <img
                        src={avatar}
                        alt={t('avatar')}
                        className="w-full h-full object-cover"
                    />
                </button>
            ))}
        </div>
    );
}
