import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

interface FoodImageProps {
  src?: string;
  alt: string;
  title?: string;
  isVeg?: boolean;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function FoodImage({
  src,
  alt,
  title,
  isVeg,
  className = 'w-full h-full object-cover',
  loading = 'lazy',
}: FoodImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center text-center px-4 select-none ${
          isVeg === true
            ? 'bg-gradient-to-br from-[#F4EFE4] to-[#E8DEC8] text-[#30251E]'
            : isVeg === false
            ? 'bg-gradient-to-br from-[#30251E] to-[#1E1612] text-[#FFF8ED]'
            : 'bg-gradient-to-br from-[#F7EFE2] to-[#EADBC2] text-[#30251E]'
        } ${className}`}
      >
        <UtensilsCrossed className="w-6 h-6 opacity-60 mb-1.5 text-[#F57C00]" />
        <span className="font-display text-xs font-medium leading-snug line-clamp-2 opacity-85">
          {title || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
