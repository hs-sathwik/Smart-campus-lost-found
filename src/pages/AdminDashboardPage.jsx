import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Flag,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  deleteItemAsAdmin,
  fetchAdminOverview,
  updateItemStatusAsAdmin,
  updateUserAsAdmin,
  verifyOrRejectClaim,
} from '../services/adminService.js';
import { createItemModel } from '../models/CampusItem.js';
import { ClaimRequest } from '../models/ClaimRequest.js';
import AnalyticsCharts from '../components/AnalyticsCharts.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function AdminDashboardPage() {
  const { userModel } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('reports');
  const [reportFilter, setReportFilter] = useState('pending');
  const [userSearch, setUserSearch] = useState('');

  const [overview, setOverview] = useState({
    summary: {
      totalUsers: 0,
      totalLost: 0,
      totalFound: 0,
      pendingApprovals: 0,
      recoveredItems: 0,
      flaggedReports: 0,
      pendingClaims: 0,
    },
    users: [],
    items: [],
    claims: [],
  });

  const [reviewNotesMap, setReviewNotesMap] = useState({});

  const loadOverview = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminOverview();
      setOverview(data);
    } catch (err) {
      showToast(err.message || 'Failed to load admin console.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const filteredItems = useMemo(() => {
    if (reportFilter === 'all') return overview.items;
    return overview.items.filter((i) => i.status === reportFilter);
  }, [overview.items, reportFilter]);

  const flaggedItems = useMemo(
    () => overview.items.filter((i) => i.is_flagged),
    [overview.items]
  );

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return overview.users;
    return overview.users.filter((u) =>
      [u.full_name, u.email, u.department, u.campus_id, u.role]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [overview.users, userSearch]);

  const handleItemDecision = async (itemId, status, extra = {}) => {
    try {
      await updateItemStatusAsAdmin(itemId, {
        status,
        admin_notes: reviewNotesMap[itemId] || undefined,
        ...extra,
      });
      showToast(`Report updated${status ? ` to ${status}` : ''}.`, 'success');
      await loadOverview();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteItem = async (itemId) => {
    try {
      await deleteItemAsAdmin(itemId);
      showToast('Report permanently deleted.', 'info');
      await loadOverview();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleClaimDecision = async (claimId, decision) => {
    try {
      await verifyOrRejectClaim(claimId, {
        decision,
        reviewer_notes: reviewNotesMap[claimId] || '',
      });
      showToast(
        decision === 'verified'
          ? 'Ownership verified and item marked as recovered!'
          : 'Claim request rejected.',
        decision === 'verified' ? 'success' : 'info'
      );
      await loadOverview();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUserUpdate = async (userId, updates) => {
    try {
      await updateUserAsAdmin({ user_id: userId, ...updates });
      showToast('User account updated.', 'success');
      await loadOverview();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner fullHeight label="Loading Admin Console..." />;

  const { summary } = overview;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            <ShieldCheck className="h-3.5 w-3.5" /> Administrator Console
          </div>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Campus Operations &amp; Verification Dashboard
          </h1>
        </div>
        <button type="button" onClick={loadOverview} className="btn-secondary py-2 text-xs">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Data
        </button>
      </div>

      {/* KPI Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="card-surface p-4">
          <p className="text-xs font-medium text-slate-500">Registered Users</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{summary.totalUsers}</p>
        </div>
        <div className="card-surface p-4">
          <p className="text-xs font-medium text-slate-500">Lost Reports</p>
          <p className="mt-1 text-2xl font-extrabold text-rose-600">{summary.totalLost}</p>
        </div>
        <div className="card-surface p-4">
          <p className="text-xs font-medium text-slate-500">Found Reports</p>
          <p className="mt-1 text-2xl font-extrabold text-campus-600">{summary.totalFound}</p>
        </div>
        <div className="card-surface p-4">
          <p className="text-xs font-medium text-slate-500">Pending Approvals</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-600">
            {summary.pendingApprovals}
          </p>
        </div>
        <div className="card-surface p-4">
          <p className="text-xs font-medium text-slate-500">Recovered Items</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600">
            {summary.recoveredItems}
          </p>
        </div>
        <div className="card-surface p-4">
          <p className="text-xs font-medium text-slate-500">Flagged / Fraud</p>
          <p className="mt-1 text-2xl font-extrabold text-rose-700">
            {summary.flaggedReports}
          </p>
        </div>
      </div>

      {/* Analytics Charts */}
      <AnalyticsCharts items={overview.items} />

      {/* Management Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setTab('reports')}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === 'reports'
              ? 'bg-campus-600 text-white'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          Reports ({overview.items.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('claims')}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === 'claims'
              ? 'bg-campus-600 text-white'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          Ownership Claims ({summary.pendingClaims} pending)
        </button>
        <button
          type="button"
          onClick={() => setTab('fraud')}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === 'fraud'
              ? 'bg-rose-600 text-white'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          Fraud / Flagged ({flaggedItems.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('users')}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === 'users'
              ? 'bg-campus-600 text-white'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          Users ({overview.users.length})
        </button>
      </div>

      {/* TAB 1: REPORTS MANAGEMENT */}
      {tab === 'reports' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {['pending', 'approved', 'recovered', 'rejected', 'all'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setReportFilter(st)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                  reportFilter === st
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {filteredItems.length === 0 ? (
            <EmptyState
              title={`No ${reportFilter} reports`}
              description="Reports matching this status filter will appear here."
            />
          ) : (
            <div className="space-y-3">
              {filteredItems.map((raw) => {
                const model = createItemModel(raw);
                const badge = model.getStatusBadge();
                return (
                  <div key={model.id} className="card-surface p-5">
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              model.itemType === 'lost'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {model.getTypeLabel()}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.classes}`}
                          >
                            {badge.label}
                          </span>
                          {model.isFlagged && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                              <Flag className="h-3 w-3" /> Flagged
                            </span>
                          )}
                        </div>

                        <h3 className="text-base font-bold text-slate-900">{model.title}</h3>
                        <p className="text-sm text-slate-600">{model.description}</p>
                        <p className="text-xs text-slate-500">
                          Location: <span className="font-semibold">{model.location}</span> &bull;
                          Reporter:{' '}
                          <span className="font-semibold">
                            {model.reporter?.full_name} ({model.reporter?.email})
                          </span>
                        </p>
                      </div>

                      <div className="flex w-full flex-col gap-2 lg:w-72">
                        <input
                          type="text"
                          value={reviewNotesMap[model.id] ?? model.adminNotes ?? ''}
                          onChange={(e) =>
                            setReviewNotesMap((prev) => ({
                              ...prev,
                              [model.id]: e.target.value,
                            }))
                          }
                          placeholder="Optional admin note..."
                          className="input-field py-1.5 text-xs"
                        />

                        <div className="flex flex-wrap gap-1.5">
                          <Link
                            to={`/items/${model.id}`}
                            className="btn-secondary px-2.5 py-1.5 text-xs"
                          >
                            <ExternalLink className="h-3.5 w-3.5" /> View
                          </Link>
                          {model.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => handleItemDecision(model.id, 'approved')}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                            </button>
                          )}
                          {model.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => handleItemDecision(model.id, 'rejected')}
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                            >
                              <XCircle className="h-3.5 w-3.5" /> Reject
                            </button>
                          )}
                          {model.status === 'approved' && (
                            <button
                              type="button"
                              onClick={() => handleItemDecision(model.id, 'recovered')}
                              className="inline-flex items-center gap-1 rounded-lg bg-campus-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-campus-700"
                            >
                              Mark Recovered
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(model.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: OWNERSHIP VERIFICATION (CLAIMS) */}
      {tab === 'claims' && (
        <div className="space-y-3">
          {overview.claims.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No ownership claims yet"
              description="Submitted recovery claims will appear here for administrator verification."
            />
          ) : (
            overview.claims.map((raw) => {
              const claim = new ClaimRequest(raw);
              const badge = claim.getStatusBadge();
              return (
                <div key={claim.id} className="card-surface p-5">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                        <span className="text-xs text-slate-400">
                          Claimed {claim.getFormattedCreatedDate()}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900">
                        Item: {claim.item?.title || 'Unknown Item'}
                      </h3>

                      <div className="grid gap-2 rounded-xl bg-slate-50 p-3 text-xs sm:grid-cols-2">
                        <div>
                          <span className="font-semibold text-slate-700">
                            Claimant Ownership Proof:
                          </span>
                          <p className="mt-0.5 text-slate-600">{claim.ownershipProof}</p>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-700">
                            Reporter&apos;s Hidden Identifying Hint:
                          </span>
                          <p className="mt-0.5 text-slate-600">
                            {claim.item?.identifying_details || 'None provided'}
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-500">
                        Claimant:{' '}
                        <span className="font-semibold">
                          {claim.claimant?.full_name} ({claim.claimant?.email})
                        </span>{' '}
                        &bull; Contact: <span className="font-semibold">{claim.contactPhone}</span>
                      </p>
                    </div>

                    {claim.isPending() && (
                      <div className="flex w-full flex-col gap-2 lg:w-72">
                        <input
                          type="text"
                          value={reviewNotesMap[claim.id] || ''}
                          onChange={(e) =>
                            setReviewNotesMap((prev) => ({
                              ...prev,
                              [claim.id]: e.target.value,
                            }))
                          }
                          placeholder="Pickup office / verification note..."
                          className="input-field py-1.5 text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleClaimDecision(claim.id, 'verified')}
                            className="btn-primary flex-1 py-2 text-xs"
                          >
                            Verify &amp; Recover
                          </button>
                          <button
                            type="button"
                            onClick={() => handleClaimDecision(claim.id, 'rejected')}
                            className="btn-danger flex-1 py-2 text-xs"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: FRAUDULENT / FLAGGED REPORTS */}
      {tab === 'fraud' && (
        <div className="space-y-3">
          {flaggedItems.length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              title="No flagged or fraudulent reports"
              description="Any listing flagged by students or faculty as suspicious will appear here."
            />
          ) : (
            flaggedItems.map((item) => (
              <div key={item.id} className="card-surface border-amber-200 p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                      <AlertTriangle className="h-4 w-4" /> Flagged for Fraud / Abuse Review
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                    <p className="text-xs text-slate-700">
                      <span className="font-semibold">Flag reason:</span> {item.flag_reason}
                    </p>
                    <p className="text-xs text-slate-500">
                      Reported by: {item.reporter?.full_name} ({item.reporter?.email})
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleItemDecision(item.id, null, { clear_flag: true })
                      }
                      className="btn-secondary py-2 text-xs"
                    >
                      Clear Flag
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleItemDecision(item.id, 'rejected', { clear_flag: true })
                      }
                      className="btn-danger py-2 text-xs"
                    >
                      Reject Listing
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.id)}
                      className="btn-secondary py-2 text-xs text-rose-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: USER MANAGEMENT */}
      {tab === 'users' && (
        <div className="card-surface overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Users className="h-4 w-4 text-campus-600" />
              <span>Campus Directory ({filteredUsers.length})</span>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search users by name, email, role..."
                className="input-field py-1.5 pl-9 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Department / ID</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => {
                  const isSelf = u.id === userModel?.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{u.full_name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <p>{u.department || '—'}</p>
                        <p className="text-slate-400">{u.campus_id || ''}</p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) =>
                            handleUserUpdate(u.id, { role: e.target.value })
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 disabled:opacity-60"
                        >
                          <option value="student">Student</option>
                          <option value="faculty">Faculty</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            u.is_active
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {u.is_active ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() =>
                            handleUserUpdate(u.id, { is_active: !u.is_active })
                          }
                          className="btn-secondary px-3 py-1 text-xs disabled:opacity-50"
                        >
                          {u.is_active ? 'Suspend' : 'Reactivate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
