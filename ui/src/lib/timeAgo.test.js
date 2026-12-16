import { test, expect, vi, afterEach } from 'vitest';
import { timeAgo } from './timeAgo.js';

afterEach(() => {
  vi.useRealTimers();
});

test('formats recent seconds as "just now"', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-01-01T12:00:30Z'));
  expect(timeAgo('2026-01-01 12:00:00')).toBe('just now');
});

test('formats minutes, hours, and days', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-01-01T12:00:00Z'));
  expect(timeAgo('2026-01-01 11:55:00')).toBe('5m ago');
  expect(timeAgo('2026-01-01 09:00:00')).toBe('3h ago');
  expect(timeAgo('2025-12-30 12:00:00')).toBe('2d ago');
});

test('treats the SQLite timestamp as UTC regardless of local timezone', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-01-01T00:10:00Z'));
  // 10 minutes before "now" in UTC, not 10 minutes plus some local offset.
  expect(timeAgo('2026-01-01 00:00:00')).toBe('10m ago');
});

test('returns an empty string for a falsy value', () => {
  expect(timeAgo(null)).toBe('');
  expect(timeAgo(undefined)).toBe('');
});
