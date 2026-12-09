import { useState } from 'react';
import {
  Backpack,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  KeyRound,
  Laptop,
  MapPin,
  Package,
  Watch,
} from 'lucide-react';
import { ItemCategory, ItemReport } from '../types/foundly';

export function CategoryVisualIcon({ category, className = 'w-8 h-8' }: { category: ItemCategory; className?: string }) {
  switch (category) {
    case 'ID Card':
      return <CreditCard className={className} />;
    case 'Books':
      return <BookOpen className={className} />;
    case 'Electronics':
      return <Laptop className={className} />;
    case 'Accessories':
      return <Watch className={className} />;
    case 'Bags':
      return <Backpack className={className} />;
    case 'Keys':
      return <KeyRound className={className} />;
    default:
      return <Package className={className} />;
  }
}

interface ItemCardProps {
  item: ItemReport;
  onSelect: (item: ItemReport) => void;
}

export function ItemCard({ item, onSelect }: ItemCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(item.imageUrl) && !imgFailed;

  return (
    <article
      onClick={() => onSelect(item)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(item);
        }
      }}
      tabIndex={0}
      role="button"
      className="group bg-white border border-indigo-100 rounded-2xl overflow-hidden hover:border-indigo-300 hover:shadow-md transition-all duration-150 cursor-pointer flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
    >
      {/* Image / Category Visual Slot */}
      <div className="relative aspect-[4/3] bg-gradient-to-br from-[#f3f0ff] to-[#eef2ff] overflow-hidden border-b border-indigo-50">
        {showImage ? (
          <img
            src={item.imageUrl}
            alt={item.itemName}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-indigo-500/80 p-4">
            <div className="w-12 h-12 rounded-xl bg-white/90 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <CategoryVisualIcon category={item.category} className="w-6 h-6" />
            </div>
            <span className="text-xs font-medium text-indigo-900/60">{item.category}</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          {/* Unboxed inline metadata with typographic separators */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500 mb-2">
            <span className={item.reportType === 'lost' ? 'text-amber-700 font-semibold' : 'text-indigo-700 font-semibold'}>
              {item.reportType === 'lost' ? 'Lost Item' : 'Found Item'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{item.category}</span>
            <span aria-hidden="true">·</span>
            <span>{item.colour}</span>
          </div>

          <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-700 transition-colors line-clamp-1 mb-1.5">
            {item.itemName}
          </h3>

          <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
            {item.description}
          </p>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{item.location}</span>
            </span>
            <span className="inline-flex items-center gap-1 shrink-0 tabular-nums">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              {item.date}
            </span>
          </div>

          <span
            className={`inline-flex items-center gap-1 font-semibold shrink-0 ${
              item.status === 'recovered' ? 'text-emerald-700' : 'text-indigo-700'
            }`}
          >
            {item.status === 'recovered' ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                Recovered
              </>
            ) : (
              <>
                <Clock className="w-3.5 h-3.5" />
                Active
              </>
            )}
          </span>
        </div>
      </div>
    </article>
  );
}
