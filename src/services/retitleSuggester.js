// Simple heuristic-based re-title suggester for older YouTube videos
// Intentionally lightweight: no external APIs, deterministic output.

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function uniq(arr) {
  const out = [];
  const seen = new Set();
  for (const x of arr || []) {
    const k = String(x || '').trim();
    if (!k) continue;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(k);
  }
  return out;
}

function parseVideoAgeToMonths(videoAge) {
  // Accept: "2y", "18 months", "90d", "3 years", "6w" etc.
  if (!videoAge) return null;
  const s = String(videoAge).trim().toLowerCase();
  if (!s) return null;

  const m = s.match(/(\d+(?:\.\d+)?)\s*(y|yr|yrs|year|years|mo|mos|month|months|w|wk|wks|week|weeks|d|day|days)\b/);
  if (!m) return null;

  const num = Number(m[1]);
  if (!Number.isFinite(num) || num < 0) return null;
  const unit = m[2];

  if (unit.startsWith('y')) return num * 12;
  if (unit.startsWith('mo')) return num;
  if (unit.startsWith('w')) return num / 4.345; // avg weeks/month
  if (unit.startsWith('d')) return num / 30.437;
  return null;
}

function extractYearRefs(title) {
  const years = String(title || '').match(/\b(20\d{2})\b/g);
  return years ? years.map(y => Number(y)) : [];
}

function detectStrengths(title) {
  const t = String(title || '').trim();
  const lower = t.toLowerCase();
  const strengths = [];

  if (/\d/.test(t)) strengths.push('Uses a number (often boosts CTR and sets clear expectations)');
  if (t.includes('?')) strengths.push('Uses a question (creates a curiosity gap)');
  if (/^how\s+to\b/i.test(t)) strengths.push('Clear "How to" intent (strong for search)');
  if (/\b(guide|tutorial|explained|review|vs\.?|versus|comparison)\b/i.test(lower)) {
    strengths.push('Clear format keyword (helps positioning and search intent)');
  }
  if (t.length >= 30 && t.length <= 65) strengths.push('Reasonable length (good scanability on mobile)');
  if (/\b(secret|truth|mistake|stop|never|nobody|real reason)\b/i.test(lower)) {
    strengths.push('Has a hook/power phrasing (emotion/curiosity)');
  }

  return uniq(strengths);
}

function detectIssues(title) {
  const t = String(title || '').trim();
  const lower = t.toLowerCase();
  const issues = [];

  const years = extractYearRefs(t);
  if (years.length > 0) {
    const currentYear = new Date().getFullYear();
    const oldest = Math.min(...years);
    if (oldest < currentYear) issues.push('Contains a year reference that may date the video');
  }

  if (/\b(vlog|ep\.?\s*\d+|episode\s*\d+|part\s*\d+)\b/i.test(t)) {
    issues.push('Series/episode wording can reduce clicks from new viewers');
  }

  // "Clickbaity" but weak patterns
  if (/\b(awesome|cool|nice|fun|random|stuff|things)\b/i.test(lower)) {
    issues.push('Contains vague words (consider more specific outcomes)');
  }

  const capsWords = t.match(/\b[A-Z]{4,}\b/g);
  if (capsWords && capsWords.length >= 2) {
    issues.push('Heavy ALL-CAPS can look dated/spammy (modern titles use emphasis more sparingly)');
  }

  if (t.length > 70) issues.push('Title is long (may truncate; consider tightening)');
  if (t.length < 20) issues.push('Title is short (may lack context/benefit)');

  if (!/\d|\?|\b(how to|guide|tutorial|review|vs\.?|versus|best|top|mistake|secret|truth)\b/i.test(lower)) {
    issues.push('Weak hook signals (consider adding benefit, stakes, or a clear format)');
  }

  // Separator spam
  if ((t.match(/[:\-–—]/g) || []).length >= 3) {
    issues.push('Too many separators (can feel cluttered)');
  }

  return uniq(issues);
}

function normalizeTopic(title) {
  let t = String(title || '').trim();
  if (!t) return '';

  // Remove bracketed year and obvious freshness tags
  t = t.replace(/\s*[\[(]\s*20\d{2}\s*[\])]\s*/g, ' ');
  t = t.replace(/\b(2020|2021|2022|2023|2024|2025|2026|2027|2028|2029)\b/g, ' ');
  t = t.replace(/\b(new|latest|updated)\b/gi, ' ');

  // Remove episode/series markers
  t = t.replace(/\b(ep\.?\s*\d+|episode\s*\d+|part\s*\d+)\b/gi, ' ');

  // Remove leading generic prefixes
  t = t.replace(/^\s*(my|our)\s+/i, '');

  // Collapse punctuation to spaces
  t = t.replace(/[|•]+/g, ' ');
  t = t.replace(/\s+[-–—:]\s+/g, ' ');
  t = t.replace(/\s+/g, ' ').trim();

  // If there's still a colon, take the most descriptive side (often right side)
  if (t.includes(':')) {
    const parts = t.split(':').map(p => p.trim()).filter(Boolean);
    if (parts.length >= 2) {
      t = parts[parts.length - 1];
    }
  }

  return t;
}

function expectedImprovementFromSignals({ issuesCount, ageMonths, currentViews }) {
  const ageBoost = ageMonths == null ? 0 : (ageMonths >= 24 ? 2 : ageMonths >= 12 ? 1 : 0);
  const viewBoost = (typeof currentViews === 'number' && Number.isFinite(currentViews))
    ? (currentViews < 5000 ? 2 : currentViews < 50000 ? 1 : 0)
    : 0;

  const score = issuesCount + ageBoost + viewBoost;

  if (score >= 6) return 'significant';
  if (score >= 3) return 'moderate';
  return 'minor';
}

function buildSuggestion(newTitle, reasoning, expectedImprovement) {
  return {
    newTitle: String(newTitle || '').trim(),
    reasoning: String(reasoning || '').trim(),
    expectedImprovement
  };
}

function getTemplatesByNiche(niche) {
  const n = String(niche || '').toLowerCase();
  if (n.includes('gaming')) {
    return {
      hook: 'This Changes Everything in',
      mistakes: 'Mistakes You’re Making in',
      howto: 'How to Get Better at',
      comparison: 'Which Is Better:'
    };
  }
  if (n.includes('tech')) {
    return {
      hook: 'The Truth About',
      mistakes: 'Big Mistakes With',
      howto: 'How to Fix',
      comparison: 'Which Should You Buy:'
    };
  }
  if (n.includes('finance')) {
    return {
      hook: 'The Real Truth About',
      mistakes: 'Money Mistakes With',
      howto: 'How to Save Money on',
      comparison: 'Which Is the Better Deal:'
    };
  }
  return {
    hook: 'The Truth About',
    mistakes: 'Mistakes You’re Making With',
    howto: 'How to',
    comparison: 'A vs B:'
  };
}

function generateModernTitles({ title, niche }) {
  const original = String(title || '').trim();
  const lower = original.toLowerCase();
  const topic = normalizeTopic(original);
  const templates = getTemplatesByNiche(niche);

  const suggestions = [];

  // Detect comparison (A vs B)
  const vsMatch = original.match(/^(.*?)\s+vs\.?\s+(.*?)(\s*[\[(].*?[\])])?$/i);
  if (vsMatch) {
    const a = vsMatch[1].trim();
    const b = vsMatch[2].trim();
    suggestions.push({
      title: `${templates.comparison} ${a} vs ${b}`,
      why: 'Keeps the comparison promise but modernizes the framing and reduces clutter.'
    });
    suggestions.push({
      title: `${a} vs ${b}: The Only Differences That Matter`,
      why: 'Signals a clear takeaway and compresses the viewer’s decision-making.'
    });
  }

  // If it is a how-to already, make it more outcome-specific
  if (/^how\s+to\b/i.test(original)) {
    suggestions.push({
      title: `${original.replace(/\s*\(.*?\)\s*$/, '').trim()} (Fast, No Fluff)`,
      why: 'Adds a speed/simplicity promise without changing the core search intent.'
    });
    if (topic && topic.toLowerCase() !== original.toLowerCase()) {
      suggestions.push({
        title: `How to ${topic} (The Simple Method)` ,
        why: 'Removes dated elements and strengthens the implied structure.'
      });
    }
  } else {
    // General modern hooks
    if (topic) {
      suggestions.push({
        title: `${templates.hook} ${topic}`,
        why: 'Stronger curiosity hook while keeping the topic clear.'
      });
      suggestions.push({
        title: `${templates.mistakes} ${topic}`,
        why: 'Mistake framing performs well: it promises immediate value and self-relevance.'
      });
      suggestions.push({
        title: `${templates.howto} ${topic} (Step-by-Step)`,
        why: 'Adds structure and clarity, improving click intent for search/browse.'
      });
    }
  }

  // If no number present, add a number-based variant
  if (!/\d/.test(original) && topic) {
    suggestions.push({
      title: `7 Things I Wish I Knew About ${topic}`,
      why: 'Numbers increase scannability and set a clear promise.'
    });
  }

  // If contains a year, provide a yearless refresh
  if (extractYearRefs(original).length > 0 && topic) {
    suggestions.push({
      title: `${topic} (Still Worth It?)`,
      why: 'Removes the dated year while preserving the decision/curiosity angle.'
    });
  }

  // If too long, offer a shorter punchy cut
  if (original.length > 70 && topic) {
    suggestions.push({
      title: `${topic}: What No One Tells You`,
      why: 'Tightens the wording and adds a clear curiosity hook.'
    });
  }

  // Deduplicate and keep 3-5
  const cleaned = uniq(suggestions.map(s => s.title))
    .map(t => ({ title: t, why: (suggestions.find(s => s.title === t) || {}).why || '' }))
    .filter(s => s.title);

  return cleaned.slice(0, 5);
}

function getRetitleSuggestions({ title, videoAge, currentViews, niche } = {}) {
  const t = String(title || '').trim();
  if (!t) throw new Error('title is required');

  const ageMonths = parseVideoAgeToMonths(videoAge);
  const issues = detectIssues(t);
  const strengths = detectStrengths(t);

  // Add age-related analysis notes
  const ageIssues = [];
  if (ageMonths != null) {
    if (ageMonths >= 24) ageIssues.push('Video is older (2+ years): title refresh can re-surface it in browse/search');
    else if (ageMonths >= 12) ageIssues.push('Video is 1+ year old: consider modernizing phrasing and removing dated cues');
  }

  const allIssues = uniq([...issues, ...ageIssues]);

  const rawSuggestions = generateModernTitles({ title: t, niche });

  const expected = expectedImprovementFromSignals({
    issuesCount: allIssues.length,
    ageMonths,
    currentViews
  });

  // Vary improvement per suggestion slightly but deterministically
  const improvementOrder = expected === 'significant'
    ? ['significant', 'moderate', 'moderate', 'minor', 'minor']
    : expected === 'moderate'
      ? ['moderate', 'moderate', 'minor', 'minor', 'minor']
      : ['minor', 'minor', 'minor', 'minor', 'minor'];

  const suggestions = rawSuggestions.map((s, idx) => buildSuggestion(
    s.title,
    s.why,
    improvementOrder[idx] || expected
  ));

  // Ensure 3-5: if we somehow generated <3, pad with safe variants
  if (suggestions.length < 3) {
    const topic = normalizeTopic(t) || t;
    const pad = uniq([
      `The Truth About ${topic}`,
      `How to ${topic} (Step-by-Step)`,
      `5 Mistakes You’re Making With ${topic}`
    ]);
    for (const p of pad) {
      if (suggestions.length >= 3) break;
      if (suggestions.some(x => x.newTitle === p)) continue;
      suggestions.push(buildSuggestion(p, 'Stronger hook + clearer promise than the original title.', expected));
    }
  }

  return {
    analysis: {
      issues: allIssues,
      strengths
    },
    suggestions: suggestions.slice(0, 5)
  };
}

module.exports = {
  getRetitleSuggestions,
  // exported for tests
  parseVideoAgeToMonths,
  normalizeTopic
};
