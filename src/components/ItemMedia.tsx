import React, { useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Cpu,
  Droplets,
  Glasses,
  KeyRound,
} from 'lucide-react';
import { isSafeMediaUrl } from '../lib/sanitize';
import { ItemCategory } from '../types/portal';

interface ItemMediaProps {
  imageUrl?: string;
  title: string;
  category: ItemCategory;
  className?: string;
}

const CATEGORY_ICON_MAP: Record<ItemCategory, React.FC<{ className?: string }>> = {
  Electronics: Cpu,
  'Bags & Apparel': Briefcase,
  'Keys & IDs': KeyRound,
  'Bottles & Gear': Droplets,
  'Books & Notes': BookOpen,
  Accessories: Glasses,
};

export const ItemMedia: React.FC<ItemMediaProps> = ({
  imageUrl,
  title,
  category,
  className = '',
}) => {
  const [hasError, setHasError] = useState(false);
  const Icon = CATEGORY_ICON_MAP[category];
  const safeUrl = isSafeMediaUrl(imageUrl) ? imageUrl : null;

  if (safeUrl && !hasError) {
    return (
      <div
        className={`relative overflow-hidden bg-[#E8EEF7] dark:bg-[#1C2434] ${className}`}
      >
        <img
          src={safeUrl}
          alt={title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setHasError(true)}
          className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-[#E8EEF7] dark:bg-[#1C2434] text-[#44474E] dark:text-[#94ACDA] ${className}`}
      role="img"
      aria-label={`${category} illustration for ${title}`}
    >
      <div
        className="absolute inset-0 opacity-30 dark:opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
          backgroundSize: '20px 20px',
        }}
      />
      <div className="relative flex flex-col items-center gap-2 px-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A]">
          <Icon className="h-6 w-6 text-[#1960A3] dark:text-[#B0C7F7]" />
        </div>
        <span className="text-xs font-medium text-[#44474E] dark:text-[#C4C6CF]">
          {category}
        </span>
      </div>
    </div>
  );
};
