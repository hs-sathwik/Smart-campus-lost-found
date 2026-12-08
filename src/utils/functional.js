/**
 * Functional Programming Utilities
 * All functions here are pure, deterministic, and avoid mutating input arrays or objects.
 */

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'near', 'from', 'that', 'this', 'have', 'was',
  'lost', 'found', 'item', 'campus', 'building', 'room', 'inside', 'color',
]);

/**
 * Pure predicate pipeline for filtering items without mutating the source array.
 */
export const filterItems = (items = [], filters = {}) => {
  const {
    searchQuery = '',
    categoryId = 'all',
    itemType = 'all',
    location = 'all',
    dateRange = 'all',
    status = 'all',
  } = filters;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const now = new Date();

  return items
    .filter((item) => (itemType === 'all' ? true : item.item_type === itemType))
    .filter((item) => (categoryId === 'all' ? true : item.category_id === categoryId))
    .filter((item) => (status === 'all' ? true : item.status === status))
    .filter((item) => {
      if (location === 'all') return true;
      return (item.location || '').toLowerCase().includes(location.toLowerCase());
    })
    .filter((item) => {
      if (dateRange === 'all' || !item.event_date) return true;
      const itemDate = new Date(item.event_date);
      const diffDays = (now.getTime() - itemDate.getTime()) / (1000 * 60 * 60 * 24);
      if (dateRange === '7d') return diffDays <= 7;
      if (dateRange === '30d') return diffDays <= 30;
      if (dateRange === '90d') return diffDays <= 90;
      return true;
    })
    .filter((item) => {
      if (!normalizedQuery) return true;
      const haystack = [
        item.title,
        item.description,
        item.location,
        item.category?.name,
        item.identifying_details,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return normalizedQuery
        .split(/\s+/)
        .every((term) => haystack.includes(term));
    });
};

/**
 * Pure sorting function returning a brand new sorted array.
 */
export const sortItems = (items = [], sortBy = 'newest') => {
  const sorters = {
    newest: (a, b) => new Date(b.created_at || b.event_date) - new Date(a.created_at || a.event_date),
    oldest: (a, b) => new Date(a.created_at || a.event_date) - new Date(b.created_at || b.event_date),
    title_asc: (a, b) => (a.title || '').localeCompare(b.title || ''),
    title_desc: (a, b) => (b.title || '').localeCompare(a.title || ''),
    event_recent: (a, b) => new Date(b.event_date) - new Date(a.event_date),
  };

  const comparator = sorters[sortBy] || sorters.newest;
  return [...items].sort(comparator);
};

/**
 * Pure reducer computing aggregate lost/found/recovered counts in a single pass.
 */
export const computeItemStats = (items = []) =>
  items.reduce(
    (acc, item) => ({
      total: acc.total + 1,
      lost: acc.lost + (item.item_type === 'lost' ? 1 : 0),
      found: acc.found + (item.item_type === 'found' ? 1 : 0),
      recovered: acc.recovered + (item.status === 'recovered' ? 1 : 0),
      pending: acc.pending + (item.status === 'pending' ? 1 : 0),
      approved: acc.approved + (item.status === 'approved' ? 1 : 0),
      flagged: acc.flagged + (item.is_flagged ? 1 : 0),
    }),
    { total: 0, lost: 0, found: 0, recovered: 0, pending: 0, approved: 0, flagged: 0 }
  );

/**
 * Pure aggregation grouping items by category name using reduce() and map().
 */
export const groupItemsByCategory = (items = []) => {
  const counts = items.reduce((acc, item) => {
    const categoryName = item.category?.name || 'Other';
    return {
      ...acc,
      [categoryName]: (acc[categoryName] || 0) + 1,
    };
  }, {});

  return Object.entries(counts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
};

/**
 * Pure monthly trend aggregator for Admin analytics charts.
 */
export const computeMonthlyTrend = (items = [], months = 6) => {
  const now = new Date();
  const buckets = Array.from({ length: months }, (_, idx) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - idx), 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    return { key, label, lost: 0, found: 0, recovered: 0 };
  });

  return buckets.map((bucket) => {
    const matching = items.filter((item) => {
      const dateStr = (item.created_at || item.event_date || '').slice(0, 7);
      return dateStr === bucket.key;
    });
    return {
      ...bucket,
      lost: matching.filter((i) => i.item_type === 'lost').length,
      found: matching.filter((i) => i.item_type === 'found').length,
      recovered: matching.filter((i) => i.status === 'recovered').length,
    };
  });
};

export const extractUniqueLocations = (items = []) =>
  [...new Set(items.map((item) => (item.location || '').trim()).filter(Boolean))].sort();

const tokenize = (text) =>
  (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));

/**
 * Pure similarity scorer for client-side instant duplicate/match detection.
 */
export const computeSimilarityScore = (draft, existing) => {
  const categoryScore =
    draft.category_id && existing.category_id === draft.category_id ? 0.25 : 0;

  const draftLoc = tokenize(draft.location);
  const existingLoc = new Set(tokenize(existing.location));
  const locOverlap = draftLoc.filter((t) => existingLoc.has(t)).length;
  const locationScore =
    draftLoc.length > 0 && existingLoc.size > 0
      ? 0.25 * (locOverlap / Math.max(draftLoc.length, existingLoc.size))
      : 0;

  const draftTokens = tokenize(`${draft.title || ''} ${draft.description || ''}`);
  const existingTokens = new Set(tokenize(`${existing.title || ''} ${existing.description || ''}`));
  const unionSize = new Set([...draftTokens, ...existingTokens]).size;
  const intersectionSize = [...new Set(draftTokens)].filter((t) =>
    existingTokens.has(t)
  ).length;
  const textScore = unionSize > 0 ? 0.5 * (intersectionSize / unionSize) : 0;

  return Number(Math.min(1, categoryScore + locationScore + textScore).toFixed(2));
};

export const findPotentialDuplicates = (draft, existingItems = [], threshold = 0.35) =>
  existingItems
    .map((item) => ({
      ...item,
      similarity: computeSimilarityScore(draft, item),
    }))
    .filter((item) => item.similarity >= threshold)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 4);
