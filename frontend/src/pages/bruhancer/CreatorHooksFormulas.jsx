import React, { useState } from 'react'

// 103 YouTube Title A/B Tests by Jake Thomas (CreatorHooks)
// Extracted from real A/B test data across 15 channels, 15 niches
const CREATORHOOKS_FORMULAS = [
  // ─── BEGINNERS (avg +20% CTR) ─────────────────────────────────────────
  {
    name: 'Call Out Beginners',
    template: 'The Best [Thing] for Beginners in [Year]',
    technique: 'Beginners are the largest, most eager-to-learn subset of every audience. Using "beginner" or "first" in the title widens the audience.',
    category: 'Beginners',
    avgCtrLift: '+20%',
    winner: 'The Best Camera For Beginners In 2022',
    loser: 'Canon EOS M50 - MORE Than Enough In 2022!',
  },
  {
    name: 'Your First [Thing]',
    template: 'How to [Action] Your First [Thing]',
    technique: '"Your first" signals beginner-friendly content and creates personal investment. Outperformed niche-specific audience callouts like "for Content Creators".',
    category: 'Beginners',
    avgCtrLift: '+22%',
    winner: 'How To Make & Sell Your First NFT Collection',
    loser: 'How to Make NFTs That Sell',
  },
  {
    name: '[Number] [Things] Beginners Need to Know',
    template: '[Number] [Topic] Terms Beginners Need To Know',
    technique: 'Combining a number + "beginners" + "need to know" creates urgency and FOMO. Biggest CTR lift in the beginners category.',
    category: 'Beginners',
    avgCtrLift: '+82%',
    winner: '45 NFT Terms Beginners Need To Know',
    loser: 'NFT Terms You Need To Know',
  },

  // ─── BROAD vs NARROW (context-dependent) ──────────────────────────────
  {
    name: 'Remove the Name, Keep the Label',
    template: 'The [Superlative] [Label] in [Category] History',
    technique: 'Replace specific names most people don\'t know with broader labels. "The Biggest Bust in NBA History" beats naming the actual player. Only works when the name isn\'t famous.',
    category: 'Broad vs Narrow',
    avgCtrLift: '+25%',
    winner: 'Is He The Biggest Bust In NBA History?',
    loser: 'Hasheem Thabeet Is The Biggest Bust In NBA History',
  },
  {
    name: 'Underdog Story Frame',
    template: 'The "[Label]" That\'s Making A [Positive Outcome]',
    technique: 'Turn a specific unknown person into an underdog archetype. Everyone loves an underdog story, even if they don\'t know the person.',
    category: 'Broad vs Narrow',
    avgCtrLift: '+27%',
    winner: 'The "NBA Bust" That\'s Making A Big Comeback',
    loser: 'Markelle Fultz Is Making A Big Comeback',
  },
  {
    name: 'Broader + Simpler',
    template: 'Exploring [Broad Description] in [Location]',
    technique: 'Removing specific proper nouns and replacing with broader descriptions. "Abandoned Village in Ireland" beat the specific village name. +76% CTR lift.',
    category: 'Broad vs Narrow',
    avgCtrLift: '+76%',
    winner: 'Exploring an Abandoned Village in Ireland',
    loser: 'Exploring Slievemore Deserted Village on Achill Island',
  },
  {
    name: 'THIS Habit / THIS Mistake',
    template: 'THIS [Habit/Mistake] Is [Destroying/Killing] Your [Thing]',
    technique: '"THIS" creates curiosity (what habit?). "Killing/Destroying" adds negativity and urgency. Broader than naming the specific habit in the title.',
    category: 'Broad vs Narrow',
    avgCtrLift: '+23%',
    winner: 'THIS Habit Is Killing Your Golf Swing',
    loser: 'Tension Is Killing Your Golf Swing',
  },

  // ─── CURIOSITY (avg +15-20% CTR) ──────────────────────────────────────
  {
    name: 'Open Loop: "Once I [Did This]"',
    template: 'I Stopped [Bad Thing] Once I [Learned/Did This]',
    technique: 'Opens a loop the viewer must close. Combines a pain point with a curiosity gap. The viewer needs to know WHAT you learned.',
    category: 'Curiosity',
    avgCtrLift: '+29%',
    winner: 'I Stopped Taking Boring Photos Once I Learned This',
    loser: '7 Simple Photo Composition Tips for Beginners',
  },
  {
    name: 'Warning + Open Loop',
    template: 'Don\'t [Action] Until You [Watch/See/Know] This',
    technique: 'Warning creates urgency + open loop creates curiosity. Also makes it about the audience, not the creator.',
    category: 'Curiosity',
    avgCtrLift: '+22%',
    winner: 'Don\'t Buy A New Fishing Rod Until You Watch This',
    loser: 'How To Choose The Right Fishing Rod',
  },
  {
    name: 'Stop + Do THIS Instead',
    template: 'Stop [Bad Action] — Do THIS Instead',
    technique: '"Stop" is a pattern interrupt. "Do THIS Instead" opens a curiosity loop. Makes it about the viewer\'s behavior.',
    category: 'Curiosity',
    avgCtrLift: '+17%',
    winner: 'Stop Playing Fetch With Your Golden Retriever (Do THIS Instead)',
    loser: 'Golden Retriever Doesn\'t Like Fetch? Do This...',
  },
  {
    name: 'The Real Reason',
    template: 'The Real Reason [Surprising Thing Happens]',
    technique: '"The Real Reason" implies secret knowledge being revealed. Creates a curiosity gap around WHY something happens.',
    category: 'Curiosity',
    avgCtrLift: '+17%',
    winner: 'The Real Reason You\'re Not Achieving Your Goals',
    loser: 'Are You Making This Goal Setting Mistake?',
  },
  {
    name: 'The Best [People] All Do THIS',
    template: 'The Best [People] All Do THIS',
    technique: 'Combines authority (the best) with an open loop (THIS). Viewer wants to know the secret behavior of top performers.',
    category: 'Curiosity',
    avgCtrLift: '+12%',
    winner: 'The Best Portrait Photographers All Do THIS',
    loser: 'The Secret To Amazing Portrait Photography',
  },
  {
    name: 'Why I Stopped + Switched to THIS',
    template: 'Why I Stopped Using [Thing] And Switched To THIS',
    technique: '"Stopped" + "Switched To THIS" double open loop. Viewer needs to know both WHY you stopped and WHAT you switched to.',
    category: 'Curiosity',
    avgCtrLift: '+13%',
    winner: 'Why I Stopped Using Google Drive And Switched To THIS',
    loser: 'I\'m Ditching Google Drive For This Alternative',
  },
  {
    name: 'Most [People] Miss / Don\'t Know',
    template: '[Number] [Location/Topic] Secrets Most [People] Miss',
    technique: 'FOMO trigger — if most people miss it, you don\'t want to be one of them. Creates insider knowledge feeling.',
    category: 'Curiosity',
    avgCtrLift: '+11%',
    winner: '10 New York City Secrets Most Tourists Miss',
    loser: '10 Things You Didn\'t Know About New York City',
  },
  {
    name: 'Nobody Talks About',
    template: 'The Most Important [Thing] Nobody Talks About',
    technique: 'Implies hidden knowledge + importance. Viewer feels they\'re getting exclusive information everyone else is missing.',
    category: 'Curiosity',
    avgCtrLift: '+8%',
    winner: 'The Most Important Part of the Golf Swing Nobody Talks About',
    loser: 'This Is The Most Important Part Of The Golf Swing',
  },

  // ─── EXTREME (avg +20-30% CTR) ────────────────────────────────────────
  {
    name: 'Superlative Extreme',
    template: 'The [Ugliest/Hardest/Craziest] [Thing] That [Outcome]',
    technique: 'Extreme adjectives (ugliest, hardest, craziest) make the story feel dramatic and unmissable. Combined with curiosity (+23% avg).',
    category: 'Extreme',
    avgCtrLift: '+23%',
    winner: 'The Ugliest Crime Mystery That Was Never Solved',
    loser: 'The Unsolved Crime That Baffled The Internet',
  },
  {
    name: 'Hardest/Easiest + Open End',
    template: 'The [Hardest/Easiest] [Thing] About [Topic]',
    technique: 'Extremes at either end (hardest OR easiest) combined with an open-ended statement creates strong curiosity. +21-66% lift.',
    category: 'Extreme',
    avgCtrLift: '+44%',
    winner: 'The Easiest Exciter Plugin To Enhance Your Mix',
    loser: 'How To Add Presence To Your Mix Using An Exciter',
  },
  {
    name: 'Creepiest/Weirdest + Location',
    template: '[Activity] On [Location]\'s [Creepiest/Weirdest] [Place]',
    technique: 'Extreme descriptor on a location creates morbid curiosity and adventure vibes. +52% CTR lift.',
    category: 'Extreme',
    avgCtrLift: '+52%',
    winner: 'Wild Camping On Ireland\'s Creepiest Island',
    loser: 'Wild Camping On An Island Off The West Coast Of Ireland',
  },

  // ─── HOW-TO vs LISTS (lists win ~70% of the time) ─────────────────────
  {
    name: 'List > How-To',
    template: '[Number] [Tips/Ways/Drills] to [Benefit]',
    technique: 'List titles consistently outperform "How To" titles in A/B tests. Lists feel faster to consume and promise concrete, countable value.',
    category: 'Lists > How-To',
    avgCtrLift: '+10%',
    winner: '2 Drills To Hit The Golf Ball Farther',
    loser: 'How To Increase Golf Swing Rotation',
  },
  {
    name: 'ACTUALLY Good',
    template: '[Number] Tips to Make an ACTUALLY Good [Thing]',
    technique: '"ACTUALLY" implies everything else is bad and THIS will be different. Contrarian positioning + list format.',
    category: 'Lists > How-To',
    avgCtrLift: '+31%',
    winner: '5 Tips to Make an ACTUALLY Good NFT',
    loser: 'How To Create A Successful NFT Collection',
  },

  // ─── NEGATIVITY (avg +15% CTR) ────────────────────────────────────────
  {
    name: 'Weird Reason',
    template: 'Weird Reason [Person/Thing] Will [Surprising Outcome]',
    technique: '"Weird" + an unexpected outcome creates a double curiosity gap. Negativity/weirdness draws more attention than positivity.',
    category: 'Negativity',
    avgCtrLift: '+26%',
    winner: 'Weird Reason LeBron Will Be Forced To Retire Early',
    loser: 'Will Bronny James Make LeBron Retire?',
  },
  {
    name: 'This Is Why [Negative]',
    template: 'This Is Why Your [Thing] Isn\'t [Working/Good]',
    technique: 'Negative framing outperforms positive. "Why your photos aren\'t good" beats "how to take better photos." Pain > aspiration.',
    category: 'Negativity',
    avgCtrLift: '+17%',
    winner: 'This Is Why Your Photos Aren\'t Good',
    loser: 'How To Improve Your Photography Skills',
  },
  {
    name: 'What NOT To [Do]',
    template: 'What NOT To [Action] When [Context]',
    technique: 'Negative framing ("NOT") + avoidance motivation. People are more motivated to avoid mistakes than to learn best practices.',
    category: 'Negativity',
    avgCtrLift: '+13%',
    winner: 'What NOT To Pack When Traveling',
    loser: 'Essential Packing Tips For Traveling',
  },
  {
    name: 'How [Person] Wrecked/Ruined',
    template: 'How [Person] [Wrecked/Ruined] [Their Own Thing]',
    technique: 'Self-destruction narrative is irresistible. Schadenfreude + curiosity about how someone powerful failed.',
    category: 'Negativity',
    avgCtrLift: '+5%',
    winner: 'How Kevin Durant Wrecked His Own Career',
    loser: 'Kevin Durant Made The Worst Decision Of His Career',
  },
  {
    name: 'I Regret Not Doing This Sooner',
    template: 'I Regret Not Doing This Sooner in [Place/Context]',
    technique: '"Regret" is powerful negative emotion. "Not doing this sooner" implies high value — what did they miss out on?',
    category: 'Negativity',
    avgCtrLift: '+20%',
    winner: 'I Regret Not Doing This Sooner in Seoul',
    loser: 'Things You Must Do In Seoul, South Korea',
  },

  // ─── QUESTIONS vs STATEMENTS (statements usually win) ─────────────────
  {
    name: 'Statement > Question',
    template: '[Definitive Statement About Topic]',
    technique: 'Statements generally outperform questions. "Watch This Before You Visit South Korea" beats "Is South Korea Worth Visiting?" Statements are more authoritative.',
    category: 'Statements > Questions',
    avgCtrLift: '+6%',
    winner: 'Watch This Before You Visit South Korea',
    loser: 'Is South Korea Worth Visiting?',
  },
  {
    name: 'Watch This Before',
    template: 'Watch This Before You [Action]',
    technique: 'Warning + urgency + authority. Implies must-know information. Statement format with built-in call to action.',
    category: 'Statements > Questions',
    avgCtrLift: '+6%',
    winner: 'Watch This Before You Visit South Korea',
    loser: 'Is South Korea Worth Visiting In 2022?',
  },

  // ─── SIMPLIFY (avg +10-15% CTR) ───────────────────────────────────────
  {
    name: 'Remove Jargon',
    template: '[Simple Description] + [Benefit or Curiosity Hook]',
    technique: 'Simpler titles with fewer technical terms get more clicks. Remove jargon, acronyms, and overly specific terminology.',
    category: 'Simplify',
    avgCtrLift: '+20%',
    winner: 'Change These Canon M50 Settings For Better Video',
    loser: 'Best Canon M50 Mark II Settings For Video',
  },
  {
    name: 'Shorter + Punchier',
    template: '[City]\'s Best [Adjective] [Thing]',
    technique: 'Shorter titles often win. Remove filler words, unnecessary descriptors, and redundant info. Every word must earn its place.',
    category: 'Simplify',
    avgCtrLift: '+9%',
    winner: 'Brooklyn\'s Best KEPT FOOD SECRET',
    loser: 'The Best Restaurant In Brooklyn NYC Food Tour',
  },
  {
    name: 'Benefit Over Feature',
    template: '[Number] [Tips] to [Benefit] (not [Feature])',
    technique: 'Lead with the benefit the viewer gets, not the technical feature. "Hit the ball farther" beats "increase swing rotation".',
    category: 'Simplify',
    avgCtrLift: '+10%',
    winner: '2 Drills To Hit The Golf Ball Farther',
    loser: 'How To Increase Golf Swing Rotation',
  },
  {
    name: 'Kept Secret',
    template: '[Location]\'s Best Kept [Secret/Gem]',
    technique: 'Implying something is a "secret" or "hidden gem" triggers exclusivity and FOMO. Simple, punchy format.',
    category: 'Simplify',
    avgCtrLift: '+9%',
    winner: 'Brooklyn\'s Best KEPT FOOD SECRET',
    loser: 'The Best Restaurant In Brooklyn NYC Food Tour',
  },
]

const CATEGORY_COLORS = {
  'Beginners': '#10B981',
  'Broad vs Narrow': '#6366F1',
  'Curiosity': '#F59E0B',
  'Extreme': '#EF4444',
  'Lists > How-To': '#8B5CF6',
  'Negativity': '#F43F5E',
  'Statements > Questions': '#06B6D4',
  'Simplify': '#14B8A6',
}

const FormulaCard = ({ formula }) => {
  const [expanded, setExpanded] = useState(false)
  const catColor = CATEGORY_COLORS[formula.category] || '#888'

  return (
    <div
      onClick={() => setExpanded(!expanded)}
      style={{
        padding: '14px 18px', marginBottom: 8, cursor: 'pointer',
        background: expanded ? '#1B1B1F' : '#161619',
        border: `1px solid ${expanded ? catColor + '55' : '#2A2A30'}`,
        borderRadius: 6, transition: 'all 100ms',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{
            padding: '2px 8px', fontSize: '0.65rem', fontWeight: 700,
            background: catColor + '22', color: catColor, borderRadius: 10,
          }}>{formula.category}</span>
          <span style={{
            padding: '2px 8px', fontSize: '0.65rem', fontWeight: 700,
            background: '#10B98122', color: '#10B981', borderRadius: 10,
          }}>{formula.avgCtrLift} CTR</span>
        </div>
        <span style={{ fontSize: '0.65rem', color: '#555' }}>{expanded ? '▾' : '▸'}</span>
      </div>
      <div style={{ fontSize: '0.92rem', fontWeight: 600, color: '#fff', marginBottom: 4 }}>{formula.name}</div>
      <div style={{ fontSize: '0.8rem', color: '#888', fontFamily: 'monospace' }}>{formula.template}</div>

      {expanded && (
        <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #2A2A30' }}>
          <div style={{ fontSize: '0.8rem', color: '#aaa', lineHeight: 1.5, marginBottom: 10 }}>
            {formula.technique}
          </div>
          <div style={{ fontSize: '0.75rem', marginBottom: 4 }}>
            <span style={{ color: '#10B981' }}>✅ Winner:</span>{' '}
            <span style={{ color: '#ccc' }}>{formula.winner}</span>
          </div>
          <div style={{ fontSize: '0.75rem' }}>
            <span style={{ color: '#EF4444' }}>❌ Lost to:</span>{' '}
            <span style={{ color: '#888' }}>{formula.loser}</span>
          </div>
        </div>
      )}
    </div>
  )
}

const CreatorHooksFormulas = () => {
  const [filterCat, setFilterCat] = useState(null)
  const categories = [...new Set(CREATORHOOKS_FORMULAS.map(f => f.category))]
  const filtered = filterCat
    ? CREATORHOOKS_FORMULAS.filter(f => f.category === filterCat)
    : CREATORHOOKS_FORMULAS

  return (
    <div style={{ padding: '24px 0' }}>
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff', marginBottom: 6 }}>
          🎯 103 YouTube Title A/B Tests
        </div>
        <div style={{ fontSize: '0.82rem', color: '#888', lineHeight: 1.5 }}>
          Real A/B test data from Jake Thomas (CreatorHooks) across 15 channels and 15 niches.
          Every formula below won its test — with measured CTR lifts.
        </div>
      </div>

      {/* Category filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 20 }}>
        <button
          onClick={() => setFilterCat(null)}
          style={{
            padding: '4px 12px', fontSize: '0.72rem', fontWeight: 600,
            background: !filterCat ? '#fff2' : '#0f0f0f',
            color: !filterCat ? '#fff' : '#555',
            border: `1px solid ${!filterCat ? '#fff3' : '#2A2A30'}`,
            borderRadius: 14, cursor: 'pointer',
          }}
        >All ({CREATORHOOKS_FORMULAS.length})</button>
        {categories.map(cat => {
          const count = CREATORHOOKS_FORMULAS.filter(f => f.category === cat).length
          const color = CATEGORY_COLORS[cat] || '#888'
          return (
            <button
              key={cat}
              onClick={() => setFilterCat(filterCat === cat ? null : cat)}
              style={{
                padding: '4px 12px', fontSize: '0.72rem', fontWeight: 600,
                background: filterCat === cat ? color + '22' : '#0f0f0f',
                color: filterCat === cat ? color : '#555',
                border: `1px solid ${filterCat === cat ? color + '55' : '#2A2A30'}`,
                borderRadius: 14, cursor: 'pointer',
              }}
            >{cat} ({count})</button>
          )
        })}
      </div>

      {/* Formula list */}
      {filtered.map((f, i) => <FormulaCard key={i} formula={f} />)}
    </div>
  )
}

export { CREATORHOOKS_FORMULAS }
export default CreatorHooksFormulas
