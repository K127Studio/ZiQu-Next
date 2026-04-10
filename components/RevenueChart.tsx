'use client';

import { useEffect, useRef } from 'react';
import { Info } from 'lucide-react';
import {
    Chart,
    LineElement,
    LineController,
    PointElement,
    LinearScale,
    CategoryScale,
    Filler,
    Tooltip,
    Legend,
    type ChartConfiguration,
} from 'chart.js';

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip, Legend);

interface RevenueChartProps {
    ziquNetPerMonth: number;
    agencyNetPerMonth: number;
    baselinePerMonth: number;
    hasAgency: boolean;
    currency: string;
    currencySymbol: string;
    labelZiqu: string;
    labelAgency: string;
    labelBase: string;
    labelTitle: string;
    labelTrend: string;
    labelSourceNote: string;
    isDark: boolean;
}

function formatShort(n: number, sym: string) {
    if (n >= 1000000) return `${sym}${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `${sym}${(n / 1000).toFixed(0)}K`;
    return `${sym}${Math.round(n)}`;
}

export default function RevenueChart({
    ziquNetPerMonth,
    agencyNetPerMonth,
    baselinePerMonth,
    hasAgency,
    currencySymbol: sym,
    labelZiqu,
    labelAgency,
    labelBase,
    labelTitle,
    labelTrend,
    labelSourceNote,
    isDark,
}: RevenueChartProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const chartRef = useRef<Chart | null>(null);

    useEffect(() => {
        if (!canvasRef.current) return;

        const months = Array.from({ length: 13 }, (_, i) => i); // 0..12
        const labels = months.map(m => (m === 0 ? '' : `M${m}`));

        const baseData = months.map(m => Math.round(baselinePerMonth * m)); // Normal night revenue
        const agencyData = months.map(m => Math.round((baselinePerMonth + agencyNetPerMonth) * m)); // Normal + Net Agency Extra
        const ziquData = months.map(m => Math.round((baselinePerMonth + ziquNetPerMonth) * m)); // Normal + Net ZiQu Extra

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        if (chartRef.current) {
            chartRef.current.destroy();
        }

        const isDark = document.documentElement.classList.contains('dark');
        const gridColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
        const tickColor = isDark ? '#ffffe3' : '#323228';

        const gradientZiQu = ctx.createLinearGradient(0, 0, 0, canvas.offsetHeight);
        gradientZiQu.addColorStop(0, 'rgba(147, 51, 234, 0.25)');
        gradientZiQu.addColorStop(1, 'rgba(147, 51, 234, 0.0)');

        const datasets: any[] = [
            {
                label: labelZiqu,
                data: ziquData,
                borderColor: '#9333ea',
                backgroundColor: gradientZiQu,
                borderWidth: 3,
                pointBackgroundColor: '#9333ea',
                pointRadius: 4,
                pointHoverRadius: 7,
                tension: 0.4,
                fill: true,
            }
        ];

        if (hasAgency) {
            datasets.push({
                label: labelAgency,
                data: agencyData,
                borderColor: '#f43f5e',
                backgroundColor: 'transparent',
                borderWidth: 2,
                pointBackgroundColor: '#f43f5e',
                pointRadius: 3,
                pointHoverRadius: 6,
                tension: 0.4,
                fill: false,
            });
        }

        datasets.push({
            label: labelBase,
            data: baseData,
            borderColor: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.25)',
            backgroundColor: 'transparent',
            borderWidth: 2,
            borderDash: [6, 4],
            pointRadius: 0,
            tension: 0.4,
            fill: false,
        });

        const config: ChartConfiguration = {
            type: 'line',
            data: {
                labels,
                datasets,
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: {
                        display: false, // We use custom HTML legend below
                    },
                    tooltip: {
                        backgroundColor: isDark ? '#1a1a2e' : '#fff',
                        borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                        borderWidth: 1,
                        titleColor: isDark ? '#fff' : '#111',
                        bodyColor: isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.5)',
                        padding: 12,
                        cornerRadius: 12,
                        callbacks: {
                            label: ctx => ` ${ctx.dataset.label}: ${formatShort(ctx.parsed.y ?? 0, sym)}`,
                        },
                    },
                },
                scales: {
                    x: {
                        grid: { color: gridColor },
                        ticks: { color: tickColor, font: { size: 11, weight: 'bold' } },
                        border: { display: false },
                    },
                    y: {
                        grid: { color: gridColor },
                        ticks: {
                            color: tickColor,
                            font: { size: 11, weight: 'bold' },
                            callback: (v) => Number(v) === 0 ? '' : formatShort(Number(v), sym),
                        },
                        border: { display: false },
                        beginAtZero: true,
                    },
                },
            },
        };

        chartRef.current = new Chart(ctx, config);
        return () => { chartRef.current?.destroy(); };
    }, [ziquNetPerMonth, agencyNetPerMonth, baselinePerMonth, hasAgency, sym, labelZiqu, labelAgency, labelBase, isDark]);

    return (
        <div className="bg-white/60 dark:bg-custom-dark/60 md:rounded-3xl md:p-6 pb-4 md:border border-custom-dark/10 dark:border-custom-cream/10 backdrop-blur-md flex-1 flex flex-col min-h-[500px] md:min-h-[400px]">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                <div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 mb-1">
                        {labelTitle}
                    </div>
                    <div className="text-lg font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight">
                        {labelTrend}
                    </div>
                </div>
                {/* Custom HTML Legend */}
                <div className="flex flex-wrap gap-4">
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-custom-purple" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-custom-dark/50 dark:text-custom-cream/50">{labelZiqu}</span>
                    </div>
                    {hasAgency && (
                        <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-rose-500" />
                            <span className="text-[10px] font-black uppercase tracking-widest text-custom-dark/50 dark:text-custom-cream/50">{labelAgency}</span>
                        </div>
                    )}
                    <div className="flex items-center gap-2">
                        <span className="w-4 h-0.5 bg-custom-dark/20 dark:bg-custom-cream/20 inline-block" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-custom-dark/50 dark:text-custom-cream/50">{labelBase}</span>
                    </div>
                </div>
            </div>
            <div className="flex-1 relative w-full h-full">
                <canvas ref={canvasRef} className="absolute inset-0" />
            </div>
            <div className="flex items-start gap-2 px-2 mt-4">
                <Info className="text-custom-dark/20 dark:text-custom-cream/20 shrink-0 mt-0.5" size={12} />
                <p className="text-[10px] text-custom-dark/40 dark:text-custom-cream/40 font-medium">
                    {labelSourceNote}
                </p>
            </div>
        </div>
    );
}
