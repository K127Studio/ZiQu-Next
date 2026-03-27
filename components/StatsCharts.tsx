'use client';

import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    Filler
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import { useTranslations } from 'next-intl';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    LineElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

interface StatsChartsProps {
    data: {
        distributions: {
            subscriptions: { name: string; count: number }[];
        };
        timelines: {
            revenue: { month: string; amount: number }[];
            hosts: { month: string; count: number }[];
        };
        ranking: { name: string; revenue: number }[];
    };
}

export default function StatsCharts({ data }: StatsChartsProps) {
    const t = useTranslations('Dashboard.superuser');

    // 1. Subscription Distribution Data (Doughnut)
    const subLabels = data.distributions.subscriptions.map(s => 
        s.name === 'unassigned' ? t('charts.unassigned') : s.name
    );
    const subData = data.distributions.subscriptions.map(s => s.count);

    const subChartData = {
        labels: subLabels,
        datasets: [
            {
                label: t('charts.activePlans'),
                data: subData,
                backgroundColor: [
                    'rgba(194, 122, 255, 0.7)',
                    'rgba(0, 211, 242, 0.7)',
                    'rgba(255, 126, 179, 0.7)',
                    'rgba(148, 163, 184, 0.7)', // Slate for unassigned
                ],
                borderColor: [
                    '#c27aff',
                    '#00d3f2',
                    '#ff7eb3',
                    '#94a3b8',
                ],
                borderWidth: 1,
                borderRadius: 4,
                cutout: '70%',
            },
        ],
    };

    // 2. Revenue Timeline Data (Line)
    const revLabels = data.timelines.revenue.map(r => r.month);
    const revData = data.timelines.revenue.map(r => r.amount);

    const revChartData = {
        labels: revLabels,
        datasets: [
            {
                fill: true,
                label: t('charts.revenue'),
                data: revData,
                borderColor: '#c27aff',
                backgroundColor: 'rgba(194, 122, 255, 0.1)',
                tension: 0.4,
                pointRadius: 4,
                pointBackgroundColor: '#fff',
                pointBorderWidth: 2,
            },
        ],
    };

    // 3. New Hosts Timeline Data (Line)
    const hostLabels = data.timelines.hosts.map(h => h.month);
    const hostData = data.timelines.hosts.map(h => h.count);

    const hostChartData = {
        labels: hostLabels,
        datasets: [
            {
                fill: true,
                label: t('charts.newHosts'),
                data: hostData,
                borderColor: '#00d3f2',
                backgroundColor: 'rgba(0, 211, 242, 0.1)',
                tension: 0.4,
                pointRadius: 4,
                pointBackgroundColor: '#fff',
                pointBorderWidth: 2,
            },
        ],
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: false,
            },
            tooltip: {
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                padding: 12,
                titleFont: { size: 14, weight: 'bold' as const },
                bodyFont: { size: 12 },
                cornerRadius: 8,
                displayColors: false,
            },
        },
        scales: {
            y: {
                beginAtZero: true,
                grid: {
                    color: 'rgba(0,0,0,0.05)',
                },
                ticks: {
                    font: { size: 10 },
                    color: '#94a3b8',
                }
            },
            x: {
                grid: {
                    display: false,
                },
                ticks: {
                    font: { size: 10 },
                    color: '#94a3b8',
                }
            },
        },
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Revenue Area Chart */}
            <div className="bg-white dark:bg-custom-dark p-8 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 transition-colors">
                <div className="flex justify-between items-center mb-8">
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-custom-dark/40 dark:text-custom-cream/40 px-3 py-1 bg-custom-dark/3 dark:bg-custom-cream/3 rounded-full">
                        {t('charts.revenueTitle')}
                    </h3>
                </div>
                <div className="h-64">
                    <Line data={revChartData} options={options} />
                </div>
            </div>

            {/* New Hosts Area Chart */}
            <div className="bg-white dark:bg-custom-dark p-8 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 transition-colors">
                <div className="flex justify-between items-center mb-8">
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-custom-dark/40 dark:text-custom-cream/40 px-3 py-1 bg-custom-dark/3 dark:bg-custom-cream/3 rounded-full">
                        {t('charts.hostsTitle')}
                    </h3>
                </div>
                <div className="h-64">
                    <Line data={hostChartData} options={options} />
                </div>
            </div>

            {/* Subscription & Ranking Section */}
            <div className="bg-white dark:bg-custom-dark p-8 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 transition-colors lg:col-span-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                    {/* Left: Doughnut Chart */}
                    <div className="space-y-6">
                        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-custom-dark/40 dark:text-custom-cream/40 px-3 py-1 bg-custom-dark/3 dark:bg-custom-cream/3 rounded-full inline-block">
                            {t('charts.plansTitle')}
                        </h3>
                        <div className="h-64 flex items-center justify-center">
                            <Doughnut
                                data={subChartData}
                                options={{
                                    ...options,
                                    scales: {
                                        x: { display: false },
                                        y: { display: false }
                                    },
                                    plugins: {
                                        ...options.plugins,
                                        legend: {
                                            display: true,
                                            position: 'bottom' as const,
                                            labels: {
                                                boxWidth: 12,
                                                usePointStyle: true,
                                                padding: 20,
                                                font: { size: 12, weight: 'bold' }
                                            }
                                        }
                                    }
                                }}
                            />
                        </div>
                    </div>

                    {/* Right: Host Ranking */}
                    <div className="space-y-6">
                        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-custom-dark/40 dark:text-custom-cream/40 px-3 py-1 bg-custom-dark/3 dark:bg-custom-cream/3 rounded-full inline-block">
                            {t('charts.rankingTitle')}
                        </h3>
                        <div className="space-y-4">
                            {data.ranking.map((host, i) => (
                                <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-custom-cream/30 dark:bg-white/5 border border-custom-dark/5 dark:border-white/5 group hover:bg-custom-purple/5 transition-colors">
                                    <div className="flex items-center gap-4">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs ${
                                            i === 0 ? 'bg-yellow-400 text-yellow-900' : 
                                            i === 1 ? 'bg-slate-300 text-slate-800' : 
                                            i === 2 ? 'bg-amber-600 text-amber-50' : 
                                            'bg-custom-dark/10 dark:bg-white/10 text-custom-dark/60 dark:text-white/60'
                                        }`}>
                                            {i + 1}
                                        </div>
                                        <div>
                                            <p className="font-bold text-custom-dark dark:text-white text-sm group-hover:text-custom-purple transition-colors">
                                                {host.name}
                                            </p>
                                            <p className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                                                {t('charts.topContributor')}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-black text-custom-purple dark:text-custom-cyan">
                                            ${host.revenue.toLocaleString()}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
