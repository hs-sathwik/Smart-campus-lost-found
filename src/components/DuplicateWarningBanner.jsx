import { Link } from 'react-router-dom';
import { AlertTriangle, ExternalLink } from 'lucide-react';

export default function DuplicateWarningBanner({ matches = [], onOverride }) {
  if (!matches.length) return null;

  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div className="flex-1">
          <h4 className="text-sm font-semibold text-amber-900">
            Potential Duplicate or Matching Reports Detected
          </h4>
          <p className="mt-1 text-xs text-amber-800">
            Our smart similarity detector found existing campus reports matching your item description, category, or location:
          </p>

          <ul className="mt-3 space-y-2">
            {matches.map((match) => (
              <li
                key={match.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-white px-3 py-2 text-xs"
              >
                <div>
                  <span className="mr-2 inline-block rounded bg-slate-100 px-1.5 py-0.5 font-semibold uppercase text-slate-700">
                    {match.item_type}
                  </span>
                  <span className="font-semibold text-slate-900">{match.title}</span>
                  <span className="ml-2 text-slate-500">({match.location})</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-amber-700">
                    {Math.round(match.similarity * 100)}% match
                  </span>
                  <Link
                    to={`/items/${match.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-campus-600 hover:underline"
                  >
                    Inspect <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>

          {onOverride && (
            <div className="mt-3 flex items-center justify-end">
              <button
                type="button"
                onClick={onOverride}
                className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-800"
              >
                Not a Duplicate — Submit Anyway
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
