import { BaseEntity } from './BaseEntity.js';

/**
 * ClaimRequest domain class encapsulating ownership verification workflow states.
 */
export class ClaimRequest extends BaseEntity {
  #itemId;
  #claimantId;
  #ownershipProof;
  #contactPhone;
  #status;
  #reviewerNotes;
  #item;
  #claimant;

  constructor(data = {}) {
    super(data);
    this.#itemId = data.item_id || null;
    this.#claimantId = data.claimant_id || null;
    this.#ownershipProof = data.ownership_proof || '';
    this.#contactPhone = data.contact_phone || '';
    this.#status = (data.status || 'pending').toLowerCase();
    this.#reviewerNotes = data.reviewer_notes || '';
    this.#item = data.item || null;
    this.#claimant = data.claimant || null;
  }

  get itemId() { return this.#itemId; }
  get claimantId() { return this.#claimantId; }
  get ownershipProof() { return this.#ownershipProof; }
  get contactPhone() { return this.#contactPhone; }
  get status() { return this.#status; }
  get reviewerNotes() { return this.#reviewerNotes; }
  get item() { return this.#item; }
  get claimant() { return this.#claimant; }

  isPending() {
    return this.#status === 'pending';
  }

  isVerified() {
    return this.#status === 'verified';
  }

  isRejected() {
    return this.#status === 'rejected';
  }

  canVerify(user) {
    return Boolean(user && user.isAdmin() && this.isPending());
  }

  getStatusBadge() {
    const map = {
      pending: { label: 'Pending Verification', classes: 'bg-amber-100 text-amber-800 border-amber-200' },
      verified: { label: 'Verified & Approved', classes: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
      rejected: { label: 'Rejected', classes: 'bg-rose-100 text-rose-800 border-rose-200' },
    };
    return map[this.#status] || map.pending;
  }
}
