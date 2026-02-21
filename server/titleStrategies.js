/**
 * Title Strategies — Psychological Click-Drivers
 * 
 * These are the WHY behind viral titles — the psychological mechanism
 * that makes someone click. Individual formulas are specific instantiations
 * of these strategies.
 * 
 * Each strategy has:
 * - id: DB key
 * - name: Human-readable
 * - emoji: Visual identifier
 * - description: What it is
 * - hook: Why it works psychologically
 * - bestFor: When to use it
 * - regexCategories: Which existing TITLE_FORMULAS categories map here
 */

const STRATEGIES = [
  {
    id: 'curiosity_gap',
    name: 'Curiosity Gap',
    emoji: '🔍',
    description: 'Creates an irresistible knowledge gap the viewer must close',
    hook: 'The brain hates incomplete information. These titles promise a revelation, secret, or answer that the viewer can only get by clicking.',
    bestFor: 'Explainers, reveals, behind-the-scenes, myth-busting',
    regexCategories: ['Curiosity Gap', 'Hidden Truth', 'Hidden Knowledge', 'Hidden Knowledge List', 'Revelation', 'Outcome Reveal', 'Curiosity Bait', 'Exposé'],
  },
  {
    id: 'challenge_experiment',
    name: 'Challenge & Experiment',
    emoji: '🧪',
    description: 'Personal test with an unknown outcome — viewer watches to see what happens',
    hook: 'Combines first-person stakes with uncertainty. The viewer is invested in the outcome because a real person took a real risk.',
    bestFor: 'Product testing, lifestyle experiments, extreme challenges, before/after content',
    regexCategories: ['Challenge/Experiment', 'Challenge', 'Personal Build', 'Money Experiment', 'Social Experiment', 'Superlative Challenge'],
  },
  {
    id: 'authority_proof',
    name: 'Authority & Social Proof',
    emoji: '👑',
    description: 'Leverages credibility, expertise, or scale to create trust',
    hook: 'Humans defer to experts and follow crowds. Expert reactions, massive-scale tests, and professional reviews trigger automatic credibility.',
    bestFor: 'Reactions, reviews, interviews, expert analysis, "I asked 1000 people" format',
    regexCategories: ['Authority React', 'Review', 'Social'],
  },
  {
    id: 'contrarian',
    name: 'Contrarian & Pattern-Break',
    emoji: '⚡',
    description: 'Challenges conventional wisdom or tells people they\'re doing it wrong',
    hook: 'Activates threat-detection: "Am I doing this wrong?" Creates urgency to click and verify. Also signals insider knowledge.',
    bestFor: 'Myth-busting, counter-intuitive advice, "stop doing X" content, hot takes',
    regexCategories: ['Contrarian', 'Reframe'],
  },
  {
    id: 'transformation',
    name: 'Transformation & Results',
    emoji: '🚀',
    description: 'Shows a dramatic before/after or promises a specific measurable outcome',
    hook: 'The viewer sees the end state and wants to know how to get there. Specific numbers (views, dollars, time) make it tangible and believable.',
    bestFor: 'Tutorials with results, money/growth proof, fitness transformations, skill progression',
    regexCategories: ['Transformation', 'Result', 'Money Proof', 'Speed/Efficiency'],
  },
  {
    id: 'how_to',
    name: 'How-To & Educational',
    emoji: '📚',
    description: 'Directly promises to teach a skill or solve a problem',
    hook: 'The viewer has a specific need and the title promises to fill it. Works best when paired with speed ("in 10 minutes") or ease ("without coding").',
    bestFor: 'Tutorials, guides, courses, skill-building, problem-solving',
    regexCategories: ['How-To', 'How-To Speed', 'How-To Shortcut', 'Educational'],
  },
  {
    id: 'listicle',
    name: 'Listicle & Ranking',
    emoji: '📋',
    description: 'Numbered list that promises comprehensive, scannable value',
    hook: 'Numbers create specificity and set expectations. The viewer knows exactly what they\'re getting. Odd numbers and "mistakes" variants perform best.',
    bestFor: 'Roundups, tip compilations, mistake lists, rankings, "X things you didn\'t know"',
    regexCategories: ['Listicle', 'Listicle Explanation'],
  },
  {
    id: 'personal_story',
    name: 'Personal Story & Narrative',
    emoji: '🎭',
    description: 'First-person narrative that creates emotional investment',
    hook: 'Humans are wired for stories. "I quit my job", "I spent $50K", "My first year" — these create parasocial connection and emotional stakes.',
    bestFor: 'Vlogs, journey content, confession/reflection, day-in-the-life, quitting/starting stories',
    regexCategories: ['Personal', 'Personal Story', 'Narrative', 'Hindsight Wisdom'],
  },
  {
    id: 'urgency_fomo',
    name: 'Urgency & FOMO',
    emoji: '⏰',
    description: 'Creates time pressure or fear of missing out',
    hook: 'Loss aversion is stronger than desire for gain. "Before it\'s too late", "while you still can", breaking news — all trigger immediate action.',
    bestFor: 'News, limited-time content, trend-riding, warnings, "last chance" content',
    regexCategories: ['Urgency', 'Breaking News', 'News', 'Timely'],
  },
  {
    id: 'comparison',
    name: 'Comparison & Versus',
    emoji: '⚖️',
    description: 'Pits two things against each other — viewer clicks to see who wins',
    hook: 'Binary choices are cognitively irresistible. The viewer already has a preference and wants to see if they\'re right.',
    bestFor: 'Product comparisons, cheap vs expensive, old vs new, competing methods',
    regexCategories: ['Comparison', 'Value Comparison'],
  },
];

// Build reverse lookup: regex category → strategy id
const CATEGORY_TO_STRATEGY = {};
for (const s of STRATEGIES) {
  for (const cat of s.regexCategories) {
    CATEGORY_TO_STRATEGY[cat] = s.id;
  }
}

// Catch-alls for categories not explicitly mapped
const UNMAPPED_DEFAULTS = {
  'Question': 'curiosity_gap',
  'Superlative': 'curiosity_gap',
  'Superlative Extreme': 'curiosity_gap',
  'Aspiration': 'transformation',
  'Trust Signal': 'authority_proof',
  'Conditional Targeting': 'urgency_fomo',
  'Universal Imperative': 'urgency_fomo',
  'Imperative': 'contrarian',
  'Opinion': 'contrarian',
  'Hypothetical': 'curiosity_gap',
  'Easy/Quick': 'how_to',
  'Recipe': 'how_to',
  'General': null, // genuinely uncategorizable
};

function categoryToStrategy(category) {
  return CATEGORY_TO_STRATEGY[category] || UNMAPPED_DEFAULTS[category] || null;
}

module.exports = { STRATEGIES, CATEGORY_TO_STRATEGY, categoryToStrategy };
