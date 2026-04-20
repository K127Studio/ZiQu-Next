'use client';

import { useState, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import {
    CreditCard,
    User as UserIcon,
    MapPin,
    Phone,
    Loader2,
    CheckCircle2,
    AlertCircle,
    Tag,
    ArrowRight,
    X
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useRouter } from '@/lib/navigation';
import { getCurrencySymbol } from '@/lib/currencies';
import {
    UserProfile,
    PromoVerifyResponse,
    SubscriptionResponse,
    CheckoutFormProps
} from '@/types/templates/checkout';


export function CheckoutForm({ initialProfile, plan }: CheckoutFormProps) {
    const t = useTranslations('Checkout');
    const tPromo = useTranslations('Promotions.checkout');
    const locale = useLocale();
    const router = useRouter();
    const stripe = useStripe();
    const elements = useElements();

    const [profile, setProfile] = useState<UserProfile>(initialProfile);
    const [coupon, setCoupon] = useState('');
    const [isVerifyingCoupon, setIsVerifyingCoupon] = useState(false);
    const [appliedPromo, setAppliedPromo] = useState<{ id: string, percentOff: number, name: string } | null>(null);
    const [couponError, setCouponError] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isProfileEditing, setIsProfileEditing] = useState(false);

    const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setProfile(prev => ({ ...prev, [name]: value }));
        setIsProfileEditing(true);
    };

    const handleUpdateProfile = async () => {
        try {
            const formData = new FormData();
            Object.entries(profile).forEach(([key, value]) => {
                formData.append(key, value);
            });

            const res = await fetch('/api/host/profile', {
                method: 'PATCH',
                body: formData,
            });

            if (!res.ok) throw new Error('Failed to update profile');
            setIsProfileEditing(false);
        } catch (err: any) {
            setError(err.message);
        }
    };

    const handleVerifyCoupon = async () => {
        if (!coupon) return;
        setIsVerifyingCoupon(true);
        setCouponError(null);
        try {
            const res = await fetch('/api/checkout/verify-promo-code', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code: coupon }),
            });
            const data: PromoVerifyResponse = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'invalidCoupon');
            }
            setAppliedPromo({
                id: data.stripePromotionCodeId,
                percentOff: data.percentOff,
                name: data.name
            });
        } catch (err: any) {
            setCouponError(err.message);
            setAppliedPromo(null);
        } finally {
            setIsVerifyingCoupon(false);
        }
    };

    const handleRemoveCoupon = () => {
        setAppliedPromo(null);
        setCoupon('');
        setCouponError(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!stripe || !elements) return;

        setIsProcessing(true);
        setError(null);

        try {
            if (isProfileEditing) await handleUpdateProfile();

            const res = await fetch('/api/checkout/create-subscription', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    priceId: plan.id,
                    promoCodeId: appliedPromo?.id || null,
                    locale: locale,
                }),
            });

            const resData: SubscriptionResponse = await res.json();
            if (resData.error) throw new Error(resData.error);

            const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(resData.clientSecret, {
                payment_method: {
                    card: elements.getElement(CardElement)!,
                    billing_details: {
                        name: profile.name,
                        email: profile.email,
                        address: {
                            line1: profile.street,
                            city: profile.city,
                            postal_code: profile.zipCode,
                            country: profile.country,
                        }
                    }
                }
            });

            if (stripeError) throw new Error(stripeError.message);

            if (paymentIntent && paymentIntent.status === 'succeeded') {
                await fetch('/api/checkout/complete-payment', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ subscriptionId: resData.subscriptionId }),
                });

                router.push('/dashboard?success=true');
            }
        } catch (err: any) {
            setError(err.message);
            setIsProcessing(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-7xl mx-auto px-6 py-12">
            {/* Left Column: Data & Payment */}
            <div className="lg:col-span-8 space-y-8">
                {/* Profile Section */}
                <section className="bg-white dark:bg-custom-dark p-8 rounded-[32px] shadow-xl border border-slate-100 dark:border-white/5">
                    <div className="flex items-center justify-between mb-8">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-custom-purple/10 flex items-center justify-center">
                                <UserIcon className="text-custom-purple" size={20} />
                            </div>
                            <h2 className="text-xl font-black uppercase tracking-tight text-custom-dark dark:text-custom-cream">{t('billingDetails')}</h2>
                        </div>
                        {isProfileEditing && (
                            <button
                                type="button"
                                onClick={handleUpdateProfile}
                                className="text-[10px] font-black uppercase text-custom-purple hover:underline"
                            >
                                {t('updateProfile')}
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <InputGroup
                            label={t('fullName')}
                            name="name"
                            value={profile.name ?? ""} // Fallback qui
                            onChange={handleProfileChange}
                            icon={<UserIcon size={16} />}
                        />
                        <InputGroup
                            label={t('email')}
                            name="email"
                            value={profile.email ?? ""} // Fallback qui
                            disabled
                        />
                        <InputGroup
                            label={t('phone')}
                            name="phone"
                            value={profile.phone ?? ""} // Fallback qui
                            onChange={handleProfileChange}
                            icon={<Phone size={16} />}
                        />
                        <InputGroup
                            label={t('street')}
                            name="street"
                            value={profile.street ?? ""} // Fallback qui
                            onChange={handleProfileChange}
                            icon={<MapPin size={16} />}
                        />
                        <InputGroup
                            label={t('city')}
                            name="city"
                            value={profile.city ?? ""} // Fallback qui
                            onChange={handleProfileChange}
                            icon={<MapPin size={16} />}
                        />
                        <InputGroup
                            label={t('zipCode')}
                            name="zipCode"
                            value={profile.zipCode ?? ""} // Fallback qui
                            onChange={handleProfileChange}
                            icon={<MapPin size={16} />}
                        />
                    </div>
                </section>

                {/* Payment Section */}
                <section className="bg-white dark:bg-custom-dark p-8 rounded-[32px] shadow-xl border border-slate-100 dark:border-white/5">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="w-10 h-10 rounded-xl bg-custom-cyan/10 flex items-center justify-center">
                            <CreditCard className="text-custom-cyan" size={20} />
                        </div>
                        <h2 className="text-xl font-black uppercase tracking-tight text-custom-dark dark:text-custom-cream">{t('paymentMethod')}</h2>
                    </div>

                    <div className="p-6 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/10">
                        <CardElement
                            options={{
                                hidePostalCode: true,
                                style: {
                                    base: {
                                        fontSize: '16px',
                                        color: '#ffffff',
                                        '::placeholder': { color: '#ffffff66' },
                                    },
                                    invalid: { color: '#ef4444' },
                                }
                            }}
                        />
                    </div>

                    <div className="mt-6 flex items-center gap-2 text-[10px] font-bold text-custom-dark/40 dark:text-custom-cream/40 uppercase tracking-widest">
                        <CheckCircle2 size={12} className="text-emerald-500" />
                        {t('secureInfo')}
                    </div>
                </section>
            </div>

            {/* Right Column: Order Summary */}
            <div className="lg:col-span-4">
                <div className="sticky top-8 space-y-6">
                    <div className="bg-white dark:bg-custom-dark p-8 rounded-[32px] shadow-2xl border-2 border-custom-purple ring-4 ring-custom-purple/5">
                        <h3 className="text-lg font-black uppercase tracking-tight text-custom-dark dark:text-custom-cream mb-6 border-b border-slate-100 dark:border-white/10 pb-4">
                            {t('orderSummary')}
                        </h3>

                        <div className="space-y-4">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="font-black text-custom-dark dark:text-custom-cream uppercase text-sm">{plan.productName}</p>
                                    <p className="text-[10px] font-bold text-custom-dark/40 dark:text-custom-cream/40 uppercase tracking-widest mt-1">
                                        Billed {plan.interval}
                                    </p>
                                </div>
                                <p className="font-black text-custom-dark dark:text-custom-cream">{getCurrencySymbol(plan.currency)}{plan.amount.toFixed(2)}</p>
                            </div>

                            <div className="pt-4 border-t border-slate-100 dark:border-white/10 space-y-4">
                                {!appliedPromo ? (
                                    <div className="space-y-2">
                                        <div className="relative">
                                            <input
                                                type="text"
                                                placeholder={t('discountCode')}
                                                value={coupon}
                                                onChange={(e) => setCoupon(e.target.value.toUpperCase())}
                                                className={cn(
                                                    "w-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 rounded-xl px-4 py-3 text-xs font-black uppercase tracking-widest outline-none focus:ring-2 transition-all pr-24",
                                                    couponError ? "ring-2 ring-red-500/50 border-red-500/20" : "focus:ring-custom-purple"
                                                )}
                                            />
                                            <button
                                                type="button"
                                                disabled={!coupon || isVerifyingCoupon}
                                                onClick={handleVerifyCoupon}
                                                className="absolute right-2 top-1/2 -translate-y-1/2 bg-custom-purple text-white px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-custom-cyan transition-all disabled:opacity-50 disabled:grayscale"
                                            >
                                                {isVerifyingCoupon ? <Loader2 size={12} className="animate-spin" /> : tPromo('verifyBtn')}
                                            </button>
                                        </div>
                                        {couponError && (
                                            <p className="text-[10px] font-bold text-red-500 uppercase tracking-wider ml-1 italic">
                                                {tPromo(couponError)}
                                            </p>
                                        )}
                                    </div>
                                ) : (
                                    <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-4 flex items-center justify-between group animate-in zoom-in-95 duration-300">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                                                <Tag size={14} className="text-emerald-500" />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest leading-none mb-1">{tPromo('discountApplied')}</p>
                                                <p className="text-xs font-bold text-custom-dark/60 dark:text-custom-cream/60 uppercase">{appliedPromo.name}</p>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={handleRemoveCoupon}
                                            className="p-2 hover:bg-red-500/10 text-red-500 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                )}

                                <div className="space-y-4 pt-2">
                                    {appliedPromo && (
                                        <div className="flex justify-between items-center text-xs font-bold">
                                            <span className="text-emerald-500 uppercase tracking-widest">{tPromo('discountRow', { percent: appliedPromo.percentOff })}</span>
                                            <span className="text-emerald-500">
                                                -{getCurrencySymbol(plan.currency)}{(plan.amount * (appliedPromo.percentOff / 100)).toFixed(2)}
                                            </span>
                                        </div>
                                    )}

                                    <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-white/10">
                                        <span className="text-sm font-bold text-custom-dark/60 dark:text-custom-cream/60 uppercase tracking-widest">{t('total')}</span>
                                        <div className="flex flex-col items-end">
                                            {appliedPromo && (
                                                <span className="text-xs text-custom-dark/30 dark:text-custom-cream/30 line-through font-bold">
                                                    {getCurrencySymbol(plan.currency)}{plan.amount.toFixed(2)}
                                                </span>
                                            )}
                                            <span className="text-3xl font-black text-custom-dark dark:text-custom-cream">
                                                {getCurrencySymbol(plan.currency)}
                                                {(plan.amount * (1 - (appliedPromo?.percentOff || 0) / 100)).toFixed(2)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {error && (
                            <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-100 dark:border-red-900/50 flex items-center gap-3 text-[10px] font-bold text-red-500 uppercase tracking-wider">
                                <AlertCircle size={14} className="shrink-0" />
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={isProcessing || !stripe}
                            className={cn(
                                "w-full mt-8 py-5 rounded-2xl font-black uppercase text-sm tracking-[0.2em] transition-all active:scale-95 shadow-xl flex items-center justify-center gap-3 group",
                                isProcessing
                                    ? "bg-slate-100 dark:bg-white/5 text-custom-dark/40 dark:text-custom-cream/40 cursor-default"
                                    : "bg-custom-purple text-white hover:bg-custom-cyan hover:shadow-custom-cyan/30"
                            )}
                        >
                            {isProcessing ? (
                                <Loader2 className="animate-spin" size={20} />
                            ) : (
                                <>
                                    {t('payNow')}
                                    <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                                </>
                            )}
                        </button>
                    </div>

                    <div className="p-6 pb-0 text-center">
                        <p className="text-xs font-bold text-custom-dark/30 dark:text-custom-cream/30 uppercase tracking-[0.2em] leading-relaxed">
                            {t('terms')}
                        </p>
                    </div>
                </div>
            </div>
        </form>
    );
}

function InputGroup({ label, name, value, onChange, disabled = false, icon }: {
    label: string,
    name: string,
    value: string,
    onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void,
    disabled?: boolean,
    icon?: React.ReactNode
}) {
    return (
        <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                {label}
            </label>
            <div className="relative group">
                {icon && (
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-custom-dark/20 dark:text-custom-cream/20 group-focus-within:text-custom-purple transition-colors">
                        {icon}
                    </div>
                )}
                <input
                    type="text"
                    name={name}
                    value={value || ''}
                    onChange={onChange}
                    disabled={disabled}
                    className={cn(
                        "w-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 rounded-xl py-3 px-4 font-bold text-sm outline-none focus:ring-2 focus:ring-custom-purple transition-all",
                        icon && "pl-11",
                        disabled && "opacity-50 cursor-not-allowed bg-slate-100 dark:bg-transparent"
                    )}
                />
            </div>
        </div>
    );
}