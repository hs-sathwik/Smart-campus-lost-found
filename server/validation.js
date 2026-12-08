/**
 * Server-side validation and duplicate detection utilities for the local API server.
 */

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'near', 'from', 'that', 'this', 'have', 'was',
  'lost', 'found', 'item', 'campus', 'building', 'room', 'inside', 'color',
]);

export function sanitizeText(value, maxLength = 1000) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

export function validateItemPayload(body) {
  const errors = {};
  const title = sanitizeText(body?.title, 140);
  const itemType = sanitizeText(body?.item_type, 10).toLowerCase();
  const description = sanitizeText(body?.description, 2000);
  const identifyingDetails = sanitizeText(body?.identifying_details, 1000);
  const location = sanitizeText(body?.location, 200);
  const eventDate = sanitizeText(body?.event_date, 20);
  const contactInfo = sanitizeText(body?.contact_info, 160);
  const categoryId = sanitizeText(body?.category_id, 64);
  const imageUrl = sanitizeText(body?.image_url, 1000);

  if (title.length < 3) errors.title = 'Item name must be at least 3 characters.';
  if (!['lost', 'found'].includes(itemType)) errors.item_type = 'Invalid report type.';
  if (description.length < 10) errors.description = 'Description must be at least 10 characters.';
  if (location.length < 2) errors.location = 'Location is required.';
  if (!categoryId) errors.category_id = 'Category is required.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) errors.event_date = 'Valid date (YYYY-MM-DD) is required.';
  if (contactInfo.length < 3) errors.contact_info = 'Contact information is required.';

  if (imageUrl && !/^(https?:\/\/.+|\/uploads\/[\w-]+\.(jpg|png|webp|gif))$/i.test(imageUrl)) {
    errors.image_url = 'Invalid image URL.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: {
      title,
      item_type: itemType,
      description,
      identifying_details: identifyingDetails,
      location,
      event_date: eventDate,
      contact_info: contactInfo,
      category_id: categoryId,
      image_url: imageUrl,
    },
  };
}

export function tokenize(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));
}

export function computeDuplicateScore(candidate, existing) {
  let score = 0;

  if (candidate.category_id && existing.category_id === candidate.category_id) {
    score += 0.25;
  }

  const candLoc = tokenize(candidate.location);
  const existLoc = new Set(tokenize(existing.location));
  if (candLoc.length > 0 && existLoc.size > 0) {
    const locOverlap = candLoc.filter((t) => existLoc.has(t)).length;
    if (locOverlap > 0) {
      score += 0.25 * (locOverlap / Math.max(candLoc.length, existLoc.size));
    }
  }

  const candText = tokenize(`${candidate.title || ''} ${candidate.description || ''}`);
  const existText = new Set(tokenize(`${existing.title || ''} ${existing.description || ''}`));
  if (candText.length > 0 && existText.size > 0) {
    const union = new Set([...candText, ...existText]);
    let intersectionCount = 0;
    for (const token of new Set(candText)) {
      if (existText.has(token)) intersectionCount += 1;
    }
    const jaccard = intersectionCount / union.size;
    score += 0.5 * jaccard;
  }

  return Number(Math.min(1, score).toFixed(2));
}
