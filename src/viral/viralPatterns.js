// Viral patterns database
// Lightweight heuristic patterns commonly found in breakout YouTube titles.
// NOTE: Matching a pattern does NOT guarantee virality; it only correlates with proven structures.

const VIRAL_PATTERNS = [
  {
    id: 'extreme_experiment_duration',
    name: 'I [verbed] [extreme thing] for [time]'
    ,
    description: 'Personal experiment with an extreme constraint + timeframe (creates narrative + stakes).',
    // Examples: "I Ate Only Steak for 30 Days", "I Worked 100 Hours a Week for a Month"
    matchers: [
      /^(i|we)\s+(?:tried|did|spent|lived|survived|worked|ate|drank|slept|trained|ran|quit|started|built|learned|studied|used|tested)\b[\s\S]{0,60}\bfor\s+\d+\s*(?:minutes?|hours?|days?|weeks?|months?|years?)\b/i,
      /\bfor\s+\d+\s*(?:minutes?|hours?|days?|weeks?|months?|years?)\b/i
    ],
    examples: [
      'I Ate Only Steak for 30 Days',
      'I Used No Phone for 14 Days',
      'I Worked 100 Hours a Week for a Month'
    ]
  },
  {
    id: 'numbered_list_emotional_outcome',
    name: '[Number] [things] that [emotional outcome]'
    ,
    description: 'List format + emotional payoff (shareable + scannable).',
    matchers: [
      /^\d+\s+(?:things|ways|tips|mistakes|reasons|habits|secrets|rules|lessons)\b[\s\S]{0,40}\b(?:that|to)\b/i,
      /^top\s+\d+\b/i
    ],
    examples: [
      '7 Mistakes That Are Ruining Your Sleep',
      '10 Things That Made Me Happier',
      '5 Rules That Will Change Your Finances'
    ]
  },
  {
    id: 'truth_about_controversial',
    name: 'The truth about [controversial topic]'
    ,
    description: 'Implied misinformation + reveal (curiosity + contrarian).',
    matchers: [
      /^the\s+truth\s+about\b/i,
      /\btruth\s+about\b/i
    ],
    examples: [
      'The Truth About Creatine',
      'The Truth About Working From Home',
      'The Truth About AI Taking Your Job'
    ]
  },
  {
    id: 'authority_wrong_about_topic',
    name: 'Why [authority figure] is wrong about [topic]'
    ,
    description: 'Status/authority challenge (drives debate + clicks).',
    matchers: [
      /^why\b[\s\S]{0,35}\bis\s+wrong\s+about\b/i,
      /\bis\s+wrong\s+about\b/i
    ],
    examples: [
      'Why Most Financial Advisors Are Wrong About Index Funds',
      'Why Your Doctor Is Wrong About Calories',
      'Why Your Teacher Was Wrong About History'
    ]
  },
  {
    id: 'status_contrast_life_decision',
    name: 'I Quit/Left [high status] to [unexpected path]'
    ,
    description: 'Status contrast + bold decision (high shareability + curiosity).',
    matchers: [
      /^(i|we)\s+(?:quit|left|walked\s+away\s+from)\b[\s\S]{0,40}\bto\b[\s\S]{0,40}$/i,
      /\bquit\s+my\b/i
    ],
    examples: [
      'I Quit My $300K Job to Sell Hot Dogs',
      'I Left Google to Become a Farmer',
      'I Quit School to Build a Startup'
    ]
  },
  {
    id: 'challenge_consequence',
    name: 'If I [do X], then [consequence]'
    ,
    description: 'Conditional stakes hook (creates a clear “what happens?” open loop).',
    matchers: [
      /^if\s+i\b[\s\S]{0,60}\bthen\b/i,
      /^if\s+we\b[\s\S]{0,60}\bthen\b/i
    ],
    examples: [
      'If I Miss This Shot, I Delete My Channel',
      'If I Lose This Game, I Quit Forever',
      'If I Fail This Test, I Drop Out'
    ]
  }
];

module.exports = {
  VIRAL_PATTERNS
};
