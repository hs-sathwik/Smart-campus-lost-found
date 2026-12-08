import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Clock,
  FileText,
  PackageCheck,
  Save,
  Search,
  SearchX,
  UserCog,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { fetchCampusStats, fetchUserItems } from '../services/itemService.js';
import { fetchMyClaims } from '../services/claimService.js';
import { useNotifications } from '../hooks/useNotifications.js';
import { computeItemStats } from '../utils/functional.js';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

export default function DashboardPage() {
  const { userModel, profile, updateProfile } = useAuth();
  const { showToast } = useToast();
  const { notifications } = useNotifications(userModel?.id);

  const [campusStats, setCampusStats] = useState({
    total_lost: 0,
    total_found: 0,
    total_recovered: 0,
  });
  const [myItems, setMyItems] = useState([]);
  const [myClaims, setMyClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  const [profileForm, setProfileForm] = useState({
    full_name: profile?.full_name || '',
    department: profile?.department || '',
    campus_id: profile?.campus_id || '',
    phone: profile?.phone || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (profile) {
      setProfileForm({
        full_name: profile.full_name || '',
        department: profile.department || '',
        campus_id: profile.campus_id || '',
        phone: profile.phone || '',
      });
    }
  }, [profile]);

  useEffect(() => {
    if (!userModel?.id) return;
    Promise.all([
      fetchCampusStats(),
      fetchUserItems(userModel.id),
      fetchMyClaims(userModel.id),
    ])
      .then(([statsData, itemsData, claimsData]) => {
        if (statsData) setCampusStats(statsData);
        setMyItems(itemsData || []);
        setMyClaims(claimsData || []);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [userModel?.id]);

  const myStats = computeItemStats(myItems);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!profileForm.full_name.trim()) {
      showToast('Full name is required.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile(profileForm);
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading your campus dashboard..." />;

  const recentActivities = [
    ...myItems.slice(0, 3).map((item) => ({
      id: `item-${item.id}`,
      title: `Reported ${item.item_type}: ${item.title}`,
      meta: `Status: ${item.status} • ${item.location}`,
      date: item.created_at,
      to: `/items/${item.id}`,
    })),
    ...notifications.slice(0, 3).map((notif) => ({
      id: `notif-${notif.id}`,
      title: notif.title,
      meta: notif.message,
      date: notif.created_at,
      to: '/notifications',
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="card-surface flex flex-col justify-between gap-4 bg-gradient-to-r from-campus-700 to-campus-900 p-6 text-white sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold">
              {userModel?.getRoleLabel()}
            </span>
            {userModel?.department && (
              <span className="text-xs text-campus-100">{userModel.department}</span>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-bold">
            Welcome back, {userModel?.fullName}
          </h1>
          <p className="mt-1 text-sm text-campus-100">
            You have {myItems.length} submitted reports and {myClaims.length} recovery claims.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/report-lost"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-campus-800 shadow-sm transition hover:bg-campus-50"
          >
            <SearchX className="h-4 w-4 text-rose-600" /> Report Lost
          </Link>
          <Link
            to="/report-found"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-600"
          >
            <PackageCheck className="h-4 w-4" /> Report Found
          </Link>
        </div>
      </div>

      {/* Campus & Personal KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Campus Lost Items
          </p>
          <p className="mt-2 text-3xl font-extrabold text-rose-600">
            {campusStats.total_lost ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">{myStats.lost} submitted by you</p>
        </div>

        <div className="card-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Campus Found Items
          </p>
          <p className="mt-2 text-3xl font-extrabold text-campus-600">
            {campusStats.total_found ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">{myStats.found} submitted by you</p>
        </div>

        <div className="card-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Recovered Items
          </p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-600">
            {campusStats.total_recovered ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">{myStats.recovered} of yours recovered</p>
        </div>

        <div className="card-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Your Pending Claims
          </p>
          <p className="mt-2 text-3xl font-extrabold text-amber-600">
            {myClaims.filter((c) => c.status === 'pending').length}
          </p>
          <p className="mt-1 text-xs text-slate-500">{myStats.pending} reports awaiting approval</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-3 sm:grid-cols-4">
        <Link
          to="/browse"
          className="card-surface flex items-center gap-3 p-4 transition hover:border-campus-200 hover:shadow-card-hover"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-campus-50 text-campus-600">
            <Search className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Browse Directory</p>
            <p className="text-xs text-slate-500">Search approved items</p>
          </div>
        </Link>

        <Link
          to="/my-reports"
          className="card-surface flex items-center gap-3 p-4 transition hover:border-campus-200 hover:shadow-card-hover"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">My Reports</p>
            <p className="text-xs text-slate-500">Edit or track status</p>
          </div>
        </Link>

        <Link
          to="/notifications"
          className="card-surface flex items-center gap-3 p-4 transition hover:border-campus-200 hover:shadow-card-hover"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Notifications</p>
            <p className="text-xs text-slate-500">Claim &amp; status alerts</p>
          </div>
        </Link>

        <Link
          to="/report-lost"
          className="card-surface flex items-center gap-3 p-4 transition hover:border-campus-200 hover:shadow-card-hover"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">New Report</p>
            <p className="text-xs text-slate-500">Log missing item</p>
          </div>
        </Link>
      </div>

      {/* Recent Activities + Profile Update */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-surface p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Activities</h2>
            <Link to="/my-reports" className="text-xs font-semibold text-campus-600 hover:underline">
              View All
            </Link>
          </div>

          {recentActivities.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
              No recent activity yet. Report a lost or found item to get started.
            </div>
          ) : (
            <div className="space-y-3">
              {recentActivities.map((act) => (
                <Link
                  key={act.id}
                  to={act.to}
                  className="flex items-start gap-3 rounded-xl border border-slate-100 p-3 transition hover:bg-slate-50"
                >
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-campus-600" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{act.title}</p>
                    <p className="line-clamp-1 text-xs text-slate-500">{act.meta}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Profile Management */}
        <form onSubmit={handleProfileSave} className="card-surface p-6">
          <div className="mb-4 flex items-center gap-2">
            <UserCog className="h-5 w-5 text-campus-600" />
            <h2 className="text-base font-bold text-slate-900">Update Campus Profile</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name</label>
              <input
                type="text"
                value={profileForm.full_name}
                onChange={(e) =>
                  setProfileForm((prev) => ({ ...prev, full_name: e.target.value }))
                }
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Department</label>
              <input
                type="text"
                value={profileForm.department}
                onChange={(e) =>
                  setProfileForm((prev) => ({ ...prev, department: e.target.value }))
                }
                className="input-field"
                placeholder="e.g., Electrical Engineering"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Campus ID</label>
              <input
                type="text"
                value={profileForm.campus_id}
                onChange={(e) =>
                  setProfileForm((prev) => ({ ...prev, campus_id: e.target.value }))
                }
                className="input-field"
                placeholder="ID Number"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Phone Number
              </label>
              <input
                type="tel"
                value={profileForm.phone}
                onChange={(e) =>
                  setProfileForm((prev) => ({ ...prev, phone: e.target.value }))
                }
                className="input-field"
                placeholder="Contact phone for item recovery"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button type="submit" disabled={savingProfile} className="btn-primary">
              <Save className="h-4 w-4" />
              <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
