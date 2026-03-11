'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { useRouter, Link } from '@/lib/navigation';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const t = useTranslations('Login');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const res = await signIn('credentials', {
                email,
                password,
                redirect: false,
            });

            if (res?.error) {
                setError(t('invalidCredentials'));
            } else {
                router.push('/dashboard');
            }
        } catch (err) {
            setError(t('errorOccurred'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-custom-dark flex items-center justify-center p-6 transition-colors font-sans">
            <div className="w-full max-w-md bg-custom-cream dark:bg-custom-dark/80 backdrop-blur-md rounded-2xl p-10 shadow-2xl border border-custom-dark/10 dark:border-custom-cream/10 transition-colors">
                <div className="text-center mb-10">
                    <h1 className="text-4xl font-black text-custom-dark dark:text-white uppercase tracking-tight transition-colors">{t('title')}</h1>
                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic transition-colors">{t('subtitle')}</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {error && (
                        <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-4 rounded-xl text-sm font-bold border border-red-100 dark:border-red-900/30 italic animate-shake">
                            {error}
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">{t('email')}</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder={t('emailPlaceholder')}
                            className="w-full bg-white dark:bg-custom-dark border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-white focus:ring-4 focus:ring-custom-cyan/20 transition-all outline-none"
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">{t('password')}</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder={t('passwordPlaceholder')}
                            className="w-full bg-white dark:bg-custom-dark border-none rounded-2xl px-6 py-4 text-lg font-bold text-custom-dark dark:text-white focus:ring-4 focus:ring-custom-cyan/20 transition-all placeholder:text-custom-dark/30 dark:placeholder:text-custom-cream/30"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-custom-purple text-white py-5 rounded-2xl font-black text-xl uppercase tracking-widest enabled:hover:bg-custom-pink enabled:active:scale-[0.98] transition-all disabled:opacity-30 shadow-lg shadow-custom-purple/20"
                    >
                        {loading ? t('loggingIn') : t('loginBtn')}
                    </button>
                </form>

                <div className="mt-8 text-center">
                    <p className="text-custom-dark/40 dark:text-custom-cream/40 font-bold uppercase text-[10px] tracking-widest">
                        {t('notRegistered')}{' '}
                        <Link href="/register" className="text-custom-purple dark:text-custom-cyan hover:underline">
                            {t('registerNow')}
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
