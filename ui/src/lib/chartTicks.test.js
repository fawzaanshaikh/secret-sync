import { test, expect } from 'vitest';
import { niceTicks } from './chartTicks.js';

test('falls back to a default 0..tickCount scale when there is no data', () => {
  expect(niceTicks(0)).toEqual([0, 1, 2, 3, 4]);
});

test('rounds a small max up to a clean step', () => {
  expect(niceTicks(3)).toEqual([0, 1, 2, 3]);
  expect(niceTicks(7)).toEqual([0, 2, 4, 6, 8]);
});

test('scales to 5s and 10s for larger values', () => {
  expect(niceTicks(23)).toEqual([0, 10, 20, 30]);
  expect(niceTicks(48)).toEqual([0, 20, 40, 60]);
});

test('ticks always start at 0 and reach at least the max value', () => {
  const ticks = niceTicks(17);
  expect(ticks[0]).toBe(0);
  expect(ticks[ticks.length - 1]).toBeGreaterThanOrEqual(17);
});
