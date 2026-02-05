// src/services/trendingTopics.js
// Curated/heuristic trending topics by niche.
// NOTE: This is intentionally simple; swap the data source for real trend APIs later.

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

function clampLimit(limit) {
  const n = Number(limit);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_LIMIT;
  return Math.max(1, Math.min(MAX_LIMIT, Math.floor(n)));
}

function norm(str) {
  return String(str || '').trim().toLowerCase();
}

/**
 * Topic shape:
 * { name, volumeTier: 'high'|'medium'|'low', suggestedAngles: string[], relatedKeywords: string[] }
 */
const TOPICS_BY_NICHE = {
  general: [
    {
      name: 'AI tools you can use today',
      volumeTier: 'high',
      suggestedAngles: [
        'I Replaced 5 Apps With 1 AI Tool (Results)',
        'The 7 AI Tools I Actually Use Every Day',
        'Stop Doing This Manually — Let AI Do It',
      ],
      relatedKeywords: ['ai tools', 'chatgpt', 'productivity', 'automation', 'workflows'],
    },
    {
      name: '30-day challenge transformations',
      volumeTier: 'high',
      suggestedAngles: [
        'I Tried This for 30 Days (Before/After)',
        '30 Days of X Changed Everything',
        'I Failed This Challenge… Then It Worked',
      ],
      relatedKeywords: ['30 day challenge', 'before and after', 'transformation', 'habit change'],
    },
    {
      name: 'Beginner mistakes & fixes',
      volumeTier: 'medium',
      suggestedAngles: [
        '5 Mistakes Beginners Make (And How to Fix Them)',
        'I Wish I Knew This Sooner',
        'Do THIS First — It Saves Hours',
      ],
      relatedKeywords: ['mistakes', 'beginner', 'tips', 'how to', 'fix'],
    },
    {
      name: 'Budget vs premium comparisons',
      volumeTier: 'medium',
      suggestedAngles: [
        '$X vs $X — Is Expensive Actually Better?',
        'Cheap vs Expensive: The Surprising Winner',
        'I Bought Both So You Don’t Have To',
      ],
      relatedKeywords: ['cheap vs expensive', 'budget', 'worth it', 'comparison'],
    },
  ],

  tech: [
    {
      name: 'AI PCs, Copilot+ & on-device AI',
      volumeTier: 'high',
      suggestedAngles: [
        'Is On-Device AI Actually Useful? (Real Tests)',
        'The AI Laptop Feature Nobody Explains',
        'I Switched to an AI PC for a Week',
      ],
      relatedKeywords: ['copilot+', 'on device ai', 'ai pc', 'npu', 'windows'],
    },
    {
      name: 'iPhone/Android battery & performance fixes',
      volumeTier: 'high',
      suggestedAngles: [
        '10 Settings to Turn Off for Better Battery',
        'Your Phone Is Slow Because of THIS',
        'I Fixed My Battery Drain in 5 Minutes',
      ],
      relatedKeywords: ['battery drain', 'settings', 'speed up', 'performance', 'ios', 'android'],
    },
    {
      name: 'Best value gadgets under $50/$100',
      volumeTier: 'medium',
      suggestedAngles: [
        '10 Gadgets Under $50 I Use Daily',
        'The Best Tech You Can Buy for $100',
        'I Tested 20 Cheap Gadgets — Only These Survived',
      ],
      relatedKeywords: ['budget gadgets', 'amazon finds', 'best under 50', 'best under 100'],
    },
  ],

  gaming: [
    {
      name: 'Meta builds & patch changes',
      volumeTier: 'high',
      suggestedAngles: [
        'This Patch Changed EVERYTHING (New Meta)',
        'The Build Everyone Is Using Right Now',
        'Stop Using That — Use This Instead',
      ],
      relatedKeywords: ['meta', 'patch notes', 'best build', 'tier list', 'update'],
    },
    {
      name: 'Challenge runs & self-imposed rules',
      volumeTier: 'medium',
      suggestedAngles: [
        'Can You Beat X Without Y?',
        'I Tried the Hardest Challenge in the Game',
        'One Mistake = Restart (Pain)',
      ],
      relatedKeywords: ['challenge run', 'no hit', 'hardcore', 'ironman', 'permadeath'],
    },
  ],

  finance: [
    {
      name: 'High-yield savings & cash strategies',
      volumeTier: 'high',
      suggestedAngles: [
        'Where I Keep My Emergency Fund (And Why)',
        'Stop Leaving Money in Your Bank Account',
        'The Safest 5% You’ll Ever Earn?',
      ],
      relatedKeywords: ['high yield savings', 'cash', 'emergency fund', 'interest rates'],
    },
    {
      name: 'Side hustles with real numbers',
      volumeTier: 'high',
      suggestedAngles: [
        'I Tried This Side Hustle for 30 Days ($ Results)',
        'The Easiest $100/Day (No Experience)',
        'What I’d Do to Make $1,000 Fast',
      ],
      relatedKeywords: ['side hustle', 'make money', 'online income', 'beginner'],
    },
  ],

  fitness: [
    {
      name: 'Protein, calories & simple meal prep',
      volumeTier: 'high',
      suggestedAngles: [
        'What I Eat in a Day (High Protein, Easy)',
        'Stop Counting Calories Like This',
        'The 3 Meals That Made Fat Loss Easy',
      ],
      relatedKeywords: ['high protein', 'meal prep', 'calorie deficit', 'fat loss'],
    },
    {
      name: 'At-home workouts with minimal equipment',
      volumeTier: 'medium',
      suggestedAngles: [
        'No Gym? Do This Instead (15 Minutes)',
        'The Only Dumbbell Workout You Need',
        'I Tried 100 Pushups a Day',
      ],
      relatedKeywords: ['home workout', 'bodyweight', 'dumbbell workout', 'no gym'],
    },
  ],

  education: [
    {
      name: 'Study systems: active recall & spaced repetition',
      volumeTier: 'medium',
      suggestedAngles: [
        'How I Study 2 Hours Less (Same Grades)',
        'The Study Method That Actually Works',
        'Stop Re-Reading — Do This Instead',
      ],
      relatedKeywords: ['active recall', 'spaced repetition', 'anki', 'study tips'],
    },
    {
      name: 'Learning a skill fast (30/60/90-day plans)',
      volumeTier: 'medium',
      suggestedAngles: [
        'Learn X in 30 Days (My Plan)',
        'The Fastest Way to Get Good at X',
        'If I Started Over, I’d Do This',
      ],
      relatedKeywords: ['learn fast', 'plan', 'beginner', 'skills'],
    },
  ],

  lifestyle: [
    {
      name: 'Morning routines that don’t feel fake',
      volumeTier: 'medium',
      suggestedAngles: [
        'My Morning Routine (No 5AM, No BS)',
        'I Fixed My Mornings With 3 Changes',
        'The Habit That Made Me Consistent',
      ],
      relatedKeywords: ['morning routine', 'habits', 'productivity', 'discipline'],
    },
    {
      name: 'Decluttering & minimalist resets',
      volumeTier: 'medium',
      suggestedAngles: [
        'I Decluttered My Life in One Weekend',
        'Minimalism Didn’t Work… Until I Did This',
        'The 10 Things I Stopped Buying',
      ],
      relatedKeywords: ['declutter', 'minimalism', 'reset', 'organize'],
    },
  ],
};

const NICHE_ALIASES = {
  health: 'fitness',
  gym: 'fitness',
  money: 'finance',
  investing: 'finance',
  personalfinance: 'finance',
  edu: 'education',
  study: 'education',
  productivity: 'lifestyle',
};

function getNicheKey(niche) {
  const n = norm(niche);
  if (!n) return 'general';
  return TOPICS_BY_NICHE[n] ? n : (NICHE_ALIASES[n] && TOPICS_BY_NICHE[NICHE_ALIASES[n]] ? NICHE_ALIASES[n] : 'general');
}

function applyRegionHints(topic, region) {
  const r = norm(region);
  if (!r) return topic;

  // Very light-touch keyword enrichment; keep deterministic.
  const regionKeywords = {
    us: ['usa', 'dollars', 'irs'],
    uk: ['uk', 'pounds', 'hmrc'],
    ca: ['canada', 'cad'],
    au: ['australia', 'aud'],
    in: ['india', 'inr'],
    de: ['germany', 'eur'],
    fr: ['france', 'eur'],
    eu: ['europe', 'eur'],
  };

  const extras = regionKeywords[r];
  if (!extras) return topic;

  return {
    ...topic,
    relatedKeywords: Array.from(new Set([...(topic.relatedKeywords || []), ...extras])),
  };
}

function dedupeByName(list) {
  const seen = new Set();
  const out = [];
  for (const t of list || []) {
    const key = norm(t && t.name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}

function getTrendingTopics({ niche, region, limit } = {}) {
  const nicheKey = getNicheKey(niche);
  const lim = clampLimit(limit);

  // Combine general + niche to keep results useful even for thin niches.
  const base = TOPICS_BY_NICHE.general || [];
  const specific = nicheKey === 'general' ? [] : (TOPICS_BY_NICHE[nicheKey] || []);

  const combined = dedupeByName([...specific, ...base])
    .map((t) => applyRegionHints(t, region))
    .slice(0, lim);

  return {
    topics: combined,
    updatedAt: new Date().toISOString(),
    meta: {
      niche: nicheKey,
      region: region ? String(region) : undefined,
      limit: lim,
      source: 'curated',
    },
  };
}

module.exports = {
  getTrendingTopics,
  TOPICS_BY_NICHE,
  getNicheKey,
  clampLimit,
};
