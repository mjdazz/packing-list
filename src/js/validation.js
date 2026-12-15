// Input validation utilities
//
// Documented in README.md and docs/ARCHITECTURE.md since 2.0 but never written.
// Its absence is why negative night counts reached the generator and why two of
// the three localStorage keys had no shape checking at all.

export const NIGHTS_MIN = 1;
export const NIGHTS_MAX = 365;

const CATEGORIES = Object.freeze([
  'clothing', 'personal', 'beach', 'sauna', 'hiking',
  'climbing', 'electronics', 'travel', 'accommodation', 'misc'
]);

/**
 * Clamp a value to an inclusive integer range.
 *
 * Note `parseInt(x) || fallback` is NOT equivalent: it maps 0 to the fallback
 * because 0 is falsy, while letting -3 through untouched.
 */
export function validateNumberInRange(value, min, max, fallback) {
  const parsed = typeof value === 'number' ? value : parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

export function validateNights(value) {
  return validateNumberInRange(value, NIGHTS_MIN, NIGHTS_MAX, 3);
}

export function validateRequired(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isValidCategory(category) {
  return CATEGORIES.includes(category);
}

/** Normalise a stored custom item, or return null if it is unusable. */
export function validateItemShape(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  if (!validateRequired(item.name)) return null;

  return {
    id: typeof item.id === 'string' && item.id ? item.id : crypto.randomUUID(),
    name: String(item.name).trim(),
    quantity: validateNumberInRange(item.quantity, 1, 999, 1),
    category: isValidCategory(item.category) ? item.category : 'misc',
    isCustom: true,
    createdAt: Number.isFinite(item.createdAt) ? item.createdAt : Date.now(),
    ...(Number.isFinite(item.updatedAt) ? { updatedAt: item.updatedAt } : {})
  };
}

/** Normalise a stored template, or return null if it is unusable. */
export function validateTemplateShape(template) {
  if (!template || typeof template !== 'object' || Array.isArray(template)) return null;
  if (!validateRequired(template.name)) return null;
  if (!template.formData || typeof template.formData !== 'object') return null;

  const customItems = Array.isArray(template.customItems)
    ? template.customItems.map(validateItemShape).filter(Boolean)
    : [];

  return {
    id: typeof template.id === 'string' && template.id ? template.id : crypto.randomUUID(),
    name: String(template.name).trim(),
    formData: template.formData,
    customItems,
    createdAt: Number.isFinite(template.createdAt) ? template.createdAt : Date.now(),
    ...(Array.isArray(template.checklistState)
      ? { checklistState: template.checklistState }
      : {})
  };
}

/**
 * Validate a persisted array, discarding entries that cannot be repaired.
 * Returns [] for anything that is not an array, which is the case the old
 * `JSON.parse` try/catch missed entirely (`"null"`, `"{}"` and `"5"` all parse).
 */
export function validateStoredArray(value, validateEntry) {
  if (!Array.isArray(value)) return [];
  return value.map(validateEntry).filter(Boolean);
}
