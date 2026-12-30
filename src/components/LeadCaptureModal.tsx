import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Sparkles, X } from 'lucide-react';

const LEAD_STORAGE_KEY = 'gg_lead_captured_v1';

export function LeadCaptureModal() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(LEAD_STORAGE_KEY)) return;
    } catch {
      // Ignore storage access errors
    }

    let hasInteracted = false;
    let timerElapsed = false;

    const tryOpen = () => {
      if (hasInteracted && timerElapsed) {
        setOpen(true);
      }
    };

    const onScrollOrClick = () => {
      hasInteracted = true;
      tryOpen();
    };

    window.addEventListener('scroll', onScrollOrClick, { passive: true, once: true });

    const timer = window.setTimeout(() => {
      timerElapsed = true;
      tryOpen();
    }, 24_000);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScrollOrClick);
    };
  }, []);

  const handleClose = () => {
    setOpen(false);
    try {
      window.localStorage.setItem(LEAD_STORAGE_KEY, 'dismissed');
    } catch {
      // Ignore
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/customers/capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          phone,
          whatsappConsent: consent,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Unable to submit details.');
      } else {
        setSuccessMsg(
          data.message ?? 'Thank you! Your details have been saved for special offers.'
        );
        try {
          window.localStorage.setItem(LEAD_STORAGE_KEY, 'submitted');
        } catch {
          // Ignore
        }
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-modal-title"
    >
      <div className="bg-[#FFF8ED] rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-[#30251E]/15">
        <div className="bg-[#1E1612] text-[#FFF8ED] p-6 relative">
          <button
            type="button"
            aria-label="Close offers popup"
            onClick={handleClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFC247] mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Guma Gumalu Community</span>
          </div>
          <h3 id="lead-modal-title" className="font-display text-2xl font-bold [text-wrap:balance]">
            Get Special Offers &amp; Delicious Deals!
          </h3>
          <p className="mt-2 text-sm text-[#FFF8ED]/80 leading-relaxed">
            Join our food-loving community and receive restaurant updates, loyalty rewards and special menu alerts.
          </p>
        </div>

        <div className="p-6">
          {successMsg ? (
            <div className="text-center space-y-4 py-2">
              <CheckCircle2 className="w-11 h-11 text-[#2E7D32] mx-auto" />
              <p className="text-sm font-semibold text-[#30251E]">{successMsg}</p>
              <button
                type="button"
                onClick={handleClose}
                className="w-full py-2.5 rounded-xl bg-[#F57C00] text-white text-sm font-semibold cursor-pointer"
              >
                Continue Browsing
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-[#C62828]">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#30251E] mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#30251E]/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#30251E] mb-1">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit Indian mobile number"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#30251E]/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#30251E]/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 rounded border-[#30251E]/30 text-[#F57C00] focus:ring-[#F57C00]"
                />
                <span>
                  I explicitly consent to receive special menu updates and order notifications from Guma Gumalu Authentic Restaurant on WhatsApp.
                </span>
              </label>

              <p className="text-[11px] text-[#30251E]/60 leading-snug">
                Privacy notice: Your mobile number is never shared with third parties. We only send WhatsApp offers if you tick consent above, and you can opt out anytime.
              </p>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-xl bg-[#F57C00] hover:bg-[#D96500] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Claim Special Offers'}
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-3 rounded-xl border border-[#30251E]/15 text-xs font-semibold text-[#30251E]/75 hover:bg-[#F7EFE2] cursor-pointer"
                >
                  Maybe Later
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
