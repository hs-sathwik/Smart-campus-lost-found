import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Flag,
  Loader2,
  Mail,
  MapPin,
  ShieldCheck,
  Tag,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { createItemModel } from '../models/CampusItem.js';
import { fetchItemById, flagItemReport } from '../services/itemService.js';
import { submitClaimRequest } from '../services/claimService.js';
import { validateClaimForm } from '../utils/validators.js';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function ItemDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, userModel, profile } = useAuth();
  const { showToast } = useToast();

  const [rawItem, setRawItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [showFlagModal, setShowFlagModal] = useState(false);

  const [claimForm, setClaimForm] = useState({
    ownership_proof: '',
    contact_phone: profile?.phone || profile?.email || '',
  });
  const [claimErrors, setClaimErrors] = useState({});
  const [submittingClaim, setSubmittingClaim] = useState(false);

  const [flagReason, setFlagReason] = useState('');
  const [submittingFlag, setSubmittingFlag] = useState(false);

  useEffect(() => {
    fetchItemById(id)
      .then((item) => setRawItem(item))
      .catch(() => setRawItem(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (profile && !claimForm.contact_phone) {
      setClaimForm((prev) => ({
        ...prev,
        contact_phone: profile.phone || profile.email || '',
      }));
    }
  }, [profile]);

  if (loading) return <LoadingSpinner fullHeight label="Loading item details..." />;

  const itemModel = createItemModel(rawItem);
  if (!itemModel) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          title="Item report not found"
          description="This report may have been removed or is not publicly available yet."
          action={
            <Link to="/browse" className="btn-primary">
              Back to Browse Items
            </Link>
          }
        />
      </div>
    );
  }

  const statusBadge = itemModel.getStatusBadge();
  const isOwner = userModel?.id === itemModel.userId;

  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    const errs = validateClaimForm(claimForm);
    if (Object.keys(errs).length > 0) {
      setClaimErrors(errs);
      return;
    }

    setSubmittingClaim(true);
    try {
      await submitClaimRequest({
        item_id: itemModel.id,
        ownership_proof: claimForm.ownership_proof,
        contact_phone: claimForm.contact_phone,
      });
      showToast(
        'Claim request submitted! Campus administration will verify your ownership proof.',
        'success'
      );
      setShowClaimModal(false);
      navigate('/my-reports');
    } catch (err) {
      showToast(err.message || 'Could not submit claim.', 'error');
    } finally {
      setSubmittingClaim(false);
    }
  };

  const handleFlagSubmit = async (e) => {
    e.preventDefault();
    if (flagReason.trim().length < 5) {
      showToast('Please explain why this report seems fraudulent (at least 5 characters).', 'error');
      return;
    }

    setSubmittingFlag(true);
    try {
      await flagItemReport(itemModel.id, flagReason);
      showToast('Listing flagged for administrator review.', 'warning');
      setShowFlagModal(false);
      setRawItem((prev) => ({ ...prev, is_flagged: true, flag_reason: flagReason }));
    } catch (err) {
      showToast(err.message || 'Unable to flag listing.', 'error');
    } finally {
      setSubmittingFlag(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-campus-700"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="card-surface overflow-hidden">
        <div className="grid md:grid-cols-2">
          {/* Item Photo */}
          <div className="flex min-h-[300px] items-center justify-center bg-slate-100 p-4">
            {itemModel.imageUrl ? (
              <img
                src={itemModel.imageUrl}
                alt={itemModel.title}
                className="max-h-[420px] w-full rounded-xl object-contain"
              />
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                <Tag className="mb-2 h-12 w-12 text-campus-300" />
                <p className="text-sm font-medium">No photograph attached</p>
              </div>
            )}
          </div>

          {/* Item Metadata */}
          <div className="flex flex-col justify-between p-6 sm:p-8">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    itemModel.itemType === 'lost'
                      ? 'bg-rose-600 text-white'
                      : 'bg-emerald-600 text-white'
                  }`}
                >
                  {itemModel.getTypeLabel()}
                </span>
                <span
                  className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${statusBadge.classes}`}
                >
                  {statusBadge.label}
                </span>
                <span className="rounded-full bg-campus-50 px-3 py-0.5 text-xs font-semibold text-campus-700">
                  {itemModel.getCategoryName()}
                </span>
              </div>

              <h1 className="mt-4 text-2xl font-bold text-slate-900">{itemModel.title}</h1>

              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {itemModel.description}
              </p>

              {itemModel.identifyingDetails && (
                <div className="mt-4 rounded-xl border border-campus-100 bg-campus-50/70 p-3.5 text-xs text-campus-900">
                  <span className="font-semibold">Additional Details: </span>
                  {itemModel.identifyingDetails}
                </div>
              )}

              <dl className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm">
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 shrink-0 text-campus-600" />
                  <dt className="font-medium text-slate-500">Location:</dt>
                  <dd className="font-semibold text-slate-900">{itemModel.location}</dd>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="h-4 w-4 shrink-0 text-campus-600" />
                  <dt className="font-medium text-slate-500">{itemModel.getDateLabel()}:</dt>
                  <dd className="font-semibold text-slate-900">{itemModel.eventDate}</dd>
                </div>
                <div className="flex items-center gap-3">
                  <UserIcon className="h-4 w-4 shrink-0 text-campus-600" />
                  <dt className="font-medium text-slate-500">Reported By:</dt>
                  <dd className="font-semibold text-slate-900">
                    {itemModel.getReporterName()}
                    {itemModel.reporter?.role ? ` (${itemModel.reporter.role})` : ''}
                  </dd>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 shrink-0 text-campus-600" />
                  <dt className="font-medium text-slate-500">Contact:</dt>
                  <dd className="font-semibold text-slate-900">{itemModel.contactInfo}</dd>
                </div>
              </dl>
            </div>

            <div className="mt-8 space-y-3 border-t border-slate-100 pt-5">
              {itemModel.status === 'recovered' ? (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  <span>This item has been verified and successfully recovered.</span>
                </div>
              ) : isOwner ? (
                <Link to="/my-reports" className="btn-secondary w-full">
                  Manage Your Report in My Reports
                </Link>
              ) : isAuthenticated ? (
                itemModel.isClaimableBy(userModel) && (
                  <button
                    type="button"
                    onClick={() => setShowClaimModal(true)}
                    className="btn-primary w-full py-3"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>{itemModel.getActionLabel()}</span>
                  </button>
                )
              ) : (
                <Link to="/auth?mode=login" className="btn-primary w-full py-3">
                  Sign In to Request Claim / Recovery
                </Link>
              )}

              {isAuthenticated && !isOwner && itemModel.status === 'approved' && (
                <button
                  type="button"
                  onClick={() => setShowFlagModal(true)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium text-slate-500 transition hover:bg-amber-50 hover:text-amber-700"
                >
                  <Flag className="h-3.5 w-3.5" /> Report Fraudulent or Suspicious Listing
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Claim Request Modal */}
      {showClaimModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="card-surface w-full max-w-lg p-6">
            <h3 className="text-lg font-bold text-slate-900">Submit Ownership / Recovery Claim</h3>
            <p className="mt-1 text-xs text-slate-600">
              Provide specific identifying details (serial number, contents, unique marks) so campus administration can verify your request for &ldquo;{itemModel.title}&rdquo;.
            </p>

            <form onSubmit={handleClaimSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Ownership Proof / Verification Details *
                </label>
                <textarea
                  rows={4}
                  value={claimForm.ownership_proof}
                  onChange={(e) =>
                    setClaimForm((prev) => ({ ...prev, ownership_proof: e.target.value }))
                  }
                  placeholder="Describe unique marks, contents inside bag/wallet, wallpaper, or exact time lost..."
                  className="input-field"
                />
                {claimErrors.ownership_proof && (
                  <p className="mt-1 text-xs text-rose-600">{claimErrors.ownership_proof}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Contact Phone or University Email *
                </label>
                <input
                  type="text"
                  value={claimForm.contact_phone}
                  onChange={(e) =>
                    setClaimForm((prev) => ({ ...prev, contact_phone: e.target.value }))
                  }
                  className="input-field"
                />
                {claimErrors.contact_phone && (
                  <p className="mt-1 text-xs text-rose-600">{claimErrors.contact_phone}</p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowClaimModal(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={submittingClaim} className="btn-primary">
                  {submittingClaim ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Submitting...
                    </>
                  ) : (
                    'Submit Claim Request'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fraud Flag Modal */}
      {showFlagModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="card-surface w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-slate-900">Report Suspicious Listing</h3>
            <p className="mt-1 text-xs text-slate-600">
              Flag misleading, spam, or fraudulent reports for immediate administrator inspection.
            </p>
            <form onSubmit={handleFlagSubmit} className="mt-4 space-y-4">
              <textarea
                rows={3}
                value={flagReason}
                onChange={(e) => setFlagReason(e.target.value)}
                placeholder="Explain why this listing appears fraudulent or abusive..."
                className="input-field"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowFlagModal(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={submittingFlag} className="btn-danger">
                  {submittingFlag ? 'Flagging...' : 'Submit Flag'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
