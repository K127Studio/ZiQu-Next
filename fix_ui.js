const fs = require('fs');
const file = 'app/[locale]/calculator/page.tsx';
let content = fs.readFileSync(file, 'utf8');

// The new imports
const importBlock = `import { useTranslations, useLocale } from 'next-intl';
import { Link } from "@/lib/navigation";
import { useState, useMemo, useEffect } from "react";
import {
    TrendingUp,
    Users,
    Calendar,
    Euro,
    ArrowRight,
    Zap,
    Trophy,
    Info,
    ChevronRight,
    BarChart3,
    Star,
    Utensils,
    ChevronDown,
    Gamepad2,
    Wine,
    Calculator as CalculatorIcon
} from "lucide-react";`;

content = content.replace(/import \{ useTranslations[\s\S]*?from "lucide-react";/, importBlock);

// The new return block
const newReturn = `    return (
        <main className="min-h-screen bg-custom-cream dark:bg-custom-dark font-sans selection:bg-custom-purple selection:text-white">
            <div className="pt-32 pb-24 px-6 md:px-12 flex flex-col items-center">
                <div className="w-full max-w-[1400px] mb-12 text-center">
                    <div className="inline-flex items-center gap-2 bg-custom-purple/10 px-4 py-1.5 rounded-full mb-6 relative group overflow-hidden">
                        <div className="absolute inset-0 bg-linear-to-r from-custom-purple/0 via-custom-purple/20 to-custom-purple/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                        <CalculatorIcon size={14} className="text-custom-purple" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-custom-purple">{t('badge')}</span>
                    </div>
                    <h1 className="text-5xl md:text-7xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tighter leading-none mb-6">
                        {t('title')}
                    </h1>
                    <p className="text-lg md:text-xl text-custom-dark/60 dark:text-custom-cream/60 font-medium max-w-3xl mx-auto leading-relaxed">
                        {t('subtitle')}
                    </p>
                </div>

                <div className="grid lg:grid-cols-[1fr_2fr] gap-8 max-w-[1400px] w-full items-start">
                    
                    {/* LEFT COLUMN: Inputs */}
                    <div className="bg-white/80 dark:bg-custom-dark/80 rounded-[3rem] p-8 border border-custom-dark/5 dark:border-custom-cream/5 backdrop-blur-xl lg:sticky lg:top-8 h-fit shadow-2xl shadow-custom-purple/10">
                        <div className="mb-8">
                            <h3 className="text-sm font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 mb-4">{t('countryLabel')}</h3>
                            <div className="relative">
                                <select 
                                    value={country} 
                                    onChange={e => setCountry(e.target.value)}
                                    className="w-full appearance-none bg-custom-cream dark:bg-white/5 border-2 border-transparent focus:border-custom-purple rounded-2xl px-6 py-4 text-custom-dark dark:text-custom-cream font-black text-lg focus:outline-none transition-all cursor-pointer"
                                >
                                    {Object.entries(COUNTRY_PRICES).map(([code, p]) => (
                                        <option key={code} value={code} className="text-custom-dark bg-white">
                                            {p.flag} {p.name}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 text-custom-dark/40 dark:text-white/40 pointer-events-none" />
                            </div>
                        </div>

                        <div className="space-y-6">
                            <h3 className="text-sm font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 mb-2 border-b border-custom-dark/5 dark:border-custom-cream/5 pb-2">Parametri Locale</h3>
                            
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
                                display={\`\${playersPerTable} \${t('playersSuffix')}\`}
                            />
                            <SliderCard
                                label={t('occupancyLabel')}
                                value={occupancy} min={5} max={100} step={5}
                                onChange={setOccupancy}
                                display={\`\${occupancy}\${t('occupancySuffix')}\`}
                            />

                            <h3 className="text-sm font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 mt-8 mb-2 border-b border-custom-dark/5 dark:border-custom-cream/5 pb-2">Eventi / Mese</h3>
                            
                            <SliderCard
                                label={t('nightsLabel')}
                                value={nightsPerMonth} min={1} max={12} step={1}
                                onChange={setNightsPerMonth}
                                display={\`\${nightsPerMonth} \${t('nightsSuffix')}\`}
                            />

                            <h3 className="text-sm font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 mt-8 mb-2 border-b border-custom-dark/5 dark:border-custom-cream/5 pb-2">Opzioni</h3>

                            <div className="bg-custom-cream/50 dark:bg-white/5 rounded-2xl p-4 flex items-center justify-between cursor-pointer group" onClick={() => setIncludeDinner(!includeDinner)}>
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-orange-500/10 flex items-center justify-center">
                                        <Utensils className="text-orange-500" size={16} />
                                    </div>
                                    <div className="font-bold text-custom-dark dark:text-custom-cream">{t('dinnerToggle')}</div>
                                </div>
                                <div className={\`w-12 h-6 rounded-full transition-colors relative \${includeDinner ? 'bg-orange-500' : 'bg-custom-dark/20 dark:bg-custom-cream/20'}\`}>
                                    <div className={\`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform \${includeDinner ? 'translate-x-7' : 'translate-x-1'}\`} />
                                </div>
                            </div>
                            
                            <div className="bg-custom-cream/50 dark:bg-white/5 rounded-2xl p-4 flex flex-col cursor-pointer" onClick={() => !hasAgency && setHasAgency(true)}>
                                <div className="flex items-center justify-between" onClick={(e) => { e.stopPropagation(); setHasAgency(!hasAgency); }}>
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-rose-500/10 flex items-center justify-center">
                                            <TrendingUp className="text-rose-500" size={16} />
                                        </div>
                                        <div className="font-bold text-custom-dark dark:text-custom-cream capitalize">{t('agencyToggle')}</div>
                                    </div>
                                    <div className={\`w-12 h-6 rounded-full transition-colors relative \${hasAgency ? 'bg-rose-500' : 'bg-custom-dark/20 dark:bg-custom-cream/20'}\`}>
                                        <div className={\`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform \${hasAgency ? 'translate-x-7' : 'translate-x-1'}\`} />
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
                                                <div className="h-full bg-rose-500 rounded-full transition-all" style={{ width: \`\${((agencyCost - (prices.currency === 'JPY' || prices.currency === 'KRW' ? 2000 : 20)) / (prices.currency === 'JPY' || prices.currency === 'KRW' ? 48000 : 480)) * 100}%\` }} />
                                            </div>
                                            <input
                                                onClick={e => e.stopPropagation()}
                                                type="range" min={prices.currency === 'JPY' || prices.currency === 'KRW' ? 2000 : 20} max={prices.currency === 'JPY' || prices.currency === 'KRW' ? 50000 : 500} step={prices.currency === 'JPY' || prices.currency === 'KRW' ? 1000 : 10}
                                                value={agencyCost}
                                                onChange={e => setAgencyCost(Number(e.target.value))}
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                            />
                                        </div>
                                        
                                        <div className="mt-6 p-4 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-emerald-400/5 border border-emerald-500/30">
                                            <div className="text-emerald-600 dark:text-emerald-400 text-sm font-black text-center mb-1">
                                                {t('agencySavings', { amount: \`\${sym}\${Math.max(0, (agencyCost * nightsPerMonth) - (prices.currency === 'JPY' ? 2500 : (prices.currency === 'KRW' ? 25000 : 16.99))).toLocaleString()}\` })}
                                            </div>
                                            <div className="text-center text-[10px] text-emerald-600/60 dark:text-emerald-400/60 font-bold uppercase tracking-widest mt-2">
                                                * Dati calcolati sul piano Basic
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* RIGHT COLUMN: Results */}
                    <div className="space-y-8">
                        
                        {/* HERO STATS */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="relative group overflow-hidden bg-gradient-to-br from-custom-purple to-indigo-600 rounded-[2.5rem] p-8 text-white shadow-2xl shadow-custom-purple/30">
                                <div className="absolute top-0 right-0 p-8 opacity-10">
                                    <TrendingUp size={120} />
                                </div>
                                <div className="relative z-10">
                                    <div className="text-[10px] font-black uppercase tracking-widest text-white/60 mb-2">Risultato Extra Calcolato (Mese)</div>
                                    <div className="text-5xl md:text-6xl font-black tracking-tighter mb-1">
                                        +\${sym}{results.perMonth.toLocaleString()}
                                    </div>
                                    <div className="text-sm font-bold text-white/80">Lordo, per {nightsPerMonth} serate</div>
                                </div>
                            </div>
                            <div className="relative group overflow-hidden bg-white/80 dark:bg-custom-dark/80 backdrop-blur-md rounded-[2.5rem] p-8 border border-custom-dark/5 dark:border-custom-cream/5 shadow-xl">
                                <div className="relative z-10 flex flex-col h-full justify-between">
                                    <div>
                                        <div className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 mb-2">Proiezione Annuale</div>
                                        <div className="text-4xl md:text-5xl font-black tracking-tighter text-custom-dark dark:text-custom-cream mb-1">
                                            +\${sym}{results.perYear.toLocaleString()}
                                        </div>
                                    </div>
                                    <div className="text-sm font-bold text-custom-purple mt-4 bg-custom-purple/10 inline-flex w-fit px-3 py-1 rounded-full">
                                        Costo ZiQu escluso dall'ammontare
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* BREAKDOWN GRID */}
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            <StatResult 
                                icon={Users} 
                                label={t('audienceLabel')}
                                value={\`+\${results.extraPlayers}\`} 
                                sub={t('audienceSub')}
                                color="text-sky-500" 
                            />
                            <StatResult 
                                icon={Wine} 
                                label={t('drinkRevenueLabel')}
                                value={\`+\${sym}\${results.drinkRevenue.toLocaleString()}\`} 
                                sub={t('drinkRevenueSub', { count: results.extraDrinks })}
                                color="text-orange-500" 
                            />
                            {includeDinner ? (
                                <StatResult 
                                    icon={Utensils} 
                                    label={t('foodUpsellLabel')}
                                    value={\`+\${sym}\${results.dinnerUpsell.toLocaleString()}\`} 
                                    sub={t('foodUpsellSub')}
                                    color="text-emerald-500" 
                                />
                            ) : (
                                <div className="bg-custom-dark/5 dark:bg-custom-cream/5 rounded-[2rem] p-6 border border-transparent flex flex-col items-center justify-center text-center opacity-50">
                                    <Utensils className="text-custom-dark/20 dark:text-custom-cream/20 mb-3" size={24} />
                                    <div className="text-xs font-bold text-custom-dark/40 dark:text-custom-cream/40 uppercase tracking-widest">
                                        Cena Disabilitata
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* EXPLANATION BLOCK */}
                        <div className="bg-custom-pink/10 dark:bg-custom-purple/5 border border-custom-purple/20 rounded-[2.5rem] p-8 md:p-10 relative overflow-hidden group">
                            <div className="absolute -right-10 -bottom-10 opacity-5 scale-150 rotate-12 transition-transform duration-500 group-hover:scale-[1.7] group-hover:rotate-[20deg] pointer-events-none">
                                <Gamepad2 size={250} />
                            </div>
                            <h3 className="text-2xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tighter mb-4 relative z-10">
                                Perché ZiQu sbanca rispetto alle Agenzie?
                            </h3>
                            <p className="text-custom-dark/70 dark:text-custom-cream/70 text-base md:text-lg leading-relaxed relative z-10 font-medium">
                                I normali servizi quiz con animatore esterno e pulsantiere in affitto chiedono in media {" "}
                                <strong className="text-rose-500">dai 50 ai 350 {sym} a serata</strong>.{" "}
                                ZiQu abbatte alla radice questi costi offrendo un'esperienza immensamente più coinvolgente: può essere il tuo stesso staff a condurre dal banco, infiammando l'entusiasmo della tua vera clientela! Le animazioni, gli avatar sullo schermo, i meme reattivi e la colonna sonora da videogioco trattengono le persone molto più a lungo di un vecchio quiz testuale, traducendosi in <strong className="text-custom-purple">scontrini medi sbalorditivi</strong>.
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
                        />

                        {/* Source note */}
                        <div className="flex items-start gap-2 px-2 mt-4">
                            <Info className="text-custom-dark/20 dark:text-custom-cream/20 shrink-0 mt-0.5" size={12} />
                            <p className="text-[10px] text-custom-dark/40 dark:text-custom-cream/40 font-medium">
                                * Le stime sono proiezioni matematiche e possono variare in base al listino specifico.
                            </p>
                        </div>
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
        <div className="bg-white/60 dark:bg-custom-dark/60 rounded-3xl p-6 border border-custom-dark/10 dark:border-custom-cream/10 backdrop-blur-md">
            <div className="flex justify-between items-center mb-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{label}</label>
                <span className="text-lg font-black text-custom-dark dark:text-custom-cream">{display}</span>
            </div>
            <div className="relative">
                <div className="h-2 bg-custom-dark/5 dark:bg-custom-cream/10 rounded-full overflow-hidden mb-1">
                    <div className="h-full bg-linear-to-r from-custom-purple to-custom-cyan rounded-full transition-all" style={{ width: \`\${pct}%\` }} />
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
        <div className="bg-white/60 dark:bg-custom-dark/60 rounded-3xl p-6 border border-custom-dark/10 dark:border-custom-cream/10 backdrop-blur-md flex flex-col items-end text-end h-full">
            <Icon className={\`\${color} mb-3\`} size={18} />
            <div className={\`text-2xl font-black tracking-tighter \${color} mb-1\`}>{value}</div>
            <div className="text-[10px] font-black uppercase tracking-widest text-custom-dark dark:text-custom-cream mb-0.5">{label}</div>
            <div className="text-xs text-custom-dark/40 dark:text-custom-cream/40 font-medium">{sub}</div>
        </div>
    );
}`;

const startIndex = content.indexOf('    return (');
if (startIndex !== -1) {
    const finalContent = content.substring(0, startIndex) + newReturn;
    fs.writeFileSync(file, finalContent, 'utf8');
    console.log("Rewrite successful.");
} else {
    console.error("Could not find return statement");
}
