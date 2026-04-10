import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";
import { Plus, Edit2 } from "lucide-react";
import { Link } from '@/lib/navigation';
import DeleteThemeButton from "@/components/superadmin/themes/DeleteThemeButton";
import { Card, CardBody, CardFooter } from "@/components/common/card";
import { Button } from "@/components/common/button";

export const dynamic = "force-dynamic";

export default async function ThemesPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    const session = await getServerSession(authOptions);
    const t = await getTranslations('SuperAdmin');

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
                    <h1 className="text-3xl font-black text-custom-dark dark:text-custom-cream uppercase transition-colors">
                        {t('themesTitle')}
                    </h1>
                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic transition-colors">
                        {t('themesSubtitle')}
                    </p>
                </div>
                <Link
                    href={`/${locale}/dashboard/themes/create`}
                    className="bg-custom-purple text-white px-6 py-3 rounded-lg font-black uppercase text-xs tracking-widest hover:bg-custom-cyan transition-all shadow-lg active:scale-95 flex items-center gap-2"
                >
                    <Plus size={16} /> {t('createTheme')}
                </Link>
            </div>


            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {themes.map((theme) => (
                    <Card key={theme.id}>

                        <CardBody className="p-0">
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
                            <div className="px-6 py-4 space-y-4">

                                <div className="flex justify-between items-center text-xs uppercase font-black tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                                    <span>{t('primary')}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="w-4 h-4 rounded-full border border-custom-dark/10 shadow-inner" style={{ backgroundColor: theme.primaryColor || '#ccc' }}></span>
                                        {theme.primaryColor}
                                    </div>
                                </div>
                                <div className="flex justify-between items-center text-xs uppercase font-black tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                                    <span>{t('secondary')}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="w-4 h-4 rounded-full border border-custom-dark/10 shadow-inner" style={{ backgroundColor: theme.secondaryColor || '#ccc' }}></span>
                                        {theme.secondaryColor}
                                    </div>
                                </div>
                            </div>
                        </CardBody>
                        <CardFooter>
                            <div className="flex justify-end items-center">

                                <div className="flex items-center gap-2">
                                    <Button
                                        href={`/dashboard/themes/edit/${theme.id}`}
                                        icon={<Edit2 size={16} />}
                                        variant="outline"
                                        size="xs"
                                    ></Button>
                                    <DeleteThemeButton id={theme.id} />
                                </div>
                            </div>
                        </CardFooter>
                    </Card>
                ))}
            </div>

            {themes.length === 0 && (
                <div className="text-center py-20 bg-white/50 dark:bg-custom-dark/50 rounded-4xl border border-dashed border-custom-dark/20 dark:border-custom-cream/20 font-medium">
                    {t('noThemes')}
                </div>
            )}
        </div>
    );
}
