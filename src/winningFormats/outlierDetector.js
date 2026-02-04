function median(values) {
  const arr = (values || []).map((v) => Number(v)).filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (!arr.length) return 0;
  const mid = Math.floor(arr.length / 2);
  if (arr.length % 2 === 1) return arr[mid];
  return (arr[mid - 1] + arr[mid]) / 2;
}

function detectOutliers(videos, { multiplier = 2 } = {}) {
  const safe = Array.isArray(videos) ? videos : [];
  const med = median(safe.map((v) => v.views));
  const threshold = med * multiplier;

  const outliers = safe
    .filter((v) => Number(v.views || 0) > threshold)
    .map((v) => {
      const views = Number(v.views || 0);
      const ratio = med > 0 ? views / med : 0;
      return { ...v, ratio };
    })
    .sort((a, b) => (b.ratio || 0) - (a.ratio || 0));

  const outlierIds = new Set(outliers.map((o) => o.id));
  const nonOutliers = safe.filter((v) => !outlierIds.has(v.id));

  return {
    medianViews: med,
    thresholdViews: threshold,
    outliers,
    nonOutliers
  };
}

module.exports = {
  median,
  detectOutliers
};
