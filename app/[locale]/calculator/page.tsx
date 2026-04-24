'use client';

import { useTranslations, useLocale } from 'next-intl';
import { useState, useMemo, useEffect } from "react";
import { LucideIcon } from "lucide-react";
import {
    TrendingUp,
    CheckCircle2,
    Zap,
    ArrowUp,
    Utensils,
    ChevronDown,
    Gamepad2,
    Wine,
    Users
} from "lucide-react";
import RevenueChart from "@/components/RevenueChart";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Foooter";
import ActionButton from '@/components/guest/action-button';
import { Select, SelectOption } from '@/components/common/select';
import { cn } from '@/lib/utils';

// --- Dati & Helpers ---
const COUNTRY_PRICES: Record<string, { beer_price: number; dinner_price: number; currency: string; flag: string; name: string }> = {
    it: { beer_price: 5.00, dinner_price: 16.00, currency: 'EUR', flag: '🇮🇹', name: 'Italia' },
    de: { beer_price: 4.50, dinner_price: 15.50, currency: 'EUR', flag: '🇩🇪', name: 'Deutschland' },
    fr: { beer_price: 6.50, dinner_price: 18.00, currency: 'EUR', flag: '🇫🇷', name: 'France' },
    es: { beer_price: 3.00, dinner_price: 13.00, currency: 'EUR', flag: '🇪🇸', name: 'España' },
    nl: { beer_price: 6.00, dinner_price: 18.50, currency: 'EUR', flag: '🇳🇱', name: 'Nederland' },
    ie: { beer_price: 6.80, dinner_price: 19.00, currency: 'EUR', flag: '🇮🇪', name: 'Ireland' },
    pt: { beer_price: 2.50, dinner_price: 10.50, currency: 'EUR', flag: '🇵🇹', name: 'Portugal' },
    fi: { beer_price: 7.50, dinner_price: 18.00, currency: 'EUR', flag: '🇫🇮', name: 'Finland' },
    at: { beer_price: 4.90, dinner_price: 15.00, currency: 'EUR', flag: '🇦🇹', name: 'Österreich' },
    be: { beer_price: 4.60, dinner_price: 16.50, currency: 'EUR', flag: '🇧🇪', name: 'Belgium' },
    gr: { beer_price: 5.00, dinner_price: 12.00, currency: 'EUR', flag: '🇬🇷', name: 'Greece' },
    us: { beer_price: 7.00, dinner_price: 20.00, currency: 'USD', flag: '🇺🇸', name: 'United States' },
    jp: { beer_price: 630, dinner_price: 1200, currency: 'JPY', flag: '🇯🇵', name: '日本' },
    cn: { beer_price: 15, dinner_price: 45, currency: 'CNY', flag: '🇨🇳', name: '中国' },
    kr: { beer_price: 4500, dinner_price: 10000, currency: 'KRW', flag: '🇰🇷', name: '한국' },
};

const CURRENCY_SYMBOLS: Record<string, string> = { EUR: '€', USD: '$', JPY: '¥', CNY: '¥', KRW: '₩' };

export default function CalculatorPage() {
    const t = useTranslations('Calculator');
    const locale = useLocale();

    const [country, setCountry] = useState('us');
    const [tables, setTables] = useState(15);
    const [playersPerTable, setPlayersPerTable] = useState(4);
    const [occupancy, setOccupancy] = useState(15);
    const [nightsPerMonth, setNightsPerMonth] = useState(4);
    const [includeDinner, setIncludeDinner] = useState(true);
    const [hasAgency, setHasAgency] = useState(false);
    const [agencyCost, setAgencyCost] = useState(150);

    const prices = COUNTRY_PRICES[country] || COUNTRY_PRICES['it'];
    const sym = CURRENCY_SYMBOLS[prices.currency] || prices.currency;

    const [isDarkMode, setIsDarkMode] = useState(false);

    useEffect(() => {
        // Funzione per controllare la classe dark
        const checkDark = () => {
            setIsDarkMode(document.documentElement.classList.contains('dark'));
        };

        // Controllo iniziale
        checkDark();

        // Osserviamo se la classe cambia (es. quando l'utente clicca lo switch)
        const observer = new MutationObserver(checkDark);
        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class'],
        });

        return () => observer.disconnect();
    }, []);

    // --- Calculations ---
    const results = useMemo(() => {
        const totalCapacity = tables * playersPerTable;
        const basePlayers = Math.max(1, Math.round(totalCapacity * (occupancy / 100)));
        const extraPlayers = Math.round(totalCapacity * 0.30);
        const ziquTotalPlayers = basePlayers + extraPlayers;
        const ziquDrinkRev = (ziquTotalPlayers * 3) * prices.beer_price;
        const ziquDinnerRev = (includeDinner ? Math.round(ziquTotalPlayers * 0.50) : 0) * prices.dinner_price;
        const baseDrinkRev = (basePlayers * 2) * prices.beer_price;
        const baseDinnerRev = (includeDinner ? Math.round(basePlayers * 0.30) : 0) * prices.dinner_price;
        const perMonthExtra = ((ziquDrinkRev + ziquDinnerRev) - (baseDrinkRev + baseDinnerRev)) * nightsPerMonth;
        const agencyExtraPlayers = Math.round(extraPlayers * 0.70);
        const agencyTotalPlayers = basePlayers + agencyExtraPlayers;
        const agencyNightRev = (agencyTotalPlayers * 3 * prices.beer_price) + (includeDinner ? Math.round(agencyTotalPlayers * 0.50) * prices.dinner_price : 0);

        return {
            extraPlayers,
            drinkRevenue: ziquDrinkRev - baseDrinkRev,
            dinnerUpsell: ziquDinnerRev - baseDinnerRev,
            perMonth: perMonthExtra,
            perYear: perMonthExtra * 12,
            baselinePerMonth: (baseDrinkRev + baseDinnerRev) * 16,
            ziquNetPerMonth: perMonthExtra - 16.99,
            agencyNetPerMonth: ((agencyNightRev - (baseDrinkRev + baseDinnerRev)) * nightsPerMonth) - (agencyCost * nightsPerMonth)
        };
    }, [country, tables, playersPerTable, occupancy, nightsPerMonth, includeDinner, prices, agencyCost]);

    const localeMarketData = useMemo(() => {
        const mapping: Record<string, { minCost: number; maxCost: number; sym: string }> = {
            it: { minCost: 50, maxCost: 350, sym: '€' },
            ja: { minCost: 7500, maxCost: 52500, sym: '¥' },
            ko: { minCost: 75000, maxCost: 525000, sym: '₩' },
        };
        return mapping[locale] || { minCost: 60, maxCost: 400, sym: '$' };
    }, [locale]);

    return (
        <main className="min-h-screen bg-custom-cream dark:bg-custom-dark font-sans relative">
            <div className="fixed inset-0 pointer-events-none z-[-1] overflow-hidden">
                <div className="absolute -top-1/4 -right-1/4 w-3/4 h-3/4 bg-emerald-500/10 rounded-full blur-[120px]" />
                <div className="absolute -bottom-1/4 -left-1/4 w-3/4 h-3/4 bg-custom-purple/10 rounded-full blur-[120px]" />
            </div>

            <Navbar variant="absolute" page="calculator" />

            {/* CONTAINER PRINCIPALE (Vincolo di larghezza condiviso) */}
            <div className="max-w-[1400px] mx-auto px-4 md:px-12 pt-28 md:pt-36 md:pb-12 lg:pb-24 relative z-10">

                {/* Header */}
                <div className="my-16 text-center max-w-4xl mx-auto">
                    <h1 className="text-4xl md:text-8xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tighter leading-[0.9] mb-6">
                        {t('title')}
                    </h1>
                    <p className="text-lg md:text-xl text-custom-dark/60 dark:text-custom-cream/60 font-medium">
                        {t('intro')}
                    </p>
                </div>

                {/* GRID: Sidebar + Results */}
                {/* Il min-w-0 sulla colonna destra è la chiave anti-fuoriuscita */}
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(320px,400px)_1fr] gap-12 items-stretch w-full max-w-full overflow-visible">

                    {/* COLONNA SINISTRA: Sidebar */}
                    <aside className="h-full order-2 lg:order-1">
                        <div className="bg-white/90 dark:bg-custom-dark/90 rounded-2xl p-6 border border-custom-dark/5 shadow-2xl backdrop-blur-xl h-full lg:sticky lg:top-32">
                            <div className="flex flex-col justify-between h-full">
                                <div>
                                    <div className="mb-8">
                                        <label className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-2 block">{t('countryLabel')}</label>
                                        <div className="relative mb-4">
                                            <Select value={country} onChange={val => setCountry(val)}>
                                                {Object.entries(COUNTRY_PRICES).map(([code, p]) => (
                                                    <SelectOption key={code} value={code}>{p.flag} {p.name}</SelectOption>
                                                ))}
                                            </Select>
                                        </div>
                                        <div className="flex justify-between px-2">
                                            <PriceBadge icon={Wine} label="Beer" val={`${sym}${prices.beer_price}`} color="text-orange-500" alignment="start" />
                                            <PriceBadge icon={Utensils} label="Meal" val={`${sym}${prices.dinner_price}`} color="text-emerald-500" alignment="end" />
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <SliderCard label={t('tablesLabel')} value={tables} min={5} max={100} onChange={setTables} display={tables} />
                                        <SliderCard label={t('playersLabel')} value={playersPerTable} min={2} max={8} onChange={setPlayersPerTable} display={playersPerTable} />
                                        <SliderCard label={t('occupancyLabel')} value={occupancy} min={5} max={100} step={5} onChange={setOccupancy} display={`${occupancy}%`} />
                                        <SliderCard label={t('nightsLabel')} value={nightsPerMonth} min={1} max={12} onChange={setNightsPerMonth} display={nightsPerMonth} />
                                    </div>
                                </div>

                                <div className="mt-8 pt-8 border-t border-custom-dark/5 space-y-3">
                                    <ToggleRow active={includeDinner} onClick={() => setIncludeDinner(!includeDinner)} icon={Utensils} label={t('dinnerToggleLabel')} color="bg-orange-500" />
                                    <ToggleRow active={hasAgency} onClick={() => setHasAgency(!hasAgency)} icon={TrendingUp} label={t('hasAgencyToggle')} color="bg-rose-500" />
                                    {hasAgency && (
                                        <div className="mt-6 pt-6 border-t border-custom-dark/5 dark:border-custom-cream/5">
                                            <div className="mt-4 p-5 rounded-2xl bg-rose-500/5 border border-rose-500/10 animate-in fade-in slide-in-from-top-2">
                                                <div className="flex justify-between items-center mb-3 text-rose-500 font-black">
                                                    <span className="text-[10px] uppercase opacity-60">{t('agencyCostLabel')}</span>
                                                    <span className="text-lg">{sym}{agencyCost}</span>
                                                </div>
                                                <input type="range" min={20} max={500} step={10} value={agencyCost} onChange={e => setAgencyCost(Number(e.target.value))} className="w-full h-1.5 bg-rose-200 dark:bg-rose-900/40 rounded-full appearance-none accent-rose-500 cursor-pointer" />
                                            </div>

                                            <div className="mt-6 p-2 rounded-lg bg-linear-to-br from-emerald-500/20 to-emerald-400/5 border border-emerald-500/30">
                                                <div className="text-emerald-600 dark:text-emerald-400 text-sm font-black text-center mb-1">
                                                    {t('agencySavings', { amount: `${sym}${Math.max(0, (agencyCost * nightsPerMonth) - (prices.currency === 'JPY' ? 2500 : (prices.currency === 'KRW' ? 25000 : 16.99))).toLocaleString()}` })}
                                                </div>
                                                <div className="text-center text-[10px] text-emerald-600/60 dark:text-emerald-400/60 font-bold uppercase tracking-widest mt-2">
                                                    {t('basicPlanNote')}
                                                </div>
                                            </div>
                                        </div>

                                    )}
                                </div>
                            </div>
                        </div>
                    </aside>

                    {/* COLONNA DESTRA: Results Area */}
                    <div className="space-y-8 order-1 lg:order-2 min-w-0">
                        {/* Hero Stats */}
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
                            {/* CARD SINISTRA: RISULTATO MENSILE */}
                            <div className="bg-linear-to-br from-custom-purple to-custom-cyan rounded-2xl p-10 text-white shadow-2xl relative overflow-hidden flex flex-col justify-center min-h-[220px]">
                                <TrendingUp className="absolute -right-8 -bottom-8 opacity-10" size={240} />
                                <div className="relative z-10">
                                    {/* Uniformato text-xs e tracking con la card di dx */}
                                    <h4 className="text-[10px] font-black uppercase tracking-widest opacity-60 mb-2">
                                        {t('calcResultMonth')}
                                    </h4>
                                    {/* Uniformato text-5xl md:text-7xl con la card di dx per non creare sbalzi di altezza */}
                                    <div className="text-5xl md:text-7xl font-black tracking-tighter leading-none">
                                        +{sym}{results.perMonth.toLocaleString()}
                                    </div>
                                    {/* L'altezza di questo div ora corrisponderà a quella del badge a destra */}
                                    <div className="mt-6 flex items-center gap-2 font-bold opacity-80 h-9">
                                        <Zap size={20} className="fill-current text-yellow-400" />
                                        {t('grossPerNights', { nights: nightsPerMonth })}
                                    </div>
                                </div>
                            </div>

                            {/* CARD DESTRA: RISULTATO ANNUALE */}
                            <div className="bg-white/80 dark:bg-custom-dark/80 rounded-2xl p-10 border border-custom-dark/5 shadow-xl flex flex-col justify-center min-h-[220px]">
                                <div className="relative z-10">
                                    <h4 className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-2">
                                        {t('annualTitle')}
                                    </h4>
                                    <div className="text-5xl md:text-7xl font-black tracking-tighter text-custom-dark dark:text-custom-cream leading-none">
                                        +{sym}{results.perYear.toLocaleString()}
                                    </div>
                                    {/* h-9 forzato per pareggiare l'altezza della riga "Zap" a sinistra */}
                                    <div className="mt-6 flex items-center h-9">
                                        <div className="px-4 py-2 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-black uppercase tracking-widest w-fit">
                                            {t('ziquCostExcluded')}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            <StatResult
                                icon={Users}
                                label={t('extraClientsLabel')}
                                value={`+${results.extraPlayers}`}
                                sub={t('extraClientsSub')}
                                color="text-sky-500"
                            />
                            <StatResult
                                icon={Wine}
                                label={t('drinkRevenueLabel')}
                                value={`+${sym}${results.drinkRevenue.toLocaleString()}`}
                                sub={t('drinkRevenueSub')}
                                color="text-orange-500"
                            />
                            {includeDinner ? (
                                <StatResult
                                    icon={Utensils}
                                    label={t('foodUpsellLabel')}
                                    value={`+${sym}${results.dinnerUpsell.toLocaleString()}`}
                                    sub={t('foodUpsellSub')}
                                    color="text-emerald-500"
                                />
                            ) : (
                                <div className="bg-custom-dark/5 dark:bg-custom-cream/5 rounded-2xl p-6 border border-transparent flex flex-col items-center justify-center text-center opacity-50">
                                    <Utensils className="text-custom-dark/20 dark:text-custom-cream/20 mb-3" size={24} />
                                    <div className="text-xs font-bold text-custom-dark/40 dark:text-custom-cream/40 uppercase tracking-widest">
                                        {t('foodDisabled')}
                                    </div>
                                </div>
                            )}
                        </div>
                        {/* Explanation Card con Bordo Negativo su Mobile */}
                        <div className="bg-linear-to-br from-custom-pink/80 to-custom-cyan/60 dark:from-custom-pink/60 dark:to-custom-cyan/20 rounded-none md:rounded-2xl -mx-4 md:mx-0 p-6 md:p-12 text-white relative overflow-hidden group">
                            <Gamepad2 size={240} className="absolute -right-16 -bottom-16 opacity-10 rotate-12 group-hover:rotate-0 transition-transform duration-700 pointer-events-none" />
                            <div className="relative z-10 max-w-2xl">
                                <h3 className="text-3xl font-black uppercase tracking-tighter mb-4">{t('whyZiquWins')}</h3>
                                <p className="text-lg font-bold md:font-medium opacity-90 leading-relaxed">
                                    {t('explanationTextDynamic', {
                                        minCost: localeMarketData.minCost,
                                        maxCost: localeMarketData.maxCost,
                                        sym: localeMarketData.sym
                                    })}
                                </p>
                            </div>
                        </div>

                        {/* Chart Area con Bordo Negativo su Mobile */}
                        <div className="bg-white/80 dark:bg-custom-dark/80 rounded-none md:rounded-2xl -mx-4 md:mx-0 p-4 md:px-0 md:border border-custom-dark/5 shadow-xl min-w-0">
                            <div className="mb-10 px-2 md:px-6">
                                <h3 className="text-2xl font-black uppercase tracking-tight">{t('chartTitle')}</h3>
                                <p className="text-xs md:text-sm opacity-40 font-medium">{t('sourceNoteMath')}</p>
                            </div>
                            <div className="flex w-full h-[500px] px-2 md:px-4">
                                <RevenueChart
                                    ziquNetPerMonth={results.ziquNetPerMonth}
                                    agencyNetPerMonth={results.agencyNetPerMonth}
                                    baselinePerMonth={results.baselinePerMonth}
                                    hasAgency={hasAgency}
                                    currency={prices.currency}
                                    currencySymbol={sym}
                                    labelZiqu={t('chartZiquNet')}
                                    labelAgency={t('chartAgency')}
                                    labelBase={t('chartWithout')}
                                    labelTitle={t('chartTitle')}
                                    labelTrend={t('trendTitle')}
                                    labelSourceNote={t('sourceNoteMath')}
                                    isDark={isDarkMode}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* ─── CTA SECTION (Sotto la Griglia, stessa larghezza) ─── */}
                {/* Rimosso max-w perché eredita quello del parent div[1400px] */}
                <section className="mt-24">
                    <div className="relative rounded-none md:rounded-2xl -mx-4 md:mx-0 overflow-hidden bg-custom-dark dark:bg-white p-12 md:p-24 text-center">
                        <div className="absolute inset-0 bg-linear-to-br from-custom-purple/20 via-transparent to-custom-cyan/20" />
                        <div className="relative z-10">
                            <h2 className="text-4xl md:text-7xl font-black text-white dark:text-custom-dark uppercase tracking-tighter mb-8 leading-none">
                                {t('cta.headline')}<br />
                                <span className="text-custom-purple">{t('cta.headlineHighlight')}</span>
                            </h2>
                            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                                <ActionButton href="/sign-in" variant="secondary" size="lg" icon={Zap} iconAnimation="bounce" className="w-full sm:w-auto">
                                    {t('cta.startFree')}
                                </ActionButton>
                                <ActionButton href="/plans" variant="pink" size="lg" icon={ArrowUp} iconRotate iconAnimation="bounce" className="w-full sm:w-auto">
                                    {t('cta.viewPlans')}
                                </ActionButton>
                            </div>
                            <div className="mt-16 pt-8 border-t border-white/10 dark:border-black/10 flex flex-wrap justify-center gap-4 md:gap-8 text-white/40 dark:text-custom-dark/40">
                                {['cta.guarantee1', 'cta.guarantee2', 'cta.guarantee3'].map((key, i) => (
                                    <div key={i} className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest">
                                        <CheckCircle2 size={14} className="text-emerald-500" />
                                        {t(key)}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>
            </div>

            <Footer />
        </main>
    );
}

interface PriceBadgeProps {
    icon: LucideIcon; // Specifica che è un componente icona
    label: string;
    val: string | number;
    color: string;
    alignment?: "start" | "center" | "end"; // Unione di stringhe letterali
}


function PriceBadge({ icon: Icon, label, val, color, alignment = "center" }: PriceBadgeProps) {
    return (
        <div className={cn(
            "flex flex-col gap-1 lukas",
            // Mapping esplicito: Tailwind vede queste stringhe e le compila sicuramente
            alignment === "start" && "items-start",
            alignment === "center" && "items-center",
            alignment === "end" && "items-end"
        )}>
            <div className={cn(
                "flex items-center gap-1.5 opacity-80",
                // Allineamento del testo interno per sicurezza
                alignment === "start" && "justify-start",
                alignment === "center" && "justify-center",
                alignment === "end" && "justify-end"
            )}>
                <Icon size={12} className={color} />
                <span className="text-[10px] font-black uppercase tracking-widest leading-none">
                    {label}
                </span>
            </div>
            <span className="font-black text-sm leading-none">{val}</span>
        </div>
    );
}

function SliderCard({ label, value, min, max, step = 1, onChange, display }: any) {
    const pct = ((value - min) / (max - min)) * 100;
    return (
        <div className="bg-custom-cream dark:bg-white/5 text-custom-dark dark:text-custom-cream rounded-2xl p-4 border border-custom-dark/2">
            <div className="flex justify-between items-center mb-3 px-1">
                <span className="text-[10px] font-black uppercase opacity-80 tracking-widest">{label}</span>
                <span className="font-black text-lg">{display}</span>
            </div>
            <div className="relative h-2 bg-custom-dark/10 dark:bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-linear-to-r from-custom-purple to-custom-cyan transition-all" style={{ width: `${pct}%` }} />
                <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} className="absolute inset-0 opacity-0 cursor-pointer w-full" />
            </div>
        </div>
    );
}

function ToggleRow({ active, onClick, icon: Icon, label, color }: any) {
    return (
        <button onClick={onClick} className="w-full flex items-center justify-between p-4 rounded-2xl bg-custom-dark/3 dark:bg-white/5 hover:scale-[1.01] active:scale-[0.98] transition-all">
            <div className="flex items-center gap-3">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm", color)}>
                    <Icon size={18} />
                </div>
                <span className="font-bold text-sm uppercase tracking-tight">{label}</span>
            </div>
            <div className={cn("w-12 h-6 rounded-full relative transition-colors", active ? color : "bg-custom-dark/20 dark:bg-white/20")}>
                <div className={cn("absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-transform", active ? "translate-x-7" : "translate-x-1")} />
            </div>
        </button>
    );
}

function StatResult({ icon: Icon, label, value, sub, color }: { icon: any, label: string, value: string, sub: string, color: string }) {
    return (
        <div className="bg-white/60 dark:bg-custom-dark/60 rounded-2xl p-6 border border-custom-dark/10 dark:border-custom-cream/10 backdrop-blur-md flex flex-col items-end text-end h-full">
            <Icon className={`${color} mb-3`} size={18} />
            <div className={`text-2xl font-black tracking-tighter ${color} mb-1`}>{value}</div>
            <div className="text-[10px] font-black uppercase tracking-widest text-custom-dark dark:text-custom-cream mb-0.5">{label}</div>
            <div className="text-xs text-custom-dark/40 dark:text-custom-cream/40 font-medium">{sub}</div>
        </div>
    );
}