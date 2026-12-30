import { Flame, MessageCircle, ShoppingBag } from 'lucide-react';
import type { TodaysSpecial } from '../types/restaurant.ts';
import { FoodImage } from './FoodImage.tsx';
import { normalizeWhatsappNumber } from '../lib/validation.ts';

interface TodaysSpecialSectionProps {
  special: TodaysSpecial | null;
  whatsappNumber: string;
  whatsappEnabled: boolean;
  onQuickAddSpecial: (dishName: string, priceInr: number, imageUrl: string) => void;
}

export function TodaysSpecialSection({
  special,
  whatsappNumber,
  whatsappEnabled,
  onQuickAddSpecial,
}: TodaysSpecialSectionProps) {
  if (!special) return null;

  const waDigits = normalizeWhatsappNumber(whatsappNumber);
  const showWa = whatsappEnabled && waDigits.length >= 10;
  const waHref = showWa
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        `Hello Guma Gumalu Authentic Restaurant! I would like to enquire about Today's Special: ${special.dishName} (₹${special.specialPriceInr}).`
      )}`
    : '';

  return (
    <section id="special" className="py-16 sm:py-20 bg-[#F7EFE2] border-b border-[#30251E]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold tracking-wide text-[#D96500] mb-2">
            Kitchen Highlight
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#30251E] [text-wrap:balance]">
            Today’s Special – Freshly Prepared, Just for You!
          </h2>
        </div>

        <div className="bg-white rounded-2xl overflow-hidden border border-[#30251E]/10 shadow-sm grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[360px]">
            <FoodImage
              src={special.imageUrl}
              alt={special.dishName}
              title={special.dishName}
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
          </div>

          <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#30251E]/70 mb-3">
                <span className="inline-flex items-center gap-1 text-[#D96500] font-semibold">
                  <Flame className="w-3.5 h-3.5" />
                  {special.offerLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    special.isAvailable ? 'text-[#2E7D32] font-semibold' : 'text-[#C62828] font-semibold'
                  }
                >
                  {special.isAvailable ? 'Available Today' : 'Sold Out for Today'}
                </span>
              </div>

              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#30251E]">
                {special.dishName}
              </h3>

              <p className="mt-3 text-[#30251E]/80 text-base leading-relaxed">
                {special.description}
              </p>

              <div className="mt-6 flex items-baseline gap-3">
                <span className="font-mono tabular-nums text-3xl font-bold text-[#D96500]">
                  ₹{special.specialPriceInr}
                </span>
                {special.regularPriceInr > special.specialPriceInr && (
                  <span className="font-mono tabular-nums text-base text-[#30251E]/45 line-through">
                    ₹{special.regularPriceInr}
                  </span>
                )}
                {special.regularPriceInr > special.specialPriceInr && (
                  <span className="text-xs font-semibold text-[#2E7D32]">
                    Save ₹{special.regularPriceInr - special.specialPriceInr}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#30251E]/10">
              <button
                type="button"
                disabled={!special.isAvailable}
                onClick={() =>
                  onQuickAddSpecial(
                    special.dishName,
                    special.specialPriceInr,
                    special.imageUrl
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F57C00] hover:bg-[#D96500] disabled:bg-[#30251E]/20 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{special.isAvailable ? 'Add Special to Order' : 'Currently Unavailable'}</span>
              </button>

              {showWa && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#30251E]/20 hover:bg-[#FFF8ED] text-[#30251E] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-4 h-4 text-[#25D366]" />
                  <span>Ask on WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
