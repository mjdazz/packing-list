// HTML escaping utility
//
// Escapes quotes as well as angle brackets, because callers interpolate the
// result into quoted attribute values (aria-label, data-*). Using a text-node
// serializer here would leave `"` intact and allow attribute injection.
const HTML_ENTITIES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

export function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  return String(text).replace(/[&<>"']/g, char => HTML_ENTITIES[char]);
}
