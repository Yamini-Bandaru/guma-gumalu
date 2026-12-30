import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';

interface NavbarProps {
  restaurantName: string;
  cartCount: number;
  onOpenCart: () => void;
  onOpenAdmin: () => void;
}

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Menu', href: '#menu' },
  { label: 'Gallery', href: '#gallery' },
  { label: "Today's Special", href: '#special' },
  { label: 'Loyalty Rewards', href: '#loyalty' },
  { label: 'Contact', href: '#contact' },
];

export function Navbar({ restaurantName, cartCount, onOpenCart, onOpenAdmin }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#FFF8ED]/95 backdrop-blur-md border-b border-[#30251E]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand wordmark (single text element) */}
        <a
          href="#home"
          className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#30251E] whitespace-nowrap shrink-0"
        >
          {restaurantName.replace(' Authentic Restaurant', '')}
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#30251E]/80">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="hover:text-[#F57C00] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#F57C00]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary Cart CTA (+ mobile menu trigger) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F57C00] hover:bg-[#D96500] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Cart</span>
            {cartCount > 0 && (
              <span className="font-mono tabular-nums bg-[#30251E] text-[#FFC247] text-xs px-1.5 py-0.5 rounded-md">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl border border-[#30251E]/15 text-[#30251E] hover:bg-[#F7EFE2] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#30251E]/10 bg-[#FFF8ED] px-4 py-4 space-y-1">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-base font-medium text-[#30251E] hover:bg-[#F7EFE2] hover:text-[#F57C00] transition-colors"
            >
              {link.label}
            </a>
          ))}
          <div className="pt-2 border-t border-[#30251E]/10">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAdmin();
              }}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#30251E]/75 hover:bg-[#F7EFE2] cursor-pointer"
            >
              Owner Admin Portal
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
