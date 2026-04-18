import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Save, Loader2, AlertCircle, Trash2, Copy, Check } from 'lucide-react';
import { BaseModal, BaseModalHeader, BaseModalBody } from '@/components/common/base-modal';
import { Button } from '@/components/common/button';
import { ConfirmationModal } from '@/components/ConfirmationModal';
import { convertToUsd, formatPrice } from '@/lib/currencies';

function CopyButton({ value }: { value: string }) {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        if (!value) return;
        navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <button
            onClick={handleCopy}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-white/80 dark:bg-custom-dark/80 backdrop-blur-sm rounded-lg opacity-0 group-hover:opacity-100 transition-all hover:bg-custom-purple hover:text-white text-custom-dark/60 dark:text-custom-cream/60 z-20"
            title="Copy to clipboard"
        >
            {copied ? <Check size={14} /> : <Copy size={14} />}
        </button>
    );
}

interface Subscription {
    id: string;
    name: string;
}

interface HostSubscriptionPlanEditModalProps {
    isOpen: boolean;
    onClose: () => void;
    hostId: string;
    hostName: string;
    subscriptions: Subscription[];
    onSaveSuccess: () => void;
}

export function HostSubscriptionPlanEditModal({ isOpen, onClose, hostId, hostName, subscriptions, onSaveSuccess }: HostSubscriptionPlanEditModalProps) {
    const t = useTranslations('SubscriptionPlanModal');
    const [activePlan, setActivePlan] = React.useState<any>(null);
    const [subId, setSubId] = useState('');
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [endDate, setEndDate] = useState('');
    const [duration, setDuration] = useState('1 month');
    const [transactionId, setTransactionId] = useState('');
    const [invoiceSent, setInvoiceSent] = useState(false);
    const [paidAmount, setPaidAmount] = useState(0);
    const [discountCode, setDiscountCode] = useState('');
    const [stripeSubId, setStripeSubId] = useState('');
    const [stripeCust, setStripeCust] = useState('');
    const [stripeSess, setStripeSess] = useState('');
    const [currency, setCurrency] = useState('EUR');
    const [status, setStatus] = useState('ACTIVE');
    const [sessionsLeft, setSessionsLeft] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [error, setError] = useState('');

    React.useEffect(() => {
        if (isOpen && hostId) {
            fetchPlan();
        }
    }, [isOpen, hostId]);

    const calculateEndDate = (start: string, dur: string) => {
        const date = new Date(start);
        if (dur === '1 month') date.setMonth(date.getMonth() + 1);
        else if (dur === '6 months') date.setMonth(date.getMonth() + 6);
        else if (dur === '1 year') date.setFullYear(date.getFullYear() + 1);
        return date.toISOString().split('T')[0];
    };

    React.useEffect(() => {
        if (subId) {
            const selectedSub = subscriptions.find(s => s.id === subId);
            if (selectedSub?.name.toLowerCase() === 'free') {
                setEndDate(calculateEndDate(startDate, duration));
            }
        }
    }, [startDate, duration, subId]);

    const fetchPlan = async () => {
        setIsLoading(true);
        try {
            const res = await fetch(`/api/host/subscription-plan?hostId=${hostId}`);
            if (res.ok) {
                const plan = await res.json();
                if (plan) {
                    setActivePlan(plan);
                    setSubId(plan.subscriptionId || '');
                    setStartDate(plan.startDate ? new Date(plan.startDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
                    setEndDate(plan.endDate ? new Date(plan.endDate).toISOString().split('T')[0] : '');
                    setDuration(plan.duration || '1 month');
                    setTransactionId(plan.transactionId || '');
                    setInvoiceSent(plan.invoiceSent || false);
                    setPaidAmount(plan.paidAmount || 0);
                    setDiscountCode(plan.discountCode || '');
                    setStripeSubId(plan.stripeSubscriptionId || '');
                    setStripeCust(plan.stripeCustomerId || '');
                    setStripeSess(plan.stripeCheckoutSessionId || '');
                    setCurrency(plan.currency || 'EUR');
                    setStatus(plan.status || 'ACTIVE');
                    setSessionsLeft(plan.sessionsLeft || 0);
                } else {
                    // Non popolare i campi se subscription plan e unassigned
                    setActivePlan(null);
                    setSubId('');
                    setStartDate('');
                    setEndDate('');
                    setDuration('');
                    setTransactionId('');
                    setInvoiceSent(false);
                    setPaidAmount(0);
                    setDiscountCode('');
                    setStripeSubId('');
                    setStripeCust('');
                    setStripeSess('');
                    setCurrency('');
                    setStatus('');
                    setSessionsLeft(0);
                }
            }
        } catch (err) {
            console.error("Failed to fetch plan", err);
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    const handleSave = async () => {
        setIsSaving(true);
        setError('');

        try {
            const res = await fetch('/api/host/subscription-plan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    hostId,
                    planId: activePlan?.id,
                    subscriptionId: subId,
                    startDate: startDate ? new Date(startDate).toISOString() : new Date().toISOString(),
                    endDate: endDate ? new Date(endDate).toISOString() : null,
                    duration,
                    transactionId,
                    invoiceSent,
                    paidAmount: Number(paidAmount),
                    discountCode,
                    stripeSubscriptionId: stripeSubId,
                    stripeCustomerId: stripeCust,
                    stripeCheckoutSessionId: stripeSess,
                    currency,
                    status,
                    sessionsLeft: Number(sessionsLeft)
                })
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || 'Failed to save');
            }

            onSaveSuccess();
            onClose();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async () => {
        setIsDeleting(true);
        setError('');
        try {
            const res = await fetch(`/api/host/subscription-plan?hostId=${hostId}`, {
                method: 'DELETE'
            });
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || 'Failed to delete');
            }
            onSaveSuccess();
            onClose();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsDeleting(false);
            setShowDeleteConfirm(false);
        }
    };

    return (
        <BaseModal
            isOpen={isOpen}
            onClose={onClose}
            maxWidth="max-w-lg"
            preventClickOutside={isSaving}
        >
            <BaseModalHeader title={t('title')} subtitle={hostName} />
            <BaseModalBody>
                {error && (
                    <div className="mb-6 bg-red-50 dark:bg-red-900/20 text-red-500 p-4 rounded-xl flex items-center gap-3 text-sm font-bold border border-red-100 dark:border-red-900/50">
                        <AlertCircle size={16} />
                        {error}
                    </div>
                )}

                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-12 gap-4">
                        <Loader2 size={32} className="animate-spin text-custom-purple" />
                        <p className="text-xs font-bold uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{t('loading')}</p>
                    </div>
                ) : (
                    <div className="space-y-6 max-h-[60vh] overflow-y-auto px-2 custom-scrollbar">
                        {/* Group 1: Plan Details */}
                        <div className="p-4 bg-custom-dark/5 dark:bg-custom-cream/5 rounded-2xl space-y-4">
                            <h3 className="text-[10px] font-black uppercase tracking-wider text-custom-dark/40 dark:text-custom-cream/40">{t('subscriptionTier') || 'Plan Details'}</h3>

                            <div className="space-y-2">
                                <select
                                    value={subId}
                                    onChange={e => {
                                        const selectedId = e.target.value;
                                        setSubId(selectedId);

                                        const selectedSub = subscriptions.find(s => s.id === selectedId);
                                        const isFree = selectedSub?.name.toLowerCase() === 'free';

                                        if (isFree) {
                                            setStartDate(new Date().toISOString().split('T')[0]);
                                            setDuration('1 month');
                                            setSessionsLeft(99);
                                            setPaidAmount(0);
                                            setStatus('ACTIVE');
                                            setCurrency('EUR');
                                        } else if (selectedId === '') {
                                            setStartDate('');
                                            setEndDate('');
                                            setDuration('');
                                            setSessionsLeft(0);
                                            setPaidAmount(0);
                                            setStatus('');
                                            setCurrency('');
                                        }
                                    }}
                                    className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-3 font-bold text-custom-dark dark:text-custom-cream outline-none focus:ring-2 focus:ring-custom-purple transition-all"
                                >
                                    <option value="">{t('selectPlan')}</option>
                                    {subscriptions.map(s => (
                                        <option key={s.id} value={s.id} className="dark:bg-custom-dark dark:text-white">
                                            {s.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">{t('startDate')}</label>
                                    <input
                                        type="date"
                                        value={startDate}
                                        onChange={e => setStartDate(e.target.value)}
                                        className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-3 font-bold text-custom-dark dark:text-custom-cream outline-none focus:ring-2 focus:ring-custom-purple transition-all text-sm"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">{t('endDate')}</label>
                                    <input
                                        type="date"
                                        value={endDate}
                                        onChange={e => setEndDate(e.target.value)}
                                        className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-3 font-bold text-custom-dark dark:text-custom-cream outline-none focus:ring-2 focus:ring-custom-purple transition-all text-sm"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">{t('duration')}</label>
                                    <select
                                        value={duration}
                                        onChange={e => setDuration(e.target.value)}
                                        className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-3 font-bold text-custom-dark dark:text-custom-cream outline-none focus:ring-2 focus:ring-custom-purple transition-all text-sm"
                                    >
                                        <option value="1 month" className="dark:bg-custom-dark dark:text-white">{t('duration1Month')}</option>
                                        <option value="6 months" className="dark:bg-custom-dark dark:text-white">{t('duration6Months')}</option>
                                        <option value="1 year" className="dark:bg-custom-dark dark:text-white">{t('duration1Year')}</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">{t('status')}</label>
                                    <select
                                        value={status}
                                        onChange={e => setStatus(e.target.value)}
                                        className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-3 font-bold text-custom-dark dark:text-custom-cream outline-none focus:ring-2 focus:ring-custom-purple transition-all text-sm"
                                    >
                                        <option value="ACTIVE" className="dark:bg-custom-dark dark:text-white">ACTIVE</option>
                                        <option value="CANCELLED" className="dark:bg-custom-dark dark:text-white">CANCELLED</option>
                                        <option value="EXPIRED" className="dark:bg-custom-dark dark:text-white">EXPIRED</option>
                                        <option value="PENDING" className="dark:bg-custom-dark dark:text-white">PENDING</option>
                                    </select>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">{t('sessionsLeft')}</label>
                                <input
                                    type="number"
                                    min="0"
                                    value={sessionsLeft}
                                    onChange={e => setSessionsLeft(Number(e.target.value))}
                                    className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-3 font-bold text-custom-dark dark:text-custom-cream outline-none focus:ring-2 focus:ring-custom-purple transition-all text-sm"
                                />
                            </div>
                        </div>

                        {/* Group 2: Payment & Limits */}
                        <div className="p-4 bg-custom-dark/5 dark:bg-custom-cream/5 rounded-2xl space-y-4">
                            <h3 className="text-[10px] font-black uppercase tracking-wider text-custom-dark/40 dark:text-custom-cream/40">{t('paidAmount') || 'Payment & Billing'}</h3>
                            <div className="grid grid-cols-1 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">{t('transactionId')}</label>
                                    <div className="relative group">
                                        <input
                                            type="text"
                                            value={activePlan?.id || 'NEW_PLAN'}
                                            readOnly
                                            className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-3 font-bold text-custom-dark/40 dark:text-custom-cream/40 outline-none transition-all text-sm cursor-not-allowed pr-10"
                                        />
                                        <CopyButton value={activePlan?.id || ''} />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">{t('paidAmount')}</label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={paidAmount}
                                        readOnly
                                        className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-3 font-bold text-custom-dark/40 dark:text-custom-cream/40 outline-none transition-all text-sm cursor-not-allowed"
                                    />
                                    {currency && currency.toUpperCase() !== 'USD' && paidAmount > 0 && (
                                        <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                                            ≈ {formatPrice(convertToUsd(paidAmount, currency), 'usd')}
                                        </p>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">{t('currency')}</label>
                                    <input
                                        type="text"
                                        value={currency}
                                        readOnly
                                        placeholder="EUR"
                                        className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-3 font-bold text-custom-dark/40 dark:text-custom-cream/40 outline-none transition-all text-sm cursor-not-allowed"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4">

                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">{t('discountCode')}</label>
                                    <input
                                        type="text"
                                        value={discountCode}
                                        readOnly
                                        className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-3 font-bold text-custom-dark/40 dark:text-custom-cream/40 outline-none transition-all text-sm cursor-not-allowed"
                                    />
                                </div>
                            </div>

                            <div className="pt-2">
                                <div className="flex items-center gap-3 bg-white dark:bg-custom-dark p-3 rounded-xl border border-custom-dark/10 dark:border-custom-cream/10">
                                    <input
                                        type="checkbox"
                                        id="invoiceSent"
                                        checked={invoiceSent}
                                        onChange={e => setInvoiceSent(e.target.checked)}
                                        className="w-5 h-5 rounded-lg border-custom-dark/5 dark:border-custom-cream/5 text-custom-purple focus:ring-custom-purple"
                                    />
                                    <label htmlFor="invoiceSent" className="text-sm font-bold text-custom-dark dark:text-custom-cream cursor-pointer select-none">{t('invoiceSent')}</label>
                                </div>
                            </div>
                        </div>

                        {/* Group 3: Stripe Info */}
                        <div className="p-4 bg-custom-dark/5 dark:bg-custom-cream/5 rounded-2xl space-y-4">
                            <h3 className="text-[10px] font-black uppercase tracking-wider text-custom-dark/40 dark:text-custom-cream/40">{t('stripeInfo')}</h3>

                            <div className="space-y-2">
                                <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">{t('stripeSubId')}</label>
                                <div className="relative group">
                                    <input
                                        type="text"
                                        value={stripeSubId}
                                        readOnly
                                        className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-3 text-sm font-bold text-custom-dark/40 dark:text-custom-cream/40 outline-none transition-all pr-10 cursor-not-allowed"
                                    />
                                    <CopyButton value={stripeSubId} />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">{t('stripeCustomerId')}</label>
                                    <div className="relative group">
                                        <input
                                            type="text"
                                            value={stripeCust}
                                            readOnly
                                            className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-3 text-sm font-bold text-custom-dark/40 dark:text-custom-cream/40 outline-none transition-all pr-10 cursor-not-allowed"
                                        />
                                        <CopyButton value={stripeCust} />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">{t('stripeSessionId')}</label>
                                    <div className="relative group">
                                        <input
                                            type="text"
                                            value={stripeSess}
                                            readOnly
                                            className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-3 text-sm font-bold text-custom-dark/40 dark:text-custom-cream/40 outline-none transition-all pr-10 cursor-not-allowed"
                                        />
                                        <CopyButton value={stripeSess} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <div className="mt-8 flex gap-3">
                    {activePlan && (
                        <Button
                            type="button"
                            onClick={() => setShowDeleteConfirm(true)}
                            variant="danger"
                            size="md"
                            icon={<Trash2 size={16} />}
                        >
                            {t('delete') || 'Delete'}
                        </Button>
                    )}

                    <Button
                        onClick={handleSave}
                        disabled={isSaving || isDeleting || !subId}
                        variant="primary"
                        size="md"
                        icon={<Save size={16} />}
                    >
                        {t('saveChanges')}
                    </Button>
                </div>

                {showDeleteConfirm && (
                    <ConfirmationModal
                        isOpen={showDeleteConfirm}
                        onClose={() => setShowDeleteConfirm(false)}
                        onConfirm={handleDelete}
                        title={t('confirmDeleteTitle') || 'Delete Subscription Plan'}
                        message={t('confirmDeleteMessage') || 'Are you sure you want to delete this active plan? If linked to Stripe, the subscription will be cancelled immediately.'}
                        isLoading={isDeleting}
                    />
                )}
            </BaseModalBody>
        </BaseModal>
    );
}
