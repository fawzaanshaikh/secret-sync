// Server timestamps are SQLite's datetime('now'): "YYYY-MM-DD HH:MM:SS" in UTC,
// with no timezone marker. Treat them as UTC explicitly, or every browser not
// in UTC renders the wrong relative time.
function parseServerDate(value) {
  const isoish = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`;
  return new Date(isoish);
}

export function timeAgo(value) {
  if (!value) return '';
  const seconds = Math.floor((Date.now() - parseServerDate(value).getTime()) / 1000);

  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  const years = Math.floor(months / 12);
  return `${years}y ago`;
}
