import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, FileText, Trash2, ExternalLink, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { createItemModel } from '../models/CampusItem.js';
import { ClaimRequest } from '../models/ClaimRequest.js';
import {
  deleteItemReport,
  fetchUserItems,
  updateItemReport,
} from '../services/itemService.js';
import { fetchMyClaims, withdrawClaimRequest } from '../services/claimService.js';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function MyReportsPage() {
  const { userModel } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('reports');
  const [items, setItems] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    location: '',
    contact_info: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const loadData = async () => {
    if (!userModel?.id) return;
    setLoading(true);
    try {
      const [userItems, userClaims] = await Promise.all([
        fetchUserItems(userModel.id),
        fetchMyClaims(userModel.id),
      ]);
      setItems(userItems || []);
      setClaims(userClaims || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [userModel?.id]);

  const openEditModal = (item) => {
    setEditingItem(item);
    setEditForm({
      title: item.title,
      description: item.description,
      location: item.location,
      contact_info: item.contact_info,
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    setSavingEdit(true);
    try {
      const updated = await updateItemReport(editingItem.id, editForm);
      setItems((prev) =>
        prev.map((it) => (it.id === editingItem.id ? { ...it, ...updated } : it))
      );
      showToast('Report updated successfully.', 'success');
      setEditingItem(null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteItem = async (id) => {
    try {
      await deleteItemReport(id);
      setItems((prev) => prev.filter((it) => it.id !== id));
      showToast('Report deleted.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleWithdrawClaim = async (claimId) => {
    try {
      await withdrawClaimRequest(claimId);
      setClaims((prev) => prev.filter((c) => c.id !== claimId));
      showToast('Claim request withdrawn.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading your reports & claims..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Reports &amp; Recovery Claims</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track administrator approval status, edit eligible submissions, and monitor claim verification.
          </p>
        </div>

        <div className="flex gap-2">
          <Link to="/report-lost" className="btn-secondary text-xs">
            Report Lost
          </Link>
          <Link to="/report-found" className="btn-primary text-xs">
            Report Found
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-1">
        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'reports'
              ? 'bg-campus-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Submitted Reports ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('claims')}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'claims'
              ? 'bg-campus-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Recovery Claims ({claims.length})
        </button>
      </div>

      {activeTab === 'reports' ? (
        items.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="You haven't submitted any reports yet"
            description="Report a lost or found campus item and track its verification status here."
            action={
              <Link to="/report-lost" className="btn-primary">
                Submit a Report
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {items.map((raw) => {
              const model = createItemModel(raw);
              const badge = model.getStatusBadge();
              const canEdit = model.isEditableBy(userModel);
              const canDelete = model.status !== 'recovered';

              return (
                <div
                  key={model.id}
                  className="card-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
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
                      <span className="text-xs text-slate-400">{model.getCategoryName()}</span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900">{model.title}</h3>
                    <p className="text-xs text-slate-500">
                      {model.location} &bull; {model.getDateLabel()}: {model.eventDate}
                    </p>
                    {model.adminNotes && (
                      <p className="mt-1 rounded-lg bg-slate-50 px-2.5 py-1 text-xs text-slate-700">
                        <span className="font-semibold">Admin Note:</span> {model.adminNotes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/items/${model.id}`} className="btn-secondary py-2 text-xs">
                      <ExternalLink className="h-3.5 w-3.5" /> View
                    </Link>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => openEditModal(raw)}
                        className="btn-secondary py-2 text-xs"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(model.id)}
                        className="btn-secondary py-2 text-xs text-rose-600 hover:border-rose-200 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : claims.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No recovery claims submitted"
          description="Browse approved campus items and submit an ownership claim when you spot your belonging."
          action={
            <Link to="/browse" className="btn-primary">
              Browse Items
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {claims.map((raw) => {
            const claim = new ClaimRequest(raw);
            const badge = claim.getStatusBadge();
            return (
              <div
                key={claim.id}
                className="card-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.classes}`}
                    >
                      {badge.label}
                    </span>
                    <span className="text-xs text-slate-400">
                      Submitted {claim.getFormattedCreatedDate()}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {claim.item?.title || 'Campus Item'}
                  </h3>
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold">Your proof:</span> {claim.ownershipProof}
                  </p>
                  {claim.reviewerNotes && (
                    <p className="rounded-lg bg-campus-50 px-2.5 py-1 text-xs text-campus-800">
                      <span className="font-semibold">Admin Reviewer Note:</span>{' '}
                      {claim.reviewerNotes}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {claim.item?.id && (
                    <Link to={`/items/${claim.item.id}`} className="btn-secondary py-2 text-xs">
                      View Item
                    </Link>
                  )}
                  {claim.isPending() && (
                    <button
                      type="button"
                      onClick={() => handleWithdrawClaim(claim.id)}
                      className="btn-secondary py-2 text-xs text-rose-600"
                    >
                      Withdraw
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="card-surface w-full max-w-lg p-6">
            <h3 className="text-lg font-bold text-slate-900">Edit Item Report</h3>
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Title</label>
                <input
                  type="text"
                  value={editForm.title}
                  onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Location</label>
                <input
                  type="text"
                  value={editForm.location}
                  onChange={(e) => setEditForm((p) => ({ ...p, location: e.target.value }))}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Contact Info</label>
                <input
                  type="text"
                  value={editForm.contact_info}
                  onChange={(e) => setEditForm((p) => ({ ...p, contact_info: e.target.value }))}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editForm.description}
                  onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                  className="input-field"
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={savingEdit} className="btn-primary">
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
