import { ThemeForm } from '@/components/superadmin/themes/ThemeForm';
import { notFound } from 'next/navigation';
import { fetchInternal } from "@/lib/api-utils";
import { Theme } from "@/types";

export default async function EditThemePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const theme = await fetchInternal<Theme>(`/api/superadmin/themes/${id}`);

    if (!theme) {
        notFound();
    }

    // Pass a URL pointing to the media endpoint instead of raw base64 data to significantly improve loading performance
    let bgImageUrl = null;
    if (theme.bgImage) {
        bgImageUrl = `/api/theme/media?type=bgImage&themeId=${theme.id}`;
    }

    const hasSoundtrack = !!theme.soundtrack;

    return (
        <ThemeForm
            mode="EDIT"
            initialData={{
                id: theme.id,
                name: theme.name,
                primaryColor: theme.primaryColor || '#c27aff',
                secondaryColor: theme.secondaryColor || '#00d3f2',
                fontFamily: theme.fontFamily || 'Inter',
                bgImage: bgImageUrl || '',
                bgMediaType: theme.bgMediaType || '',
                soundtrackUrl: '', 
                hasSoundtrack: hasSoundtrack,
                soundtrackName: theme.soundtrackName || ''
            }}
        />
    );
}
