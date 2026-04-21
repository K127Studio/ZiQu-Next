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

    const handleSelect = (avatar: string) => {
        // Haptic feedback (short vibration)
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate(40);
        }
        onSelect(avatar);
    };

    return (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-w-sm mx-auto">
            {AVAILABLE_AVATARS.map((avatar) => (
                <button
                    key={avatar}
                    type="button"
                    onClick={() => handleSelect(avatar)}
                    className={cn(
                        "relative aspect-square rounded-2xl overflow-hidden border-4 transition-all duration-300",
                        "hover:scale-105 active:scale-95",
                        selectedAvatar === avatar
                            ? "border-custom-purple scale-110 shadow-lg shadow-custom-purple/30 z-10"
                            : "border-transparent opacity-40 grayscale-[0.5] hover:opacity-100 hover:grayscale-0"
                    )}
                >
                    <img
                        src={avatar}
                        alt={t('avatar')}
                        className="w-full h-full object-cover"
                    />
                    {selectedAvatar === avatar && (
                        <div className="absolute inset-0 bg-custom-purple/10 animate-pulse" />
                    )}
                </button>
            ))}
        </div>
    );
}
