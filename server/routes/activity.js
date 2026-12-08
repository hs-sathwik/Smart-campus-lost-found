import { all, get, insert, run, transaction } from '../db.js';
import { currentProfile, requireUser } from '../auth.js';
import { HttpError } from '../http.js';
import { forMyClaim } from '../relations.js';
import { sanitizeText } from '../validation.js';

export const activityRoutes = [
  ['GET', '/api/claims', ({ req }) => {
    const me = requireUser(req);
    const claims = all('SELECT * FROM claim_requests WHERE claimant_id = ? ORDER BY created_at DESC', me.id);
    return [200, { claims: claims.map(forMyClaim) }];
  }],

  ['POST', '/api/claims', ({ req, body }) => {
    const me = requireUser(req);
    const itemId = sanitizeText(body.item_id, 64);
    const proof = sanitizeText(body.ownership_proof, 1500);
    const phone = sanitizeText(body.contact_phone, 80);
    if (!itemId || proof.length < 10 || phone.length < 5) {
      throw new HttpError(400, 'Item ID, detailed ownership proof (min 10 chars), and contact info are required.');
    }
    const item = get('SELECT * FROM items WHERE id = ?', itemId);
    if (!item) throw new HttpError(404, 'Item not found.');
    if (item.status !== 'approved') throw new HttpError(400, 'Only approved active items can be claimed.');
    if (item.user_id === me.id) throw new HttpError(400, 'You cannot submit a claim on your own report.');
    if (get('SELECT id FROM claim_requests WHERE item_id = ? AND claimant_id = ?', itemId, me.id)) {
      throw new HttpError(409, 'You have already submitted a claim request for this item.');
    }

    const claim = transaction(() => {
      const created = insert('claim_requests', {
        item_id: itemId, claimant_id: me.id, ownership_proof: proof, contact_phone: phone,
      });
      insert('notifications', {
        user_id: item.user_id,
        title: 'New Recovery Claim Submitted',
        message: `Someone submitted an ownership claim for "${item.title}". An administrator will review and verify ownership.`,
        type: 'claim',
        related_item_id: item.id,
      });
      insert('notifications', {
        user_id: me.id,
        title: 'Claim Request Received',
        message: `Your claim for "${item.title}" has been submitted. Campus administration will verify your ownership proof.`,
        type: 'claim',
        related_item_id: item.id,
      });
      return created;
    });
    return [201, { claim }];
  }],

  ['DELETE', '/api/claims/:id', ({ req, params }) => {
    const me = requireUser(req);
    const claim = get('SELECT * FROM claim_requests WHERE id = ?', params.id);
    if (!claim) throw new HttpError(404, 'Claim request not found.');
    if (me.role !== 'admin' && (claim.claimant_id !== me.id || claim.status !== 'pending')) {
      throw new HttpError(403, 'Only your own pending claims can be withdrawn.');
    }
    run('DELETE FROM claim_requests WHERE id = ?', claim.id);
    return [200, { deleted: true }];
  }],

  ['GET', '/api/notifications', ({ req }) => {
    const me = requireUser(req);
    return [200, {
      notifications: all('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50', me.id),
    }];
  }],

  ['PATCH', '/api/notifications', ({ req, body }) => {
    const me = requireUser(req);
    if (body.markAll) {
      run('UPDATE notifications SET is_read = 1 WHERE user_id = ?', me.id);
    } else if (body.id) {
      run('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', body.id, me.id);
    } else {
      throw new HttpError(400, 'Notification ID or markAll is required.');
    }
    return [200, { updated: true }];
  }],

  ['POST', '/api/contact', ({ req, body }) => {
    const name = sanitizeText(body.name, 100);
    const email = sanitizeText(body.email, 160);
    const subject = sanitizeText(body.subject, 160);
    const message = sanitizeText(body.message, 3000);
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || subject.length < 3 || message.length < 10) {
      throw new HttpError(400, 'Please enter a valid name, email, subject, and message (at least 10 characters).');
    }
    const record = insert('contact_messages', {
      name, email, subject, message, user_id: currentProfile(req)?.id ?? null,
    });
    return [201, { submitted: true, record }];
  }],
];
