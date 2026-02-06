function median(values) {
  const arr = (values || []).map((v) => Number(v)).filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (!arr.length) return 0;
  const mid = Math.floor(arr.length / 2);
  if (arr.length % 2 === 1) return arr[mid];
  return (arr[mid - 1] + arr[mid]) / 2;
}

function mean(values) {
  const arr = (values || []).map((v) => Number(v)).filter((v) => Number.isFinite(v));
  if (!arr.length) return 0;
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

// Detect outliers relative to a baseline (median by default).
// opts:
// - multiplier: outlier threshold = baseline * multiplier
// - baseline: 'median' | 'mean'
function detectOutliers(videos, { multiplier = 2, baseline = 'median' } = {}) {
  const safe = Array.isArray(videos) ? videos : [];

  const viewsArr = safe.map((v) => v.views);
  const base = baseline === 'mean' ? mean(viewsArr) : median(viewsArr);
  const threshold = base * multiplier;

  const outliers = safe
    .filter((v) => Number(v.views || 0) >= threshold)
    .map((v) => {
      const views = Number(v.views || 0);
      const ratio = base > 0 ? views / base : 0;
      return { ...v, ratio };
    })
    .sort((a, b) => (b.ratio || 0) - (a.ratio || 0));

  const outlierIds = new Set(outliers.map((o) => o.id));
  const nonOutliers = safe.filter((v) => !outlierIds.has(v.id));

  return {
    baseline,
    baselineViews: base,
    medianViews: median(viewsArr),
    meanViews: mean(viewsArr),
    thresholdViews: threshold,
    outliers,
    nonOutliers
  };
}

module.exports = {
  median,
  mean,
  detectOutliers
};
