// src/abTest/titleVariants.js
// Generate two meaningfully different YouTube title variants for A/B testing.
// CommonJS module (project uses require()).

function stableHash(str) {
  // Simple deterministic hash for strategy selection (not crypto)
  const s = String(str || '');
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0);
}

function cleanTopic(topic) {
  const t = String(topic || '').replace(/\s+/g, ' ').trim();
  return t;
}

function titleCaseLoosely(s) {
  // Keep acronyms; don't over-style.
  const str = String(s || '').trim();
  if (!str) return '';
  // If the user already used casing, keep it.
  const hasUpper = /[A-Z]/.test(str);
  if (hasUpper) return str;
  return str
    .split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

function chooseFrom(list, seed) {
  if (!Array.isArray(list) || list.length === 0) return null;
  const idx = seed % list.length;
  return list[idx];
}

function inferBenefit(topic, transcript) {
  const t = `${String(topic || '')} ${String(transcript || '')}`.toLowerCase();

  // Very small, safe heuristic mapping.
  if (/(productivit|workflow|time|focus|deep work|study)/.test(t)) return 'Save Hours Every Week';
  if (/(money|save|budget|invest|finance|side hustle)/.test(t)) return 'Keep More Money';
  if (/(fitness|workout|lose|fat|muscle|diet|protein)/.test(t)) return 'Get Results Faster';
  if (/(code|coding|program|javascript|python|debug|software)/.test(t)) return 'Ship Faster (With Fewer Bugs)';
  if (/(sleep|stress|mental|anxiety|health)/.test(t)) return 'Feel Better, Fast';
  if (/(camera|photo|video|edit|filmmak|youtube)/.test(t)) return 'Level Up Your Videos';

  return 'Get Better Results';
}

function extractAngleNugget(transcript) {
  // Optional: pull a short phrase to inform the hook.
  // Keep it conservative to avoid hallucinating specifics.
  const text = String(transcript || '').replace(/\s+/g, ' ').trim();
  if (!text) return null;
  // Prefer a "mistake" or "secret"-like keyword if present.
  const m = text.match(/\b(mistake|mistakes|secret|secrets|truth|wrong|surprising|unexpected)\b/i);
  return m ? m[1].toLowerCase() : null;
}

function buildVariants({ topic, transcript, creatorFingerprint }) {
  const cleanedTopic = cleanTopic(topic);
  const prettyTopic = titleCaseLoosely(cleanedTopic);
  const seed = stableHash(`${creatorFingerprint || ''}::${cleanedTopic}`);

  const daysOptions = [7, 14, 30];
  const listOptions = [3, 5, 7, 10];

  const days = chooseFrom(daysOptions, seed);
  const n = chooseFrom(listOptions, seed >>> 1);
  const benefit = inferBenefit(cleanedTopic, transcript);
  const nugget = extractAngleNugget(transcript);

  // Strategy pairs: keep A/B meaningfully different in structure.
  const pairs = [
    'personal_experience_vs_listicle_benefit',
    'curiosity_question_vs_clarity_howto',
    'contrarian_truth_vs_step_by_step'
  ];

  const pair = chooseFrom(pairs, seed >>> 2) || pairs[0];

  let A = null;
  let B = null;
  let testHypothesis = '';
  let whatYoullLearn = '';

  if (pair === 'curiosity_question_vs_clarity_howto') {
    A = {
      title: nugget
        ? `Why ${prettyTopic} Is So ${nugget.charAt(0).toUpperCase() + nugget.slice(1)} (And What to Do)`
        : `What Happens When You Try ${prettyTopic}?`,
      strategy: 'curiosity_question',
      angle: 'curiosity gap + intrigue',
    };
    B = {
      title: `How to Master ${prettyTopic} in ${n} Steps`,
      strategy: 'clarity_howto',
      angle: 'clear promise + structured steps',
    };
    testHypothesis = "Test whether curiosity-led question titles outperform clear 'How to' promises for this topic.";
    whatYoullLearn = 'Whether your audience clicks more for intrigue (question) or certainty (step-by-step).';
  } else if (pair === 'contrarian_truth_vs_step_by_step') {
    A = {
      title: `The Truth About ${prettyTopic} (Most People Get This Wrong)`,
      strategy: 'statement_truth_contrarian',
      angle: 'authority + contrarian hook',
    };
    B = {
      title: `Do This Instead: ${prettyTopic} (Beginner-Friendly Guide)`,
      strategy: 'clarity_guide',
      angle: 'actionable guidance + beginner clarity',
    };
    testHypothesis = "Test whether a bold 'truth/contrarian' hook beats a direct beginner-friendly guide for clicks.";
    whatYoullLearn = 'Whether your audience responds more to controversy/authority or practical guidance.';
  } else {
    // personal_experience_vs_listicle_benefit (default)
    A = {
      title: `I Tried ${prettyTopic} for ${days} Days — Here’s What Actually Worked`,
      strategy: 'personal_experience',
      angle: 'storytelling + credibility',
    };
    const isAlreadyPluralish = /\b\w+s\b/i.test(prettyTopic) || /\b(apps|tools|tips|ways|habits|mistakes|ideas)\b/i.test(prettyTopic);
    B = {
      title: isAlreadyPluralish
        ? `${n} ${prettyTopic} That Will ${benefit}`
        : `${n} ${prettyTopic} Tips to ${benefit}`,
      strategy: 'listicle_benefit',
      angle: 'specific number + promised outcome',
    };
    testHypothesis = "Test whether personal experience ('I Tried…') outperforms benefit-driven list titles for this audience.";
    whatYoullLearn = 'Which hook style resonates: storytelling/credibility vs promised outcome/structure.';
  }

  // Guardrails: ensure they aren't accidentally too similar.
  const aLower = A.title.toLowerCase();
  const bLower = B.title.toLowerCase();
  if (aLower === bLower || aLower.replace(/[^a-z0-9]+/g, '') === bLower.replace(/[^a-z0-9]+/g, '')) {
    // Fallback to a strong contrasting pair.
    A = {
      title: `I Tested ${prettyTopic} — Worth It?`,
      strategy: 'personal_review_question',
      angle: 'personal test + question hook',
    };
    B = {
      title: `The Best Way to Get Started With ${prettyTopic}`,
      strategy: 'clarity_best_way',
      angle: 'clear benefit + beginner clarity',
    };
    testHypothesis = 'Test whether a personal, question-based review hook beats a clear beginner on-ramp title.';
    whatYoullLearn = 'Whether curiosity/uncertainty or clarity drives higher CTR for this topic.';
  }

  return {
    topic: cleanedTopic,
    variants: {
      A: { ...A, length: A.title.length },
      B: { ...B, length: B.title.length },
    },
    testHypothesis,
    whatYoullLearn,
  };
}

function generateABVariants(topic, opts = {}) {
  return buildVariants({
    topic,
    transcript: opts.transcript,
    creatorFingerprint: opts.creatorFingerprint,
  });
}

module.exports = {
  generateABVariants,
};
