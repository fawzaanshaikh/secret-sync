// Backend only returns days with at least one change; zero-fill the rest so
// the chart always shows a full, continuous run of `days` calendar days
// (UTC, matching how created_at is stored and grouped server-side).
export function fillDailyCounts(rows, days) {
  const counts = new Map(rows.map((r) => [r.day, r.count]));
  const today = new Date();
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
    const key = d.toISOString().slice(0, 10);
    result.push({ date: key, count: counts.get(key) ?? 0 });
  }
  return result;
}
