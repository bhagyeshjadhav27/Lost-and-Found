import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';
import { CampusItem } from '../types/portal';
import { ItemMedia } from './ItemMedia';
import { StatusIndicator, formatShortDate } from './StatusIndicator';

interface ItemCardProps {
  item: CampusItem;
}

export const ItemCard: React.FC<ItemCardProps> = ({ item }) => {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] transition-all duration-150 ease-out hover:-translate-y-0.5 hover:border-[#1960A3]/60 dark:hover:border-[#94ACDA]/60">
      <Link to={`/items/${item.id}`} className="block focus-visible:outline-none">
        <ItemMedia
          imageUrl={item.imageUrl || undefined}
          title={item.itemName}
          category={item.category}
          className="aspect-[4/3] w-full border-b border-[#C4C6CF]/50 dark:border-[#2C384F]"
        />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        {/* Clean unboxed metadata kicker with tabular monospace ID */}
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-mono font-medium tabular-nums text-[#44474E] dark:text-[#94ACDA]">
            {item.id}
          </span>
          <StatusIndicator status={item.status} type={item.type} />
        </div>

        <Link
          to={`/items/${item.id}`}
          className="mt-2.5 block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1960A3]"
        >
          <h3 className="font-display text-lg font-semibold leading-snug text-[#1B1B1E] dark:text-[#E3E2E6] group-hover:text-[#1960A3] dark:group-hover:text-[#B0C7F7] transition-colors line-clamp-2">
            {item.itemName}
          </h3>
        </Link>

        <p className="mt-2 text-sm leading-relaxed text-[#44474E] dark:text-[#C4C6CF] line-clamp-2">
          {item.description}
        </p>

        {/* Unboxed typographic separator metadata */}
        <div className="mt-4 pt-3.5 border-t border-[#C4C6CF]/40 dark:border-[#2C384F]/70 space-y-2 text-xs text-[#44474E] dark:text-[#C4C6CF]">
          <div className="flex items-center gap-1.5 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#1960A3] dark:text-[#A2C9FF]" aria-hidden="true" />
            <span className="truncate font-medium text-[#1B1B1E] dark:text-[#E3E2E6]">
              {item.location}
            </span>
            {item.locationDetail && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{item.locationDetail}</span>
              </>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 tabular-nums truncate">
              <span>{item.category}</span>
              <span aria-hidden="true">·</span>
              <span>{formatShortDate(item.date)}</span>
            </div>

            <Link
              to={`/items/${item.id}`}
              className="inline-flex items-center gap-1 font-semibold text-[#1960A3] dark:text-[#B0C7F7] hover:underline whitespace-nowrap shrink-0"
            >
              <span>View Details</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
};
