// Shared by the readout and the optional grid experiment.
export const LATER = 6000;
export const SPAN = 400;
export const kind = r => r > 0.03 ? 'exponential divergence' : r < -0.01 ? 'converging' : 'weak or negligible divergence';
const signed = r => (r > 0 ? '+' : '') + r.toFixed(3);

export function disagree(first, later) {
  return Number.isFinite(first) && Number.isFinite(later) &&
    kind(first) !== kind(later) && Math.abs(later - first) > 0.03;
}

export function growthText(first, later, dampedDriven) {
  if (!Number.isFinite(first)) return 'unavailable';
  if (!disagree(first, later)) return signed(first) + ' ' + kind(first);
  const note = dampedDriven ? 'possible transient' : 'growth varies over time';
  return signed(first) + ' at first, ' + signed(later) + ' later · ' + note;
}
