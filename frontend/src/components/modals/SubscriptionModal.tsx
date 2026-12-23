import { useState } from 'react';
import { Check, CreditCard, ShieldCheck, X } from 'lucide-react';
import type { PlanTier, SubscriptionRecord } from '@/types';
import { SUBSCRIPTION_PLANS } from '@/utils/platformPhase6';
import { useModalA11y } from '@/hooks/useModalA11y';

interface Props {
  isOpen: boolean;
  isDemo: boolean;
  subscription: SubscriptionRecord;
  onClose: () => void;
  onUpdateSubscription: (next: SubscriptionRecord) => void;
}

export function SubscriptionModal({
  isOpen,
  isDemo,
  subscription,
  onClose,
  onUpdateSubscription,
}: Props) {
  const [cycle, setCycle] = useState<'monthly' | 'annual'>(subscription.billingCycle);
  const [statusNote, setStatusNote] = useState('');

  useModalA11y(isOpen, onClose);
  if (!isOpen) return null;

  const handleSelectPlan = (planId: PlanTier) => {
    const nextRenew = new Date();
    nextRenew.setMonth(nextRenew.getMonth() + (cycle === 'annual' ? 12 : 1));
    onUpdateSubscription({
      planId,
      status: 'active',
      billingCycle: cycle,
      provider: planId === 'free' ? 'none' : isDemo ? 'demo-sandbox' : 'stripe-pending',
      renewsAt: planId === 'free' ? undefined : nextRenew.toISOString(),
      cancelAtPeriodEnd: false,
    });
    setStatusNote(
      planId === 'free'
        ? 'Switched to Basic Free plan.'
        : isDemo
        ? `Preview entitlement activated for ${planId.replace('_', ' ')} (no real payment charged).`
        : 'Plan preference recorded. Connect Stripe/Razorpay webhook to complete paid billing activation.'
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[95] bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
    >
      <div className="w-full max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-blue-600" />
              <span>LivSync Plans &amp; Subscription</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              Current Plan:{' '}
              <strong className="uppercase">{subscription.planId.replace('_', ' ')}</strong> ({subscription.status})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="flex items-center justify-between gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-200/70">
            <span className="text-xs font-bold text-slate-700">Billing Cycle</span>
            <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 text-xs font-bold">
              {(['monthly', 'annual'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCycle(c)}
                  className={`px-3 py-1 rounded-lg capitalize ${
                    cycle === c ? 'bg-[#1D7AFC] text-white' : 'text-slate-600'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {statusNote && (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs font-medium text-blue-900">
              {statusNote}
            </div>
          )}

          {subscription.status === 'past_due' && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              Payment past due — paid entitlements are paused until renewal succeeds.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {SUBSCRIPTION_PLANS.map((plan) => {
              const price = cycle === 'annual' ? plan.annualPriceInr : plan.monthlyPriceInr;
              const isCurrent = subscription.planId === plan.id && subscription.status === 'active';
              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between space-y-3 ${
                    isCurrent
                      ? 'border-blue-500 bg-blue-50/40 shadow-sm'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="space-y-2">
                    <h4 className="text-sm font-extrabold text-slate-900">{plan.name}</h4>
                    <p className="text-lg font-black text-blue-600">
                      {price === 0 ? 'Free' : `₹${price.toLocaleString()}`}
                      {price > 0 && (
                        <span className="text-[11px] font-medium text-slate-500">
                          /{cycle === 'annual' ? 'year' : 'month'}
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500">{plan.tagline}</p>
                    <ul className="space-y-1.5 pt-1 text-[11px] text-slate-700">
                      {plan.benefits.map((b) => (
                        <li key={b} className="flex items-start gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={isCurrent}
                    onClick={() => handleSelectPlan(plan.id)}
                    className={`w-full py-2 rounded-xl text-xs font-bold transition ${
                      isCurrent
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#1D7AFC] hover:bg-blue-700 text-white'
                    }`}
                  >
                    {isCurrent ? 'Current Plan ✓' : plan.id === 'free' ? 'Downgrade' : 'Select Plan'}
                  </button>
                </div>
              );
            })}
          </div>

          {subscription.planId !== 'free' && subscription.status === 'active' && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  onUpdateSubscription({
                    ...subscription,
                    cancelAtPeriodEnd: true,
                    status: 'cancelled',
                  });
                  setStatusNote('Subscription marked cancelled.');
                }}
                className="text-xs font-bold text-rose-600 hover:underline"
              >
                Cancel Subscription
              </button>
            </div>
          )}

          <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Entitlement checks run against the <code>subscriptions</code> table; live card
              charges require server webhook verification before production billing.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
