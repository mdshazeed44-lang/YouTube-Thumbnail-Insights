// Hook Patterns - 18 viral opening lines
export const HOOK_PATTERNS = [
  // FOMO & Curiosity
  { id: 1, pattern: 'Have You Heard About..?', views: '16M', category: 'FOMO & Curiosity', color: '#f472b6', icon: '👂', example: 'Have you heard about the new AI that writes entire scripts?', whenToUse: 'Trending topics, new discoveries, viral moments' },
  { id: 2, pattern: 'They Don\'t Want You to Know...', views: '21M', category: 'FOMO & Curiosity', color: '#f472b6', icon: '🤫', example: 'They don\'t want you to know this simple editing trick...', whenToUse: 'Insider secrets, contrarian advice, exclusive knowledge' },
  { id: 3, pattern: 'You\'ve Never Seen...', views: '4M+', category: 'FOMO & Curiosity', color: '#f472b6', icon: '👀', example: 'You\'ve never seen a thumbnail designed like this before...', whenToUse: 'Unique content, first-time reveals, novel approaches' },
  { id: 4, pattern: 'Did You Know That..?', views: '31M', category: 'FOMO & Curiosity', color: '#f472b6', icon: '🤔', example: 'Did you know that your first 3 seconds determine everything?', whenToUse: 'Surprising facts, counter-intuitive insights, educational content' },
  
  // Personal Journey
  { id: 5, pattern: 'I Never Do THIS...', views: '33M', category: 'Personal Journey', color: '#3ea6ff', icon: '🚫', example: 'I never start a video without doing this one thing...', whenToUse: 'Personal rules, unconventional methods, contrarian practices' },
  { id: 6, pattern: 'I Was Today Years Old...', views: '6.6M', category: 'Personal Journey', color: '#3ea6ff', icon: '💡', example: 'I was today years old when I learned this title hack...', whenToUse: 'Recent discoveries, aha moments, humble learning' },
  { id: 7, pattern: 'I Asked Google...', views: '478K', category: 'Personal Journey', color: '#3ea6ff', icon: '🔍', example: 'I asked Google how to fix my CTR and this appeared...', whenToUse: 'Research journeys, problem-solving, relatable searches' },
  { id: 8, pattern: 'I\'m Trying This So You Don\'t Have To...', views: '6.9M', category: 'Personal Journey', color: '#3ea6ff', icon: '🧪', example: 'I\'m trying every thumbnail tool so you don\'t have to...', whenToUse: 'Product reviews, testing content, sacrifice for audience' },
  
  // Value Delivery
  { id: 9, pattern: 'Three Things I Do Before...', views: '8.8M', category: 'Value Delivery', color: '#10B981', icon: '✅', example: 'Three things I do before publishing any video...', whenToUse: 'Checklists, routines, proven processes' },
  { id: 10, pattern: 'Try This to [Goal]...', views: '8M', category: 'Value Delivery', color: '#10B981', icon: '⚡', example: 'Try this to double your CTR in 48 hours...', whenToUse: 'Quick wins, actionable tactics, immediate results' },
  { id: 11, pattern: 'How to Create...', views: '1.3M+', category: 'Value Delivery', color: '#10B981', icon: '🛠️', example: 'How to create thumbnails that actually get clicks...', whenToUse: 'Tutorials, skill-building, step-by-step guides' },
  { id: 12, pattern: 'How to Have the Best...', views: '620K+', category: 'Value Delivery', color: '#10B981', icon: '🏆', example: 'How to have the best hook in your entire niche...', whenToUse: 'Optimization, competitive edge, aspirational content' },
  
  // Authority & Recommendations
  { id: 13, pattern: 'This Is the Best Product...', views: '3.4M', category: 'Authority', color: '#f59e0b', icon: '⭐', example: 'This is the best title analyzer I\'ve ever used...', whenToUse: 'Reviews, endorsements, top recommendations' },
  { id: 14, pattern: 'Questions I Get Asked a Lot...', views: '8.8M', category: 'Authority', color: '#f59e0b', icon: '❓', example: 'Questions I get asked a lot about YouTube growth...', whenToUse: 'FAQ content, expert positioning, audience engagement' },
  { id: 15, pattern: 'A Simple Hack to...', views: 'Varies', category: 'Authority', color: '#f59e0b', icon: '🔧', example: 'A simple hack to find viral title patterns fast...', whenToUse: 'Shortcuts, clever solutions, life hacks' },
  
  // Comparison & Lists
  { id: 16, pattern: 'X vs. Y...', views: '28M', category: 'Comparison', color: '#a78bfa', icon: '⚔️', example: 'Curiosity titles vs. SEO titles: which wins?', whenToUse: 'Product comparisons, strategy debates, versus content' },
  { id: 17, pattern: 'The Top 3 [Items]...', views: 'Varies', category: 'Comparison', color: '#a78bfa', icon: '📊', example: 'The top 3 title mistakes killing your views...', whenToUse: 'Listicles, rankings, curated selections' },
  { id: 18, pattern: 'How to Become a...', views: '22M', category: 'Comparison', color: '#a78bfa', icon: '🎯', example: 'How to become a YouTube strategist in 90 days...', whenToUse: 'Transformation content, skill development, identity shift' }
]

// Thumbnail Psychology - colors, faces, composition rules
export const THUMBNAIL_PSYCHOLOGY = {
  colors: [
    { 
      name: 'Red & Orange', 
      hex: ['#FF0000', '#FF6B00'], 
      psychology: 'Urgency, excitement, attention-grabbing', 
      whenToUse: 'Action content, challenges, high-energy videos',
      example: 'MrBeast uses red/orange for high-stakes challenges',
      effectiveness: '95%'
    },
    { 
      name: 'Yellow & Gold', 
      hex: ['#FFD700', '#FFC107'], 
      psychology: 'Optimism, curiosity, value', 
      whenToUse: 'Educational content, tutorials, "golden" insights',
      example: 'vidIQ uses yellow for educational thumbnails',
      effectiveness: '88%'
    },
    { 
      name: 'Blue & Cyan', 
      hex: ['#00A8FF', '#00E5FF'], 
      psychology: 'Trust, professionalism, calm', 
      whenToUse: 'Tech reviews, analysis, professional content',
      example: 'Linus Tech Tips blue branding',
      effectiveness: '82%'
    },
    { 
      name: 'Purple & Magenta', 
      hex: ['#B58AF6', '#FF00FF'], 
      psychology: 'Mystery, creativity, premium', 
      whenToUse: 'Creative content, storytelling, premium offerings',
      example: 'Film Booth purple for cinematic content',
      effectiveness: '79%'
    },
    { 
      name: 'Green & Lime', 
      hex: ['#00FF00', '#10B981'], 
      psychology: 'Growth, success, money', 
      whenToUse: 'Finance, success stories, growth content',
      example: 'Finance creators use green for money topics',
      effectiveness: '85%'
    }
  ],
  faces: [
    {
      emotion: 'Surprise/Shock',
      description: 'Wide eyes, open mouth, raised eyebrows',
      retention: '70-90%',
      icon: '😲',
      whenToUse: 'Reveals, unexpected results, shocking discoveries',
      warning: 'Must match actual content - fake emotions damage trust',
      example: 'Paddy Galloway data: highest retention trigger'
    },
    {
      emotion: 'Excitement',
      description: 'Bright smile, energetic pose, animated expression',
      retention: '65-80%',
      icon: '🤩',
      whenToUse: 'Success stories, wins, positive transformations',
      warning: 'Ensure energy matches video tone',
      example: 'Tech unboxing, achievement reveals'
    },
    {
      emotion: 'Curiosity',
      description: 'Questioning look, raised eyebrow, thoughtful gaze',
      retention: '60-75%',
      icon: '🤔',
      whenToUse: 'Mystery content, problem-solving, investigations',
      warning: 'Works best with complementary title curiosity gap',
      example: 'Documentary-style content, analysis videos'
    },
    {
      emotion: 'Determination',
      description: 'Focused eyes, strong jawline, confident pose',
      retention: '55-70%',
      icon: '😤',
      whenToUse: 'Challenges, grit content, motivational videos',
      warning: 'Can appear intimidating - balance with approachable elements',
      example: 'Fitness challenges, business journeys'
    }
  ],
  composition: [
    {
      rule: 'Rule of Thirds',
      description: 'Place focal point at intersection of imaginary grid lines',
      impact: 'Creates visual balance and draws eye naturally',
      icon: '📐',
      example: 'Face positioned 1/3 from left, text in opposite third',
      difficulty: 'Easy'
    },
    {
      rule: 'Single Focal Point',
      description: 'One dominant element that captures attention first',
      impact: 'Prevents overwhelming viewer - clarity wins clicks',
      icon: '🎯',
      example: 'Large face OR large text OR large object - not all three',
      difficulty: 'Medium'
    },
    {
      rule: 'High Contrast',
      description: 'Dark background + light text (or vice versa)',
      impact: 'Ensures readability on mobile (50%+ of traffic)',
      icon: '⚫⚪',
      example: 'Black background with white/yellow text, or white bg with black text',
      difficulty: 'Easy'
    },
    {
      rule: 'Text: 3-7 Words Max',
      description: 'Large, bold font - readable on phone screens',
      impact: 'Mobile users can read instantly, adds context beyond title',
      icon: '📝',
      example: '"INSANE RESULT" or "This Changed Everything"',
      difficulty: 'Easy'
    },
    {
      rule: 'Brand Consistency',
      description: 'Recurring color schemes, text placement, logo position',
      impact: 'Viewers recognize your content at a glance in feeds',
      icon: '🎨',
      example: 'Film Booth yellow/black, vidIQ bold colors, consistent style',
      difficulty: 'Hard'
    }
  ]
}

// Title Formulas - 7 proven formulas
export const TITLE_FORMULAS = [
  {
    id: 1,
    formula: 'Stop Doing This',
    psychology: 'Creates cognitive dissonance - challenges viewer\'s beliefs',
    example: 'Stop Doing 100 Pushups a Day. I\'m Begging You!',
    views: '5.1M',
    channel: 'ATHLEAN-X',
    color: '#f87171',
    icon: '🛑',
    howToUse: 'Identify common practices in your niche that are wrong/suboptimal',
    whenItWorks: 'Best for educational content, debunking myths, contrarian viewpoints'
  },
  {
    id: 2,
    formula: 'X Habits to [Desired Outcome]',
    psychology: 'Promises specific, actionable solutions',
    example: '4 One-Minute Habits That Save Me 20+ Hours a Week',
    views: '800K',
    channel: 'Various',
    color: '#10B981',
    icon: '✅',
    howToUse: 'Combine small effort (one-minute) with big payoff (20+ hours)',
    whenItWorks: 'Productivity, self-improvement, life hacks'
  },
  {
    id: 3,
    formula: 'This Will Change Your Life Forever',
    psychology: 'Hope + transformation promise',
    example: 'This Plugin Will Change the Way You Mix Forever',
    views: '40% CTR increase',
    channel: 'Jake Thomas test',
    color: '#a78bfa',
    icon: '⚡',
    howToUse: 'Reserve for genuinely transformative content - must deliver on promise',
    whenItWorks: 'Product reviews, breakthrough discoveries, life-changing tools'
  },
  {
    id: 4,
    formula: 'Things You Should Never Do...',
    psychology: 'Fear + curiosity + controversy',
    example: '20 Halloween Candies You Should Never Eat',
    views: '400K+',
    channel: 'Various',
    color: '#f59e0b',
    icon: '⚠️',
    howToUse: 'Creates debate - engages both believers and skeptics in comments',
    whenItWorks: 'Health, safety, consumer warnings, listicles'
  },
  {
    id: 5,
    formula: 'I Tried...and This Happened...',
    psychology: 'Experiment/shortcut to learning',
    example: 'I Tried YouTube Automation For 150 Days (Channel Exploded)',
    views: '200K+',
    channel: 'Various',
    color: '#3ea6ff',
    icon: '🧪',
    howToUse: 'Document your experiment/journey so viewer learns without doing the work',
    whenItWorks: 'Challenges, experiments, case studies, result reveals'
  },
  {
    id: 6,
    formula: 'How to [Task] in [Timeframe]',
    psychology: 'Specific goal + time constraint',
    example: 'Become a Better Reader in 8 Minutes',
    views: '1M+',
    channel: 'Elizabeth Filips',
    color: '#22d3ee',
    icon: '⏱️',
    howToUse: 'Works for both Browse AND Search traffic - dual-purpose formula',
    whenItWorks: 'Tutorials, quick wins, skill-building, evergreen content'
  },
  {
    id: 7,
    formula: 'What No One Tells You About...',
    psychology: 'Exclusivity + FOMO + secrets',
    example: 'The Best Relationship Advice No One Ever Told You',
    views: '200K in 4 days',
    channel: 'Various',
    color: '#f472b6',
    icon: '🤫',
    howToUse: 'Reveal insider knowledge, hidden truths, or overlooked wisdom',
    whenItWorks: 'Advice, insider tips, contrarian views, expert knowledge'
  }
]

// Pre-Production Checklist items
export const PRE_PRODUCTION_CHECKLIST = [
  {
    question: 'Can you explain it in one sentence?',
    why: 'If you can\'t, viewers won\'t understand from title/thumbnail',
    icon: '💬',
    color: '#f472b6'
  },
  {
    question: 'Would a stranger care about it?',
    why: 'Your core audience will watch anything - new viewers need compelling hooks',
    icon: '👥',
    color: '#3ea6ff'
  },
  {
    question: 'Does it create curiosity or solve a painful problem?',
    why: 'Neutral topics don\'t drive clicks - need emotional pull',
    icon: '🎯',
    color: '#10B981'
  },
  {
    question: 'Is the packaging clear and compelling?',
    why: 'Great content with weak packaging = no views',
    icon: '🎨',
    color: '#f59e0b'
  },
  {
    question: 'Can you deliver on the promise?',
    why: 'Misleading packaging damages trust and long-term performance',
    icon: '⚖️',
    color: '#a78bfa'
  },
  {
    question: 'Does it fit Browse, Casual, AND New viewers?',
    why: 'Core fans are 20% of your potential - don\'t leave 80% on the table',
    icon: '🎪',
    color: '#FF0000'
  }
]
