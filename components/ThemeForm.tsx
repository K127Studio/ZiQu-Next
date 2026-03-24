'use client';

import { useState } from 'react';
import { useRouter } from '@/lib/navigation';
import {
    Save,
    X,
    Image as ImageIcon,
    Music,
    ChevronDown
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Inter, Roboto, Outfit, Playfair_Display, Montserrat, Fira_Code, Comic_Neue } from 'next/font/google';

const inter = Inter({ subsets: ['latin'] });
const roboto = Roboto({ weight: ['400', '700', '900'], subsets: ['latin'] });
const outfit = Outfit({ subsets: ['latin'] });
const playfair = Playfair_Display({ subsets: ['latin'] });
const montserrat = Montserrat({ subsets: ['latin'] });
const firaCode = Fira_Code({ subsets: ['latin'] });
const comicNeue = Comic_Neue({ weight: ['400', '700'], subsets: ['latin'] });

const FONTS = [
    { name: 'Inter', class: inter.className },
    { name: 'Roboto', class: roboto.className },
    { name: 'Outfit', class: outfit.className },
    { name: 'Playfair Display', class: playfair.className },
    { name: 'Montserrat', class: montserrat.className },
    { name: 'Fira Code', class: firaCode.className },
    { name: 'Comic Neue', class: comicNeue.className }
];

interface ThemeFormProps {
    initialData?: {
        id?: string;
        name: string;
        primaryColor: string;
        secondaryColor: string;
        fontFamily: string;
        bgImage: string;
        bgMediaType?: string;
        soundtrackUrl: string;
        hasSoundtrack?: boolean;
        soundtrackName?: string;
    };
    mode?: 'CREATE' | 'EDIT';
}

export function ThemeForm({ initialData, mode = 'CREATE' }: ThemeFormProps) {
    const router = useRouter();
    const t = useTranslations('ThemeForm');
    const tCommon = useTranslations('Common');

    const [name, setName] = useState(initialData?.name || '');
    const [primaryColor, setPrimaryColor] = useState(initialData?.primaryColor || '#c27aff');
    const [secondaryColor, setSecondaryColor] = useState(initialData?.secondaryColor || '#00d3f2');
    const [fontFamily, setFontFamily] = useState(initialData?.fontFamily || 'Inter');
    const [isFontDropdownOpen, setIsFontDropdownOpen] = useState(false);
    
    // Media states can be File (new upload), string (URL from backend), or null
    const [bgImage, setBgImage] = useState<File | string | null>(initialData?.bgImage || null);
    const [bgMediaType, setBgMediaType] = useState<string | null>(initialData?.bgMediaType || null);
    
    const [soundtrack, setSoundtrack] = useState<File | string | null>(initialData?.soundtrackUrl || null);
    const [hasExistingSoundtrack, setHasExistingSoundtrack] = useState(initialData?.hasSoundtrack || false);
    const existingSoundtrackName = initialData?.soundtrackName || 'Existing Audio Track';
    
    const [loading, setLoading] = useState(false);

    const handleSave = async () => {
        if (!name) return alert(t('errors.nameRequired'));

        setLoading(true);
        try {
            const url = mode === 'CREATE' ? '/api/theme' : `/api/theme/${initialData?.id}`;
            const method = mode === 'CREATE' ? 'POST' : 'PATCH';

            const formData = new FormData();
            formData.append('name', name);
            formData.append('primaryColor', primaryColor);
            formData.append('secondaryColor', secondaryColor);
            formData.append('fontFamily', fontFamily);

            if (bgImage instanceof File) {
                formData.append('bgImage', bgImage);
                formData.append('bgImageAction', 'upload');
            } else if (bgImage === null) {
                formData.append('bgImageAction', 'delete');
            } else {
                formData.append('bgImageAction', 'keep');
            }

            if (soundtrack instanceof File) {
                formData.append('soundtrack', soundtrack);
                formData.append('soundtrackAction', 'upload');
            } else if (soundtrack === null && !hasExistingSoundtrack) {
                formData.append('soundtrackAction', 'delete');
            } else {
                formData.append('soundtrackAction', 'keep');
            }

            const res = await fetch(url, {
                method,
                body: formData
            });

            if (res.ok) {
                router.push('/dashboard/themes');
                router.refresh();
            } else {
                const data = await res.json();
                alert(data.error || t('errors.saveError'));
            }
        } catch (err) {
            console.error(err);
            alert(tCommon('errorConnection'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mx-auto space-y-12 pb-24">
            <div className="flex justify-between sticky top-0 z-10 backdrop-blur-md py-4 border-b border-custom-dark/10 dark:border-custom-cream/10 transition-all duration-300">
                <div>
                    <h1 className="text-4xl font-black text-custom-dark dark:text-white uppercase tracking-tight transition-colors">
                        {mode === 'CREATE' ? t('createTitle') : t('editTitle')}
                    </h1>
                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic transition-colors">
                        {t('subtitle')}
                    </p>
                </div>
                <div className="flex gap-4">
                    <button
                        onClick={() => router.back()}
                        className="bg-custom-dark/10 dark:bg-custom-cream/10 text-custom-dark/60 dark:text-custom-cream/60 px-6 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-custom-dark/20 dark:hover:bg-custom-cream/20 transition-all flex items-center gap-2"
                    >
                        <X size={16} /> {tCommon('cancel')}
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={loading}
                        className="bg-emerald-600 text-white px-8 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-emerald-700 transition-all flex items-center gap-2 disabled:opacity-50"
                    >
                        <Save size={16} />
                        {loading ? tCommon('saving') : tCommon('save')}
                    </button>
                </div>
            </div>

            <section className="bg-white dark:bg-custom-dark p-8 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 space-y-8 transition-colors">
                <h2 className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{t('generalDetails')}</h2>
                
                <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">{t('themeName')}</label>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={t('namePlaceholder')}
                        className="w-full bg-custom-cream dark:bg-custom-dark/50 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-white focus:ring-4 focus:ring-custom-cyan/20 transition-all outline-none"
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">{t('primaryColor')}</label>
                        <div className="flex items-center gap-4 bg-custom-cream dark:bg-custom-dark/50 rounded-2xl px-6 py-4 focus-within:ring-4 focus-within:ring-custom-cyan/20 transition-all">
                            <input
                                type="color"
                                value={primaryColor}
                                onChange={(e) => setPrimaryColor(e.target.value)}
                                className="w-8 h-8 rounded cursor-pointer border-none p-0 bg-transparent"
                            />
                            <input 
                                type="text"
                                value={primaryColor}
                                onChange={(e) => setPrimaryColor(e.target.value)}
                                className="bg-transparent border-none font-bold text-custom-dark dark:text-white outline-none w-full uppercase"
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">{t('secondaryColor')}</label>
                        <div className="flex items-center gap-4 bg-custom-cream dark:bg-custom-dark/50 rounded-2xl px-6 py-4 focus-within:ring-4 focus-within:ring-custom-cyan/20 transition-all">
                            <input
                                type="color"
                                value={secondaryColor}
                                onChange={(e) => setSecondaryColor(e.target.value)}
                                className="w-8 h-8 rounded cursor-pointer border-none p-0 bg-transparent"
                            />
                            <input 
                                type="text"
                                value={secondaryColor}
                                onChange={(e) => setSecondaryColor(e.target.value)}
                                className="bg-transparent border-none font-bold text-custom-dark dark:text-white outline-none w-full uppercase"
                            />
                        </div>
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">{t('fontFamily')}</label>
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setIsFontDropdownOpen(!isFontDropdownOpen)}
                            className={`w-full bg-custom-cream dark:bg-custom-dark/50 border-none rounded-2xl px-6 py-4 font-bold text-left focus:ring-4 focus:ring-custom-cyan/20 transition-all outline-none flex justify-between items-center ${FONTS.find(f => f.name === fontFamily)?.class || ''}`}
                        >
                            <span className="text-custom-dark dark:text-white">{fontFamily}</span>
                            <ChevronDown className={`text-custom-dark/40 dark:text-custom-cream/40 transition-transform ${isFontDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>
                        
                        {isFontDropdownOpen && (
                            <div className="absolute z-20 top-full left-0 right-0 mt-2 bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-2xl shadow-xl overflow-hidden max-h-60 overflow-y-auto">
                                {FONTS.map((font) => (
                                    <button
                                        key={font.name}
                                        type="button"
                                        onClick={() => {
                                            setFontFamily(font.name);
                                            setIsFontDropdownOpen(false);
                                        }}
                                        className={`w-full text-left px-6 py-4 hover:bg-custom-cream dark:hover:bg-custom-dark/50 transition-colors text-custom-dark dark:text-white font-bold ${font.class}`}
                                    >
                                        {font.name}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                    <div className="space-y-4">
                        <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">{t('bgMedia')}</label>
                        <div className="flex flex-col gap-4">
                            {bgImage ? (
                                <div className="relative w-full h-32 rounded-2xl overflow-hidden border-2 border-custom-dark/10 dark:border-custom-cream/10 group">
                                    {bgImage instanceof File && bgImage.type.startsWith('video/') ? (
                                        <video
                                            src={URL.createObjectURL(bgImage)}
                                            autoPlay
                                            loop
                                            muted
                                            playsInline
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (typeof bgImage === 'string' && bgMediaType?.startsWith('video/')) ? (
                                        <video
                                            src={bgImage}
                                            muted
                                            playsInline
                                            preload="metadata"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <img
                                            src={bgImage instanceof File ? URL.createObjectURL(bgImage) : bgImage}
                                            alt="Bg Preview"
                                            className="w-full h-full object-cover"
                                        />
                                    )}
                                    <button
                                        onClick={() => {
                                            setBgImage(null);
                                            setBgMediaType(null);
                                        }}
                                        className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-all"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            ) : (
                                <label className="w-full h-32 rounded-2xl border-2 border-dashed border-custom-dark/10 dark:border-custom-cream/10 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-custom-cyan transition-all group">
                                    <ImageIcon className="text-custom-dark/30 dark:text-custom-cream/30 group-hover:text-custom-cyan transition-colors" size={32} />
                                    <span className="text-xs font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest group-hover:text-custom-cyan text-center px-4">
                                        {t('uploadMedia')}
                                    </span>
                                    <input
                                        type="file"
                                        accept="image/*,video/*"
                                        className="hidden"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) setBgImage(file);
                                        }}
                                    />
                                </label>
                            )}
                        </div>
                    </div>

                    <div className="space-y-4">
                        <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">{t('soundtrack')}</label>
                        <div className="flex flex-col gap-4">
                            {(soundtrack || hasExistingSoundtrack) ? (
                                <div className="relative w-full h-32 rounded-2xl bg-custom-purple/5 border-2 border-custom-purple/20 flex flex-col items-center justify-center group text-custom-purple">
                                    <Music size={32} className="mb-2 shrink-0" />
                                    <span className="font-bold text-sm truncate max-w-[80%] px-4 text-center">
                                        {soundtrack instanceof File ? soundtrack.name : existingSoundtrackName}
                                    </span>
                                    <button
                                        onClick={() => {
                                            setSoundtrack(null);
                                            setHasExistingSoundtrack(false);
                                        }}
                                        className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-all"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            ) : (
                                <label className="w-full h-32 rounded-2xl border-2 border-dashed border-custom-dark/10 dark:border-custom-cream/10 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-custom-cyan transition-all group">
                                    <Music className="text-custom-dark/30 dark:text-custom-cream/30 group-hover:text-custom-cyan transition-colors" size={32} />
                                    <span className="text-xs font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest group-hover:text-custom-cyan text-center px-4">
                                        {t('uploadAudio')}
                                    </span>
                                    <input
                                        type="file"
                                        accept="audio/mpeg,audio/mp3,audio/wav"
                                        className="hidden"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) setSoundtrack(file);
                                        }}
                                    />
                                </label>
                            )}
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
