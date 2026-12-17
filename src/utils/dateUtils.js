// The API sends UTC; these show and compare dates in the visitor's time zone.
export const formatDateTime = (value, language) =>
  value
    ? new Date(value).toLocaleString(language === 'kh' ? 'km-KH' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' })
    : '—';

/** Local date as "2026-12-17", like an <input type="date">. */
export const toDateInput = (value = new Date()) => new Date(value).toLocaleDateString('en-CA');
