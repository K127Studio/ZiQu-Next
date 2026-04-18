'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { 
  Gift, 
  Lock, 
  Unlock, 
  ExternalLink, 
  Copy, 
  CheckCircle2, 
  Calendar,
  Zap,
  TrendingUp,
  Award
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/common/button';
import { Card, CardBody, CardFooter } from '@/components/common/card';

// Fallback type for IDE if @prisma/client export is not recognized
interface PartnerDiscount {
  id: string;
  title: string;
  description: string | null;
  discountCode: string | null;
  affiliateUrl: string;
  logo: any;
  requiredMonths: number;
  isActive: boolean;
  createdAt: any;
  updatedAt: any;
}

export default function PartnerDiscountsPage() {
  const t = useTranslations('Discounts');
  const tCommon = useTranslations('Common');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDiscounts() {
      try {
        const res = await fetch('/api/partner-discounts');
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (err) {
        console.error("Failed to fetch discounts", err);
      } finally {
        setLoading(false);
      }
    }
    fetchDiscounts();
  }, []);

  const handleCopy = (id: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[600px] gap-4">
        <div className="w-12 h-12 border-4 border-custom-purple border-t-transparent rounded-full animate-spin" />
        <p className="text-custom-dark/40 dark:text-custom-cream/40 font-bold animate-pulse uppercase tracking-widest text-xs">
          {tCommon('loading')}
        </p>
      </div>
    );
  }

  const responseData = (data && !Array.isArray(data)) ? data : { seniorityMonths: 0, unlockedDiscounts: [], lockedDiscounts: [] };
  const seniorityMonths = responseData.seniorityMonths;
  const unlockedDiscounts: (PartnerDiscount & { logo?: string })[] = responseData.unlockedDiscounts;
  const lockedDiscounts: (PartnerDiscount & { logo?: string })[] = responseData.lockedDiscounts;

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-12 pb-24">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-[2.5rem] bg-linear-to-tr from-custom-purple via-custom-cyan/40 to-custom-cyan/60  dark:from-custom-cyan/60 dark:via-custom-cyan/40 dark:to-custom-pink/60 p-8 md:p-16 text-white shadow-2xl shadow-custom-purple/60 dark:shadow-custom-pink/60">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-custom-cyan/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="space-y-6 max-w-2xl text-center md:text-left">
            <h1 className="text-5xl md:text-7xl font-black uppercase tracking-tight leading-[0.9] italic text-white drop-shadow-2xl">
              {t('partnerDiscounts') }
            </h1>
            <p className="text-xl md:text-2xl font-medium text-white/80 max-w-xl leading-relaxed">
              {t('subtitle')}
            </p>
          </div>

          <div className="group relative">
            <div className="absolute inset-0 bg-custom-cyan/20 blur-2xl rounded-full scale-110 group-hover:scale-125 transition-transform duration-500" />
            <div className="relative bg-white/10 backdrop-blur-2xl border border-white/30 p-8 md:p-10 rounded-[3rem] flex flex-col items-center justify-center text-center shadow-[0_20px_50px_rgba(0,0,0,0.2)] min-w-[240px]">
              <span className="text-xs font-black uppercase tracking-[0.3em] text-white/50 mb-4">{t('seniority', { months: '' }).split(':')[0]}</span>
              <div className="text-7xl md:text-9xl font-black tracking-tighter text-white tabular-nums drop-shadow-lg leading-none">
                {seniorityMonths}
              </div>
              <span className="text-2xl font-black uppercase text-white mt-2 tracking-widest drop-shadow-[0_0_15px_rgba(34,211,238,0.5)]">
                {t('seniority', { months: '' }).split(':')[1]?.trim() || 'MONTHS'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Unlocked */}
      <section className="space-y-8">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center text-green-500 border border-green-500/20">
            <Unlock className="w-6 h-6" />
          </div>
          <h2 className="text-3xl font-black uppercase tracking-tight text-custom-dark dark:text-custom-cream">
            {t('unlocked')}
          </h2>
        </div>

        {unlockedDiscounts.length === 0 ? (
          <div className="bg-custom-dark/5 dark:bg-custom-cream/5 border border-dashed border-custom-dark/20 dark:border-custom-cream/20 rounded-4xl p-12 text-center">
            <Gift className="w-12 h-12 mx-auto text-custom-dark/20 dark:text-custom-cream/20 mb-4" />
            <p className="text-lg font-bold text-custom-dark/40 dark:text-custom-cream/40 italic">
               {t('noDiscounts')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {unlockedDiscounts.map((discount) => (
              <Card 
                key={discount.id}
                hoverable
                className="group border-0 shadow-lg hover:shadow-custom-purple/20 bg-linear-to-b from-custom-cream/40 to-custom-dark/60 dark:from-custom-dark/40 dark:to-custom-cream/60 rounded-4xl flex flex-col relative h-[500px]"
              >
                {/* Visual Header */}
                <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-10">
                  <div className="absolute inset-0 bg-custom-dark/10 group-hover:bg-transparent transition-colors duration-500 z-10" />
                  {discount.logo ? (
                    <img 
                      src={discount.logo} 
                      alt={discount.title} 
                      className="w-full h-full object-contain p-6 duration-700" 
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-linear-to-br from-custom-purple/20 to-custom-pink/20 text-custom-purple/30">
                      <Zap className="w-20 h-20" />
                    </div>
                  )}
                  
                  {/* Badge */}
                  <div className="absolute top-6 right-6 z-20 flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest shadow-xl shadow-emerald-500/30 opacity-100 group-hover:opacity-0 transition-opacity duration-500">
                    <TrendingUp className="w-3 h-3" />
                    <span>{t('unloakedBadge') || 'ACTIVE'}</span>
                  </div>
                </div>

<div className="absolute inset-0 z-20 opacity-0 group-hover:opacity-100 backdrop-blur-md transition-opacity duration-500 pointer-events-none" />
                <CardBody className="p-8 flex-1 space-y-2 absolute top-0 left-0 w-full h-full z-20 opacity-0 group-hover:opacity-100 max-h-0 group-hover:max-h-full transition-all duration-500 group-hover:flex flex-col">
                  <div className="space-y-2">
                    <h3 className="text-2xl font-black uppercase tracking-tight text-custom-dark dark:text-custom-cream leading-none group-hover:text-custom-purple dark:group-hover:text-custom-cyan transition-colors">
                      {discount.title}
                    </h3>
                    <div className="h-1 w-12 bg-custom-purple dark:bg-custom-cyan rounded-full" />
                  </div>
                  
                  <p className="text-custom-dark/80 dark:text-custom-cream/80 text-sm font-medium leading-relaxed">
                    {discount.description}
                  </p>
                </CardBody>

                <CardFooter className="p-8 pt-0 border-t-0 space-y-4 absolute bottom-0 left-0 w-full h-full z-20 flex flex-col justify-end transition-all duration-500">
                  {discount.discountCode && (
                    <div className="group/code flex items-center gap-2 w-full p-2 pl-5 rounded-3xl bg-custom-dark/5 dark:bg-white/5 border border-custom-dark/10 dark:border-white/10 hover:border-custom-purple/30 transition-all">
                      <span className="font-mono font-black text-custom-purple dark:text-custom-cyan flex-1 truncate text-lg tracking-tighter">
                        {discount.discountCode}
                      </span>
                      <button 
                        onClick={() => handleCopy(discount.id, discount.discountCode || '')}
                        className={cn(
                          "p-4 rounded-2xl transition-all shadow-sm cursor-pointer",
                          copiedId === discount.id 
                            ? "bg-emerald-500 text-white" 
                            : "bg-white dark:bg-custom-dark text-custom-dark dark:text-custom-cream hover:bg-custom-purple hover:text-white dark:hover:bg-custom-cyan dark:hover:text-custom-dark"
                        )}
                      >
                        {copiedId === discount.id ? <CheckCircle2 className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                      </button>
                    </div>
                  )}

                  <Button
                    fullWidth
                    variant="primary"
                    size="lg"
                    className="cursor-pointer"
                    onClick={() => window.open(`/api/go/${discount.id}`, '_blank')}
                    icon={<ExternalLink />}
                  >
                    {t('getOffer')}
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Locked Section */}
      <section className="space-y-8 opacity-80">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-custom-dark/10 dark:bg-custom-cream/10 flex items-center justify-center text-custom-dark dark:text-custom-cream border border-custom-dark/20 dark:border-custom-cream/20">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-3xl font-black uppercase tracking-tight text-custom-dark dark:text-custom-cream">
            {t('locked')}
          </h2>
        </div>

        {lockedDiscounts.length === 0 ? (
          <div className="bg-custom-dark/5 dark:bg-custom-cream/5 border border-dashed border-custom-dark/20 dark:border-custom-cream/20 rounded-4xl p-12 text-center">
            <Gift className="w-12 h-12 mx-auto text-custom-dark/20 dark:text-custom-cream/20 mb-4" />
            <p className="text-lg font-bold text-custom-dark/40 dark:text-custom-cream/40 italic">
               {t('noDiscounts')}
            </p>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {lockedDiscounts.map((discount) => {
            const monthsLeft = discount.requiredMonths - seniorityMonths;
            return (
              <Card 
                key={discount.id}
                className="group relative border-0 bg-slate-100 dark:bg-custom-dark/40 rounded-[3rem] overflow-hidden opacity-90 transition-all duration-500"
              >
                {/* Overlay Lock Info */}
                <div className="absolute inset-0 z-30 bg-custom-dark/60 backdrop-blur-xxs flex flex-col items-center justify-center p-8 text-center transition-opacity duration-500 group-hover:bg-custom-dark/50">
                  <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-xl flex items-center justify-center text-white border border-white/30 shadow-[0_0_30px_rgba(0,0,0,0.3)] mb-6 transition-transform group-hover:scale-110">
                    <Lock className="w-10 h-10" />
                  </div>
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <p className="text-white font-black uppercase tracking-[0.2em] text-lg leading-tight">
                        {t('unlockIn', { months: monthsLeft })}
                      </p>
                      <div className="inline-flex items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-custom-cyan/20 border border-custom-cyan/30 text-custom-cyan font-black text-[10px] uppercase tracking-widest">
                        <Calendar className="w-3 h-3" />
                        <span>{discount.requiredMonths} {t('seniority', { months: '' }).split(':')[1]?.trim() || 'MONTHS'} REQ.</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Content (Visible under overlay) */}
                <div className="h-56 relative overflow-hidden grayscale brightness-50 contrast-75 p-6 bg-white dark:bg-custom-dark/20">
                  {discount.logo ? (
                    <img 
                      src={discount.logo} 
                      alt={discount.title} 
                      className="w-full h-full object-contain opacity-30" 
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-200 dark:bg-slate-800 text-slate-400">
                      <Zap className="w-20 h-20" />
                    </div>
                  )}
                </div>
                
                <CardBody className="p-8 space-y-4 opacity-30 grayscale blur-[1px]">
                  <div className="space-y-2">
                    <h3 className="text-2xl font-black uppercase tracking-tight text-custom-dark dark:text-custom-cream leading-none">
                      {discount.title}
                    </h3>
                  </div>
                  <p className="text-xs font-bold uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                    {discount.description && discount.description.length > 50 ? discount.description.substring(0, 50) + '...' : discount.description}
                  </p>
                </CardBody>
              </Card>
            );
          })}
        </div>
        )}
      </section>

  
    </div>
  );
}
