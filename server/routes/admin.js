import { all, get, insert, run, transaction, update } from '../db.js';
import { requireAdmin, revokeAllForUser } from '../auth.js';
import { HttpError } from '../http.js';
import { forAdminClaim, forAdminItem } from '../relations.js';
import { sanitizeText } from '../validation.js';

const STATUS_NOTICES = {
  approved: ['approval', 'Report Approved & Published', (t) => `Good news! Your report "${t}" has been approved and is now visible on Browse Items.`],
  rejected: ['rejection', 'Report Rejected', (t, note) => `Your report "${t}" was rejected by an administrator.${note ? ` Note: ${note}` : ''}`],
  recovered: ['recovery', 'Item Marked as Recovered', (t) => `Your item "${t}" has been marked as successfully recovered!`],
  pending: ['system', 'Report Status Updated', (t) => `Your report "${t}" status changed to pending.`],
};

export const adminRoutes = [
  ['GET', '/api/admin/overview', ({ req }) => {
    requireAdmin(req);
    const users = all('SELECT * FROM profiles ORDER BY created_at DESC');
    const items = all('SELECT * FROM items ORDER BY created_at DESC').map(forAdminItem);
    const claims = all('SELECT * FROM claim_requests ORDER BY created_at DESC').map(forAdminClaim);
    return [200, {
      summary: {
        totalUsers: users.length,
        totalLost: items.filter((i) => i.item_type === 'lost').length,
        totalFound: items.filter((i) => i.item_type === 'found').length,
        pendingApprovals: items.filter((i) => i.status === 'pending').length,
        recoveredItems: items.filter((i) => i.status === 'recovered').length,
        flaggedReports: items.filter((i) => i.is_flagged).length,
        pendingClaims: claims.filter((c) => c.status === 'pending').length,
      },
      users, items, claims,
      categories: all('SELECT * FROM categories ORDER BY name'),
    }];
  }],

  ['PATCH', '/api/admin/items/:id', ({ req, params, body }) => {
    requireAdmin(req);
    const item = get('SELECT * FROM items WHERE id = ?', params.id);
    if (!item) throw new HttpError(404, 'Item report not found.');

    const { status } = body;
    const updates = {};
    if (Object.hasOwn(STATUS_NOTICES, status)) {
      updates.status = status;
      if (status === 'recovered') updates.recovered_at = new Date().toISOString();
    }
    if (body.admin_notes !== undefined) updates.admin_notes = sanitizeText(body.admin_notes, 500);
    if (body.clear_flag === true) {
      updates.is_flagged = false;
      updates.flag_reason = '';
    } else if (typeof body.is_flagged === 'boolean') {
      updates.is_flagged = body.is_flagged;
    }
    const updated = update('items', item.id, updates);

    if (updates.status && updates.status !== item.status) {
      const [type, title, message] = STATUS_NOTICES[updates.status];
      insert('notifications', {
        user_id: item.user_id, title, type, related_item_id: item.id,
        message: message(item.title, updates.admin_notes),
      });
    }
    return [200, { item: updated }];
  }],

  ['DELETE', '/api/admin/items/:id', ({ req, params }) => {
    requireAdmin(req);
    run('DELETE FROM items WHERE id = ?', params.id);
    return [200, { deleted: true }];
  }],

  ['PATCH', '/api/admin/claims/:id', ({ req, params, body }) => {
    const admin = requireAdmin(req);
    const { decision } = body;
    if (!['verified', 'rejected'].includes(decision)) {
      throw new HttpError(400, 'Decision must be verified or rejected.');
    }
    const claim = get('SELECT * FROM claim_requests WHERE id = ?', params.id);
    if (!claim) throw new HttpError(404, 'Claim request not found.');
    const item = get('SELECT * FROM items WHERE id = ?', claim.item_id);
    const notes = sanitizeText(body.reviewer_notes, 500);
    const notify = (userId, type, title, message) =>
      insert('notifications', { user_id: userId, type, title, message, related_item_id: item.id });

    const updated = transaction(() => {
      const result = update('claim_requests', claim.id, {
        status: decision, reviewer_id: admin.id, reviewer_notes: notes,
      });
      if (decision === 'verified') {
        update('items', item.id, { status: 'recovered', recovered_at: new Date().toISOString() });
        run(
          `UPDATE claim_requests SET status = 'rejected', reviewer_id = ?, reviewer_notes = ?
           WHERE item_id = ? AND id <> ? AND status = 'pending'`,
          admin.id, 'Another claimant passed ownership verification.', item.id, claim.id
        );
        notify(claim.claimant_id, 'recovery', 'Ownership Verified — Item Ready for Pickup',
          `Your ownership claim for "${item.title}" has been verified!${notes ? ` Pickup note: ${notes}` : ''}`);
        notify(item.user_id, 'recovery', 'Item Successfully Recovered',
          `Ownership of "${item.title}" has been verified and the item is now marked recovered.`);
      } else {
        notify(claim.claimant_id, 'rejection', 'Claim Request Rejected',
          `Your claim for "${item.title}" could not be verified.${notes ? ` Reason: ${notes}` : ''}`);
      }
      return result;
    });
    return [200, { claim: updated }];
  }],

  ['PATCH', '/api/admin/users', ({ req, body }) => {
    const admin = requireAdmin(req);
    const { user_id: userId, role, is_active: isActive } = body;
    if (!userId) throw new HttpError(400, 'user_id is required.');
    if (userId === admin.id && isActive === false) {
      throw new HttpError(400, 'You cannot suspend your own administrator account.');
    }
    const updates = {};
    if (['student', 'faculty', 'admin'].includes(role)) updates.role = role;
    if (typeof isActive === 'boolean') updates.is_active = isActive;
    if (!Object.keys(updates).length) throw new HttpError(400, 'No valid profile updates specified.');

    const user = update('profiles', userId, updates);
    if (!user) throw new HttpError(404, 'User not found.');
    if (isActive === false) revokeAllForUser(userId);
    return [200, { user }];
  }],
];
