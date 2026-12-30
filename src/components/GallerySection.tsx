import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import type { GalleryImage } from '../types/restaurant.ts';
import { FoodImage } from './FoodImage.tsx';

interface GallerySectionProps {
  images: GalleryImage[];
}

export function GallerySection({ images }: GallerySectionProps) {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const img of images) {
      if (img.category) set.add(img.category);
    }
    return Array.from(set);
  }, [images]);

  const filtered = useMemo(() => {
    if (activeCategory === 'All') return images;
    return images.filter((img) => img.category === activeCategory);
  }, [images, activeCategory]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') {
        setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % filtered.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev - 1 + filtered.length) % filtered.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIdx, filtered.length]);

  const activePhoto = lightboxIdx !== null ? filtered[lightboxIdx] : null;

  return (
    <section id="gallery" className="py-16 sm:py-24 bg-[#F7EFE2] border-y border-[#30251E]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#D96500] mb-2">
              Visual Showcase
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#30251E] [text-wrap:balance]">
              From Our Kitchen &amp; Dining Hall
            </h2>
            <p className="mt-2 text-base text-[#30251E]/75">
              Explore signature biryanis, coastal seafood, vegetarian platters, and our family dining atmosphere in Nellore.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setActiveCategory(cat);
                  setLightboxIdx(null);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-[#30251E] text-[#FFF8ED]'
                    : 'bg-white border border-[#30251E]/12 text-[#30251E]/75 hover:text-[#30251E]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setLightboxIdx(index)}
              className="group relative bg-white rounded-2xl overflow-hidden border border-[#30251E]/10 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F57C00]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#1E1612]">
                <FoodImage
                  src={photo.imageUrl}
                  alt={photo.title}
                  title={photo.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-4 flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#D96500]">{photo.category}</p>
                  <h3 className="font-display text-base font-bold text-[#30251E] mt-0.5">
                    {photo.title}
                  </h3>
                  {photo.caption && (
                    <p className="text-xs text-[#30251E]/70 mt-1 line-clamp-2">{photo.caption}</p>
                  )}
                </div>
                <Expand className="w-4 h-4 text-[#30251E]/45 group-hover:text-[#F57C00] shrink-0 mt-1 transition-colors" />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Lightbox Modal */}
      {activePhoto && lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative max-w-4xl w-full bg-[#1E1612] rounded-2xl overflow-hidden border border-[#FFF8ED]/15 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close photo preview"
              onClick={() => setLightboxIdx(null)}
              className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative aspect-[16/10] w-full bg-black flex items-center justify-center">
              <FoodImage
                src={activePhoto.imageUrl}
                alt={activePhoto.title}
                title={activePhoto.title}
                className="w-full h-full object-contain"
              />
              {filtered.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() =>
                      setLightboxIdx((lightboxIdx - 1 + filtered.length) % filtered.length)
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() => setLightboxIdx((lightboxIdx + 1) % filtered.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="p-5 sm:p-6 text-[#FFF8ED] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-[#FFC247]">{activePhoto.category}</p>
                <h3 className="font-display text-xl font-bold">{activePhoto.title}</h3>
                {activePhoto.caption && (
                  <p className="text-sm text-[#FFF8ED]/75 mt-1">{activePhoto.caption}</p>
                )}
              </div>
              <span className="font-mono tabular-nums text-xs text-[#FFF8ED]/60 shrink-0">
                {lightboxIdx + 1} / {filtered.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
