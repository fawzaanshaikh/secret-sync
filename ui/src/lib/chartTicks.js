// Rounds a max data value up to a "nice" integer tick scale (1/2/5/10x a power
// of ten), so a y-axis reads 0/2/4/6 or 0/5/10 instead of an arbitrary max like
// "0 / 7". Counts here are always whole numbers, so ticks are too.
//
// With no data at all (every day is 0), falls back to a default 0..tickCount
// scale instead of a lone "0" tick, so the axis still reads as a scale rather
// than a single meaningless marker.
export function niceTicks(maxValue, tickCount = 4) {
  const effectiveMax = maxValue > 0 ? maxValue : tickCount;
  const rawStep = effectiveMax / tickCount;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const residual = rawStep / magnitude;

  let step;
  if (residual > 5) step = 10 * magnitude;
  else if (residual > 2) step = 5 * magnitude;
  else if (residual > 1) step = 2 * magnitude;
  else step = magnitude;
  step = Math.max(1, Math.round(step));

  const niceMax = Math.ceil(effectiveMax / step) * step;
  const ticks = [];
  for (let t = 0; t <= niceMax; t += step) ticks.push(t);
  return ticks;
}
