import { useMemo, useState, type FormEvent } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Minus, Plus, Search, ShoppingBag, X, ZoomIn } from 'lucide-react';
import type { CartItem, MenuCategory, MenuItem } from '../types/restaurant.ts';
import { FoodImage } from './FoodImage.tsx';

interface MenuSectionProps {
  categories: MenuCategory[];
  items: MenuItem[];
  cart: CartItem[];
  onAddToCart: (item: MenuItem) => void;
  onUpdateQty: (menuItemId: number, delta: number) => void;
}

const PRINTED_MENU_PAGES = [
  { title: 'Biryani (Veg & Non-Veg)', url: '/assets/aistudio/Screenshot_2026-12-17_125525_2186daef.png' },
  { title: 'Starters – Non-Veg', url: '/assets/aistudio/Screenshot_2026-12-17_125446_f39a9d1f.png' },
  { title: 'Indian Starters', url: '/assets/aistudio/Screenshot_2026-12-17_125551_ca40a2d9.png' },
  { title: 'Starters – Veg', url: '/assets/aistudio/Screenshot_2026-12-17_125544_fb87ca02.png' },
  { title: 'Gravies – Non-Veg', url: '/assets/aistudio/Screenshot_2026-12-17_125458_2824b234.png' },
  { title: 'Gravies – Veg', url: '/assets/aistudio/Screenshot_2026-12-17_125508_989adc49.png' },
  { title: 'Rice & Fried Rice', url: '/assets/aistudio/Screenshot_2026-12-17_125418_3384ea5a.png' },
  { title: 'Soups (Veg & Non-Veg)', url: '/assets/aistudio/Screenshot_2026-12-17_125517_e9c893d5.png' },
  { title: 'Spring Rolls & Momos', url: '/assets/aistudio/Screenshot_2026-12-17_125558_124ff175.png' },
  { title: 'Platters & Breads', url: '/assets/aistudio/Screenshot_2026-12-17_125613_b505e7cc.png' },
  { title: 'Noodles (Veg & Non-Veg)', url: '/assets/aistudio/Screenshot_2026-12-17_125620_d6a89d51.png' },
];

function normalizeSearchText(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

function getSearchRank(
  item: MenuItem,
  catName: string,
  normalizedQuery: string,
  queryTokens: string[]
): number | null {
  const normName = normalizeSearchText(item.name);
  const normCat = normalizeSearchText(catName);
  const normDesc = normalizeSearchText(item.description);

  if (normName === normalizedQuery) return 0;
  if (normName.startsWith(normalizedQuery)) return 1;
  if (normName.includes(normalizedQuery)) return 2;
  if (queryTokens.length > 1 && queryTokens.every((t) => normName.includes(t))) return 3;
  if (normCat.includes(normalizedQuery) || queryTokens.every((t) => normCat.includes(t))) return 4;
  const combined = `${normName} ${normCat} ${normDesc}`;
  if (normDesc.includes(normalizedQuery) || queryTokens.every((t) => combined.includes(t))) return 5;
  return null;
}

export function MenuSection({
  categories,
  items,
  cart,
  onAddToCart,
  onUpdateQty,
}: MenuSectionProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | 'all'>('all');
  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'nonveg'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showPrintedMenu, setShowPrintedMenu] = useState(false);
  const [zoomPageIdx, setZoomPageIdx] = useState<number | null>(null);

  const cartQtyMap = useMemo(() => {
    const map: Record<number, number> = {};
    for (const c of cart) {
      map[c.menuItem.id] = c.quantity;
    }
    return map;
  }, [cart]);

  const categoryNameMap = useMemo(() => {
    const map: Record<number, string> = {};
    for (const cat of categories) {
      map[cat.id] = cat.name;
    }
    return map;
  }, [categories]);

  const handleSearchSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = searchQuery.replace(/\s+/g, ' ').trim();
    setSearchQuery(cleaned);
    if (!cleaned) return;

    const q = cleaned.toLowerCase();
    const tokens = q.split(' ').filter(Boolean);

    // Search across all categories when user explicitly presses Enter or clicks search icon
    setSelectedCategoryId('all');

    // If the active Veg/Non-Veg filter hides every matching dish, relax it so valid dishes still appear
    if (dietFilter !== 'all') {
      const hasMatchInDiet = items.some((item) => {
        if (dietFilter === 'veg' && !item.isVeg) return false;
        if (dietFilter === 'nonveg' && item.isVeg) return false;
        return getSearchRank(item, categoryNameMap[item.categoryId] ?? '', q, tokens) !== null;
      });
      if (!hasMatchInDiet) {
        const hasMatchAny = items.some(
          (item) => getSearchRank(item, categoryNameMap[item.categoryId] ?? '', q, tokens) !== null
        );
        if (hasMatchAny) {
          setDietFilter('all');
        }
      }
    }
  };

  const filteredItems = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    const tokens = q ? q.split(' ').filter(Boolean) : [];

    const matching = items.filter((item) => {
      if (selectedCategoryId !== 'all' && item.categoryId !== selectedCategoryId) return false;
      if (dietFilter === 'veg' && !item.isVeg) return false;
      if (dietFilter === 'nonveg' && item.isVeg) return false;
      return true;
    });

    if (!q) return matching;

    return matching
      .map((item, idx) => ({
        item,
        idx,
        rank: getSearchRank(item, categoryNameMap[item.categoryId] ?? '', q, tokens),
      }))
      .filter((entry): entry is { item: MenuItem; idx: number; rank: number } => entry.rank !== null)
      .sort((a, b) => a.rank - b.rank || a.idx - b.idx)
      .map((entry) => entry.item);
  }, [items, selectedCategoryId, dietFilter, searchQuery, categoryNameMap]);

  return (
    <section id="menu" className="py-16 sm:py-24 bg-[#FFF8ED]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#D96500] mb-2">
              Digital Menu
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#30251E] [text-wrap:balance]">
              Crafted from Traditional Andhra &amp; House Recipes
            </h2>
            <p className="mt-2 text-base text-[#30251E]/75">
              All prices listed in Indian Rupees (₹). Filter by category, Veg/Non-Veg preference, or search for your favourite dish.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowPrintedMenu(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#30251E]/15 bg-white hover:bg-[#F7EFE2] text-sm font-semibold text-[#30251E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#F57C00]" />
            <span>View Original Menu Book</span>
          </button>
        </div>

        {/* Search & Dietary Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6">
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            className="relative flex-1 max-w-md"
          >
            <button
              type="submit"
              aria-label="Search dishes"
              className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#30251E]/45 hover:text-[#F57C00] focus:outline-none focus:ring-2 focus:ring-[#F57C00] transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
            <input
              type="text"
              enterKeyHint="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search biryani, Apollo fish, paneer, starters..."
              aria-label="Search menu dishes"
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white border border-[#30251E]/15 text-sm text-[#30251E] placeholder:text-[#30251E]/45 focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#30251E]/45 hover:text-[#30251E] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </form>

          {/* Segmented Diet Filter */}
          <div className="inline-flex items-center gap-1 p-1 bg-[#F7EFE2] rounded-xl border border-[#30251E]/10 self-start sm:self-auto">
            {(
              [
                { id: 'all', label: 'All Dishes' },
                { id: 'veg', label: 'Pure Veg' },
                { id: 'nonveg', label: 'Non-Veg' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDietFilter(opt.id)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  dietFilter === opt.id
                    ? 'bg-[#30251E] text-[#FFF8ED] shadow-sm'
                    : 'text-[#30251E]/75 hover:text-[#30251E]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8 border-b border-[#30251E]/10">
          <button
            type="button"
            onClick={() => setSelectedCategoryId('all')}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategoryId === 'all'
                ? 'bg-[#F57C00] text-white'
                : 'bg-white border border-[#30251E]/12 text-[#30251E]/80 hover:border-[#F57C00]'
            }`}
          >
            All Categories ({items.length})
          </button>

          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategoryId(cat.id)}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategoryId === cat.id
                  ? 'bg-[#F57C00] text-white'
                  : 'bg-white border border-[#30251E]/12 text-[#30251E]/80 hover:border-[#F57C00]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Menu Grid */}
        {filteredItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#30251E]/10 p-10 text-center">
            <p className="font-display text-xl font-semibold text-[#30251E]">
              No dishes found.
            </p>
            <p className="mt-1 text-sm text-[#30251E]/70">
              Try clearing your search or selecting another category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategoryId('all');
                setDietFilter('all');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-[#F57C00] text-white text-sm font-semibold hover:bg-[#D96500] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => {
              const qty = cartQtyMap[item.id] ?? 0;
              const catLabel = categoryNameMap[item.categoryId] ?? '';
              const canOrder = item.isAvailable && !item.isPricePending && item.priceInr > 0;

              return (
                <article
                  key={item.id}
                  className="bg-white rounded-2xl border border-[#30251E]/10 overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  {/* Image Slot */}
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#F7EFE2]">
                    <FoodImage
                      src={item.imageUrl}
                      alt={item.name}
                      title={item.name}
                      isVeg={item.isVeg}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Body */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      {/* Clean Unboxed Metadata */}
                      <div className="flex items-center justify-between gap-2 text-xs text-[#30251E]/65 mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            aria-label={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                            className={`inline-flex items-center justify-center w-4 h-4 rounded-sm border shrink-0 ${
                              item.isVeg ? 'border-[#2E7D32]' : 'border-[#C62828]'
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                item.isVeg ? 'bg-[#2E7D32]' : 'bg-[#C62828]'
                              }`}
                            />
                          </span>
                          <span className="truncate">{catLabel}</span>
                          {item.isBestseller && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#D96500] font-semibold whitespace-nowrap">
                                Bestseller
                              </span>
                            </>
                          )}
                          {!item.isBestseller && item.isChefSpecial && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#D96500] font-semibold whitespace-nowrap">
                                Chef’s Special
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <h3 className="font-display text-lg font-bold text-[#30251E] leading-snug">
                        {item.name}
                      </h3>

                      {item.description && (
                        <p className="mt-1.5 text-sm text-[#30251E]/75 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      )}
                    </div>

                    {/* Footer Price & Add Button */}
                    <div className="pt-3 border-t border-[#30251E]/10 flex items-center justify-between gap-3">
                      {item.isPricePending || item.priceInr <= 0 ? (
                        <span className="text-xs font-medium text-[#D96500]">
                          Pending Price Confirmation
                        </span>
                      ) : (
                        <span className="font-mono tabular-nums text-lg font-bold text-[#30251E]">
                          ₹{item.priceInr}
                        </span>
                      )}

                      {!canOrder ? (
                        <span className="text-xs font-medium text-[#30251E]/55">
                          {item.isPricePending ? 'Ask Staff' : 'Unavailable'}
                        </span>
                      ) : qty > 0 ? (
                        <div className="inline-flex items-center gap-2 bg-[#FFF8ED] border border-[#F57C00]/40 rounded-xl p-1">
                          <button
                            type="button"
                            aria-label={`Decrease quantity of ${item.name}`}
                            onClick={() => onUpdateQty(item.id, -1)}
                            className="w-8 h-8 rounded-lg bg-white hover:bg-[#F7EFE2] flex items-center justify-center text-[#30251E] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono tabular-nums text-sm font-bold text-[#30251E] min-w-[20px] text-center">
                            {qty}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase quantity of ${item.name}`}
                            onClick={() => onUpdateQty(item.id, 1)}
                            className="w-8 h-8 rounded-lg bg-[#F57C00] hover:bg-[#D96500] flex items-center justify-center text-white cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onAddToCart(item)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F57C00] hover:bg-[#D96500] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Add to Cart</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Original Menu Book Modal */}
      {showPrintedMenu && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={() => {
            setZoomPageIdx(null);
            setShowPrintedMenu(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-[#FFF8ED] rounded-2xl max-w-5xl w-full h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-[#30251E]/15"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-white border-b border-[#30251E]/10 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#30251E]">
                  {zoomPageIdx !== null
                    ? PRINTED_MENU_PAGES[zoomPageIdx].title
                    : 'Guma Gumalu Verified Printed Menu Pages'}
                </h3>
                <p className="text-xs text-[#30251E]/65">
                  {zoomPageIdx !== null
                    ? `Page ${zoomPageIdx + 1} of ${PRINTED_MENU_PAGES.length} · Click Back to Grid to see all pages`
                    : 'Click any menu page below to zoom in and read prices clearly.'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {zoomPageIdx !== null && (
                  <button
                    type="button"
                    onClick={() => setZoomPageIdx(null)}
                    className="px-3 py-1.5 rounded-lg border border-[#30251E]/15 text-xs font-semibold text-[#30251E] hover:bg-[#F7EFE2] cursor-pointer"
                  >
                    Back to All Pages
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Close printed menu"
                  onClick={() => {
                    setZoomPageIdx(null);
                    setShowPrintedMenu(false);
                  }}
                  className="p-2 rounded-lg hover:bg-[#F7EFE2] text-[#30251E] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {zoomPageIdx !== null ? (
              <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 bg-[#1E1612] flex flex-col items-center justify-center relative">
                <img
                  src={PRINTED_MENU_PAGES[zoomPageIdx].url}
                  alt={PRINTED_MENU_PAGES[zoomPageIdx].title}
                  className="max-h-full max-w-full w-auto h-auto object-contain rounded-lg shadow-xl"
                />
                <div className="mt-4 flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      setZoomPageIdx(
                        (zoomPageIdx - 1 + PRINTED_MENU_PAGES.length) % PRINTED_MENU_PAGES.length
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous Page</span>
                  </button>
                  <span className="font-mono tabular-nums text-xs text-[#FFC247]">
                    {zoomPageIdx + 1} / {PRINTED_MENU_PAGES.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setZoomPageIdx((zoomPageIdx + 1) % PRINTED_MENU_PAGES.length)
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer"
                  >
                    <span>Next Page</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  {PRINTED_MENU_PAGES.map((page, idx) => (
                    <button
                      key={page.url}
                      type="button"
                      onClick={() => setZoomPageIdx(idx)}
                      className="group w-full text-left bg-white rounded-xl border border-[#30251E]/15 overflow-hidden shadow-sm hover:border-[#F57C00] transition-colors cursor-pointer"
                    >
                      <div className="w-full aspect-[3/4] bg-[#F7EFE2] flex items-center justify-center p-2">
                        <img
                          src={page.url}
                          alt={page.title}
                          loading="lazy"
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="px-4 py-3 text-sm font-semibold text-[#30251E] border-t border-[#30251E]/10 flex items-center justify-between gap-2">
                        <span>{page.title}</span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#D96500]">
                          <ZoomIn className="w-3.5 h-3.5" />
                          <span>Zoom</span>
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
