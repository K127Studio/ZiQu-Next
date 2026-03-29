'use client';

import { useTranslations, useLocale } from 'next-intl';
import { Link } from "@/lib/navigation";
import { useState, useMemo, useEffect } from "react";
import {
    TrendingUp,
    Users,
    Trophy,
    Utensils,
    ChevronDown,
    Gamepad2,
    Wine,
    Calculator as CalculatorIcon
} from "lucide-react";
import RevenueChart from "@/components/RevenueChart";
import Navbar from "@/components/marketing/Navbar";

// Country data embedded from country_prices.json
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

const CURRENCY_SYMBOLS: Record<string, string> = {
    EUR: '€', USD: '$', JPY: '¥', CNY: '¥', KRW: '₩'
};

function formatCurrency(amount: number, currency: string): string {
    const sym = CURRENCY_SYMBOLS[currency] || currency;
    if (amount >= 1000000) return `${sym}${(amount / 1000000).toFixed(1)}M`;
    if (amount >= 1000 && (currency === 'JPY' || currency === 'KRW')) return `${sym}${Math.round(amount / 1000)}K`;
    return `${sym}${Math.round(amount).toLocaleString()}`;
}

export default function CalculatorPage() {
    const t = useTranslations('Calculator');
    const tL = useTranslations('Landing');

    const locale = useLocale();
    const [country, setCountry] = useState(() => {
        const mapping: Record<string, string> = {
            it: 'it', de: 'de', fr: 'fr', es: 'es', ko: 'kr', ja: 'jp', zh: 'cn'
        };
        return mapping[locale] || 'us';
    });
    const [tables, setTables] = useState(15);
    const [playersPerTable, setPlayersPerTable] = useState(4);
    const [occupancy, setOccupancy] = useState(15);
    const [nightsPerMonth, setNightsPerMonth] = useState(4);
    const [includeDinner, setIncludeDinner] = useState(true);
    const [hasAgency, setHasAgency] = useState(false);
    const [agencyCost, setAgencyCost] = useState(150);

    const prices = COUNTRY_PRICES[country] || COUNTRY_PRICES['it'];
    const sym = CURRENCY_SYMBOLS[prices.currency] || prices.currency;

    // Auto-adjust agency cost roughly when region/currency changes
    useEffect(() => {
        if (prices.currency === 'JPY' || prices.currency === 'KRW') {
            setAgencyCost(15000);
        } else if (prices.currency === 'USD') {
            setAgencyCost(170);
        } else {
            setAgencyCost(150);
        }
    }, [prices.currency]);

    const localeMarketData = useMemo(() => {
        const mapping: Record<string, { minCost: number; maxCost: number; sym: string }> = {
            it: { minCost: 50, maxCost: 350, sym: '€' },
            es: { minCost: 50, maxCost: 350, sym: '€' },
            de: { minCost: 50, maxCost: 350, sym: '€' },
            fr: { minCost: 50, maxCost: 350, sym: '€' },
            ja: { minCost: 7500, maxCost: 52500, sym: '¥' },
            zh: { minCost: 350, maxCost: 2500, sym: '¥' },
            ko: { minCost: 75000, maxCost: 525000, sym: '₩' },
        };
        return mapping[locale] || { minCost: 60, maxCost: 400, sym: '$' };
    }, [locale]);

    const results = useMemo(() => {
        const totalCapacity = tables * playersPerTable;
        
        // Helper per calcolare l'incasso Base (2 drink/testa, 30% cena) per una data % di affluenza
        const calcBaseNight = (occ: number) => {
            const players = Math.max(1, Math.round(totalCapacity * (occ / 100)));
            const drinkRev = players * 2 * prices.beer_price;
            const dinners = includeDinner ? Math.round(players * 0.30) : 0;
            const dinnerRev = dinners * prices.dinner_price;
            return { players, drinkRev, dinners, dinnerRev, total: drinkRev + dinnerRev };
        };

        // === BASELINE MULTILINEA (Senza Quiz) ===
        // Settimana tipo: 2 sere morte (occupancy), 2 medie (40%), 2 alte (90%)
        const baseDead = calcBaseNight(occupancy);
        const baseMid = calcBaseNight(40);
        const basePeak = calcBaseNight(90);
        
        const weekBaseTotal = (baseDead.total * 2) + (baseMid.total * 2) + (basePeak.total * 2);
        const baselinePerMonth = weekBaseTotal * 4; // Mese da 4 settimane

        // === ZIQU (Sostituisce le sere morte) ===
        // Aggiunge un boost assoluto del 30% della sala
        const extraPlayers = Math.round(totalCapacity * 0.30);
        const totalAttendees = baseDead.players + extraPlayers;
        
        // Nuove abitudini: 3 drink a testa, 50% cena
        const ziquTotalDrinks = totalAttendees * 3;
        const ziquDrinkRevenue = ziquTotalDrinks * prices.beer_price;
        const ziquDinners = includeDinner ? Math.round(totalAttendees * 0.50) : 0;
        const ziquDinnerRevenue = ziquDinners * prices.dinner_price;
        const ziquNightTotal = ziquDrinkRevenue + ziquDinnerRevenue;
        
        // DELTAS PURI per singola serata ZiQu (Rispetto alla serata morta base)
        const extraDrinks = ziquTotalDrinks - (baseDead.players * 2);
        const drinkRevenueExtra = ziquDrinkRevenue - baseDead.drinkRev;
        const dinnerUpsell = ziquDinnerRevenue - baseDead.dinnerRev;
        
        const perNightExtra = ziquNightTotal - baseDead.total;
        const perMonthExtra = perNightExtra * nightsPerMonth;
        const perYearExtra = perMonthExtra * 12;

        // Costo e Utile ZiQu
        const ziquCostPerMonth = prices.currency === 'JPY' ? 2500 : (prices.currency === 'KRW' ? 25000 : 16.99);
        const ziquNetExtraPerMonth = perMonthExtra - ziquCostPerMonth;

        // === EXTERNAL AGENCY ===
        // 30% in meno di boost rispetto a ZiQu
        const agencyExtraPlayers = Math.round(extraPlayers * 0.70);
        const agencyTotalAttendees = baseDead.players + agencyExtraPlayers;
        const agencyTotalDrinks = agencyTotalAttendees * 3;
        const agencyDrinkRevenue = agencyTotalDrinks * prices.beer_price;
        const agencyDinners = includeDinner ? Math.round(agencyTotalAttendees * 0.50) : 0;
        const agencyDinnerRevenue = agencyDinners * prices.dinner_price;
        const agencyNightTotal = agencyDrinkRevenue + agencyDinnerRevenue;
        
        const agencyGrossExtraPerNight = agencyNightTotal - baseDead.total;
        const effectiveAgencyCostPerNight = hasAgency ? agencyCost : (prices.currency === 'EUR' ? 150 : (prices.currency === 'USD' ? 170 : 15000));
        
        // Netto Extra Agenzia
        const agencyNetExtraPerMonth = (agencyGrossExtraPerNight * nightsPerMonth) - (effectiveAgencyCostPerNight * nightsPerMonth);

        return { 
            extraPlayers, 
            totalAttendees, 
            extraDrinks: Math.max(0, extraDrinks), 
            drinkRevenue: Math.max(0, drinkRevenueExtra), 
            dinnerUpsell: Math.max(0, dinnerUpsell), 
            perNight: perNightExtra, 
            perMonth: perMonthExtra, 
            perYear: perYearExtra, 
            baselinePerMonth, 
            ziquNetPerMonth: ziquNetExtraPerMonth, 
            agencyNetPerMonth: agencyNetExtraPerMonth 
        };
    }, [country, tables, playersPerTable, occupancy, nightsPerMonth, includeDinner, prices, hasAgency, agencyCost]);

    return (
        <main className="min-h-screen bg-custom-cream dark:bg-custom-dark font-sans selection:bg-custom-purple selection:text-white overflow-x-hidden">
            {/* Ambient */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
                <div className="absolute -top-1/4 -right-1/4 w-3/4 h-3/4 bg-emerald-500/5 dark:bg-emerald-500/10 rounded-full blur-[200px]" />
                <div className="absolute -bottom-1/4 -left-1/4 w-3/4 h-3/4 bg-custom-purple/5 dark:bg-custom-purple/10 rounded-full blur-[200px]" />
            </div>

            <Navbar variant="sticky" page="calculator" />

            <div className="relative z-10 pt-20 pb-24 px-6 md:px-12 flex flex-col items-center w-full max-w-[100vw]">
                <div className="w-full max-w-[1400px] mb-12 text-center">

                    <h1 className="text-5xl md:text-7xl font-black text-custom-dark dark:text-white uppercase tracking-tighter leading-none mb-6">
                        {t('title')}
                    </h1>
                    <p className="text-lg md:text-xl text-custom-dark/60 dark:text-custom-cream/60 font-medium max-w-3xl mx-auto leading-relaxed">
                        {t('intro')}
                    </p>
                </div>

                <div className="grid lg:grid-cols-[1fr_2fr] gap-8 max-w-[1400px] w-full items-stretch">
                    
                    {/* LEFT COLUMN: Inputs */}
                    <div className="bg-white/80 dark:bg-custom-dark/80 rounded-4xl p-6 border border-custom-dark/5 dark:border-custom-cream/5 backdrop-blur-xl shadow-2xl shadow-custom-purple/10 flex flex-col justify-between h-full min-h-[600px] gap-6">
                        
                        <div>
                            <h3 className="text-sm font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 mb-3">{t('countryLabel')}</h3>
                            <div className="relative">
                                <select 
                                    value={country} 
                                    onChange={e => setCountry(e.target.value)}
                                    className="w-full appearance-none bg-custom-cream dark:bg-white/5 border-2 border-transparent focus:border-custom-purple rounded-2xl px-6 py-4 text-custom-dark dark:text-white font-black text-lg focus:outline-none transition-all cursor-pointer"
                                >
                                    {Object.entries(COUNTRY_PRICES).map(([code, p]) => (
                                        <option key={code} value={code} className="text-custom-dark bg-white">
                                            {p.flag} {p.name}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 text-custom-dark/40 dark:text-white/40 pointer-events-none" />
                            </div>
                            <div className="mt-3 px-2 flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                                <div className="flex items-center gap-1.5">
                                    <Wine size={12} className="text-orange-500/50" />
                                    <span>{t('beerLabel')}: {sym}{prices.beer_price.toLocaleString()}</span>
                                </div>
                                <div className="w-1 h-1 rounded-full bg-custom-dark/10 dark:bg-custom-cream/10" />
                                <div className="flex items-center gap-1.5">
                                    <Utensils size={12} className="text-emerald-500/50" />
                                    <span>{t('dinnerLabel')}: {sym}{prices.dinner_price.toLocaleString()}</span>
                                </div>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-sm font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 mb-3 border-b border-custom-dark/5 dark:border-custom-cream/5 pb-2">{t('paramsTitle')}</h3>
                            <div className="space-y-4">
                                <SliderCard
                                    label={t('tablesLabel')}
                                    value={tables} min={5} max={100} step={1}
                                    onChange={setTables}
                                    display={tables.toString()}
                                />
                                <SliderCard
                                    label={t('playersLabel')}
                                    value={playersPerTable} min={2} max={8} step={1}
                                    onChange={setPlayersPerTable}
                                    display={`${playersPerTable} ${t('playersSuffix')}`}
                                />
                                <SliderCard
                                    label={t('occupancyLabel')}
                                    value={occupancy} min={5} max={100} step={5}
                                    onChange={setOccupancy}
                                    display={`${occupancy}%`}
                                />
                            </div>
                        </div>

                        <div>
                            <h3 className="text-sm font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 mb-3 border-b border-custom-dark/5 dark:border-custom-cream/5 pb-2">{t('eventsTitle')}</h3>
                            <SliderCard
                                label={t('nightsLabel')}
                                value={nightsPerMonth} min={1} max={12} step={1}
                                onChange={setNightsPerMonth}
                                display={`${nightsPerMonth} ${t('nightsSuffix')}`}
                            />
                        </div>

                        <div>
                            <h3 className="text-sm font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 mb-3 border-b border-custom-dark/5 dark:border-custom-cream/5 pb-2">{t('optionsTitle')}</h3>
                            <div className="space-y-3">
                                <div className="bg-custom-cream/50 dark:bg-white/5 rounded-2xl p-4 flex items-center justify-between cursor-pointer group" onClick={() => setIncludeDinner(!includeDinner)}>
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-orange-500/10 flex items-center justify-center">
                                            <Utensils className="text-orange-500" size={16} />
                                        </div>
                                        <div className="font-bold text-custom-dark dark:text-white">{t('dinnerToggleLabel')}</div>
                                    </div>
                                    <div className={`w-12 h-6 rounded-full transition-colors relative ${includeDinner ? 'bg-orange-500' : 'bg-custom-dark/20 dark:bg-custom-cream/20'}`}>
                                        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${includeDinner ? 'translate-x-7' : 'translate-x-1'}`} />
                                    </div>
                                </div>
                                
                                <div className="bg-custom-cream/50 dark:bg-white/5 rounded-2xl p-4 flex flex-col cursor-pointer" onClick={() => !hasAgency && setHasAgency(true)}>
                                    <div className="flex items-center justify-between" onClick={(e) => { e.stopPropagation(); setHasAgency(!hasAgency); }}>
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-rose-500/10 flex items-center justify-center">
                                                <TrendingUp className="text-rose-500" size={16} />
                                            </div>
                                            <div className="font-bold text-custom-dark dark:text-white">{t('hasAgencyToggle')}</div>
                                        </div>
                                        <div className={`w-12 h-6 rounded-full transition-colors relative ${hasAgency ? 'bg-rose-500' : 'bg-custom-dark/20 dark:bg-custom-cream/20'}`}>
                                            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${hasAgency ? 'translate-x-7' : 'translate-x-1'}`} />
                                        </div>
                                    </div>
                                
                                {hasAgency && (
                                    <div className="mt-6 pt-6 border-t border-custom-dark/5 dark:border-custom-cream/5">
                                        <div className="flex justify-between items-center mb-4">
                                            <div className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{t('agencyCostLabel')}</div>
                                            <div className="text-xl font-black text-rose-500">{sym}{agencyCost.toLocaleString()}</div>
                                        </div>
                                        <div className="relative">
                                            <div className="h-2 bg-custom-dark/5 dark:bg-custom-cream/10 rounded-full overflow-hidden mb-1">
                                                <div className="h-full bg-rose-500 rounded-full transition-all" style={{ width: `${((agencyCost - (prices.currency === 'JPY' || prices.currency === 'KRW' ? 2000 : 20)) / (prices.currency === 'JPY' || prices.currency === 'KRW' ? 48000 : 480)) * 100}%` }} />
                                            </div>
                                            <input
                                                onClick={e => e.stopPropagation()}
                                                type="range" min={prices.currency === 'JPY' || prices.currency === 'KRW' ? 2000 : 20} max={prices.currency === 'JPY' || prices.currency === 'KRW' ? 50000 : 500} step={prices.currency === 'JPY' || prices.currency === 'KRW' ? 1000 : 10}
                                                value={agencyCost}
                                                onChange={e => setAgencyCost(Number(e.target.value))}
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                            />
                                        </div>
                                        
                                        <div className="mt-6 p-2 rounded-lg bg-gradient-to-br from-emerald-500/20 to-emerald-400/5 border border-emerald-500/30">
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
                </div>

                {/* RIGHT COLUMN: Results */}
                <div className="flex flex-col h-full gap-8">
                    
                        {/* HERO STATS */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="relative group overflow-hidden bg-gradient-to-br from-custom-purple to-indigo-600 rounded-[2.5rem] p-8 text-white shadow-2xl shadow-custom-purple/30">
                                <div className="absolute top-0 right-0 p-8 opacity-10">
                                    <TrendingUp size={120} />
                                </div>
                                <div className="relative z-10">
                                    <div className="text-[10px] font-black uppercase tracking-widest text-white/60 mb-2">{t('calcResultMonth')}</div>
                                    <div className="text-5xl md:text-6xl font-black tracking-tighter mb-1">
                                        +{sym}{results.perMonth.toLocaleString()}
                                    </div>
                                    <div className="text-sm mt-4 font-bold text-white/80">{t('grossPerNights', { nights: nightsPerMonth })}</div>
                                </div>
                            </div>
                            <div className="relative group overflow-hidden bg-white/80 dark:bg-custom-dark/80 backdrop-blur-md rounded-[2.5rem] p-8 border border-custom-dark/5 dark:border-custom-cream/5 shadow-xl">
                                <div className="relative z-10 flex flex-col h-full justify-between">
                                    <div>
                                        <div className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 mb-2">{t('annualTitle')}</div>
                                        <div className="text-4xl md:text-5xl font-black tracking-tighter text-custom-dark dark:text-white mb-1">
                                            +{sym}{results.perYear.toLocaleString()}
                                        </div>
                                    </div>
                                    <div className="text-sm font-bold text-custom-purple mt-4 bg-custom-purple/10 inline-flex w-fit px-3 py-1 rounded-full">
                                        {t('ziquCostExcluded')}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* BREAKDOWN GRID */}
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
                                <div className="bg-custom-dark/5 dark:bg-custom-cream/5 rounded-[2rem] p-6 border border-transparent flex flex-col items-center justify-center text-center opacity-50">
                                    <Utensils className="text-custom-dark/20 dark:text-custom-cream/20 mb-3" size={24} />
                                    <div className="text-xs font-bold text-custom-dark/40 dark:text-custom-cream/40 uppercase tracking-widest">
                                        {t('foodDisabled')}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* EXPLANATION BLOCK */}
                        <div className="bg-custom-pink/10 dark:bg-custom-purple/5 border border-custom-purple/20 rounded-[2.5rem] p-8 md:p-10 relative overflow-hidden group">
                            <div className="absolute -right-10 -bottom-10 opacity-5 scale-150 rotate-12 transition-transform duration-500 group-hover:scale-[1.7] group-hover:rotate-[20deg] pointer-events-none">
                                <Gamepad2 size={250} />
                            </div>
                            <h3 className="text-2xl font-black text-custom-dark dark:text-white uppercase tracking-tighter mb-4 relative z-10">
                                {t('whyZiquWins')}
                            </h3>
                            <p className="text-custom-dark/70 dark:text-custom-cream/70 text-base md:text-lg leading-relaxed relative z-10 font-medium">
                                {t('explanationTextDynamic', { 
                                    minCost: localeMarketData.minCost,
                                    maxCost: localeMarketData.maxCost,
                                    sym: localeMarketData.sym
                                })}
                            </p>
                        </div>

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
                        />
                    </div>
                </div>
            </div>
        </main>
    );
}

function SliderCard({ label, value, min, max, step, onChange, display }: {
    label: string; value: number; min: number; max: number; step: number;
    onChange: (v: number) => void; display: string;
}) {
    const pct = ((value - min) / (max - min)) * 100;
    return (
        <div className="bg-white/60 dark:bg-custom-dark/60 rounded-2xl p-6 border border-custom-dark/10 dark:border-custom-cream/10 backdrop-blur-md">
            <div className="flex justify-between items-center mb-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{label}</label>
                <span className="text-lg font-black text-custom-dark dark:text-white">{display}</span>
            </div>
            <div className="relative">
                <div className="h-2 bg-custom-dark/5 dark:bg-custom-cream/10 rounded-full overflow-hidden mb-1">
                    <div className="h-full bg-linear-to-r from-custom-purple to-custom-cyan rounded-full transition-all" style={{ width: `${pct}%` }} />
                </div>
                <input
                    type="range" min={min} max={max} step={step} value={value}
                    onChange={e => onChange(Number(e.target.value))}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
            </div>
            <div className="flex justify-between text-[10px] text-custom-dark/20 dark:text-custom-cream/20 font-black mt-1">
                <span>{min}</span><span>{max}</span>
            </div>
        </div>
    );
}

function StatResult({ icon: Icon, label, value, sub, color }: { icon: any, label: string, value: string, sub: string, color: string }) {
    return (
        <div className="bg-white/60 dark:bg-custom-dark/60 rounded-2xl p-6 border border-custom-dark/10 dark:border-custom-cream/10 backdrop-blur-md flex flex-col items-end text-end h-full">
            <Icon className={`${color} mb-3`} size={18} />
            <div className={`text-2xl font-black tracking-tighter ${color} mb-1`}>{value}</div>
            <div className="text-[10px] font-black uppercase tracking-widest text-custom-dark dark:text-white mb-0.5">{label}</div>
            <div className="text-xs text-custom-dark/40 dark:text-custom-cream/40 font-medium">{sub}</div>
        </div>
    );
}