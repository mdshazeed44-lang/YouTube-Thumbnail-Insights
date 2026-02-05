// src/niche/nicheAnalyzer.js
// Hardcoded niche profiles based on common high-performing YouTube title patterns.

function normalizeNiche(input) {
  const raw = String(input || '').trim().toLowerCase();
  if (!raw) return 'generic';

  // Common aliases
  const aliases = {
    tech: ['tech', 'technology', 'gadgets', 'reviews', 'tech reviews', 'hardware', 'smartphones', 'laptops'],
    fitness: ['fitness', 'workout', 'gym', 'training', 'weight loss', 'fat loss', 'muscle', 'bodybuilding'],
    finance: ['finance', 'business', 'investing', 'investments', 'money', 'side hustle', 'entrepreneurship', 'crypto'],
    gaming: ['gaming', 'games', 'gameplay', 'streaming', 'esports'],
    lifestyle: ['lifestyle', 'vlog', 'vlogging', 'routine', 'day in my life', 'habits', 'self care'],
    education: ['education', 'tutorial', 'how to', 'how-to', 'explained', 'lesson', 'learn'],
    entertainment: ['entertainment', 'reaction', 'reactions', 'challenge', 'prank', 'comedy'],
    cooking: ['cooking', 'recipe', 'recipes', 'food', 'meal prep', 'baking', 'kitchen']
  };

  for (const [key, list] of Object.entries(aliases)) {
    if (key === raw) return key;
    if (list.includes(raw)) return key;
  }

  // Heuristic contains checks (handles inputs like "tech/reviews" or "finance & business")
  if (raw.includes('tech') || raw.includes('review') || raw.includes('gadget')) return 'tech';
  if (raw.includes('fit') || raw.includes('workout') || raw.includes('gym') || raw.includes('loss')) return 'fitness';
  if (raw.includes('finance') || raw.includes('invest') || raw.includes('money') || raw.includes('business')) return 'finance';
  if (raw.includes('game')) return 'gaming';
  if (raw.includes('vlog') || raw.includes('lifestyle') || raw.includes('routine') || raw.includes('day in my life')) return 'lifestyle';
  if (raw.includes('how to') || raw.includes('tutorial') || raw.includes('explained') || raw.includes('guide')) return 'education';
  if (raw.includes('reaction') || raw.includes('challenge') || raw.includes('tried') || raw.includes('tested')) return 'entertainment';
  if (raw.includes('cook') || raw.includes('recipe') || raw.includes('meal') || raw.includes('bake')) return 'cooking';

  return raw;
}

const NICHE_PROFILES = {
  tech: {
    niche: 'tech',
    insights: {
      topPatterns: [
        {
          pattern: '[Product] vs [Product] - Which Should You Buy?',
          effectiveness: 'high',
          example: 'iPhone 15 vs Pixel 8 - Which Should You Buy?'
        },
        {
          pattern: '[Product] Review After [Time]',
          effectiveness: 'high',
          example: 'MacBook Pro Review After 6 Months'
        },
        {
          pattern: '[Number] Reasons to [Action] [Product]',
          effectiveness: 'medium',
          example: '5 Reasons to Skip the iPhone 15'
        },
        {
          pattern: 'Is [Product] Worth It in [Year]?',
          effectiveness: 'high',
          example: 'Is the Steam Deck Worth It in 2026?'
        },
        {
          pattern: '[Product] (Not) Buying Guide: What to Get at $[Price]',
          effectiveness: 'medium',
          example: 'Laptop Buying Guide: What to Get at $1000'
        }
      ],
      worksWell: [
        'specific model names',
        'comparison format (vs)',
        'time-based reviews (after X months)',
        'price mentions',
        'specific specs (RAM, battery life, FPS)'
      ],
      avoid: [
        'clickbait without substance',
        "vague claims like 'best phone ever'",
        'outdated product references',
        'overly technical acronyms with no context'
      ],
      audienceTraits: [
        'comparison shoppers',
        'values specs and details',
        'wants honest pros/cons',
        'often searching for exact product names'
      ],
      optimalLength: { min: 40, max: 60, sweet_spot: 50 },
      powerWords: ['review', 'vs', 'compared', 'worth it', 'should you buy', 'honest', 'after X months', 'upgrade']
    },
    recommendations: [
      'Include specific product names early (tech audiences search for exact models)',
      "Use time-based framing ('after 6 months') to signal long-term honesty",
      'Lean on comparison titles (vs) to help viewers decide between options',
      'Add one concrete spec or constraint (price, battery, performance) to anchor expectations'
    ],
    exampleTitles: [
      'M3 MacBook Pro vs M2 - Is It Worth the Upgrade?',
      'iPhone 15 Pro Max: 6 Month Review - The Truth',
      'Why I Returned My [Product] After 2 Weeks',
      'Best $500 Phone in 2026? (I Tested 6)',
      'RTX 5070 Review: Real-World FPS in 10 Games'
    ]
  },

  fitness: {
    niche: 'fitness',
    insights: {
      topPatterns: [
        {
          pattern: '[Timeframe] [Challenge] - [Body Part/Goal]',
          effectiveness: 'high',
          example: '30 Day Ab Challenge - What Actually Happened'
        },
        {
          pattern: 'I Trained Like [Athlete/Style] for [Time]',
          effectiveness: 'high',
          example: 'I Trained Like a Boxer for 14 Days'
        },
        {
          pattern: 'How to Get [Result] (Without [Common Pain])',
          effectiveness: 'high',
          example: 'How to Lose Fat (Without Losing Muscle)'
        },
        {
          pattern: '[Number] Mistakes Keeping You From [Goal]',
          effectiveness: 'medium',
          example: '7 Mistakes Keeping You From Bigger Arms'
        },
        {
          pattern: 'Best [Workout/Exercise] for [Body Part] (Backed by Science)',
          effectiveness: 'medium',
          example: 'Best Chest Exercise (Backed by Science)'
        }
      ],
      worksWell: [
        'clear timeframes (7/14/30 days)',
        'specific body parts (abs, glutes, shoulders)',
        'before/after implication with credible framing',
        'constraints (no equipment, 10 minutes, at home)'
      ],
      avoid: [
        'dangerous promises ("lose 20lbs overnight")',
        'overly generic "get fit fast"',
        'misleading transformation claims',
        'shaming language'
      ],
      audienceTraits: ['goal-oriented', 'wants simple routines', 'responds to challenges', 'seeks credible guidance'],
      optimalLength: { min: 35, max: 65, sweet_spot: 50 },
      powerWords: ['challenge', 'day', 'results', 'transform', 'at home', 'no equipment', 'science-backed', 'fat loss']
    },
    recommendations: [
      'Lead with a timeframe + goal (makes the promise measurable)',
      'Add a constraint (time, equipment, difficulty) to increase relevance',
      'Make the payoff explicit (strength, fat loss, mobility) and keep it believable'
    ],
    exampleTitles: [
      'I Did 100 Pushups a Day for 30 Days (Results)',
      '10-Minute Home Workout for Fat Loss (No Equipment)',
      'The Only 3 Exercises You Need for Bigger Legs',
      'How to Build Muscle on a Busy Schedule',
      '5 Diet Mistakes Ruining Your Progress'
    ]
  },

  finance: {
    niche: 'finance',
    insights: {
      topPatterns: [
        {
          pattern: 'How I Made $[Amount] With [Method] (Step-by-Step)',
          effectiveness: 'high',
          example: 'How I Made $1,000 With a Simple Freelance Funnel (Step-by-Step)'
        },
        {
          pattern: '[Number] Ways to Make Money With [Tool/Platform]',
          effectiveness: 'high',
          example: '7 Ways to Make Money With ChatGPT'
        },
        {
          pattern: 'Beginner’s Guide to [Topic] in [Year]',
          effectiveness: 'high',
          example: 'Beginner’s Guide to Index Funds in 2026'
        },
        {
          pattern: 'Stop Doing This If You Want to [Goal]',
          effectiveness: 'medium',
          example: 'Stop Doing This If You Want to Save More Money'
        },
        {
          pattern: 'I Tried [Strategy] for [Time] - Here’s What Happened',
          effectiveness: 'medium',
          example: 'I Tried Living on $50/Week for a Month - Here’s What Happened'
        }
      ],
      worksWell: [
        'specific numbers ($, %, time)',
        'clear methods (index funds, freelancing, budgeting)',
        'step-by-step framing',
        'risk disclaimers or realism signals ("honest")'
      ],
      avoid: [
        'guaranteed income claims',
        'vague "get rich" promises',
        'no-context screenshots of earnings',
        'overusing hype ("secret hack") without explanation'
      ],
      audienceTraits: ['skeptical', 'results-driven', 'values actionable steps', 'responds to clarity and specificity'],
      optimalLength: { min: 40, max: 70, sweet_spot: 55 },
      powerWords: ['step-by-step', 'beginner', 'strategy', 'mistakes', 'budget', 'investing', 'passive income', 'real numbers']
    },
    recommendations: [
      'Use concrete numbers and timeframes (money niches reward specificity)',
      'Name the method/platform clearly (reduces ambiguity and increases search intent match)',
      'Balance aspiration with credibility (add "real numbers" / "what happened")'
    ],
    exampleTitles: [
      'How to Save $10,000 in 12 Months (Realistic Plan)',
      'Beginner Investing: Index Funds Explained in 10 Minutes',
      '3 Side Hustles That Actually Worked for Me',
      'I Tried Dropshipping for 30 Days - Real Results',
      'The 5 Budgeting Mistakes Keeping You Broke'
    ]
  },

  gaming: {
    niche: 'gaming',
    insights: {
      topPatterns: [
        {
          pattern: '[Game] - I Tried [Challenge] (Can I Do It?)',
          effectiveness: 'high',
          example: 'Elden Ring - I Tried Beating the Game at Level 1 (Can I Do It?)'
        },
        {
          pattern: '[Game] but Every [Rule/Modifier]...',
          effectiveness: 'high',
          example: 'Minecraft but Every Minute Gets Faster'
        },
        {
          pattern: 'I Finally [Achievement] in [Game]',
          effectiveness: 'medium',
          example: 'I Finally Hit Radiant in Valorant'
        },
        {
          pattern: '[Game] - The Most [Adjective] Build/Strategy',
          effectiveness: 'medium',
          example: 'Baldur’s Gate 3 - The Most Overpowered Build'
        },
        {
          pattern: '[Game] Reaction: [Moment/Update] Changed Everything',
          effectiveness: 'medium',
          example: 'Fortnite Reaction: The New Update Changed Everything'
        }
      ],
      worksWell: [
        'game name early',
        'challenge/achievement framing',
        'strong emotional hook (rage, surprise, clutch)',
        'clear modifier rules ("no hit", "hardcore", "one life")'
      ],
      avoid: [
        'missing the game name (hurts search/browse)',
        'generic "best game ever"',
        'overly insider acronyms in the first 3 words',
        'bait-and-switch challenges'
      ],
      audienceTraits: ['community-driven', 'loves challenges', 'responds to hype moments', 'often binge-watches series'],
      optimalLength: { min: 30, max: 60, sweet_spot: 45 },
      powerWords: ['hardcore', 'speedrun', 'no hit', 'one life', 'clutch', 'insane', 'finally', 'but']
    },
    recommendations: [
      'Put the game name first or within the first 3–4 words',
      'Use a simple, explainable rule-modifier challenge (easy to understand at a glance)',
      'Add an emotion/stakes word ("finally", "insane", "clutch") without overclickbaiting'
    ],
    exampleTitles: [
      'Minecraft but I Can’t Touch the Color Green',
      'Elden Ring No-Hit Run (I Regret This)',
      'I Finally Got a Nuke in Warzone',
      'Valorant: The Most Toxic Game I’ve Played',
      'Can I Beat [Game] Using Only [Weapon]?' 
    ]
  },

  lifestyle: {
    niche: 'lifestyle',
    insights: {
      topPatterns: [
        {
          pattern: 'A Day in My Life: [Theme/Job/City]',
          effectiveness: 'high',
          example: 'A Day in My Life: Working From Home in London'
        },
        {
          pattern: 'My [Morning/Night] Routine for [Outcome]',
          effectiveness: 'high',
          example: 'My Morning Routine for Productivity (Realistic)'
        },
        {
          pattern: 'I Changed [Habit] for [Time] - Here’s What Happened',
          effectiveness: 'medium',
          example: 'I Woke Up at 5AM for 30 Days - Here’s What Happened'
        },
        {
          pattern: 'Things I Wish I Knew Before [Life Stage]',
          effectiveness: 'medium',
          example: 'Things I Wish I Knew Before Moving Out'
        },
        {
          pattern: 'Spend a Weekend With Me: [Activity/Theme]',
          effectiveness: 'medium',
          example: 'Spend a Weekend With Me: Reset & Clean'
        }
      ],
      worksWell: [
        'personal storytelling',
        'routine frameworks',
        'relatable specifics (city, job, situation)',
        'self-improvement themes with realism'
      ],
      avoid: [
        'generic "my vlog" titles',
        'overly polished claims that feel unrelatable',
        'vague outcomes ("better life") with no hook'
      ],
      audienceTraits: ['relationship-based viewing', 'seeks relatability', 'likes routines and aesthetics', 'values authenticity'],
      optimalLength: { min: 35, max: 70, sweet_spot: 55 },
      powerWords: ['routine', 'reset', 'realistic', 'day in my life', 'habits', 'cozy', 'productive', 'glow up']
    },
    recommendations: [
      'Make the situation specific (job/city/life stage) to increase relatability',
      'Use routine + outcome framing (productivity, calm, health)',
      'Add a realism signal ("realistic", "no fluff") to build trust'
    ],
    exampleTitles: [
      'A Day in My Life in [City] (Working, Cooking, Gym)',
      'My Night Routine for Better Sleep (Realistic)',
      'I Quit Social Media for 14 Days - What Changed',
      'Weekend Reset: Cleaning + Meal Prep + Planning',
      'Things I Wish I Knew in My 20s'
    ]
  },

  education: {
    niche: 'education',
    insights: {
      topPatterns: [
        {
          pattern: 'How to [Skill] (Step-by-Step)',
          effectiveness: 'high',
          example: 'How to Learn Python (Step-by-Step)'
        },
        {
          pattern: '[Topic] Explained in [Time]',
          effectiveness: 'high',
          example: 'Machine Learning Explained in 10 Minutes'
        },
        {
          pattern: 'The Complete Guide to [Topic]',
          effectiveness: 'high',
          example: 'The Complete Guide to Public Speaking'
        },
        {
          pattern: '[Number] Things You Need to Know About [Topic]',
          effectiveness: 'medium',
          example: '9 Things You Need to Know About Calculus'
        },
        {
          pattern: 'Stop Doing This When Learning [Topic]',
          effectiveness: 'medium',
          example: 'Stop Doing This When Learning Guitar'
        }
      ],
      worksWell: ['clear learning outcomes', 'structured promises (guide/explained)', 'time-to-consume indicators', 'beginner/intermediate targeting'],
      avoid: ['too broad topics with no scope', 'jargon in the first words', 'misleading "master in 1 day" claims'],
      audienceTraits: ['task-focused', 'wants clarity', 'responds to structure', 'often searching with "how to"'],
      optimalLength: { min: 35, max: 75, sweet_spot: 55 },
      powerWords: ['how to', 'explained', 'complete guide', 'step-by-step', 'beginner', 'framework', 'in X minutes']
    },
    recommendations: [
      'Name the exact skill/outcome (what the viewer will be able to do)',
      'Add level targeting (beginner/intermediate) or scope constraints',
      'Use "explained" / "complete guide" to signal structured learning'
    ],
    exampleTitles: [
      'How to Study Efficiently (Step-by-Step System)',
      'Linear Algebra Explained Simply',
      'The Complete Guide to Learning Spanish (Beginner)',
      '10 Mistakes Students Make When Taking Notes',
      'How to Build a Portfolio as a Beginner'
    ]
  },

  entertainment: {
    niche: 'entertainment',
    insights: {
      topPatterns: [
        {
          pattern: 'I Tried [Thing] So You Don’t Have To',
          effectiveness: 'high',
          example: 'I Tried Viral TikTok Hacks So You Don’t Have To'
        },
        {
          pattern: 'We Tested [Thing] - Does It Work?',
          effectiveness: 'high',
          example: 'We Tested 10 Amazon Gadgets - Do They Work?'
        },
        {
          pattern: 'Reacting to [Thing] (First Time)',
          effectiveness: 'medium',
          example: 'Reacting to My Old Videos (First Time)'
        },
        {
          pattern: '[Challenge] With [Twist]',
          effectiveness: 'medium',
          example: 'Spicy Food Challenge With a Twist'
        },
        {
          pattern: 'I Can’t Believe This Happened...',
          effectiveness: 'low',
          example: 'I Can’t Believe This Happened at the Event...'
        }
      ],
      worksWell: ['curiosity hooks with clear premise', 'testing/trying formats', 'social proof (viral)', 'stakes/twists that are explained'],
      avoid: ['pure vague clickbait with no premise', 'titles that hide what the video is about', 'overusing ellipses'],
      audienceTraits: ['impulse-driven clicks', 'likes novelty', 'responds to relatable reactions', 'shares interesting experiments'],
      optimalLength: { min: 30, max: 65, sweet_spot: 48 },
      powerWords: ['tried', 'tested', 'reacting', 'viral', 'worst', 'best', 'challenge', 'does it work']
    },
    recommendations: [
      'State the premise clearly (what you tried/tested) to earn the click',
      'Use "tested" / "does it work" for instant curiosity + clarity',
      'Prefer specific nouns over vague suspense (tell viewers what they’ll get)'
    ],
    exampleTitles: [
      'I Tried Living Like a Celebrity for 24 Hours',
      'We Tested the Most Viral Amazon Products',
      'Reacting to My First YouTube Video',
      '24 Hours Eating Only One Color',
      'I Tried Every Flavor of [Brand]'
    ]
  },

  cooking: {
    niche: 'cooking',
    insights: {
      topPatterns: [
        {
          pattern: '[Recipe] in [Time] (Easy)',
          effectiveness: 'high',
          example: 'Creamy Garlic Pasta in 15 Minutes (Easy)'
        },
        {
          pattern: 'How to Make [Dish] Like a Restaurant',
          effectiveness: 'high',
          example: 'How to Make Fried Rice Like a Restaurant'
        },
        {
          pattern: '[Number] [Meal Type] Ideas for [Goal]',
          effectiveness: 'medium',
          example: '10 High-Protein Lunch Ideas for Fat Loss'
        },
        {
          pattern: '[Cuisine] [Dish] - Better Than Takeout',
          effectiveness: 'medium',
          example: 'Thai Green Curry - Better Than Takeout'
        },
        {
          pattern: 'Stop Ruining [Ingredient] - Do This Instead',
          effectiveness: 'medium',
          example: 'Stop Ruining Chicken Breast - Do This Instead'
        }
      ],
      worksWell: ['recipe/dish name up front', 'time indicators (15 min)', 'ease words (easy, beginner)', 'cuisine + craving language'],
      avoid: ['vague "delicious food"', 'missing key dish name', 'overpromising "zero effort"'],
      audienceTraits: ['search-driven', 'wants quick wins', 'values clarity (ingredients/time)', 'likes repeatable staples'],
      optimalLength: { min: 35, max: 70, sweet_spot: 55 },
      powerWords: ['easy', 'quick', '15-minute', 'crispy', 'creamy', 'one-pan', 'better than takeout', 'high-protein']
    },
    recommendations: [
      'Put the dish/recipe name first (cooking clicks are highly search-based)',
      'Add a time + ease cue (15-minute, one-pan, easy) to boost CTR',
      'Use cuisine/style keywords (Thai, Italian, Korean) to set expectations'
    ],
    exampleTitles: [
      'Easy Chicken Stir Fry in 20 Minutes',
      'How to Make Perfect Crispy Potatoes',
      '5 One-Pan Dinners for Busy Weeknights',
      'High-Protein Meal Prep for the Week',
      'Better Than Takeout Orange Chicken'
    ]
  }
};

function buildGenericProfile(niche) {
  return {
    niche: niche || 'generic',
    insights: {
      topPatterns: [
        {
          pattern: 'How to [Achieve Desired Outcome] (Step-by-Step)',
          effectiveness: 'high',
          example: 'How to Edit Faster (Step-by-Step)'
        },
        {
          pattern: '[Number] Tips to [Improve Outcome]',
          effectiveness: 'medium',
          example: '7 Tips to Speak More Confidently'
        },
        {
          pattern: 'I Tried [Thing] for [Time] - Here’s What Happened',
          effectiveness: 'medium',
          example: 'I Tried Cold Showers for 14 Days - Here’s What Happened'
        }
      ],
      worksWell: ['specific outcomes', 'clear audience targeting', 'numbers/timeframes', 'credible framing'],
      avoid: ['vague titles with no topic', 'clickbait with hidden premise', 'overpromising results'],
      audienceTraits: ['responds to clarity', 'wants value quickly'],
      optimalLength: { min: 35, max: 70, sweet_spot: 52 },
      powerWords: ['how to', 'step-by-step', 'best', 'mistakes', 'guide', 'explained']
    },
    recommendations: [
      'Make the topic explicit in the first half of the title',
      'Use one specificity lever: number, timeframe, or constraint',
      'Prefer concrete nouns over vague suspense'
    ],
    exampleTitles: [
      'How to Get Better at [Skill] (Beginner Guide)',
      '5 Mistakes to Avoid When Starting [Topic]',
      'I Tried [Method] for 30 Days - Results'
    ]
  };
}

/**
 * Analyze what title patterns work best for a given niche.
 * @param {string} niche
 * @param {object} opts
 * @returns {object}
 */
function analyzeNiche(niche, opts = {}) {
  const normalized = normalizeNiche(niche);
  const profile = NICHE_PROFILES[normalized] || buildGenericProfile(normalized);

  // opts hooks (future): allow pruning/limiting
  const maxPatterns = Number.isFinite(opts.maxPatterns) ? opts.maxPatterns : null;
  const out = JSON.parse(JSON.stringify(profile));
  if (maxPatterns && out?.insights?.topPatterns?.length) {
    out.insights.topPatterns = out.insights.topPatterns.slice(0, Math.max(1, maxPatterns));
  }
  return out;
}

function listNiches() {
  return Object.keys(NICHE_PROFILES);
}

module.exports = {
  analyzeNiche,
  listNiches,
  normalizeNiche
};
