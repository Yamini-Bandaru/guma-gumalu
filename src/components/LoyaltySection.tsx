import { useState, type FormEvent } from 'react';
import { Award, CheckCircle2, Gift, Search, UserPlus } from 'lucide-react';
import type { LoyaltyStatusResponse, RestaurantSettings } from '../types/restaurant.ts';

interface LoyaltySectionProps {
  settings: RestaurantSettings;
}

export function LoyaltySection({ settings }: LoyaltySectionProps) {
  const [mode, setMode] = useState<'check' | 'register'>('check');
  const [phoneInput, setPhoneInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loyaltyData, setLoyaltyData] = useState<LoyaltyStatusResponse | null>(null);

  // Registration state
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regConsent, setRegConsent] = useState(false);
  const [regMessage, setRegMessage] = useState<string | null>(null);

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setRegMessage(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/loyalty/${encodeURIComponent(phoneInput.trim())}`);
      const data = (await res.json()) as LoyaltyStatusResponse & { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Could not check loyalty points.');
        setLoyaltyData(null);
      } else {
        setLoyaltyData(data);
      }
    } catch {
      setError('Network error while checking loyalty points.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setRegMessage(null);
    setLoading(true);
    try {
      const res = await fetch('/api/loyalty/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName,
          phone: regPhone,
          whatsappConsent: regConsent,
        }),
      });
      const data = (await res.json()) as { success?: boolean; phone?: string; message?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Registration failed.');
      } else {
        setRegMessage(data.message ?? 'Registered successfully!');
        setPhoneInput(data.phone ?? regPhone);
        setMode('check');
        // Immediately load the newly registered account
        const checkRes = await fetch(
          `/api/loyalty/${encodeURIComponent(data.phone ?? regPhone)}?name=${encodeURIComponent(regName.trim())}`
        );
        if (checkRes.ok) {
          setLoyaltyData((await checkRes.json()) as LoyaltyStatusResponse);
        }
      }
    } catch {
      setError('Network error during registration.');
    } finally {
      setLoading(false);
    }
  };

  const handleOptOut = async (phone: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/loyalty/opt-out', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      if (res.ok) {
        const refresh = await fetch(`/api/loyalty/${encodeURIComponent(phone)}`);
        if (refresh.ok) {
          setLoyaltyData((await refresh.json()) as LoyaltyStatusResponse);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const mealsRequired = loyaltyData?.rules?.mealsRequired ?? settings.loyaltyMealsRequired;
  const completedInCycle = loyaltyData?.rules?.mealsCompletedInCycle ?? 0;
  const mealsRemaining = loyaltyData?.rules?.mealsRemaining ?? mealsRequired;
  const freeMealsAvailable = loyaltyData?.rules?.freeMealsAvailable ?? 0;
  const progressPercent =
    freeMealsAvailable > 0
      ? 100
      : Math.min(100, Math.round((completedInCycle / Math.max(1, mealsRequired)) * 100));

  return (
    <section id="loyalty" className="py-16 sm:py-24 bg-[#1E1612] text-[#FFF8ED]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Program Overview */}
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold tracking-wide text-[#FFC247] mb-2">
              Customer Loyalty Program
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FFF8ED] [text-wrap:balance]">
              Guma Gumalu Foodie Rewards
            </h2>
            <p className="mt-4 text-base text-[#FFF8ED]/80 leading-relaxed">
              Earn <strong className="text-[#FFC247]">1 loyalty point</strong> for every verified
              completed meal or pickup order. Complete{' '}
              <strong className="text-[#FFC247] tabular-nums">{settings.loyaltyMealsRequired} meals</strong>{' '}
              and enjoy your <strong className="text-[#FFC247]">11th meal FREE</strong>!
            </p>

            <div className="mt-8 space-y-4">
              <div className="p-4 rounded-xl bg-[#30251E] border border-[#FFF8ED]/10 flex items-start gap-3.5">
                <Award className="w-5 h-5 text-[#F57C00] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-sm text-[#FFF8ED]">
                    10 Meals = 11th Meal Free
                  </h3>
                  <p className="text-xs text-[#FFF8ED]/70 mt-1">
                    Points are credited strictly on verified completed orders so your balance is always accurate.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Interactive Portal */}
          <div className="lg:col-span-7 bg-[#FFF8ED] text-[#30251E] rounded-2xl p-6 sm:p-8 shadow-xl">
            <div className="flex items-center gap-1 p-1 bg-[#F7EFE2] rounded-xl border border-[#30251E]/10 mb-6 w-fit">
              <button
                type="button"
                onClick={() => {
                  setMode('check');
                  setError(null);
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'check' ? 'bg-[#30251E] text-[#FFF8ED]' : 'text-[#30251E]/75'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                <span>Check My Points</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'register' ? 'bg-[#30251E] text-[#FFF8ED]' : 'text-[#30251E]/75'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Join Foodie Rewards</span>
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-[#C62828]">
                {error}
              </div>
            )}

            {regMessage && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-[#2E7D32] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{regMessage}</span>
              </div>
            )}

            {mode === 'check' ? (
              <div>
                <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="tel"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="Enter 10-digit mobile (e.g. 9876543210)"
                    className="flex-1 px-4 py-3 rounded-xl bg-white border border-[#30251E]/15 text-sm text-[#30251E] focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-3 rounded-xl bg-[#F57C00] hover:bg-[#D96500] disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {loading ? 'Checking...' : 'Check Rewards'}
                  </button>
                </form>

                {loyaltyData && !loyaltyData.found && (
                  <div className="mt-6 p-5 rounded-xl bg-[#F7EFE2] border border-[#30251E]/10">
                    <p className="font-semibold text-sm text-[#30251E]">
                      No Foodie Rewards account found for that number yet.
                    </p>
                    <p className="text-xs text-[#30251E]/75 mt-1">
                      Register in 15 seconds to start earning points toward your 11th free meal.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setRegPhone(phoneInput);
                        setMode('register');
                      }}
                      className="mt-3 px-4 py-2 rounded-lg bg-[#30251E] text-[#FFF8ED] text-xs font-semibold cursor-pointer"
                    >
                      Register This Number
                    </button>
                  </div>
                )}

                {loyaltyData?.found && loyaltyData.customer && loyaltyData.account && loyaltyData.rules && (
                  <div className="mt-6 space-y-5">
                    {loyaltyData.siblings && loyaltyData.siblings.length > 1 && (
                      <div className="p-3 rounded-xl bg-[#F7EFE2] border border-[#30251E]/10 flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-[#30251E]/75">
                          Profiles on this number:
                        </span>
                        {loyaltyData.siblings.map((sib) => (
                          <button
                            key={sib.id}
                            type="button"
                            onClick={async () => {
                              const r = await fetch(
                                `/api/loyalty/${encodeURIComponent(loyaltyData.customer!.phone)}?customerId=${sib.id}`
                              );
                              if (r.ok) {
                                setLoyaltyData((await r.json()) as LoyaltyStatusResponse);
                              }
                            }}
                            className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                              sib.id === loyaltyData.customer!.id
                                ? 'bg-[#30251E] text-[#FFF8ED]'
                                : 'bg-white text-[#30251E] border border-[#30251E]/15'
                            }`}
                          >
                            {sib.name}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="p-5 rounded-xl bg-white border border-[#30251E]/10">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-xs text-[#30251E]/65">Member</p>
                          <h3 className="font-display text-xl font-bold text-[#30251E]">
                            {loyaltyData.customer.name}
                          </h3>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-[#30251E]/65">Active Points</p>
                          <p className="font-mono tabular-nums text-2xl font-bold text-[#D96500]">
                            {loyaltyData.account.pointsBalance} pts
                          </p>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="mt-5">
                        <div className="flex items-center justify-between text-sm font-semibold mb-2">
                          <span className="font-mono tabular-nums text-[#30251E]">
                            {freeMealsAvailable > 0
                              ? `${mealsRequired} / ${mealsRequired} Meals Completed`
                              : `${completedInCycle} / ${mealsRequired} Meals Completed`}
                          </span>
                          <span className="text-xs text-[#D96500]">
                            {freeMealsAvailable > 0
                              ? `${freeMealsAvailable} FREE Meal Reward Available!`
                              : `Only ${mealsRemaining} more ${mealsRemaining === 1 ? 'meal' : 'meals'} until your FREE meal!`}
                          </span>
                        </div>
                        <div className="h-3 w-full rounded-full bg-[#F7EFE2] overflow-hidden border border-[#30251E]/10">
                          <div
                            className="h-full bg-[#F57C00] transition-all duration-300"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                      </div>

                      {/* Available Rewards */}
                      <div className="mt-5 pt-4 border-t border-[#30251E]/10">
                        <div className="p-3 rounded-xl bg-[#FFF8ED] border border-[#30251E]/10 flex items-center gap-3">
                          <Gift className="w-5 h-5 text-[#F57C00] shrink-0" />
                          <div>
                            <p className="text-xs font-semibold text-[#30251E]">
                              Free Meal Rewards
                            </p>
                            <p className="text-xs text-[#30251E]/75 tabular-nums">
                              {freeMealsAvailable > 0
                                ? `${freeMealsAvailable} ready to redeem at counter`
                                : `Redeemed: ${loyaltyData.account.freeMealsRedeemed}`}
                            </p>
                          </div>
                        </div>
                      </div>

                      {loyaltyData.customer.whatsappConsent && !loyaltyData.customer.optedOut && (
                        <div className="mt-4 flex items-center justify-between text-xs text-[#30251E]/65">
                          <span>Subscribed to WhatsApp updates.</span>
                          <button
                            type="button"
                            onClick={() => handleOptOut(loyaltyData.customer!.phone)}
                            className="underline hover:text-[#C62828] cursor-pointer"
                          >
                            Opt out of marketing
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Recent Loyalty Activity */}
                    {loyaltyData.transactions && loyaltyData.transactions.length > 0 && (
                      <div className="p-4 rounded-xl bg-white border border-[#30251E]/10">
                        <h4 className="text-xs font-semibold text-[#30251E]/70 mb-2">
                          Recent Points Activity
                        </h4>
                        <div className="divide-y divide-[#30251E]/10">
                          {loyaltyData.transactions.slice(0, 5).map((tx) => (
                            <div
                              key={tx.id}
                              className="py-2 flex items-center justify-between gap-3 text-xs"
                            >
                              <span className="text-[#30251E]">{tx.note}</span>
                              <span
                                className={`font-mono tabular-nums font-semibold ${
                                  tx.pointsDelta >= 0 ? 'text-[#2E7D32]' : 'text-[#D96500]'
                                }`}
                              >
                                {tx.pointsDelta > 0 ? `+${tx.pointsDelta}` : tx.pointsDelta} pts
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#30251E] mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Your name"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#30251E]/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#30251E] mb-1">
                      Indian Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#30251E]/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-xs text-[#30251E]/80 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={regConsent}
                    onChange={(e) => setRegConsent(e.target.checked)}
                    className="mt-0.5 rounded border-[#30251E]/30 text-[#F57C00] focus:ring-[#F57C00]"
                  />
                  <span>
                    Yes, send me restaurant updates and order notifications on WhatsApp (optional, opt-out anytime).
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-3 rounded-xl bg-[#F57C00] hover:bg-[#D96500] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {loading ? 'Registering...' : 'Join Foodie Rewards'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
