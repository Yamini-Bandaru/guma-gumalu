import { ArrowDownRight, MessageCircle, Star, MapPin, Clock } from 'lucide-react';
import type { IstStatus, RestaurantSettings } from '../types/restaurant.ts';
import { format12Hour, normalizeWhatsappNumber } from '../lib/validation.ts';

interface HeroSectionProps {
  settings: RestaurantSettings;
  istStatus: IstStatus;
  onOrderWhatsApp: () => void;
}

export function HeroSection({ settings, istStatus, onOrderWhatsApp }: HeroSectionProps) {
  const waEnabled =
    settings.whatsappNotificationsEnabled &&
    normalizeWhatsappNumber(settings.whatsappNumber).length >= 10;
  return (
    <section
      id="home"
      className="relative bg-[#1E1612] text-[#FFF8ED] overflow-hidden border-b border-[#30251E]/20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Narrative Column */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            {/* Unboxed Clean Metadata Line (Zero-Pill Discipline) */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm text-[#FFC247] font-medium mb-5">
              <span className="inline-flex items-center gap-1">
                <Star className="w-4 h-4 fill-[#FFC247] text-[#FFC247]" />
                <span className="font-mono tabular-nums">{settings.googleRatingText}/5</span>
                <span>Google Rating</span>
              </span>
              <span aria-hidden="true" className="text-[#FFF8ED]/35">
                ·
              </span>
              <span className="inline-flex items-center gap-1 text-[#FFF8ED]/85">
                <MapPin className="w-3.5 h-3.5 text-[#F57C00]" />
                <span>Harinathpuram, Nellore</span>
              </span>
              <span aria-hidden="true" className="text-[#FFF8ED]/35">
                ·
              </span>
              <span
                className={`inline-flex items-center gap-1 ${
                  istStatus.isOpen ? 'text-[#86EFAC]' : 'text-[#FCA5A5]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{istStatus.statusLabel}</span>
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#FFF8ED] leading-[1.08] [text-wrap:balance]">
              {settings.restaurantName}
            </h1>

            <p className="mt-4 font-display text-xl sm:text-2xl text-[#FFC247] font-medium [text-wrap:balance]">
              {settings.tagline}
            </p>

            <p className="mt-4 text-base text-[#FFF8ED]/80 leading-relaxed max-w-xl">
              Celebrate Nellore’s finest Andhra spices, slow-simmered Ulavacharu &amp; Special
              Chicken Biryanis, coastal seafood, and homestyle family dining — prepared fresh every
              day near Narayana Engineering College.
            </p>

            {/* Primary Dual CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#menu"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#F57C00] hover:bg-[#D96500] text-white font-semibold text-base transition-colors shadow-lg whitespace-nowrap shrink-0"
              >
                <span>Explore Our Menu</span>
                <ArrowDownRight className="w-4 h-4" />
              </a>

              {waEnabled && (
                <button
                  type="button"
                  onClick={onOrderWhatsApp}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#FFF8ED] hover:bg-[#FFC247] text-[#30251E] font-semibold text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 text-[#25D366]" />
                  <span>Order on WhatsApp</span>
                </button>
              )}
            </div>

            {/* Quiet Hours & Cuisine Strip */}
            <div className="mt-8 pt-6 border-t border-[#FFF8ED]/12 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#FFF8ED]/70">
              <span>
                Hours:{' '}
                <strong className="text-[#FFF8ED] font-medium tabular-nums">
                  {format12Hour(settings.openTimeIst)} – {format12Hour(settings.closeTimeIst)}
                </strong>{' '}
                IST
              </span>
              <span aria-hidden="true" className="text-[#FFF8ED]/30">
                /
              </span>
              <span>Andhra · South Indian · Biryani · Seafood · Chinese · North Indian</span>
            </div>
          </div>

          {/* Right Signature Dish Showcase */}
          <div className="lg:col-span-6 flex">
            <div className="relative w-full rounded-2xl overflow-hidden border border-[#FFC247]/20 shadow-2xl min-h-[280px] lg:min-h-[440px]">
              <img
                src="/assets/food/biryani_nawabi.jpg"
                alt="Signature Gumagumalu Special Chicken Biryani served with whole spices"
                loading="eager"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1E1612]/90 via-[#1E1612]/20 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#FFC247]">Signature House Favourite</p>
                  <p className="font-display text-lg sm:text-xl font-semibold text-[#FFF8ED]">
                    Gumagumalu Special &amp; Ulavacharu Biryani
                  </p>
                </div>
                <span className="font-mono tabular-nums text-base sm:text-lg font-semibold text-[#FFC247] whitespace-nowrap">
                  ₹320 – ₹330
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
