'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from '@/lib/navigation';
import {
    Save,
    X,
    Image as ImageIcon,
    Music,
    ChevronDown,
    Upload,
    Type,
    Loader2,
    Palette,
    FileType2
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Inter, Roboto, Outfit, Playfair_Display, Montserrat, Fira_Code, Comic_Neue } from 'next/font/google';
import { Button } from '@/components/common/button';
import DashboardTabHeading from '@/components/common/dashboard-tab-heading';
import { validateForm } from '@/lib/validator'; // IMPORT DELLA VALIDAZIONE
import { Theme } from '@/types';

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

interface CustomFont {
    name: string;
    filename: string;
    url: string;
}

type ThemeFormData = Omit<Theme, 'bgImage' | 'soundtrack' | 'createdAt' | 'updatedAt'> & {
    bgImage?: string | File | null;
    soundtrack?: string | File | null;
    // Helper già presenti
    hasSoundtrack?: boolean;
    soundtrackUrl?: string;
    soundtrackName?: string;
};

interface ThemeFormProps {
    initialData?: Partial<ThemeFormData>; // Usiamo il nostro tipo modificato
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
    const [customFonts, setCustomFonts] = useState<CustomFont[]>([]);
    const [fontUploading, setFontUploading] = useState(false);
    const fontInputRef = useRef<HTMLInputElement>(null);

    const [bgImage, setBgImage] = useState<File | string | null>(initialData?.bgImage || null);
    const [bgPreview, setBgPreview] = useState<string | null>(typeof initialData?.bgImage === 'string' ? initialData.bgImage : null);
    const [bgMediaType, setBgMediaType] = useState<string | null>(initialData?.bgMediaType || null);
    const [soundtrack, setSoundtrack] = useState<File | string | null>(initialData?.soundtrackUrl || null);
    const [hasExistingSoundtrack, setHasExistingSoundtrack] = useState(initialData?.hasSoundtrack || false);
    const existingSoundtrackName = initialData?.soundtrackName || 'Existing Audio Track';

    const [loading, setLoading] = useState(false);
    // NUOVO STATO PER GLI ERRORI DI VALIDAZIONE
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetch('/api/fonts')
            .then(r => r.json())
            .then(data => setCustomFonts(data.fonts || []))
            .catch(() => { });
    }, []);

    useEffect(() => {
        if (bgImage instanceof File) {
            const objectUrl = URL.createObjectURL(bgImage);
            setBgPreview(objectUrl);
            return () => URL.revokeObjectURL(objectUrl); // Cleanup fondamentale
        } else if (typeof bgImage === 'string') {
            setBgPreview(bgImage);
        } else {
            setBgPreview(null);
        }
    }, [bgImage]);

    const handleFontUpload = async (file: File) => {
        if (!file.name.toLowerCase().endsWith('.otf')) {
            alert(t('errorOtfOnly'));
            return;
        }
        setFontUploading(true);
        try {
            const fd = new FormData();
            fd.append('font', file);
            const res = await fetch('/api/fonts', { method: 'POST', body: fd });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Upload failed');
            setCustomFonts(prev => [...prev, data.font]);
            setFontFamily(data.font.name);
        } catch (e: any) {
            alert(e.message);
        } finally {
            setFontUploading(false);
        }
    };

    const handleSave = async () => {
        setError(null);

        // SCHEMA DI VALIDAZIONE PULITO CON LE NUOVE REGOLE FILE
        const validationSchema = {
            name: { label: t('themeName'), required: true, minLength: 3 },
            primaryColor: { label: t('primaryColor'), required: true, minLength: 4 },
            secondaryColor: { label: t('secondaryColor'), required: true, minLength: 4 },
            fontFamily: { label: t('fontFamily'), required: true },
            bgImage: {
                label: t('bgMedia'),
                // In EDIT è obbligatorio solo se non c'era già un'immagine
                required: mode === 'CREATE',
                allowedMimeTypes: ['image/*', 'video/*'],
                allowedExtensions: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.mp4', '.webm']
            },
            // Soundtrack rimane opzionale
            soundtrack: {
                label: t('soundtrack'),
                allowedMimeTypes: ['audio/*'],
                allowedExtensions: ['.mp3', '.wav', '.mpeg', '.m4a']
            }
        };

        const validation = validateForm(
            validationSchema,
            { name, primaryColor, secondaryColor, fontFamily, bgImage, soundtrack },
            tCommon
        );

        if (!validation.isValid) {
            setError(validation.errors.join(', '));
            return;
        }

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

            const res = await fetch(url, { method, body: formData });
            if (res.ok) {
                router.push('/dashboard/themes');
                router.refresh();
            } else {
                const data = await res.json();

                // GESTIONE ERRORI DAL BACKEND (come in SubscriptionForm)
                if (data.error === 'validationError' && data.errors) {
                    const mappedErrors = data.errors.map((f: string) => {
                        const labelKey = f === 'name' ? 'themeName' : f;
                        return `${t(labelKey)} ${tCommon('isMissing')}`;
                    });
                    setError(mappedErrors.join(', '));
                } else {
                    setError(data.error || t('errors.saveError'));
                }
            }
        } catch (err) {
            console.error(err);
            setError(tCommon('errorConnection'));
        } finally {
            setLoading(false);
        }
    };

    const selectedFontClass = FONTS.find(f => f.name === fontFamily)?.class || '';
    const isCustomFont = !!customFonts.find(f => f.name === fontFamily);

    return (
        <div className="mx-auto space-y-10 pb-24">
            {/* @font-face injection for custom fonts */}
            {customFonts.length > 0 && (
                <style>{customFonts.map(f =>
                    `@font-face { font-family: '${f.name}'; src: url('${f.url}') format('opentype'); }`
                ).join('\n')}</style>
            )}

            <DashboardTabHeading
                title={mode === 'CREATE' ? t('createTitle') : t('editTitle')}
                subtitle={t('subtitle')}
                sticky={true}
            >
                <Button
                    onClick={() => router.back()}
                    variant="secondary"
                    size="md"
                    icon={<X size={16} />}
                >
                    {tCommon('cancel')}
                </Button>
                <Button
                    onClick={handleSave}
                    disabled={loading}
                    variant="primary"
                    size="md"
                    icon={loading ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                >
                    {loading ? tCommon('saving') : tCommon('save')}
                </Button>
            </DashboardTabHeading>



            {/* ERROR BANNER */}
            {error && (
                <div className="bg-red-500/10 border border-red-500/20 p-6 rounded-3xl flex items-center gap-4 animate-in fade-in slide-in-from-top-4 duration-300">
                    <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center text-red-500 shrink-0">
                        <Save size={20} className="rotate-180" />
                    </div>
                    <div>
                        <p className="text-red-500 font-bold uppercase text-xs tracking-widest">{tCommon('error')}</p>
                        <p className="text-red-500/80 font-medium text-sm mt-1">{error}</p>
                    </div>
                </div>
            )}

            {/* ── Section 1: Identity ─────────────────────────────── */}
            <section className="bg-white dark:bg-custom-dark rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 overflow-hidden transition-colors">
                <div className="px-8 py-5 border-b border-custom-dark/6 dark:border-custom-cream/6 bg-custom-dark/2 dark:bg-custom-cream/2">
                    <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-custom-dark/40 dark:text-custom-cream/40">
                        {t('generalDetails')}
                    </h2>
                </div>
                <div className="p-8 space-y-6">
                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-1">
                            {t('themeName')} <span className="text-red-500 ml-1">*</span>
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={t('namePlaceholder')}
                            className="w-full bg-custom-cream dark:bg-custom-dark/50 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 focus:ring-custom-cyan/20 transition-all outline-none text-lg"
                        />
                    </div>
                </div>
            </section>

            {/* ── Section 2: Colors ───────────────────────────────── */}
            <section className="bg-white dark:bg-custom-dark rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 overflow-hidden transition-colors">
                <div className="px-8 py-5 border-b border-custom-dark/6 dark:border-custom-cream/6 bg-custom-dark/2 dark:bg-custom-cream/2 flex items-center gap-2">
                    <Palette size={13} className="text-custom-dark/30 dark:text-custom-cream/30" />
                    <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-custom-dark/40 dark:text-custom-cream/40">
                        {t('colors')}
                    </h2>
                </div>
                <div className="p-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Primary Color */}
                        <div className="space-y-2">
                            <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-1">
                                {t('primaryColor')} <span className="text-red-500 ml-1">*</span>
                            </label>
                            <div className="flex items-center gap-4 bg-custom-cream dark:bg-custom-dark/50 rounded-2xl px-5 py-4 focus-within:ring-4 focus-within:ring-custom-cyan/20 transition-all">
                                <div className="relative shrink-0">
                                    <input
                                        type="color"
                                        value={primaryColor}
                                        onChange={(e) => setPrimaryColor(e.target.value)}
                                        className="w-9 h-9 rounded-xl cursor-pointer border-none p-0 bg-transparent opacity-0 absolute inset-0"
                                    />
                                    <div className="w-9 h-9 rounded-xl border-2 border-white/20 shadow-sm pointer-events-none" style={{ backgroundColor: primaryColor }} />
                                </div>
                                <input
                                    type="text"
                                    value={primaryColor}
                                    onChange={(e) => setPrimaryColor(e.target.value)}
                                    className="bg-transparent border-none font-black text-custom-dark dark:text-custom-cream outline-none w-full uppercase tracking-widest text-sm"
                                />
                            </div>
                        </div>

                        {/* Secondary Color */}
                        <div className="space-y-2">
                            <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-1">
                                {t('secondaryColor')} <span className="text-red-500 ml-1">*</span>
                            </label>
                            <div className="flex items-center gap-4 bg-custom-cream dark:bg-custom-dark/50 rounded-2xl px-5 py-4 focus-within:ring-4 focus-within:ring-custom-cyan/20 transition-all">
                                <div className="relative shrink-0">
                                    <input
                                        type="color"
                                        value={secondaryColor}
                                        onChange={(e) => setSecondaryColor(e.target.value)}
                                        className="w-9 h-9 rounded-xl cursor-pointer border-none p-0 bg-transparent opacity-0 absolute inset-0"
                                    />
                                    <div className="w-9 h-9 rounded-xl border-2 border-white/20 shadow-sm pointer-events-none" style={{ backgroundColor: secondaryColor }} />
                                </div>
                                <input
                                    type="text"
                                    value={secondaryColor}
                                    onChange={(e) => setSecondaryColor(e.target.value)}
                                    className="bg-transparent border-none font-black text-custom-dark dark:text-custom-cream outline-none w-full uppercase tracking-widest text-sm"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Color Preview Strip */}
                    <div className="mt-5 h-3 rounded-full overflow-hidden flex shadow-inner">
                        <div className="flex-1 transition-all duration-300" style={{ backgroundColor: primaryColor }} />
                        <div className="flex-1 transition-all duration-300" style={{ backgroundColor: secondaryColor }} />
                    </div>
                </div>
            </section>

            {/* ── Section 3: Typography ───────────────────────────── */}
            <section className="bg-white dark:bg-custom-dark rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 transition-colors">
                <div className="px-8 py-5 border-b border-custom-dark/6 dark:border-custom-cream/6 bg-custom-dark/2 dark:bg-custom-cream/2 flex items-center gap-2">
                    <FileType2 size={13} className="text-custom-dark/30 dark:text-custom-cream/30" />
                    <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-custom-dark/40 dark:text-custom-cream/40">
                        {t('typography')}
                    </h2>
                </div>
                <div className="p-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">

                        {/* Font Selector */}
                        <div className="space-y-2">
                            <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-1">
                                {t('fontFamily')} <span className="text-red-500 ml-1">*</span>
                            </label>
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setIsFontDropdownOpen(!isFontDropdownOpen)}
                                    style={isCustomFont ? { fontFamily: fontFamily } : undefined}
                                    className={`w-full bg-custom-cream dark:bg-custom-dark/50 border-none rounded-2xl px-6 py-4 font-bold text-left focus:ring-4 focus:ring-custom-cyan/20 transition-all outline-none flex justify-between items-center ${selectedFontClass}`}
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        {isCustomFont && <Type size={14} className="text-custom-purple shrink-0" />}
                                        <span className="text-custom-dark dark:text-custom-cream text-base truncate">{fontFamily}</span>
                                    </div>
                                    <ChevronDown
                                        size={18}
                                        className={`text-custom-dark/30 dark:text-custom-cream/30 transition-transform shrink-0 ml-2 ${isFontDropdownOpen ? 'rotate-180' : ''}`}
                                    />
                                </button>

                                {isFontDropdownOpen && (
                                    <div className="absolute z-30 top-full left-0 right-0 mt-2 bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-2xl shadow-2xl overflow-hidden max-h-72 overflow-y-auto">
                                        {/* Google Fonts group */}
                                        <div className="sticky top-0 px-4 py-2 text-[9px] font-black uppercase tracking-[0.2em] text-custom-dark/30 dark:text-custom-cream/30 bg-custom-dark/3 dark:bg-custom-cream/3 backdrop-blur-sm border-b border-custom-dark/5 dark:border-custom-cream/5">
                                            {t('googleFonts')}
                                        </div>
                                        {FONTS.map((font) => (
                                            <button
                                                key={font.name}
                                                type="button"
                                                onClick={() => { setFontFamily(font.name); setIsFontDropdownOpen(false); }}
                                                className={`w-full text-left px-6 py-3 hover:bg-custom-cream dark:hover:bg-custom-dark/50 transition-colors text-custom-dark dark:text-custom-cream font-bold text-sm ${font.class} ${fontFamily === font.name ? 'bg-custom-purple/8 text-custom-purple' : ''}`}
                                            >
                                                {font.name}
                                            </button>
                                        ))}

                                        {/* Custom Fonts group */}
                                        <div className="sticky top-0 px-4 py-2 text-[9px] font-black uppercase tracking-[0.2em] text-custom-dark/30 dark:text-custom-cream/30 bg-custom-dark/3 dark:bg-custom-cream/3 backdrop-blur-sm border-y border-custom-dark/5 dark:border-custom-cream/5 flex items-center justify-between">
                                            <span>{t('customFonts')}</span>
                                            {customFonts.length === 0 && (
                                                <span className="normal-case font-normal text-custom-dark/30 dark:text-custom-cream/30">{t('noCustomFonts')}</span>
                                            )}
                                        </div>
                                        {customFonts.map((font) => (
                                            <button
                                                key={font.name}
                                                type="button"
                                                onClick={() => { setFontFamily(font.name); setIsFontDropdownOpen(false); }}
                                                style={{ fontFamily: font.name }}
                                                className={`w-full text-left px-6 py-3 hover:bg-custom-cream dark:hover:bg-custom-dark/50 transition-colors text-custom-dark dark:text-custom-cream font-bold text-sm flex items-center gap-3 ${fontFamily === font.name ? 'bg-custom-purple/8 text-custom-purple' : ''}`}
                                            >
                                                <Type size={12} className="opacity-40 shrink-0" />
                                                {font.name}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Font Upload */}
                        <div className="space-y-2">
                            <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                                {t('uploadFont')}
                            </label>
                            <input
                                ref={fontInputRef}
                                type="file"
                                accept=".otf"
                                className="hidden"
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) handleFontUpload(file);
                                    e.target.value = '';
                                }}
                            />
                            <button
                                type="button"
                                disabled={fontUploading}
                                onClick={() => fontInputRef.current?.click()}
                                className="w-full flex items-center justify-center gap-3 px-6 py-4 rounded-2xl border-2 border-dashed border-custom-purple/30 bg-custom-purple/3 text-custom-purple hover:bg-custom-purple/8 hover:border-custom-purple/50 transition-all disabled:opacity-50 group"
                            >
                                {fontUploading
                                    ? <Loader2 size={20} className="animate-spin" />
                                    : <Upload size={20} className="group-hover:scale-110 transition-transform" />
                                }
                                <span className="font-black text-xs uppercase tracking-widest">
                                    {fontUploading ? t('uploading') : t('chooseOtf')}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── Section 4: Media ────────────────────────────────── */}
            <section className="bg-white dark:bg-custom-dark rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 overflow-hidden transition-colors">
                <div className="px-8 py-5 border-b border-custom-dark/6 dark:border-custom-cream/6 bg-custom-dark/2 dark:bg-custom-cream/2">
                    <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-custom-dark/40 dark:text-custom-cream/40">
                        {t('media')}
                    </h2>
                </div>
                <div className="p-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* Background Media */}
                        <div className="space-y-3">
                            <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-1">
                                {t('bgMedia')} <span className="text-red-500 ml-1">*</span>
                            </label>
                            {bgPreview ? (
                                <div className="relative w-full h-40 rounded-2xl overflow-hidden border border-custom-dark/10 dark:border-custom-cream/10 group shadow-sm">
                                    {bgMediaType?.startsWith('video/') ? (
                                        <video
                                            src={bgPreview}
                                            autoPlay
                                            loop
                                            muted
                                            playsInline
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <img
                                            src={bgPreview}
                                            alt="Bg Preview"
                                            className="w-full h-full object-cover"
                                        />
                                    )}
                                    <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-all" />
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setBgImage(null);
                                            setBgMediaType(null);
                                            setBgPreview(null);
                                        }}
                                        className="absolute top-3 right-3 bg-red-500/90 backdrop-blur-sm text-white p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500 shadow-lg"
                                    >
                                        <X size={14} />
                                    </button>
                                    <div className="absolute bottom-3 left-3 opacity-0 group-hover:opacity-100 transition-all">
                                        <span className="text-[10px] font-black text-white/80 uppercase tracking-widest">
                                            {bgImage instanceof File ? bgImage.name : t('backgroundMedia')}
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <label className="w-full h-40 rounded-2xl border-2 border-dashed border-custom-dark/10 dark:border-custom-cream/10 flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-custom-cyan hover:bg-custom-cyan/3 transition-all group">
                                    <div className="w-12 h-12 rounded-2xl bg-custom-dark/5 dark:bg-custom-cream/5 flex items-center justify-center group-hover:bg-custom-cyan/10 group-hover:scale-110 transition-all">
                                        <ImageIcon className="text-custom-dark/30 dark:text-custom-cream/30 group-hover:text-custom-cyan transition-colors" size={22} />
                                    </div>
                                    <div className="text-center">
                                        <p className="text-xs font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest group-hover:text-custom-cyan transition-colors">
                                            {t('uploadMedia')}
                                        </p>
                                        <p className="text-[10px] text-custom-dark/30 dark:text-custom-cream/30 mt-1">JPG, PNG, GIF, MP4, WEBM</p>
                                    </div>
                                    <input
                                        type="file"
                                        accept="image/*,video/*"
                                        className="hidden"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                                setBgImage(file);
                                                setBgMediaType(file.type);
                                            }
                                        }}
                                    />
                                </label>
                            )}
                        </div>

                        {/* Soundtrack */}
                        <div className="space-y-3">
                            <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-1">
                                {t('soundtrack')}
                            </label>
                            {(soundtrack || hasExistingSoundtrack) ? (
                                <div className="relative w-full h-40 rounded-2xl bg-custom-purple/5 border border-custom-purple/20 flex flex-col items-center justify-center group shadow-sm">
                                    <div className="w-12 h-12 rounded-2xl bg-custom-purple/10 flex items-center justify-center mb-3">
                                        <Music size={22} className="text-custom-purple" />
                                    </div>
                                    <span className="font-black text-sm text-custom-purple truncate max-w-[80%] text-center">
                                        {soundtrack instanceof File ? soundtrack.name : existingSoundtrackName}
                                    </span>
                                    <button
                                        onClick={() => { setSoundtrack(null); setHasExistingSoundtrack(false); }}
                                        className="absolute top-3 right-3 bg-red-500/90 backdrop-blur-sm text-white p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500 shadow-lg"
                                    >
                                        <X size={14} />
                                    </button>
                                </div>
                            ) : (
                                <label className="w-full h-40 rounded-2xl border-2 border-dashed border-custom-dark/10 dark:border-custom-cream/10 flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-custom-purple hover:bg-custom-purple/3 transition-all group">
                                    <div className="w-12 h-12 rounded-2xl bg-custom-dark/5 dark:bg-custom-cream/5 flex items-center justify-center group-hover:bg-custom-purple/10 group-hover:scale-110 transition-all">
                                        <Music className="text-custom-dark/30 dark:text-custom-cream/30 group-hover:text-custom-purple transition-colors" size={22} />
                                    </div>
                                    <div className="text-center">
                                        <p className="text-xs font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest group-hover:text-custom-purple transition-colors">
                                            {t('uploadAudio')}
                                        </p>
                                        <p className="text-[10px] text-custom-dark/30 dark:text-custom-cream/30 mt-1">MP3, WAV</p>
                                    </div>
                                    <input type="file" accept="audio/mpeg,audio/mp3,audio/wav" className="hidden" onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) setSoundtrack(file);
                                    }} />
                                </label>
                            )}
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}