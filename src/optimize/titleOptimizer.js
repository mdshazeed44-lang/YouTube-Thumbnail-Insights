const { analyzeHook } = require('../hooks/hookAnalyzer');
const { detectWinningFormatsFromChannel } = require('../winningFormats');
const { fetchChannelVideos } = require('../winningFormats/channelFetcher');
const { extractFingerprintWithCache } = require('../creator_fingerprint');
const { generateABVariants } = require('../abTest/titleVariants');
const { extractTopics } = require('../topicExtractor');

function clamp01(n) {
  if (typeof n !== 'number' || Number.isNaN(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function normalizeSpaces(s) {
  return String(s || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasNumber(title) {
  return /\d/.test(String(title || ''));
}

function hasTimeframe(title) {
  return /\b\d+\s*(seconds?|secs?|minutes?|mins?|hours?|days?|weeks?|months?|years?)\b/i.test(String(title || ''));
}

function mobileClip(title, maxChars = 58) {
  const t = normalizeSpaces(title);
  if (t.length <= maxChars) return t;
  const slice = t.slice(0, maxChars);
  const lastSpace = slice.lastIndexOf(' ');
  const clipped = lastSpace > 22 ? slice.slice(0, lastSpace) : slice;
  return clipped.replace(/[\s\-–—:|]+$/g, '').trim() + '...';
}

function inferTopicFromInputs({ title, topic, transcript }) {
  const explicit = typeof topic === 'string' ? topic.trim() : '';
  if (explicit) return explicit;

  const tr = typeof transcript === 'string' ? transcript.trim() : '';
  if (tr) {
    const t = extractTopics(tr);
    const picked = (t && (t.mainTopic || (Array.isArray(t.entities) && t.entities[0]) || (Array.isArray(t.keywords) && t.keywords[0]))) || '';
    if (picked) return picked;
  }

  // fallback: use title (but strip common openers)
  const raw = normalizeSpaces(title);
  return raw
    .replace(/^how\s+to\s+/i, '')
    .replace(/^i\s+(tried|tested|spent|built|bought|quit|started)\s+/i, '')
    .replace(/^my\s+/i, '')
    .trim();
}

function titleCaseLoosely(s) {
  const str = normalizeSpaces(s);
  if (!str) return '';
  const hasUpper = /[A-Z]/.test(str);
  if (hasUpper) return str;
  return str
    .split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

function mapIssues(originalTitle, hookAnalysis) {
  const issues = new Set();
  const t = normalizeSpaces(originalTitle);
  const hook = hookAnalysis && hookAnalysis.hook ? hookAnalysis.hook : {};

  if (t.length < 28) issues.add('short');
  if (t.length > 72) issues.add('too_long');

  if (!hasNumber(t) && !hasTimeframe(t) && (!hook.specifics || hook.specifics.length === 0)) issues.add('no_specifics');

  if (hook && typeof hook.specificityScore === 'number' && hook.specificityScore < 0.45) issues.add('too_generic');

  if (hook && hook.hookType === 'other') issues.add('unclear_format');

  if (hookAnalysis && typeof hookAnalysis.score === 'number' && hookAnalysis.score < 0.55) issues.add('weak_hook');

  return Array.from(issues);
}

function expectedLiftFromDelta(delta) {
  if (delta >= 0.22) return '2-3x';
  if (delta >= 0.14) return '1.5-2x';
  if (delta >= 0.08) return '1.2-1.5x';
  if (delta >= 0.04) return '1.1-1.2x';
  return '1.05-1.1x';
}

function styleMatchScore(title, fingerprint) {
  if (!fingerprint || typeof fingerprint !== 'object') return 0.5;

  // Compare: length and usage habits.
  const t = String(title || '');
  const len = t.length;
  const hasNums = hasNumber(t);
  const hasCapsWord = t.split(/\s+/).some((w) => {
    const cleaned = String(w).replace(/[^A-Za-z]/g, '');
    return cleaned.length >= 3 && cleaned === cleaned.toUpperCase();
  });
  const hasEmoji = /[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{1F600}-\u{1F64F}]/u.test(t);

  // length closeness: within 10 chars of avg => strong.
  const avg = typeof fingerprint.avg_length_chars === 'number' ? fingerprint.avg_length_chars : null;
  let lenScore = 0.55;
  if (avg !== null) {
    const d = Math.abs(len - avg);
    if (d <= 8) lenScore = 0.95;
    else if (d <= 15) lenScore = 0.82;
    else if (d <= 25) lenScore = 0.7;
    else lenScore = 0.58;
  }

  // Habit match scores: if creator often uses it, it's ok; if rarely uses it, penalize.
  const pctNums = typeof fingerprint.pct_with_numbers === 'number' ? fingerprint.pct_with_numbers : 50;
  const pctCaps = typeof fingerprint.pct_all_caps === 'number' ? fingerprint.pct_all_caps : 50;
  const pctEmoji = typeof fingerprint.pct_with_emoji === 'number' ? fingerprint.pct_with_emoji : 50;

  const habit = (present, pct) => {
    if (pct >= 55) return present ? 0.9 : 0.55;
    if (pct <= 15) return present ? 0.55 : 0.9;
    return 0.75;
  };

  const numsScore = habit(hasNums, pctNums);
  const capsScore = habit(hasCapsWord, pctCaps);
  const emojiScore = habit(hasEmoji, pctEmoji);

  return clamp01(0.45 * lenScore + 0.25 * numsScore + 0.2 * capsScore + 0.1 * emojiScore);
}

function buildCandidate(title, { originalScore, fingerprint }) {
  const analysis = analyzeHook(title);
  const styleScore = styleMatchScore(title, fingerprint);

  // Primary score comes from hook analyzer (already includes mobile factors).
  // Add small weight for style match to avoid "alien" suggestions when channel provided.
  const combined = clamp01(0.88 * analysis.score + 0.12 * styleScore);

  const delta = combined - (typeof originalScore === 'number' ? originalScore : 0);

  const confidence = clamp01(0.55 + 0.6 * Math.max(0, delta) + 0.15 * (styleScore - 0.5));

  return {
    title: normalizeSpaces(title),
    _meta: {
      hookScore: analysis.score,
      styleScore,
      combinedScore: combined,
      delta
    },
    expectedLift: expectedLiftFromDelta(delta),
    confidence: +confidence.toFixed(2)
  };
}

function dedupeTitles(items) {
  const seen = new Set();
  const out = [];
  for (const it of items) {
    const t = normalizeSpaces(it && it.title);
    if (!t) continue;
    const key = t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...it, title: t });
  }
  return out;
}

function fillWinningPattern(pattern, { topic, originalTitle }) {
  const p = String(pattern || '').trim();
  if (!p) return null;

  // Avoid injecting money/percent if original didn't contain it.
  if (/\[Money\]/i.test(p) && !/\$|€|£/.test(originalTitle)) return null;
  if (/\[Percent\]/i.test(p) && !/%/.test(originalTitle)) return null;

  const prettyTopic = titleCaseLoosely(topic);
  const hasDur = /\[Duration\]/i.test(p);
  const hasNum = /\[Number\]/i.test(p);

  // pick conservative defaults
  const days = 30;
  const n = 7;

  return p
    .replace(/\[Proper\]|\[X\]/gi, prettyTopic || titleCaseLoosely(originalTitle))
    .replace(/\[Duration\]/gi, `${days} Days`)
    .replace(/\[Number\]/gi, String(n))
    .replace(/\[Year\]/gi, String(new Date().getFullYear()))
    .replace(/\s+/g, ' ')
    .trim();
}

function quickFixFromAnalysis({ originalTitle, hookAnalysis, topic }) {
  const t = normalizeSpaces(originalTitle);
  const hook = hookAnalysis && hookAnalysis.hook ? hookAnalysis.hook : {};

  // If title is super short/generic, add a safe credibility kicker.
  if (t.length < 28 || (hook && hook.specificityScore < 0.45)) {
    const prettyTopic = titleCaseLoosely(topic);
    if (/^my\b/i.test(t)) return `${t} (That Actually Works)`;
    if (prettyTopic && prettyTopic.length <= 44) return `${prettyTopic} (That Actually Works)`;
    return `${t} (That Actually Works)`;
  }

  // If it's an "I tried" without outcome, add outcome line.
  if (/^i\s+(tried|tested|spent|built|bought|quit|started)\b/i.test(t) && !/what happened|here\s*(’|'|)s\s+what\s+happened/i.test(t)) {
    return `${t} — Here’s What Happened`;
  }

  // Otherwise: clip for mobile.
  return mobileClip(t, 58);
}

async function optimizeTitle(title, opts = {}) {
  const originalTitle = normalizeSpaces(title);
  if (!originalTitle) throw new Error('title is required');

  const { channelUrl, transcript } = opts || {};

  const topic = inferTopicFromInputs({ title: originalTitle, topic: opts.topic, transcript });

  // 1) Hook analysis
  const hookAnalysis = analyzeHook(originalTitle);
  const originalScore = hookAnalysis.score;

  // 2) Channel signals (optional)
  let winningFormats = null;
  let fingerprint = null;
  let channelWarnings = [];

  if (channelUrl && typeof channelUrl === 'string' && channelUrl.trim()) {
    // Winning formats
    try {
      winningFormats = await detectWinningFormatsFromChannel(channelUrl.trim(), { topN: 5, maxVideos: 120 });
      channelWarnings = Array.isArray(winningFormats.warnings) ? winningFormats.warnings : [];
    } catch (e) {
      channelWarnings = [{ type: 'warning', stage: 'winning_formats', message: e && e.message ? e.message : String(e) }];
    }

    // Fingerprint
    try {
      const { videos } = await fetchChannelVideos(channelUrl.trim(), { maxVideos: 120 });
      const titles = (videos || []).map((v) => v.title).filter(Boolean);
      fingerprint = extractFingerprintWithCache(titles).fingerprint;
    } catch (e) {
      // non-fatal
    }
  }

  // 3) Candidate generation
  const prettyTopic = titleCaseLoosely(topic);
  const candidates = [];

  // a) Reuse A/B generator as a strong baseline (topic-driven)
  if (prettyTopic) {
    try {
      const ab = generateABVariants(prettyTopic, {
        transcript: typeof transcript === 'string' ? transcript : undefined,
        // seed only; doesn't need to be a real fingerprint
        creatorFingerprint: channelUrl ? String(channelUrl) : undefined
      });

      if (ab && ab.variants && ab.variants.A && ab.variants.A.title) {
        candidates.push({
          title: ab.variants.A.title,
          changes: ['reframed_as_proven_hook', 'added_outcome_hint']
        });
      }
      if (ab && ab.variants && ab.variants.B && ab.variants.B.title) {
        candidates.push({
          title: ab.variants.B.title,
          changes: ['reframed_as_proven_hook', 'added_structure']
        });
      }
    } catch {
      // ignore
    }
  }

  // b) Hook-driven repairs (specificity + outcome)
  const origHasNum = hasNumber(originalTitle);
  const origHasTime = hasTimeframe(originalTitle);

  if (!origHasNum && !origHasTime) {
    if (/^my\b/i.test(originalTitle)) {
      candidates.push({
        title: originalTitle.replace(/^my\b/i, 'My 5AM') + ' (That Actually Works)',
        changes: ['added_time_specificity', 'added_credibility_kicker']
      });
    } else if (/^how\s+to\b/i.test(originalTitle)) {
      candidates.push({
        title: originalTitle.replace(/^how\s+to\b/i, 'How to') + ' in 10 Minutes',
        changes: ['added_timeframe', 'kept_howto_frame']
      });
    } else if (/^i\b/i.test(originalTitle)) {
      candidates.push({
        title: `${originalTitle} — Here’s What Happened`,
        changes: ['added_outcome_hint']
      });
    } else if (prettyTopic) {
      candidates.push({
        title: `I Tried ${prettyTopic} for 30 Days — Here’s What Worked`,
        changes: ['personal_experiment_frame', 'added_timeframe', 'added_outcome_hint']
      });
    }

    if (prettyTopic) {
      candidates.push({
        title: `${7} ${prettyTopic} Mistakes That Ruin Your Results`,
        changes: ['added_number', 'added_consequence']
      });
    }
  }

  // c) Fit to winning channel formats (if available)
  if (winningFormats && Array.isArray(winningFormats.winningFormats)) {
    for (const fmt of winningFormats.winningFormats.slice(0, 5)) {
      const filled = fillWinningPattern(fmt.pattern, { topic: prettyTopic, originalTitle });
      if (filled) {
        candidates.push({
          title: filled,
          changes: ['matched_channel_winning_format']
        });
      }
      if (Array.isArray(fmt.variations)) {
        for (const v of fmt.variations.slice(0, 2)) {
          const filledVar = fillWinningPattern(v, { topic: prettyTopic, originalTitle });
          if (filledVar) {
            candidates.push({
              title: filledVar,
              changes: ['matched_channel_winning_format', 'used_variation']
            });
          }
        }
      }
    }
  }

  // d) Conservative mobile-friendly curiosity option
  if (prettyTopic) {
    candidates.push({
      title: `The Truth About ${prettyTopic} (Most People Get This Wrong)`,
      changes: ['added_truth_hook', 'added_contrarian_tension']
    });
  }

  // 4) Score + rank
  const scored = dedupeTitles(candidates)
    .map((c) => {
      const built = buildCandidate(c.title, { originalScore, fingerprint });
      return {
        title: built.title,
        changes: Array.isArray(c.changes) ? c.changes : [],
        expectedLift: built.expectedLift,
        confidence: built.confidence,
        _meta: built._meta
      };
    })
    .filter((c) => c.title && c.title.toLowerCase() !== originalTitle.toLowerCase());

  scored.sort((a, b) => b._meta.combinedScore - a._meta.combinedScore);

  const top = scored.slice(0, 5).map(({ _meta, ...rest }) => rest);

  // Insights based on detected issues
  const issues = mapIssues(originalTitle, hookAnalysis);
  const insights = [];

  if (issues.includes('no_specifics') || issues.includes('too_generic')) {
    insights.push('Original lacks specificity — add a number, timeframe, or named thing early so viewers instantly know what’s different.');
  }
  if (issues.includes('weak_hook') || issues.includes('unclear_format')) {
    insights.push('Reframing into a proven hook type ("I tried…", "The Truth About…", list, or clear how-to) makes the promise legible in 1 second.');
  }
  if (issues.includes('short')) {
    insights.push('Very short titles often feel generic — adding a credible kicker ("That Actually Works") can raise curiosity without over-claiming.');
  }
  if (hookAnalysis && hookAnalysis.hook && typeof hookAnalysis.hook.mobileScore === 'number' && hookAnalysis.hook.mobileScore < 0.75) {
    insights.push('Mobile preview matters — make sure the first ~45 characters carry the hook + specificity before truncation.');
  }

  const quickFix = quickFixFromAnalysis({ originalTitle, hookAnalysis, topic: prettyTopic });

  const response = {
    original: {
      title: originalTitle,
      analysis: {
        hookScore: +hookAnalysis.score.toFixed(2),
        hookType: hookAnalysis && hookAnalysis.hook ? hookAnalysis.hook.hookType : 'other',
        issues
      }
    },
    optimized: top,
    insights: insights.slice(0, 6),
    quickFix
  };

  // Optional: include channel diagnostics without breaking the requested shape.
  if (channelUrl) {
    response.channel = {
      channelUrl: String(channelUrl),
      warnings: channelWarnings
    };
    if (fingerprint) response.channel.creatorFingerprint = fingerprint;
    if (winningFormats && winningFormats.winningFormats) response.channel.winningFormats = winningFormats.winningFormats;
  }

  return response;
}

module.exports = {
  optimizeTitle
};
