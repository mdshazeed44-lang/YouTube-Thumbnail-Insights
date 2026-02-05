function pct(n) {
  if (!Number.isFinite(n)) return null;
  return `${Math.round(n)}%`;
}

function formatStyleHighlights(fp = {}) {
  const avgLen = Number(fp.avgLength);
  const avgWords = Number(fp.avgWords);
  const numbers = Number(fp.usesNumbersPct);
  const questions = Number(fp.usesQuestionsPct);
  const emoji = Number(fp.usesEmojiPct);
  const caps = Number(fp.usesAllCapsPct);

  const parts = [];
  if (Number.isFinite(avgLen)) parts.push(`avg ${Math.round(avgLen)} chars`);
  if (Number.isFinite(avgWords)) parts.push(`avg ${Math.round(avgWords)} words`);

  const traits = [];
  if (Number.isFinite(numbers)) traits.push(`${pct(numbers)} use numbers`);
  if (Number.isFinite(questions)) traits.push(`${pct(questions)} ask questions`);
  if (Number.isFinite(emoji)) traits.push(`${pct(emoji)} include emoji`);
  if (Number.isFinite(caps)) traits.push(`${pct(caps)} include ALL-CAPS emphasis`);

  if (traits.length) parts.push(traits.join(', '));

  if (!parts.length) return 'Not enough data to infer a consistent title style.';
  return parts.join(' • ');
}

function buildExecutiveSummary({ channel, winningFormats, creatorFingerprint, opportunities } = {}) {
  const topFormats = (Array.isArray(winningFormats) ? winningFormats : [])
    .slice(0, 3)
    .map((f) => f && f.pattern)
    .filter(Boolean);

  const ops = Array.isArray(opportunities) ? opportunities : [];
  const topOp = ops[0] || null;

  const topOpportunity = topOp ? {
    video: {
      id: topOp.video && topOp.video.id,
      title: topOp.video && topOp.video.title
    },
    currentViews: topOp.video && topOp.video.views,
    potentialGain: (topOp.performance && topOp.performance.potentialGainX)
      ? `${topOp.performance.potentialGainX}x`
      : null
  } : null;

  const quickWins = ops.slice(0, 3).map((o) => {
    const best = Array.isArray(o.suggestions) ? o.suggestions[0] : null;
    return {
      videoId: o.video && o.video.id,
      currentTitle: o.video && o.video.title,
      suggestedTitle: best && (best.title || best.suggestedTitle || best),
      expectedLift: (o.performance && o.performance.potentialGainX) ? `${o.performance.potentialGainX}x` : null
    };
  }).filter((x) => x.videoId && x.suggestedTitle);

  const styleHighlights = formatStyleHighlights(creatorFingerprint);

  const channelName = channel && channel.name ? channel.name : 'Channel';

  const narrative = {
    headline: `${channelName} full audit`,
    bullets: [
      topFormats.length ? `Your top ${topFormats.length} winning formats are: ${topFormats.join(', ')}` : 'No clear winning formats detected (insufficient signal).',
      `Your style: ${styleHighlights}`,
      `Found ${ops.length} videos with untapped potential${topOpportunity && topOpportunity.video && topOpportunity.video.title ? ` — top opportunity: "${topOpportunity.video.title}" could gain ~${topOpportunity.potentialGain || '?x'} views` : '.'}`,
      quickWins.length ? `Quick wins (easy title changes): ${quickWins.map((q) => `"${q.suggestedTitle}"`).slice(0, 3).join(' • ')}` : 'Quick wins: none surfaced (no strong title-weakness opportunities found).'
    ]
  };

  return {
    topFormats,
    styleHighlights,
    topOpportunity,
    quickWins,
    narrative
  };
}

module.exports = {
  buildExecutiveSummary
};
