import { all, get, insert, run, update } from '../db.js';
import { currentProfile, requireUser } from '../auth.js';
import { HttpError } from '../http.js';
import { withCategory, withCategoryAndReporter } from '../relations.js';
import { computeDuplicateScore, sanitizeText, validateItemPayload } from '../validation.js';

function matchesFor(candidate, limit, threshold, top) {
  return all(
    "SELECT * FROM items WHERE status IN ('pending','approved') ORDER BY created_at DESC LIMIT ?", limit
  )
    .map((item) => ({
      id: item.id, title: item.title, description: item.description, location: item.location,
      category_id: item.category_id, item_type: item.item_type, event_date: item.event_date,
      status: item.status, category: withCategory(item).category,
      similarity: computeDuplicateScore(candidate, item),
    }))
    .filter((m) => m.similarity >= threshold)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, top);
}

const findItem = (id) => {
  const item = get('SELECT * FROM items WHERE id = ?', id);
  if (!item) throw new HttpError(404, 'Item not found.');
  return item;
};

export const itemRoutes = [
  ['GET', '/api/stats', () => {
    const count = (where) => get(`SELECT COUNT(*) AS n FROM items WHERE ${where}`).n;
    return [200, { stats: {
      total_lost: count("item_type = 'lost' AND status IN ('approved','recovered')"),
      total_found: count("item_type = 'found' AND status IN ('approved','recovered')"),
      total_recovered: count("status = 'recovered'"),
      active_listings: count("status = 'approved'"),
    } }];
  }],

  ['GET', '/api/items', ({ query }) => {
    const where = [query.includeRecovered === 'true' ? "status IN ('approved','recovered')" : "status = 'approved'"];
    const params = [];
    if (['lost', 'found'].includes(query.type)) { where.push('item_type = ?'); params.push(query.type); }
    if (query.category) { where.push('category_id = ?'); params.push(query.category); }
    if (query.q?.trim()) {
      where.push('(title LIKE ? OR description LIKE ? OR location LIKE ?)');
      params.push(...Array(3).fill(`%${query.q.trim()}%`));
    }
    const items = all(`SELECT * FROM items WHERE ${where.join(' AND ')} ORDER BY created_at DESC`, ...params);
    return [200, { items: items.map(withCategoryAndReporter) }];
  }],

  ['GET', '/api/my-items', ({ req }) => {
    const me = requireUser(req);
    const items = all('SELECT * FROM items WHERE user_id = ? ORDER BY created_at DESC', me.id);
    return [200, { items: items.map(withCategory) }];
  }],

  ['POST', '/api/items/check-duplicates', ({ body }) => {
    const candidate = {
      title: sanitizeText(body.title, 140),
      description: sanitizeText(body.description, 2000),
      location: sanitizeText(body.location, 200),
      category_id: sanitizeText(body.category_id, 64),
    };
    return [200, { matches: matchesFor(candidate, 100, 0.35, 5) }];
  }],

  ['POST', '/api/items', ({ req, body }) => {
    const me = requireUser(req);
    const { isValid, errors, data } = validateItemPayload(body);
    if (!isValid) throw new HttpError(400, 'Validation failed.', { fields: errors });

    const potentialDuplicates = matchesFor(data, 60, 0.42, 3);
    const item = insert('items', { ...data, user_id: me.id, status: 'pending' });
    insert('notifications', {
      user_id: me.id,
      title: 'Report Submitted for Review',
      message: `Your ${data.item_type} item report "${data.title}" was submitted and is awaiting administrator approval.`,
      type: 'system',
      related_item_id: item.id,
    });
    return [201, { item: withCategory(item), potentialDuplicates }];
  }],

  ['GET', '/api/items/:id', ({ req, params }) => {
    const item = findItem(params.id);
    if (!['approved', 'recovered'].includes(item.status)) {
      const me = currentProfile(req);
      if (!me || (me.id !== item.user_id && me.role !== 'admin')) {
        throw new HttpError(403, 'This report is not publicly visible.');
      }
    }
    return [200, { item: withCategoryAndReporter(item) }];
  }],

  ['PATCH', '/api/items/:id', ({ req, params, body }) => {
    const me = requireUser(req);

    if (body.action === 'flag') {
      const reason = sanitizeText(body.flag_reason, 500);
      if (reason.length < 5) throw new HttpError(400, 'Flag reason must be at least 5 characters.');
      const item = findItem(params.id);
      if (item.status !== 'approved') throw new HttpError(404, 'Approved item not found.');
      return [200, {
        item: update('items', item.id, { is_flagged: true, flag_reason: reason, flagged_by: me.id }),
        message: 'Report flagged for admin review.',
      }];
    }

    const item = findItem(params.id);
    const isAdmin = me.role === 'admin';
    if (!isAdmin && item.user_id !== me.id) throw new HttpError(403, 'Not authorized to edit this report.');
    if (!isAdmin && !['pending', 'approved'].includes(item.status)) {
      throw new HttpError(400, 'Recovered or rejected items cannot be edited.');
    }

    // Allow-list: owners can never change status, flags or admin notes.
    const limits = { title: 140, description: 2000, location: 200, event_date: 20, contact_info: 160, category_id: 64 };
    const updates = {};
    for (const [key, max] of Object.entries(limits)) {
      if (body[key]) updates[key] = sanitizeText(body[key], max);
    }
    if (body.identifying_details !== undefined) {
      updates.identifying_details = sanitizeText(body.identifying_details, 1000);
    }
    return [200, { item: update('items', item.id, updates) }];
  }],

  ['DELETE', '/api/items/:id', ({ req, params }) => {
    const me = requireUser(req);
    const item = findItem(params.id);
    if (me.role !== 'admin') {
      if (item.user_id !== me.id) throw new HttpError(403, 'Not authorized to delete this report.');
      if (item.status === 'recovered') throw new HttpError(400, 'Recovered items cannot be deleted.');
    }
    run('DELETE FROM items WHERE id = ?', item.id);
    return [200, { deleted: true }];
  }],
];
