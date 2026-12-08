import { BaseEntity } from './BaseEntity.js';

/**
 * Base CampusItem domain class. Extended by LostItem and FoundItem to demonstrate
 * inheritance, encapsulation, and polymorphic UI behavior.
 */
export class CampusItem extends BaseEntity {
  #userId;
  #categoryId;
  #title;
  #itemType;
  #description;
  #identifyingDetails;
  #location;
  #eventDate;
  #contactInfo;
  #imageUrl;
  #status;
  #isFlagged;
  #flagReason;
  #adminNotes;
  #category;
  #reporter;

  constructor(data = {}) {
    super(data);
    this.#userId = data.user_id || null;
    this.#categoryId = data.category_id || null;
    this.#title = data.title || '';
    this.#itemType = (data.item_type || 'lost').toLowerCase();
    this.#description = data.description || '';
    this.#identifyingDetails = data.identifying_details || '';
    this.#location = data.location || '';
    this.#eventDate = data.event_date || '';
    this.#contactInfo = data.contact_info || '';
    this.#imageUrl = data.image_url || '';
    this.#status = (data.status || 'pending').toLowerCase();
    this.#isFlagged = Boolean(data.is_flagged);
    this.#flagReason = data.flag_reason || '';
    this.#adminNotes = data.admin_notes || '';
    this.#category = data.category || null;
    this.#reporter = data.reporter || null;
  }

  get userId() { return this.#userId; }
  get categoryId() { return this.#categoryId; }
  get title() { return this.#title; }
  get itemType() { return this.#itemType; }
  get description() { return this.#description; }
  get identifyingDetails() { return this.#identifyingDetails; }
  get location() { return this.#location; }
  get eventDate() { return this.#eventDate; }
  get contactInfo() { return this.#contactInfo; }
  get imageUrl() { return this.#imageUrl; }
  get status() { return this.#status; }
  get isFlagged() { return this.#isFlagged; }
  get flagReason() { return this.#flagReason; }
  get adminNotes() { return this.#adminNotes; }
  get category() { return this.#category; }
  get reporter() { return this.#reporter; }

  getCategoryName() {
    return this.#category?.name || 'General';
  }

  getReporterName() {
    return this.#reporter?.full_name || 'Campus User';
  }

  getTypeLabel() {
    return this.#itemType === 'found' ? 'Found Item' : 'Lost Item';
  }

  getDateLabel() {
    return this.#itemType === 'found' ? 'Date Found' : 'Date Lost';
  }

  getActionLabel() {
    return this.#itemType === 'found' ? 'Request to Claim Item' : 'I Found This Item';
  }

  isEditableBy(user) {
    if (!user) return false;
    if (user.isAdmin()) return true;
    return user.id === this.#userId && ['pending', 'approved'].includes(this.#status);
  }

  isClaimableBy(user) {
    if (!user) return false;
    return this.#status === 'approved' && user.id !== this.#userId;
  }

  getStatusBadge() {
    const badges = {
      pending: { label: 'Pending Review', classes: 'bg-amber-100 text-amber-800 border-amber-200' },
      approved: { label: 'Approved', classes: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
      rejected: { label: 'Rejected', classes: 'bg-rose-100 text-rose-800 border-rose-200' },
      recovered: { label: 'Recovered', classes: 'bg-campus-100 text-campus-800 border-campus-200' },
    };
    return badges[this.#status] || badges.pending;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      user_id: this.#userId,
      category_id: this.#categoryId,
      title: this.#title,
      item_type: this.#itemType,
      description: this.#description,
      identifying_details: this.#identifyingDetails,
      location: this.#location,
      event_date: this.#eventDate,
      contact_info: this.#contactInfo,
      image_url: this.#imageUrl,
      status: this.#status,
      is_flagged: this.#isFlagged,
      flag_reason: this.#flagReason,
      admin_notes: this.#adminNotes,
      category: this.#category,
      reporter: this.#reporter,
    };
  }
}

export class LostItem extends CampusItem {
  constructor(data = {}) {
    super({ ...data, item_type: 'lost' });
  }

  getTypeLabel() {
    return 'Lost Item';
  }

  getDateLabel() {
    return 'Lost On';
  }

  getActionLabel() {
    return 'Report That I Found This';
  }
}

export class FoundItem extends CampusItem {
  constructor(data = {}) {
    super({ ...data, item_type: 'found' });
  }

  getTypeLabel() {
    return 'Found Item';
  }

  getDateLabel() {
    return 'Found On';
  }

  getActionLabel() {
    return 'Request to Claim';
  }
}

export function createItemModel(rawItem) {
  if (!rawItem) return null;
  return rawItem.item_type === 'found' ? new FoundItem(rawItem) : new LostItem(rawItem);
}
