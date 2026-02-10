const { analyzeHook } = require('../hooks/hookAnalyzer');

function clamp(n, min = 0, max = 100) {
  if (typeof n !== 'number' || Number.isNaN(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function normalizeSpaces(s) {
  return String(s || '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

function toLetterGrade(score, { plusMinus = false } = {}) {
  const s = clamp(score, 0, 100);

  const band =
    s >= 90 ? 'A' :
    s >= 80 ? 'B' :
    s >= 70 ? 'C' :
    s >= 60 ? 'D' :
    'F';

  if (!plusMinus) return band;
  if (band === 'F') return 'F';

  const bandStart = band === 'A' ? 90 : band === 'B' ? 80 : band === 'C' ? 70 : 60;
  const offset = s - bandStart;

  // Within each 10-point band: bottom third = '-', top third = '+'.
  // Example: C band (70-79) -> C- (70-72), C (73-76), C+ (77-79)
  if (offset <= 2) return `${band}-`;
  if (offset >= 7) return `${band}+`;
  return band;
}

function tokenize(title) {
  const t = normalizeSpaces(title)
    .replace(/[^\w\s'\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!t) return [];
  return t.split(' ').filter(Boolean);
}

function countMatches(str, patterns) {
  const s = String(str || '').toLowerCase();
  let n = 0;
  for (const p of patterns) {
    if (typeof p === 'string') {
      if (s.includes(p.toLowerCase())) n += 1;
    } else if (p && p.test) {
      if (p.test(s)) n += 1;
    }
  }
  return n;
}

function scoreSpecificity(title, hookAnalysis) {
  const t = normalizeSpaces(title);
  const specifics = hookAnalysis?.hook?.specifics || [];
  const base = typeof hookAnalysis?.hook?.specificityScore === 'number' ? hookAnalysis.hook.specificityScore * 100 : 30;

  // Additional lightweight detectors (not covered by the hook analyzer): version years, named products, and “vs” comparisons.
  const yearBonus = /\b(19\d{2}|20\d{2})\b/.test(t) ? 8 : 0;
  const vsBonus = /\bvs\.?\b/i.test(t) ? 5 : 0;
  const properTokenBonus = (t.match(/\b[A-Z]{2,}\b/g) || []).length >= 1 ? 4 : 0;

  const score = clamp(base + yearBonus + vsBonus + properTokenBonus, 0, 100);

  const notes = (() => {
    if (!specifics.length && !yearBonus && !vsBonus) return 'No numbers, timeframes, or concrete specifics';
    const parts = [];
    if (specifics.length) parts.push(`Specifics found: ${specifics.slice(0, 4).join(', ')}`);
    if (yearBonus) parts.push('Has a year/version (adds context)');
    if (vsBonus) parts.push('Has a comparison (vs)');
    return parts.join('. ');
  })();

  return { score, notes };
}

function scoreCuriosityGap(title, hookAnalysis) {
  const t = normalizeSpaces(title);
  const lower = t.toLowerCase();

  const curiosityPhrases = [
    'the truth', 'truth about', 'secret', 'secrets', 'nobody tells you', 'no one tells you',
    'what happened', 'here\'s what happened', 'exposed', 'revealed', 'hidden', 'surprising',
    'shocking', 'you won\'t believe'
  ];

  const hasQuestion = t.includes('?');
  const hookType = hookAnalysis?.hook?.hookType;

  let score = 35;
  if (hasQuestion) score += 25;
  if (hookType === 'curiosity_gap') score += 28;
  if (hookType === 'question') score += 18;
  if (countMatches(lower, curiosityPhrases) >= 1) score += 22;
  if (/\buntil\b|\bwhen\b|\bthen\b/.test(lower)) score += 6; // implies an outcome

  // If it's very explicit and fully explained up front, curiosity often drops.
  const isHowTo = /^how\s+to\b/i.test(t);
  if (isHowTo && !hasQuestion && countMatches(lower, curiosityPhrases) === 0) score -= 12;

  score = clamp(score, 0, 100);

  const notes = (() => {
    if (score >= 80) return 'Creates a strong open loop (makes you want to click)';
    if (score >= 65) return 'Some curiosity, but could sharpen the open loop';
    if (score >= 50) return 'Weak curiosity gap — little mystery or tension';
    return 'No clear open loop — reads like a statement';
  })();

  return { score, notes };
}

function scoreClarity(title) {
  const t = normalizeSpaces(title);
  const words = tokenize(t);
  if (!t) return { score: 0, notes: 'Empty title' };

  // Heuristic: clarity is hurt by heavy vagueness (“this”, “that”, “everything”) without a concrete topic noun.
  const vagueStarters = ['this', 'that', 'these', 'those', 'something', 'everything', 'anything'];
  const first = (words[0] || '').toLowerCase();

  const vagueCount = countMatches(t, [
    /\bthis\b/i, /\bthat\b/i, /\beverything\b/i, /\bsomething\b/i, /\bthings\b/i
  ]);

  const hasConcreteSignal = /\b(iphone|android|chatgpt|ai|python|javascript|gym|workout|money|invest|stocks|recipe|cook|camera|editing|youtube)\b/i.test(t);

  let score = 72;
  if (words.length >= 4) score += 8;
  if (words.length >= 7) score += 5;
  if (t.includes(':') || t.includes(' - ') || t.includes(' — ')) score += 3; // often adds explanatory clause
  if (hasConcreteSignal) score += 10;

  if (vagueStarters.includes(first) && !hasConcreteSignal) score -= 18;
  if (vagueCount >= 2 && !hasConcreteSignal) score -= 10;
  if (words.length <= 2) score -= 18;

  score = clamp(score, 0, 100);

  const notes = (() => {
    if (score >= 85) return 'Very clear what the video is about';
    if (score >= 70) return 'Mostly clear, but could be more concrete';
    if (score >= 55) return 'Somewhat vague — clarify the topic or outcome';
    return 'Unclear/vague — viewer may not understand what they get';
  })();

  return { score, notes };
}

function scoreLength(title) {
  const t = normalizeSpaces(title);
  const len = t.length;
  if (!t) return { score: 0, notes: 'Empty title' };

  // 45–60 ideal; soft falloff.
  let score = 100;
  if (len < 20) score = 45;
  else if (len < 30) score = 60;
  else if (len < 45) score = 78;
  else if (len <= 60) score = 95;
  else if (len <= 72) score = 82;
  else if (len <= 90) score = 65;
  else score = 48;

  const notes = (() => {
    if (len >= 45 && len <= 60) return `Optimal length (${len} chars)`;
    if (len < 45) return `Too short (${len} chars) — may lack context`; 
    return `Too long (${len} chars) — likely truncates`; 
  })();

  return { score, notes };
}

function scoreMobilePreview(title, hookAnalysis) {
  const t = normalizeSpaces(title);
  const head = t.slice(0, 40);
  const base = typeof hookAnalysis?.hook?.mobileScore === 'number' ? hookAnalysis.hook.mobileScore * 100 : 70;

  let score = base;
  if (head.length < 28) score -= 10; // too little context in first line
  if (/\b(the|a|an)\b/i.test(head.split(' ')[0] || '')) score -= 6;
  if ((head.match(/[:|\-–—]/g) || []).length >= 2) score -= 6;
  if (/\b\d+\b/.test(head)) score += 4;

  score = clamp(score, 0, 100);

  const notes = (() => {
    if (score >= 85) return `Strong first 40 chars: "${head}${t.length > 40 ? '…' : ''}"`;
    if (score >= 70) return `Decent mobile preview: "${head}${t.length > 40 ? '…' : ''}"`;
    return `Weak mobile preview start: "${head}${t.length > 40 ? '…' : ''}"`;
  })();

  return { score, notes };
}

function scoreEmotionalPull(title, hookAnalysis) {
  const t = normalizeSpaces(title);
  const lower = t.toLowerCase();
  const trigger = hookAnalysis?.hook?.emotionalTrigger;

  const buckets = {
    fear: ['mistake', 'warning', 'danger', 'scam', 'avoid', 'ruin', 'destroy'],
    curiosity: ['truth', 'secret', 'exposed', 'revealed', 'hidden', 'surprising', 'shocking'],
    desire: ['money', 'profit', 'rich', 'income', 'paid', '$', 'win', 'better'],
    belonging: ['beginner', 'for you', 'parents', 'adhd', 'introvert', 'everyone'],
    urgency: ['now', 'today', 'before', 'stop', 'never', 'fast', 'quick']
  };

  let hits = 0;
  for (const words of Object.values(buckets)) hits += countMatches(lower, words);

  let score = 55;
  score += Math.min(25, hits * 6);
  if (trigger === 'fear' || trigger === 'greed' || trigger === 'urgency') score += 5;
  if (/\b(must see|must watch)\b/.test(lower)) score -= 5; // feels spammy

  score = clamp(score, 0, 100);

  const notes = (() => {
    if (score >= 80) return 'Strong emotional trigger (fear/curiosity/desire)';
    if (score >= 65) return 'Some emotional pull, but could be sharper';
    return 'Low emotional pull — feels neutral';
  })();

  return { score, notes };
}

function scoreUniqueness(title) {
  const t = normalizeSpaces(title);
  const lower = t.toLowerCase();

  const cliches = [
    'you won\'t believe', 'shocking', 'mind blown', 'changed everything', 'this changes everything',
    'must watch', 'must see', 'gone wrong', 'insane', 'crazy', 'secret', 'secrets',
    'ultimate guide', 'complete guide', 'everything you need to know',
    'how to make money online', 'make money online'
  ];

  const genericFormats = [
    /^how\s+to\b/i,
    /^\d+\s+(ways|tips|secrets|things|steps)\b/i,
    /^the\s+(truth|real\s+reason)\b/i
  ];

  let score = 78;

  const clicheHits = countMatches(lower, cliches);
  if (clicheHits) score -= Math.min(45, clicheHits * 14);

  if (genericFormats.some((r) => r.test(t))) score -= 12;

  // Bonus if it contains uncommon punctuation/structure that signals novelty (without being messy)
  if (/\bvs\b/i.test(t)) score += 6;
  if (/\bwithout\b/i.test(lower)) score += 4;

  score = clamp(score, 0, 100);

  const notes = (() => {
    if (score >= 85) return 'Feels distinctive (avoids obvious clichés)';
    if (score >= 70) return 'Somewhat unique, but uses familiar framing';
    if (score >= 55) return 'Fairly generic — likely blends in';
    return 'Very overused/cliché framing';
  })();

  return { score, notes };
}

function scoreHookPower(title, hookAnalysis) {
  const score = clamp((hookAnalysis?.score ?? 0.55) * 100, 0, 100);

  const hookType = hookAnalysis?.hook?.hookType;
  const firstWords = hookAnalysis?.hook?.firstWords;
  const powerStart = hookAnalysis?.hook?.powerWordStart;

  const notesParts = [];
  if (firstWords) notesParts.push(`Starts with "${firstWords}"`);
  if (powerStart) notesParts.push('Power start');
  if (hookType) notesParts.push(`Hook type: ${hookType.replace(/_/g, ' ')}`);
  const notes = notesParts.length ? notesParts.join(' • ') : 'Hook analyzer score';

  return { score, notes };
}

function pickTopIssueAndQuickWin(title, breakdown) {
  const entries = Object.entries(breakdown)
    .map(([k, v]) => ({ key: k, score: v.score, grade: v.grade, notes: v.notes }))
    .sort((a, b) => a.score - b.score);

  const worst = entries[0] || { key: 'specificity', score: 0 };

  const baseTitle = normalizeSpaces(title);

  switch (worst.key) {
    case 'specificity':
      return {
        topIssue: 'This title lacks specifics (numbers, timeframe, named thing) so it feels generic',
        quickWin: (() => {
          if (/\d/.test(baseTitle)) return 'Move your most compelling number/timeframe into the first 40 characters';
          return 'Add a concrete detail: "$X", "in Y days", or a specific tool/person (e.g. "…in 30 Days")';
        })()
      };
    case 'uniqueness':
      return {
        topIssue: 'This title uses overused/cliché framing, so it may blend in with similar videos',
        quickWin: 'Swap clichés for a specific outcome + constraint: "How I Got X Without Y" or "I Tried X for Y Days"'
      };
    case 'curiosityGap':
      return {
        topIssue: 'This title doesn\'t create a strong open loop (it feels like a statement, not a mystery)',
        quickWin: 'Add an outcome hint or tension: "… — Here\'s What Happened" / "… (I Was Wrong)"'
      };
    case 'clarity':
      return {
        topIssue: 'This title is too vague — the viewer may not understand what the video delivers',
        quickWin: 'Name the topic and outcome clearly in the first clause (what it is + what changes)'
      };
    case 'length':
      return {
        topIssue: 'Title length is off — it may either lack context or truncate on YouTube',
        quickWin: 'Aim for ~45–60 characters by adding/removing one clarifying clause'
      };
    case 'mobilePreview':
      return {
        topIssue: 'The first 40 characters aren\'t doing enough work on mobile',
        quickWin: 'Front-load the payoff: move the most specific/result-driven words to the beginning'
      };
    case 'emotionalPull':
      return {
        topIssue: 'This title feels emotionally flat — there\'s no strong fear/curiosity/desire trigger',
        quickWin: 'Add one credible trigger word + a concrete payoff ("mistake", "secret", "$X", "in Y days")'
      };
    case 'hookPower':
    default:
      return {
        topIssue: 'The opening words aren\'t stopping the scroll — the hook is weak',
        quickWin: 'Try a proven opener: "I Tried…", "Stop…", "The Truth About…", or a number-led list ("7…")'
      };
  }
}

function scorecardTitle(title, opts = {}) {
  const cleanTitle = normalizeSpaces(title);
  const hookAnalysis = analyzeHook(cleanTitle);

  const hookPower = scoreHookPower(cleanTitle, hookAnalysis);
  const specificity = scoreSpecificity(cleanTitle, hookAnalysis);
  const curiosityGap = scoreCuriosityGap(cleanTitle, hookAnalysis);
  const clarity = scoreClarity(cleanTitle);
  const length = scoreLength(cleanTitle);
  const mobilePreview = scoreMobilePreview(cleanTitle, hookAnalysis);
  const emotionalPull = scoreEmotionalPull(cleanTitle, hookAnalysis);
  const uniqueness = scoreUniqueness(cleanTitle);

  const breakdown = {
    hookPower: { score: Math.round(hookPower.score * 10) / 10, grade: toLetterGrade(hookPower.score), notes: hookPower.notes },
    specificity: { score: Math.round(specificity.score * 10) / 10, grade: toLetterGrade(specificity.score), notes: specificity.notes },
    curiosityGap: { score: Math.round(curiosityGap.score * 10) / 10, grade: toLetterGrade(curiosityGap.score), notes: curiosityGap.notes },
    clarity: { score: Math.round(clarity.score * 10) / 10, grade: toLetterGrade(clarity.score), notes: clarity.notes },
    length: { score: Math.round(length.score * 10) / 10, grade: toLetterGrade(length.score), notes: length.notes },
    mobilePreview: { score: Math.round(mobilePreview.score * 10) / 10, grade: toLetterGrade(mobilePreview.score), notes: mobilePreview.notes },
    emotionalPull: { score: Math.round(emotionalPull.score * 10) / 10, grade: toLetterGrade(emotionalPull.score), notes: emotionalPull.notes },
    uniqueness: { score: Math.round(uniqueness.score * 10) / 10, grade: toLetterGrade(uniqueness.score), notes: uniqueness.notes }
  };

  const dimensionScores = Object.values(breakdown).map((d) => d.score);
  const overallScore = clamp(Math.round(dimensionScores.reduce((a, b) => a + b, 0) / (dimensionScores.length || 1)));
  const overallGrade = toLetterGrade(overallScore, { plusMinus: opts.plusMinusOverall !== false });

  const { topIssue, quickWin } = pickTopIssueAndQuickWin(cleanTitle, breakdown);

  return {
    title: cleanTitle,
    overallGrade,
    overallScore,
    breakdown,
    topIssue,
    quickWin
  };
}

module.exports = {
  scorecardTitle,
  toLetterGrade
};
