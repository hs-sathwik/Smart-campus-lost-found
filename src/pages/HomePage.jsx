import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Search,
  SearchX,
  ShieldCheck,
  Sparkles,
  PackageCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { fetchCampusStats, fetchPublicItems } from '../services/itemService.js';
import ItemCard from '../components/ItemCard.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function HomePage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [stats, setStats] = useState({
    total_lost: 0,
    total_found: 0,
    total_recovered: 0,
  });
  const [recentItems, setRecentItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchCampusStats(), fetchPublicItems({ includeRecovered: true })])
      .then(([statsData, itemsData]) => {
        if (statsData) setStats(statsData);
        setRecentItems((itemsData || []).slice(0, 6));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/browse?q=${encodeURIComponent(q)}` : '/browse');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-campus-50/90 via-white to-slate-50 py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-campus-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-campus-700 shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-campus-600" />
              <span>Official University Lost &amp; Found Recovery Network</span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Reuniting Campus Belongings with{' '}
              <span className="text-campus-600">Verified Speed</span>
            </h1>

            <p className="mt-4 text-base text-slate-600 sm:text-lg">
              Report misplaced items, register found belongings, run smart similarity checks, and verify ownership securely across every campus building.
            </p>

            {/* Hero Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="mx-auto mt-8 flex max-w-2xl flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-card sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by item name, category, or building (e.g. MacBook, Library)..."
                  className="w-full rounded-xl border-0 bg-transparent py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
                />
              </div>
              <button type="submit" className="btn-primary px-6 py-2.5">
                Search Campus
              </button>
            </form>

            {/* Primary CTA Buttons */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {isAuthenticated ? (
                <>
                  <Link to="/report-lost" className="btn-primary">
                    <SearchX className="h-4 w-4" /> Report Lost Item
                  </Link>
                  <Link to="/report-found" className="btn-secondary">
                    <PackageCheck className="h-4 w-4 text-emerald-600" /> Report Found Item
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/auth?mode=register" className="btn-primary">
                    Create Campus Account <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link to="/auth?mode=login" className="btn-secondary">
                    Sign In to Portal
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Live Statistics */}
          <div className="mx-auto mt-12 grid max-w-4xl gap-4 sm:grid-cols-3">
            <div className="card-surface p-6 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">
                Total Lost Reports
              </p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {stats.total_lost ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">Approved active &amp; resolved cases</p>
            </div>
            <div className="card-surface p-6 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-campus-600">
                Total Found Items
              </p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {stats.total_found ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">Logged by students &amp; staff</p>
            </div>
            <div className="card-surface p-6 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
                Successfully Recovered
              </p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {stats.total_recovered ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">Verified &amp; returned to owners</p>
            </div>
          </div>
        </div>
      </section>

      {/* Recently Reported Items */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Recently Reported Items</h2>
            <p className="mt-1 text-sm text-slate-600">
              Latest approved lost and found submissions across campus
            </p>
          </div>
          <Link
            to="/browse"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-campus-600 hover:text-campus-700"
          >
            Browse all items <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="card-surface h-80 animate-pulse bg-slate-100" />
            ))}
          </div>
        ) : recentItems.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recentItems.map((item) => (
              <ItemCard key={item.id} item={item} showStatus />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No approved reports published yet"
            description="Once students or faculty submit reports and campus administrators approve them, they will appear here."
            action={
              <Link to="/report-lost" className="btn-primary">
                Submit First Report
              </Link>
            }
          />
        )}
      </section>

      {/* How the System Works */}
      <section className="border-t border-slate-200/80 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold text-slate-900">How the System Works</h2>
            <p className="mt-2 text-sm text-slate-600">
              A secure, structured recovery pipeline built for campus communities
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-campus-600 text-white">
                <ClipboardCheck className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">1. Report &amp; Match</h3>
              <p className="mt-2 text-sm text-slate-600">
                Submit a lost or found item with photos and campus location. Smart duplicate detection immediately alerts you to potential matches.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-campus-600 text-white">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">2. Admin Verification</h3>
              <p className="mt-2 text-sm text-slate-600">
                Campus administrators review submissions to prevent spam or fraud, then publish approved listings to the searchable directory.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">3. Claim &amp; Recover</h3>
              <p className="mt-2 text-sm text-slate-600">
                Claimants provide proof of ownership. Admins verify details, notify both parties in real time, and mark the item recovered.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
