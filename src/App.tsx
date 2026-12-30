import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageCircle, RefreshCw, ShieldCheck } from 'lucide-react';
import type {
  CartItem,
  CustomerReview,
  GalleryImage,
  IstStatus,
  MenuCategory,
  MenuItem,
  RestaurantSettings,
  TodaysSpecial,
} from './types/restaurant.ts';
import {
  format12Hour,
  formatWhatsappDisplay,
  normalizeWhatsappNumber,
} from './lib/validation.ts';
import { Navbar } from './components/Navbar.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { TodaysSpecialSection } from './components/TodaysSpecialSection.tsx';
import { MenuSection } from './components/MenuSection.tsx';
import { GallerySection } from './components/GallerySection.tsx';
import { LoyaltySection } from './components/LoyaltySection.tsx';
import { ReviewsAndAboutSection } from './components/ReviewsAndAboutSection.tsx';
import { LocationSection } from './components/LocationSection.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { LeadCaptureModal } from './components/LeadCaptureModal.tsx';
import { AdminDashboard } from './components/admin/AdminDashboard.tsx';

interface BootstrapData {
  settings: RestaurantSettings;
  istStatus: IstStatus;
  categories: MenuCategory[];
  items: MenuItem[];
  todaysSpecial: TodaysSpecial | null;
  gallery: GalleryImage[];
  reviews: CustomerReview[];
}

const CART_STORAGE_KEY = 'gg_cart_v1';

export default function App() {
  const [data, setData] = useState<BootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const [isAdminView, setIsAdminView] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.location.hash === '#admin';
    }
    return false;
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = window.localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });
  const [cartOpen, setCartOpen] = useState(false);

  const fetchBootstrap = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/bootstrap');
      if (!res.ok) {
        throw new Error('Failed to load restaurant menu');
      }
      const json = (await res.json()) as BootstrapData;
      setData(json);
    } catch {
      setLoadError('Unable to load the restaurant menu right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBootstrap();
  }, [fetchBootstrap]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setIsAdminView(window.location.hash === '#admin');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openAdmin = useCallback(() => {
    window.location.hash = 'admin';
    setIsAdminView(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const closeAdmin = useCallback(() => {
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setIsAdminView(false);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const handleAddToCart = useCallback((menuItem: MenuItem) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItem.id === menuItem.id);
      if (existing) {
        return prev.map((c) =>
          c.menuItem.id === menuItem.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { menuItem, quantity: 1 }];
    });
  }, []);

  const handleUpdateQty = useCallback((menuItemId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.menuItem.id === menuItemId ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((menuItemId: number) => {
    setCart((prev) => prev.filter((c) => c.menuItem.id !== menuItemId));
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  const handleQuickAddSpecial = useCallback(
    (dishName: string, priceInr: number, imageUrl: string) => {
      const normalizedTarget = dishName.toLowerCase().replace(/\s+/g, '');
      const matched = data?.items.find((item) => {
        const norm = item.name.toLowerCase().replace(/\s+/g, '');
        return (
          norm === normalizedTarget ||
          norm.includes(normalizedTarget) ||
          normalizedTarget.includes(norm) ||
          (normalizedTarget.includes('ulavacharu') && norm.includes('ulavacharu'))
        );
      });

      const specialItem: MenuItem = matched
        ? {
            ...matched,
            name: dishName,
            priceInr,
            imageUrl: imageUrl || matched.imageUrl,
          }
        : {
            id: -1,
            categoryId: 0,
            name: dishName,
            description: "Today's Special",
            priceInr,
            isVeg: false,
            isBestseller: true,
            isChefSpecial: true,
            isAvailable: true,
            isPricePending: false,
            imageUrl,
            sortOrder: 0,
          };

      handleAddToCart(specialItem);
      setCartOpen(true);
    },
    [data?.items, handleAddToCart]
  );

  const handleHeroWhatsApp = useCallback(() => {
    if (cart.length > 0) {
      setCartOpen(true);
      return;
    }
    const waDigits = normalizeWhatsappNumber(data?.settings.whatsappNumber ?? '');
    if (!data?.settings.whatsappNotificationsEnabled || waDigits.length < 10) {
      setCartOpen(true);
      return;
    }
    const msg = encodeURIComponent(
      `Hello ${data.settings.restaurantName}! I would like to place an order.`
    );
    window.open(`https://wa.me/${waDigits}?text=${msg}`, '_blank', 'noopener,noreferrer');
  }, [cart.length, data?.settings.restaurantName, data?.settings.whatsappNotificationsEnabled, data?.settings.whatsappNumber]);

  const quotaBanner = mapsQuotaExceeded ? (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold text-amber-950 hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  ) : null;

  if (isAdminView) {
    return (
      <>
        {quotaBanner}
        <AdminDashboard onBackToStore={closeAdmin} onDataUpdated={fetchBootstrap} />
      </>
    );
  }

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-[#FFF8ED] text-[#30251E] flex flex-col items-center justify-center p-6">
        {quotaBanner}
        <div className="max-w-sm w-full text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F57C00]/15 text-[#F57C00] flex items-center justify-center mx-auto animate-pulse">
            <span className="font-display text-2xl font-bold">G</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[#30251E]">
            Guma Gumalu Authentic Restaurant
          </h1>
          <p className="text-sm text-[#30251E]/70">Preparing our digital menu from the kitchen...</p>
        </div>
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="min-h-screen bg-[#FFF8ED] text-[#30251E] flex flex-col items-center justify-center p-6">
        {quotaBanner}
        <div className="bg-white rounded-2xl border border-[#30251E]/10 p-8 max-w-md w-full text-center space-y-4 shadow-sm">
          <h1 className="font-display text-2xl font-bold text-[#30251E]">
            Guma Gumalu Authentic Restaurant
          </h1>
          <p className="text-sm text-[#C62828]">{loadError ?? 'Unable to connect to server.'}</p>
          <button
            type="button"
            onClick={() => void fetchBootstrap()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F57C00] hover:bg-[#D96500] text-white text-sm font-semibold cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Try Again</span>
          </button>
        </div>
      </div>
    );
  }

  const { settings, istStatus, categories, items, todaysSpecial, gallery, reviews } = data;
  const waDigits = normalizeWhatsappNumber(settings.whatsappNumber);
  const waEnabled = settings.whatsappNotificationsEnabled && waDigits.length >= 10;
  const waHref = waEnabled
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        `Hello ${settings.restaurantName}! I have a question / would like to order.`
      )}`
    : '';

  return (
    <div className="min-h-screen bg-[#FFF8ED] text-[#30251E] flex flex-col">
      {quotaBanner}

      {settings.promotionalBanner && (
        <div className="bg-[#30251E] text-[#FFC247] px-4 py-2 text-center text-xs sm:text-sm font-medium">
          {settings.promotionalBanner}
        </div>
      )}

      <Navbar
        restaurantName={settings.restaurantName}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenAdmin={openAdmin}
      />

      <main className="flex-1">
        <HeroSection
          settings={settings}
          istStatus={istStatus}
          onOrderWhatsApp={handleHeroWhatsApp}
        />

        <TodaysSpecialSection
          special={todaysSpecial}
          whatsappNumber={settings.whatsappNumber}
          whatsappEnabled={waEnabled}
          onQuickAddSpecial={handleQuickAddSpecial}
        />

        <MenuSection
          categories={categories}
          items={items}
          cart={cart}
          onAddToCart={handleAddToCart}
          onUpdateQty={handleUpdateQty}
        />

        <GallerySection images={gallery} />

        <LoyaltySection settings={settings} />

        <ReviewsAndAboutSection settings={settings} reviews={reviews} />

        <LocationSection
          settings={settings}
          istStatus={istStatus}
          mapsQuotaExceeded={mapsQuotaExceeded}
        />
      </main>

      {/* Editorial Footer */}
      <footer className="bg-[#1E1612] text-[#FFF8ED] border-t border-[#FFF8ED]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-3">
            <h2 className="font-display text-2xl font-bold text-[#FFC247]">
              {settings.restaurantName}
            </h2>
            <p className="text-sm text-[#FFF8ED]/75 leading-relaxed max-w-md">
              {settings.tagline} Serving authentic Andhra biryanis, coastal seafood, South Indian,
              Chinese, and North Indian family dining in Nellore.
            </p>
            <p className="text-xs text-[#FFF8ED]/60 pt-1">{settings.address}</p>
          </div>

          <div className="md:col-span-3 space-y-2 text-sm">
            <p className="text-xs font-semibold tracking-wide text-[#FFC247] mb-3">Quick Links</p>
            <ul className="space-y-2 text-[#FFF8ED]/80">
              <li>
                <a href="#menu" className="hover:text-[#FFC247] transition-colors">
                  Digital Menu
                </a>
              </li>
              <li>
                <a href="#special" className="hover:text-[#FFC247] transition-colors">
                  Today’s Special
                </a>
              </li>
              <li>
                <a href="#gallery" className="hover:text-[#FFC247] transition-colors">
                  Photo Gallery
                </a>
              </li>
              <li>
                <a href="#loyalty" className="hover:text-[#FFC247] transition-colors">
                  Foodie Rewards
                </a>
              </li>
              <li>
                <a href="#contact" className="hover:text-[#FFC247] transition-colors">
                  Location &amp; Contact
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3 text-sm">
            <p className="text-xs font-semibold tracking-wide text-[#FFC247]">
              Hours &amp; Ordering
            </p>
            <p className="text-[#FFF8ED]/85 font-mono tabular-nums">
              {format12Hour(settings.openTimeIst)} – {format12Hour(settings.closeTimeIst)} IST (Daily)
            </p>
            <p className="text-[#FFF8ED]/85 font-mono tabular-nums">Phone: {settings.phone}</p>
            {waEnabled && (
              <p className="text-[#FFF8ED]/85 font-mono tabular-nums">
                WhatsApp: {formatWhatsappDisplay(settings.whatsappNumber)}
              </p>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={openAdmin}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#FFF8ED] transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-[#FFC247]" />
                <span>Owner Admin Portal</span>
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-[#FFF8ED]/10 py-5 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#FFF8ED]/55">
            <span>
              © {new Date().getFullYear()} {settings.restaurantName}. All rights reserved.
            </span>
            <span>
              Map powered by Google Maps Platform; subject to{' '}
              <a
                href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-[#FFF8ED]"
              >
                Google Maps End User Terms
              </a>
              .
            </span>
          </div>
        </div>
      </footer>

      {/* Compact Floating WhatsApp Order Button */}
      {waEnabled && (
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Order or chat on WhatsApp"
          className="fixed bottom-4 right-4 z-30 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-[#111B21] font-bold text-xs sm:text-sm shadow-xl transition-transform hover:scale-105"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="hidden sm:inline">Order on WhatsApp</span>
        </a>
      )}

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        settings={settings}
        istStatus={istStatus}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />

      <LeadCaptureModal />
    </div>
  );
}
