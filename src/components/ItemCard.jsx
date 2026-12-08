import { Link } from 'react-router-dom';
import { Calendar, MapPin, Tag, ArrowUpRight, Flag } from 'lucide-react';
import { createItemModel } from '../models/CampusItem.js';

export default function ItemCard({ item, showStatus = false }) {
  const model = createItemModel(item);
  if (!model) return null;

  const statusBadge = model.getStatusBadge();
  const isLost = model.itemType === 'lost';

  return (
    <Link
      to={`/items/${model.id}`}
      className="card-surface group flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-campus-200 hover:shadow-card-hover"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {model.imageUrl ? (
          <img
            src={model.imageUrl}
            alt={model.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-campus-50 text-slate-400">
            <Tag className="mb-1.5 h-8 w-8 text-campus-300" />
            <span className="text-xs font-medium text-slate-400">No photo uploaded</span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ${
              isLost
                ? 'bg-rose-600 text-white'
                : 'bg-emerald-600 text-white'
            }`}
          >
            {model.getTypeLabel()}
          </span>
          {(showStatus || model.status === 'recovered') && (
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow-sm ${statusBadge.classes}`}
            >
              {statusBadge.label}
            </span>
          )}
        </div>

        {model.isFlagged && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-xs font-semibold text-white shadow-sm">
            <Flag className="h-3 w-3" /> Flagged
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-campus-50 px-2 py-0.5 text-xs font-medium text-campus-700">
            <Tag className="h-3 w-3" />
            {model.getCategoryName()}
          </span>
          <ArrowUpRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-campus-600" />
        </div>

        <h3 className="line-clamp-1 text-base font-semibold text-slate-900 group-hover:text-campus-700">
          {model.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 flex-1 text-sm text-slate-600">
          {model.description}
        </p>

        <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-campus-500" />
            <span className="truncate">{model.location}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>
              {model.getDateLabel()}: {model.eventDate}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
