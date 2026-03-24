import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";
import { Plus, Edit2 } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import DeleteThemeButton from "@/components/DeleteThemeButton";

export const dynamic = "force-dynamic";

export default async function ThemesPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    const session = await getServerSession(authOptions);
    const t = await getTranslations('Dashboard');

    if (!session || (session.user as any).role !== "SUPERUSER") {
        redirect(`/${locale}/dashboard`);
    }

    const themesRaw = await prisma.theme.findMany({
        orderBy: {
            createdAt: 'desc'
        },
        select: {
            id: true,
            name: true,
            primaryColor: true,
            secondaryColor: true,
            createdAt: true,
            bgImage: true,
            bgMediaType: true,
        }
    });

    const themes = themesRaw.map(t => ({
        ...t,
        hasBgImage: !!t.bgImage,
        isVideo: t.bgMediaType?.startsWith('video/') || false,
        // Remove the actual buffers from the data passed to Client Components / UI
        bgImage: undefined,
    }));

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-black text-custom-dark dark:text-white uppercase transition-colors">
                        Themes Management
                    </h1>
                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic transition-colors">
                        Create and manage visual themes for quizzes
                    </p>
                </div>
                <Link
                    href={`/${locale}/dashboard/themes/create`}
                    className="bg-custom-purple text-white px-6 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-custom-cyan transition-all shadow-lg active:scale-95 flex items-center gap-2"
                >
                    <Plus size={16} /> Create Theme
                </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {themes.map((theme) => (
                    <div key={theme.id} className="relative bg-white dark:bg-custom-dark rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 overflow-hidden group transition-all hover:shadow-xl hover:shadow-custom-purple/10">
                        {/* Preview Area */}
                        <div 
                            className="h-32 w-full relative overflow-hidden"
                            style={{ 
                                backgroundColor: theme.primaryColor || '#c27aff',
                                backgroundImage: (theme.hasBgImage && !theme.isVideo) ? `url(/api/theme/media?type=bgImage&themeId=${theme.id})` : 'none',
                                backgroundSize: 'cover',
                                backgroundPosition: 'center'
                            }}
                        >
                            {theme.hasBgImage && theme.isVideo && (
                                <video
                                    src={`/api/theme/media?type=bgImage&themeId=${theme.id}`}
                                    muted
                                    playsInline
                                    preload="metadata"
                                    className="absolute inset-0 w-full h-full object-cover"
                                />
                            )}
                            <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
                            <div className="absolute bottom-4 left-6">
                                <h3 className="text-white text-2xl font-black uppercase tracking-tight">
                                    {theme.name}
                                </h3>
                            </div>
                        </div>

                        {/* Details Area */}
                        <div className="p-6 space-y-4">
                            <div className="flex justify-between items-center text-xs uppercase font-black tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                                <span>Primary</span>
                                <div className="flex items-center gap-2">
                                    <span className="w-4 h-4 rounded-full border border-custom-dark/10 shadow-inner" style={{ backgroundColor: theme.primaryColor || '#ccc' }}></span>
                                    {theme.primaryColor}
                                </div>
                            </div>
                            <div className="flex justify-between items-center text-xs uppercase font-black tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                                <span>Secondary</span>
                                <div className="flex items-center gap-2">
                                    <span className="w-4 h-4 rounded-full border border-custom-dark/10 shadow-inner" style={{ backgroundColor: theme.secondaryColor || '#ccc' }}></span>
                                    {theme.secondaryColor}
                                </div>
                            </div>
                            
                            <hr className="border-custom-dark/5 dark:border-custom-cream/5" />
                            
                            <div className="flex justify-between items-center pt-2">
                                <span className="text-[10px] uppercase font-black tracking-widest text-custom-dark/30 dark:text-custom-cream/30">
                                    Added {new Date(theme.createdAt).toLocaleDateString()}
                                </span>
                                <div className="flex items-center gap-2">
                                    <Link 
                                        href={`/${locale}/dashboard/themes/edit/${theme.id}`}
                                        className="p-2 bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark/60 dark:text-custom-cream/60 hover:text-custom-purple rounded-xl transition-all hover:bg-custom-purple/10 block"
                                    >
                                        <Edit2 size={16} />
                                    </Link>
                                    <DeleteThemeButton id={theme.id} />
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {themes.length === 0 && (
                <div className="text-center py-20 bg-white/50 dark:bg-custom-dark/50 rounded-4xl border border-dashed border-custom-dark/20 dark:border-custom-cream/20 font-medium">
                    No themes found. Click "Create Theme" to get started.
                </div>
            )}
        </div>
    );
}
