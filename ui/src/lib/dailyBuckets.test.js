import { test, expect, vi, afterEach } from 'vitest';
import { fillDailyCounts } from './dailyBuckets.js';

afterEach(() => {
  vi.useRealTimers();
});

test('zero-fills days with no rows, in chronological order, ending today', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-01-10T12:00:00Z'));

  const rows = [
    { day: '2026-01-10', count: 3 },
    { day: '2026-01-08', count: 1 },
  ];

  const result = fillDailyCounts(rows, 4);

  expect(result).toEqual([
    { date: '2026-01-07', count: 0 },
    { date: '2026-01-08', count: 1 },
    { date: '2026-01-09', count: 0 },
    { date: '2026-01-10', count: 3 },
  ]);
});

test('returns all zeros when there are no rows', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-01-10T12:00:00Z'));

  const result = fillDailyCounts([], 3);
  expect(result.every((r) => r.count === 0)).toBe(true);
  expect(result.length).toBe(3);
});
