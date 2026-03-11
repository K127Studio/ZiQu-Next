import { Player } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';

interface PlayerListProps {
    players: Player[];
    className?: string;
}

export function PlayerList({ players, className }: PlayerListProps) {
    const tHost = useTranslations('Host');
    const tCommon = useTranslations('Common');

    return (
        <div className={cn("grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6", className)}>
            {players.map((player) => (
                <div
                    key={player.id}
                    className="flex flex-col items-center gap-2 animate-in fade-in zoom-in duration-300"
                >
                    <div className="relative w-20 h-20 rounded-2xl overflow-hidden border-4 border-custom-cream shadow-xl bg-custom-cream">
                        <img
                            src={player.avatar}
                            alt={player.name}
                            className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-0 right-0 left-0 bg-custom-dark/60 text-white text-[10px] py-0.5 text-center font-bold">
                            {player.score} {tCommon('points')}
                        </div>
                    </div>
                    <span className="font-bold text-lg text-white drop-shadow-md truncate max-w-full">
                        {player.name}
                    </span>
                </div>
            ))}
            {players.length === 0 && (
                <div className="col-span-full py-12 text-center text-white/60 italic text-xl">
                    {tHost('waitingPlayers')}...
                </div>
            )}
        </div>
    );
}
