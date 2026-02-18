import React, { useState, useMemo } from 'react'

// Expanded hook library - 50+ viral opening patterns
const VIRAL_HOOKS = [
  // FOMO & Curiosity (15 patterns)
  { id: 1, pattern: 'Have You Heard About..?', views: 16000000, category: 'FOMO & Curiosity', color: '#f472b6', icon: '👂', examples: ['Have you heard about the new AI that writes entire scripts?', 'Have you heard about this viral editing technique?', 'Have you heard what happened to MrBeast\'s channel?'], whenToUse: 'Trending topics, new discoveries, viral moments', variations: ['Did you hear..?', 'You won\'t believe what I just heard about...', 'Everyone\'s talking about... have you heard?'] },
  { id: 2, pattern: 'They Don\'t Want You to Know...', views: 21000000, category: 'FOMO & Curiosity', color: '#f472b6', icon: '🤫', examples: ['They don\'t want you to know this simple editing trick', 'YouTube doesn\'t want you to know about this algorithm loophole', 'Big creators don\'t want you to know their thumbnail secret'], whenToUse: 'Insider secrets, contrarian advice, exclusive knowledge', variations: ['What they won\'t tell you...', 'The truth they\'re hiding...', 'Nobody talks about this but...'] },
  { id: 3, pattern: 'You\'ve Never Seen...', views: 4000000, category: 'FOMO & Curiosity', color: '#f472b6', icon: '👀', examples: ['You\'ve never seen a thumbnail designed like this before', 'You\'ve never seen retention data like this', 'You\'ve never seen editing at this level'], whenToUse: 'Unique content, first-time reveals, novel approaches', variations: ['This is unlike anything you\'ve seen...', 'Nobody\'s ever shown you...', 'I\'ve never seen...'] },
  { id: 4, pattern: 'Did You Know That..?', views: 31000000, category: 'FOMO & Curiosity', color: '#f472b6', icon: '🤔', examples: ['Did you know that your first 3 seconds determine everything?', 'Did you know YouTube changed the algorithm?', 'Did you know thumbnails matter more than titles?'], whenToUse: 'Surprising facts, counter-intuitive insights, educational content', variations: ['You probably didn\'t know...', 'Most people don\'t realize...', 'Here\'s what you didn\'t know about...'] },
  { id: 5, pattern: 'This Changes Everything...', views: 12000000, category: 'FOMO & Curiosity', color: '#f472b6', icon: '💥', examples: ['This YouTube update changes everything', 'This one stat changes everything about thumbnails', 'This simple trick changes everything'], whenToUse: 'Game-changing discoveries, paradigm shifts, major updates', variations: ['Everything just changed because...', 'This will change the way you...', 'After this, nothing\'s the same'] },
  { id: 6, pattern: 'The Secret to...', views: 18000000, category: 'FOMO & Curiosity', color: '#f472b6', icon: '🔐', examples: ['The secret to viral thumbnails nobody talks about', 'The secret algorithm hack top creators use', 'The secret to doubling your CTR'], whenToUse: 'Insider knowledge, proven tactics, hidden strategies', variations: ['The hidden secret of...', 'What\'s the secret to...?', 'I discovered the secret to...'] },
  { id: 7, pattern: 'What If I Told You...', views: 8500000, category: 'FOMO & Curiosity', color: '#f472b6', icon: '💭', examples: ['What if I told you titles don\'t matter?', 'What if I told you you\'re doing thumbnails wrong?', 'What if I told you the algorithm favors THIS?'], whenToUse: 'Counter-intuitive claims, belief challenges, surprising revelations', variations: ['Imagine if...', 'What if...', 'You won\'t believe this but...'] },
  { id: 8, pattern: 'This Sounds Crazy But...', views: 6200000, category: 'FOMO & Curiosity', color: '#f472b6', icon: '🤪', examples: ['This sounds crazy but blurry thumbnails get MORE clicks', 'This sounds crazy but longer titles perform better', 'This sounds crazy but I stopped doing SEO and grew faster'], whenToUse: 'Contrarian advice, unconventional tactics, surprising results', variations: ['I know this sounds insane...', 'Crazy idea:...', 'Hear me out:...'] },
  { id: 9, pattern: 'The Truth About...', views: 14000000, category: 'FOMO & Curiosity', color: '#f472b6', icon: '✨', examples: ['The truth about YouTube thumbnails in 2026', 'The truth about going viral', 'The truth about what viewers ACTUALLY want'], whenToUse: 'Myth-busting, reality checks, honest insights', variations: ['The real truth is...', 'Nobody tells you the truth about...', 'Let me tell you what\'s really going on...'] },
  { id: 10, pattern: 'Before You...Make Sure You...', views: 9800000, category: 'FOMO & Curiosity', color: '#f472b6', icon: '⚠️', examples: ['Before you publish, make sure you check THIS', 'Before you design your thumbnail, watch this', 'Before you write your next title, read this'], whenToUse: 'Warning content, preventive advice, pre-action guidance', variations: ['Don\'t... until you...', 'Before you do X, do Y first', 'Stop! Do this before...'] },
  { id: 11, pattern: 'Nobody Talks About...', views: 7600000, category: 'FOMO & Curiosity', color: '#f472b6', icon: '🔇', examples: ['Nobody talks about this retention killer', 'Nobody talks about the REAL reason views drop', 'Nobody talks about what happens after you go viral'], whenToUse: 'Overlooked topics, hidden problems, taboo subjects', variations: ['Everyone ignores...', 'Why does nobody mention...?', 'The thing nobody says about...'] },
  { id: 12, pattern: 'I Wish Someone Told Me...', views: 5900000, category: 'FOMO & Curiosity', color: '#f472b6', icon: '💡', examples: ['I wish someone told me this before I started YouTube', 'I wish someone told me thumbnails work like THIS', 'I wish someone told me the algorithm doesn\'t care about X'], whenToUse: 'Hindsight wisdom, lessons learned, beginner advice', variations: ['If only I knew...', 'What I wish I knew earlier...', 'Someone should have told me...'] },
  { id: 13, pattern: 'Why Everyone\'s Wrong About...', views: 11000000, category: 'FOMO & Curiosity', color: '#f472b6', icon: '❌', examples: ['Why everyone\'s wrong about clickbait', 'Why everyone\'s wrong about the algorithm', 'Why everyone\'s wrong about retention'], whenToUse: 'Contrarian takes, correcting misconceptions, debate content', variations: ['Everyone gets this wrong...', 'The biggest misconception about...', 'Stop believing this lie about...'] },
  { id: 14, pattern: 'You\'re Doing This Wrong...', views: 13500000, category: 'FOMO & Curiosity', color: '#f472b6', icon: '🚨', examples: ['You\'re doing thumbnails wrong (here\'s why)', 'You\'re doing YouTube SEO wrong', 'You\'re doing retention optimization wrong'], whenToUse: 'Corrective content, common mistakes, improvement advice', variations: ['Everyone\'s doing X wrong', 'Stop doing it this way...', 'The wrong way vs the right way'] },
  { id: 15, pattern: 'The One Thing...', views: 10200000, category: 'FOMO & Curiosity', color: '#f472b6', icon: '1️⃣', examples: ['The one thing that changed my YouTube career', 'The one thing all viral videos have in common', 'The one thing you MUST fix on your channel'], whenToUse: 'Singular focus, key insights, essential advice', variations: ['If you do only one thing...', 'The single most important...', 'The only thing that matters is...'] },

  // Personal Journey (12 patterns)
  { id: 16, pattern: 'I Never Do THIS...', views: 33000000, category: 'Personal Journey', color: '#3ea6ff', icon: '🚫', examples: ['I never start a video without doing this one thing', 'I never publish without checking these 3 metrics', 'I never use these thumbnail colors anymore'], whenToUse: 'Personal rules, unconventional methods, contrarian practices', variations: ['I stopped doing...', 'I refuse to...', 'Never again will I...'] },
  { id: 17, pattern: 'I Was Today Years Old...', views: 6600000, category: 'Personal Journey', color: '#3ea6ff', icon: '💡', examples: ['I was today years old when I learned this title hack', 'I was today years old when I discovered THIS about the algorithm', 'I was today years old when I realized thumbnails work backwards'], whenToUse: 'Recent discoveries, aha moments, humble learning', variations: ['Just found out that...', 'I literally just discovered...', 'Today I learned...'] },
  { id: 18, pattern: 'I Asked Google...', views: 478000, category: 'Personal Journey', color: '#3ea6ff', icon: '🔍', examples: ['I asked Google how to fix my CTR and this appeared', 'I Googled "viral thumbnails" and found THIS', 'I searched "YouTube algorithm" and was shocked'], whenToUse: 'Research journeys, problem-solving, relatable searches', variations: ['I searched for... and found...', 'Google showed me...', 'I looked up... and discovered...'] },
  { id: 19, pattern: 'I\'m Trying This So You Don\'t Have To...', views: 6900000, category: 'Personal Journey', color: '#3ea6ff', icon: '🧪', examples: ['I\'m trying every thumbnail tool so you don\'t have to', 'I tested 100 titles so you don\'t have to', 'I analyzed 500 viral videos so you don\'t have to'], whenToUse: 'Product reviews, testing content, sacrifice for audience', variations: ['I did the work for you...', 'I tested this so you can skip...', 'Save yourself the trouble — I already tried...'] },
  { id: 20, pattern: 'Here\'s What Happened When I...', views: 15000000, category: 'Personal Journey', color: '#3ea6ff', icon: '📊', examples: ['Here\'s what happened when I stopped doing SEO', 'Here\'s what happened when I changed my thumbnails', 'Here\'s what happened when I ignored the algorithm'], whenToUse: 'Result reveals, experiment outcomes, case studies', variations: ['When I did X, this happened...', 'The result of doing X was...', 'After I changed X, Y happened'] },
  { id: 21, pattern: 'I Spent X Hours/Days...', views: 9200000, category: 'Personal Journey', color: '#3ea6ff', icon: '⏰', examples: ['I spent 100 hours analyzing viral thumbnails', 'I spent 30 days testing title formulas', 'I spent a week studying top creators'], whenToUse: 'Time investment stories, dedication content, deep research', variations: ['After X hours of...', 'I dedicated X days to...', 'X hours later, here\'s what I found'] },
  { id: 22, pattern: 'My Biggest Mistake Was...', views: 11500000, category: 'Personal Journey', color: '#3ea6ff', icon: '😬', examples: ['My biggest mistake was ignoring thumbnails', 'My biggest YouTube mistake cost me 100K views', 'My biggest regret as a creator'], whenToUse: 'Vulnerability content, lessons learned, cautionary tales', variations: ['I regret doing...', 'The worst thing I did was...', 'If I could go back, I\'d never...'] },
  { id: 23, pattern: 'From X to Y in Z Time...', views: 17000000, category: 'Personal Journey', color: '#3ea6ff', icon: '📈', examples: ['From 0 to 100K subs in 6 months', 'From 1% CTR to 12% in 30 days', 'From broke to $10K/month on YouTube'], whenToUse: 'Transformation stories, progress updates, achievement reveals', variations: ['How I went from X to Y', 'My journey from X to Y', 'X to Y: here\'s how'] },
  { id: 24, pattern: 'I Quit...and Here\'s Why...', views: 8800000, category: 'Personal Journey', color: '#3ea6ff', icon: '👋', examples: ['I quit doing daily uploads and here\'s why', 'I quit chasing the algorithm (best decision ever)', 'I quit using stock thumbnails'], whenToUse: 'Decision reveals, strategy pivots, controversial choices', variations: ['Why I stopped doing...', 'I walked away from...', 'I gave up on... and never looked back'] },
  { id: 25, pattern: 'The Day Everything Changed...', views: 7100000, category: 'Personal Journey', color: '#3ea6ff', icon: '⚡', examples: ['The day I discovered THIS about thumbnails', 'The day my channel exploded (here\'s what I did)', 'The day I realized the algorithm works backwards'], whenToUse: 'Pivotal moments, breakthrough stories, turning points', variations: ['Everything shifted when...', 'The moment that changed everything...', 'This is when it all clicked'] },
  { id: 26, pattern: 'I Challenged Myself to...', views: 12700000, category: 'Personal Journey', color: '#3ea6ff', icon: '🎯', examples: ['I challenged myself to post daily for 30 days', 'I challenged myself to make a viral video in 24 hours', 'I challenged myself to design 100 thumbnails'], whenToUse: 'Challenge content, self-improvement, experiment documentation', variations: ['I dared myself to...', 'My X-day challenge...', 'I set out to...'] },
  { id: 27, pattern: 'What I Learned After...', views: 10900000, category: 'Personal Journey', color: '#3ea6ff', icon: '📚', examples: ['What I learned after 1000 videos', 'What I learned after analyzing 500 thumbnails', 'What I learned after a year on YouTube'], whenToUse: 'Retrospective content, accumulated wisdom, milestone reflections', variations: ['After X, I realized...', 'X taught me...', 'Looking back on X years of...'] },

  // Value Delivery (10 patterns)
  { id: 28, pattern: 'Three Things I Do Before...', views: 8800000, category: 'Value Delivery', color: '#10B981', icon: '✅', examples: ['Three things I do before publishing any video', 'Three things I check before going live', '3 things I do before designing thumbnails'], whenToUse: 'Checklists, routines, proven processes', variations: ['X steps I take before...', 'My pre-X routine', 'Before I do X, I always...'] },
  { id: 29, pattern: 'Try This to [Goal]...', views: 8000000, category: 'Value Delivery', color: '#10B981', icon: '⚡', examples: ['Try this to double your CTR in 48 hours', 'Try this one trick to boost retention', 'Try this thumbnail hack for instant results'], whenToUse: 'Quick wins, actionable tactics, immediate results', variations: ['Do this to...', 'Want to X? Try this...', 'Quick way to...'] },
  { id: 30, pattern: 'How to Create...', views: 1300000, category: 'Value Delivery', color: '#10B981', icon: '🛠️', examples: ['How to create thumbnails that actually get clicks', 'How to create viral titles in 5 minutes', 'How to create a YouTube strategy that works'], whenToUse: 'Tutorials, skill-building, step-by-step guides', variations: ['The process for creating...', 'Create X using this method', 'Building X: a guide'] },
  { id: 31, pattern: 'How to Have the Best...', views: 620000, category: 'Value Delivery', color: '#10B981', icon: '🏆', examples: ['How to have the best hook in your entire niche', 'How to have the highest CTR on YouTube', 'How to have unbeatable thumbnails'], whenToUse: 'Optimization, competitive edge, aspirational content', variations: ['Get the best X by doing...', 'Achieve peak X with...', 'The ultimate X guide'] },
  { id: 32, pattern: 'X Ways to [Goal] Faster...', views: 13000000, category: 'Value Delivery', color: '#10B981', icon: '🚀', examples: ['5 ways to grow your channel faster', '7 ways to improve thumbnails faster', '3 ways to boost CTR faster'], whenToUse: 'Efficiency content, speed tactics, optimization', variations: ['Speed up X with these Y tips', 'Faster X using...', 'Quick X techniques'] },
  { id: 33, pattern: 'The Ultimate Guide to...', views: 9500000, category: 'Value Delivery', color: '#10B981', icon: '📖', examples: ['The ultimate guide to YouTube thumbnails', 'The ultimate guide to viral titles', 'The ultimate guide to CTR optimization'], whenToUse: 'Comprehensive content, deep dives, authoritative guides', variations: ['Complete guide to...', 'Everything you need to know about...', 'Master X with this guide'] },
  { id: 34, pattern: 'Step-by-Step: How to...', views: 7800000, category: 'Value Delivery', color: '#10B981', icon: '👣', examples: ['Step-by-step: how to design viral thumbnails', 'Step-by-step: how to write better titles', 'Step-by-step: how to analyze your CTR'], whenToUse: 'Tutorial content, beginner-friendly guides, process walkthroughs', variations: ['Follow these steps to...', 'Do X step-by-step', 'The exact process for...'] },
  { id: 35, pattern: 'X Things You Should Do Right Now...', views: 10500000, category: 'Value Delivery', color: '#10B981', icon: '⏱️', examples: ['5 things you should do to your channel right now', '3 thumbnail changes you should make today', '7 title improvements you can do immediately'], whenToUse: 'Urgent action items, immediate improvements, quick wins', variations: ['Do this immediately...', 'Right now, go and...', 'Urgent: X things to change'] },
  { id: 36, pattern: 'The Simple Way to...', views: 6700000, category: 'Value Delivery', color: '#10B981', icon: '✨', examples: ['The simple way to improve your thumbnails', 'The simple way to write better titles', 'The simple way to boost retention'], whenToUse: 'Simplification content, easy solutions, beginner-friendly', variations: ['Easy method for...', 'Simplify X with...', 'The easiest way to...'] },
  { id: 37, pattern: 'Master X in Y Minutes...', views: 11200000, category: 'Value Delivery', color: '#10B981', icon: '⚡', examples: ['Master thumbnail design in 10 minutes', 'Master title psychology in 5 minutes', 'Master CTR optimization in 15 minutes'], whenToUse: 'Quick learning, crash courses, time-constrained education', variations: ['Learn X in Y minutes', 'Quick X mastery guide', 'Y-minute X crash course'] },

  // Authority & Social Proof (8 patterns)
  { id: 38, pattern: 'This Is the Best...', views: 3400000, category: 'Authority', color: '#f59e0b', icon: '⭐', examples: ['This is the best title analyzer I\'ve ever used', 'This is the best thumbnail tool on the market', 'This is the best YouTube strategy in 2026'], whenToUse: 'Reviews, endorsements, top recommendations', variations: ['The best X is...', 'Nothing beats...', 'Top-rated X:...'] },
  { id: 39, pattern: 'Questions I Get Asked a Lot...', views: 8800000, category: 'Authority', color: '#f59e0b', icon: '❓', examples: ['Questions I get asked a lot about YouTube growth', 'FAQ: thumbnails and CTR', 'Everyone asks me about this'], whenToUse: 'FAQ content, expert positioning, audience engagement', variations: ['You always ask me...', 'My most-asked question is...', 'People keep asking me...'] },
  { id: 40, pattern: 'A Simple Hack to...', views: 5000000, category: 'Authority', color: '#f59e0b', icon: '🔧', examples: ['A simple hack to find viral title patterns fast', 'A simple thumbnail hack nobody uses', 'A simple algorithm hack that still works'], whenToUse: 'Shortcuts, clever solutions, life hacks', variations: ['Easy trick for...', 'Little-known hack:...', 'This hack will...'] },
  { id: 41, pattern: 'After X Years, Here\'s What I Know...', views: 14500000, category: 'Authority', color: '#f59e0b', icon: '🎓', examples: ['After 5 years on YouTube, here\'s what I know about thumbnails', 'After analyzing 1000 videos, here\'s the pattern', 'After 10 years, here\'s my top advice'], whenToUse: 'Experience-based advice, long-term insights, veteran wisdom', variations: ['X years taught me...', 'After all this time, I learned...', 'Years of experience showed me...'] },
  { id: 42, pattern: 'I Analyzed X and Found...', views: 16800000, category: 'Authority', color: '#f59e0b', icon: '🔬', examples: ['I analyzed 500 viral thumbnails and found THIS', 'I analyzed top creators and discovered a pattern', 'I studied 1000 titles and found the secret formula'], whenToUse: 'Research content, data-driven insights, pattern discovery', variations: ['After analyzing X...', 'I studied X and discovered...', 'Research reveals...'] },
  { id: 43, pattern: 'Top Creators Do This...', views: 12300000, category: 'Authority', color: '#f59e0b', icon: '👑', examples: ['Top creators all do THIS with their thumbnails', 'What successful YouTubers know about CTR', 'Elite creators use this title formula'], whenToUse: 'Aspirational content, best practices, industry secrets', variations: ['Successful people always...', 'The pros know...', 'What top performers do differently'] },
  { id: 44, pattern: 'I Interviewed X and They Said...', views: 9100000, category: 'Authority', color: '#f59e0b', icon: '🎤', examples: ['I interviewed MrBeast and he revealed this', 'I talked to top creators about thumbnails', 'Industry expert shared this secret with me'], whenToUse: 'Interview content, expert quotes, authority borrowing', variations: ['X told me...', 'According to expert X...', 'I asked X and they revealed...'] },
  { id: 45, pattern: 'Why the Best...', views: 10700000, category: 'Authority', color: '#f59e0b', icon: '🏅', examples: ['Why the best YouTubers use THIS thumbnail style', 'Why the best titles all have this in common', 'Why top creators ignore the algorithm'], whenToUse: 'Best practice analysis, pattern explanation, elite tactics', variations: ['What makes the best X...', 'The reason top X works...', 'Elite X all share...'] },

  // Comparison & Lists (5 patterns)
  { id: 46, pattern: 'X vs. Y...', views: 28000000, category: 'Comparison', color: '#a78bfa', icon: '⚔️', examples: ['Curiosity titles vs. SEO titles: which wins?', 'Bright thumbnails vs. dark thumbnails', 'Short videos vs. long videos: the data'], whenToUse: 'Product comparisons, strategy debates, versus content', variations: ['Comparing X and Y', 'X or Y? Which is better?', 'The battle: X vs Y'] },
  { id: 47, pattern: 'The Top X [Items]...', views: 15000000, category: 'Comparison', color: '#a78bfa', icon: '📊', examples: ['The top 3 title mistakes killing your views', 'The top 5 thumbnail colors that work', 'The top 10 YouTube channels to study'], whenToUse: 'Listicles, rankings, curated selections', variations: ['Best X things for...', 'My top X picks', 'X things you need to know'] },
  { id: 48, pattern: 'X Things [Group] Always Do...', views: 11600000, category: 'Comparison', color: '#a78bfa', icon: '👥', examples: ['5 things successful YouTubers always do', '7 things viral videos have in common', '3 things top creators never skip'], whenToUse: 'Pattern identification, success traits, best practices', variations: ['What X always does', 'Common traits of X', 'X never forgets to...'] },
  { id: 49, pattern: 'How to Become a...', views: 22000000, category: 'Comparison', color: '#a78bfa', icon: '🎯', examples: ['How to become a YouTube strategist in 90 days', 'How to become a thumbnail expert', 'How to become a top creator'], whenToUse: 'Transformation content, skill development, identity shift', variations: ['The path to becoming...', 'Turn into X by...', 'From beginner to X'] },
  { id: 50, pattern: 'X or Y? The Answer Might Surprise You...', views: 9400000, category: 'Comparison', color: '#a78bfa', icon: '🤯', examples: ['Clickbait or quality? The answer might surprise you', 'SEO or curiosity? The data says...', 'Long or short titles? You won\'t believe this'], whenToUse: 'Expectation subversion, surprising conclusions, data reveals', variations: ['The surprising truth about X vs Y', 'You think X, but actually...', 'Conventional wisdom says X, but...'] }
]

const ViralHookLibrary = () => {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategories, setSelectedCategories] = useState([])
  const [minViews, setMinViews] = useState(0)
  const [sortBy, setSortBy] = useState('views') // 'views' | 'alphabetical'
  const [expandedHook, setExpandedHook] = useState(null)
  const [favorites, setFavorites] = useState(() => {
    const saved = localStorage.getItem('viral-hook-favorites')
    return saved ? JSON.parse(saved) : []
  })

  const categories = ['FOMO & Curiosity', 'Personal Journey', 'Value Delivery', 'Authority', 'Comparison']

  // Toggle category filter
  const toggleCategory = (category) => {
    setSelectedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    )
  }

  // Toggle favorite
  const toggleFavorite = (hookId) => {
    setFavorites(prev => {
      const updated = prev.includes(hookId)
        ? prev.filter(id => id !== hookId)
        : [...prev, hookId]
      localStorage.setItem('viral-hook-favorites', JSON.stringify(updated))
      return updated
    })
  }

  // Copy to clipboard
  const copyPattern = (pattern) => {
    navigator.clipboard.writeText(pattern)
  }

  // Export all hooks as JSON
  const exportAll = () => {
    const data = VIRAL_HOOKS.map(({ id, pattern, views, category, icon, examples, whenToUse, variations }) => ({
      id, pattern, views, category, icon, examples, whenToUse, variations,
      favorited: favorites.includes(id),
    }))
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `viral-hooks-library-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  // Filter and sort hooks
  const filteredHooks = useMemo(() => {
    let filtered = VIRAL_HOOKS.filter(hook => {
      // Search filter
      if (searchQuery && !hook.pattern.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !hook.examples.some(ex => ex.toLowerCase().includes(searchQuery.toLowerCase()))) {
        return false
      }
      // Category filter
      if (selectedCategories.length > 0 && !selectedCategories.includes(hook.category)) {
        return false
      }
      // View threshold filter
      if (hook.views < minViews) {
        return false
      }
      return true
    })

    // Sort
    if (sortBy === 'views') {
      filtered.sort((a, b) => b.views - a.views)
    } else {
      filtered.sort((a, b) => a.pattern.localeCompare(b.pattern))
    }

    return filtered
  }, [searchQuery, selectedCategories, minViews, sortBy])

  const formatViews = (views) => {
    if (views >= 1000000) return `${(views / 1000000).toFixed(1)}M`
    if (views >= 1000) return `${(views / 1000).toFixed(0)}K`
    return views.toString()
  }

  return (
    <div style={{ marginBottom: 40 }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: '#ffffff', margin: 0 }}>
            🎣 Viral Hook Library
          </h2>
          <span style={{
            fontSize: 12,
            background: '#B58AF633',
            color: '#B58AF6',
            padding: '4px 10px',
            borderRadius: 6,
            fontWeight: 600,
          }}>
            50 Patterns
          </span>
          <button
            onClick={exportAll}
            style={{
              marginLeft: 'auto',
              background: '#10B98122',
              border: '1px solid #10B981',
              borderRadius: 6,
              padding: '6px 14px',
              fontSize: 12,
              color: '#10B981',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#10B98144' }}
            onMouseLeave={(e) => { e.currentTarget.style.background = '#10B98122' }}
          >
            📥 Export All
          </button>
        </div>
        <p style={{ fontSize: 13, color: '#AAAAAA', margin: 0, lineHeight: 1.6 }}>
          Expanded library of viral opening lines with multiple examples, variations, and copy-to-clipboard functionality.
          Filter by category, search patterns, and save your favorites.
        </p>
      </div>

      {/* Filters & Controls */}
      <div style={{
        background: '#181818',
        border: '1px solid #303030',
        borderRadius: 8,
        padding: 16,
        marginBottom: 20,
      }}>
        {/* Search Bar */}
        <input
          type="text"
          placeholder="Search hooks, examples, use cases..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: '100%',
            background: '#121212',
            border: '1px solid #404040',
            borderRadius: 6,
            padding: '10px 14px',
            fontSize: 13,
            color: '#ffffff',
            marginBottom: 16,
            outline: 'none',
          }}
        />

        {/* Category Filters */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11, color: '#888', marginBottom: 8, fontWeight: 600 }}>
            FILTER BY CATEGORY
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {categories.map(cat => {
              const isSelected = selectedCategories.includes(cat)
              const catColor = VIRAL_HOOKS.find(h => h.category === cat)?.color || '#888'
              return (
                <button
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  style={{
                    background: isSelected ? `${catColor}22` : '#121212',
                    border: `1px solid ${isSelected ? catColor : '#404040'}`,
                    borderRadius: 6,
                    padding: '6px 12px',
                    fontSize: 12,
                    color: isSelected ? catColor : '#AAAAAA',
                    cursor: 'pointer',
                    fontWeight: isSelected ? 600 : 400,
                    transition: 'all 0.2s ease',
                  }}
                >
                  {cat}
                </button>
              )
            })}
          </div>
        </div>

        {/* View Threshold & Sort */}
        <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 6, fontWeight: 600 }}>
              MIN VIEWS: {formatViews(minViews)}+
            </div>
            <input
              type="range"
              min="0"
              max="30000000"
              step="1000000"
              value={minViews}
              onChange={(e) => setMinViews(parseInt(e.target.value))}
              style={{ width: '100%', accentColor: '#B58AF6' }}
            />
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 6, fontWeight: 600 }}>
              SORT BY
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{
                background: '#121212',
                border: '1px solid #404040',
                borderRadius: 6,
                padding: '6px 12px',
                fontSize: 12,
                color: '#ffffff',
                cursor: 'pointer',
              }}
            >
              <option value="views">Views (High to Low)</option>
              <option value="alphabetical">Alphabetical</option>
            </select>
          </div>
        </div>

        {/* Results Count */}
        <div style={{ marginTop: 12, fontSize: 12, color: '#888' }}>
          Showing {filteredHooks.length} of {VIRAL_HOOKS.length} hooks
          {favorites.length > 0 && ` • ${favorites.length} favorited`}
        </div>
      </div>

      {/* Hook Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
        gap: 14,
      }}>
        {filteredHooks.map(hook => {
          const isFavorite = favorites.includes(hook.id)
          const isExpanded = expandedHook === hook.id

          return (
            <div
              key={hook.id}
              style={{
                background: '#181818',
                border: `1px solid ${isExpanded ? hook.color : '#303030'}`,
                borderRadius: 8,
                padding: 14,
                position: 'relative',
                transition: 'all 0.2s ease',
                cursor: 'pointer',
              }}
              onClick={() => setExpandedHook(isExpanded ? null : hook.id)}
            >
              {/* Top accent bar */}
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: 2,
                background: hook.color,
              }} />

              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
                <span style={{ fontSize: 20, lineHeight: 1 }}>{hook.icon}</span>
                <div style={{ flex: 1 }}>
                  <h4 style={{ fontSize: 14, fontWeight: 700, color: '#ffffff', margin: 0, marginBottom: 4 }}>
                    {hook.pattern}
                  </h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 }}>
                    <span style={{ color: hook.color, fontWeight: 700 }}>
                      {formatViews(hook.views)} views
                    </span>
                    <span style={{ color: '#666' }}>•</span>
                    <span style={{ color: '#888' }}>{hook.category}</span>
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    toggleFavorite(hook.id)
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    fontSize: 18,
                    cursor: 'pointer',
                    padding: 0,
                    filter: isFavorite ? 'none' : 'grayscale(1) opacity(0.3)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  ⭐
                </button>
              </div>

              {/* Primary Example */}
              <div style={{
                background: '#121212',
                border: `1px solid ${hook.color}33`,
                borderRadius: 6,
                padding: 10,
                marginBottom: 8,
              }}>
                <div style={{ fontSize: 11, color: '#888', marginBottom: 4 }}>Example:</div>
                <div style={{ fontSize: 12, color: '#ffffff', lineHeight: 1.4, fontStyle: 'italic' }}>
                  "{hook.examples[0]}"
                </div>
              </div>

              {/* When to Use */}
              <div style={{ marginBottom: isExpanded ? 12 : 0 }}>
                <div style={{ fontSize: 11, color: hook.color, fontWeight: 700, marginBottom: 4 }}>
                  When to Use:
                </div>
                <div style={{ fontSize: 12, color: '#AAAAAA', lineHeight: 1.4 }}>
                  {hook.whenToUse}
                </div>
              </div>

              {/* Expanded Section */}
              {isExpanded && (
                <div style={{
                  marginTop: 12,
                  paddingTop: 12,
                  borderTop: '1px solid #303030',
                }}>
                  {/* More Examples */}
                  {hook.examples.length > 1 && (
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: 11, color: hook.color, fontWeight: 700, marginBottom: 6 }}>
                        More Examples:
                      </div>
                      {hook.examples.slice(1).map((ex, i) => (
                        <div key={i} style={{
                          fontSize: 11,
                          color: '#999',
                          lineHeight: 1.5,
                          marginBottom: 4,
                          paddingLeft: 8,
                          borderLeft: `2px solid ${hook.color}33`,
                        }}>
                          "{ex}"
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Variations */}
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 11, color: hook.color, fontWeight: 700, marginBottom: 6 }}>
                      Variations to Try:
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {hook.variations.map((variation, i) => (
                        <span
                          key={i}
                          onClick={(e) => {
                            e.stopPropagation()
                            copyPattern(variation)
                          }}
                          style={{
                            fontSize: 11,
                            background: '#121212',
                            border: '1px solid #404040',
                            borderRadius: 4,
                            padding: '4px 8px',
                            color: '#AAAAAA',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = hook.color
                            e.currentTarget.style.color = hook.color
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = '#404040'
                            e.currentTarget.style.color = '#AAAAAA'
                          }}
                        >
                          {variation}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Copy Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      copyPattern(hook.pattern)
                    }}
                    style={{
                      width: '100%',
                      background: hook.color,
                      border: 'none',
                      borderRadius: 6,
                      padding: '8px 12px',
                      fontSize: 12,
                      color: '#000',
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.opacity = '0.8'}
                    onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
                  >
                    📋 Copy Pattern
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Empty State */}
      {filteredHooks.length === 0 && (
        <div style={{
          textAlign: 'center',
          padding: 60,
          background: '#181818',
          border: '1px solid #303030',
          borderRadius: 8,
          color: '#888',
        }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>No hooks found</div>
          <div style={{ fontSize: 12 }}>Try adjusting your filters or search query</div>
        </div>
      )}
    </div>
  )
}

export default ViralHookLibrary
