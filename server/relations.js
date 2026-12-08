import { get } from './db.js';

const pick = (row, keys) => row && Object.fromEntries(keys.map((k) => [k, row[k]]));

const category = (id) => get('SELECT * FROM categories WHERE id = ?', id);
const profile = (id) => get('SELECT * FROM profiles WHERE id = ?', id);

export const withCategory = (item) => ({
  ...item,
  category: pick(category(item.category_id), ['id', 'name', 'slug', 'icon']),
});

export const withCategoryAndReporter = (item) => ({
  ...withCategory(item),
  reporter: pick(profile(item.user_id), ['id', 'full_name', 'role', 'department']),
});

export const forAdminItem = (item) => ({
  ...withCategory(item),
  reporter: pick(profile(item.user_id), ['id', 'full_name', 'email', 'role', 'department']),
});

export const forAdminClaim = (claim) => ({
  ...claim,
  item: pick(get('SELECT * FROM items WHERE id = ?', claim.item_id),
    ['id', 'title', 'item_type', 'location', 'status', 'identifying_details', 'user_id']),
  claimant: pick(profile(claim.claimant_id), ['id', 'full_name', 'email', 'role', 'campus_id', 'department']),
});

export const forMyClaim = (claim) => ({
  ...claim,
  item: pick(get('SELECT * FROM items WHERE id = ?', claim.item_id),
    ['id', 'title', 'item_type', 'location', 'status', 'image_url', 'event_date']),
});
