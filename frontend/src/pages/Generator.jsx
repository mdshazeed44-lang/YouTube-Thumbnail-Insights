import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useApi } from '../hooks/useApi'
import ScoreRing from '../components/ScoreRing'
import { CREATORHOOKS_FORMULAS } from './bruhancer/CreatorHooksFormulas'

// ─── Constants ──────────────────────────────────────────────────────────────

const CATEGORY_COLORS = {
  'How-To': '#3b82f6', 'Educational': '#8b5cf6', 'Listicle': '#06b6d4',
  'Personal': '#ec4899', 'Challenge': '#f97316', 'Contrarian': '#ef4444',
  'Comparison': '#14b8a6', 'Result': '#22c55e', 'Curiosity Gap': '#eab308',
  'Recipe': '#f59e0b', 'Superlative': '#a855f7', 'Timely': '#0ea5e9', 'Easy/Quick': '#10b981'
}

function parseSlots(template) {
  const matches = template.match(/\[[^\]]+\]/g) || []
  return [...new Set(matches)]
}

function assembleTitle(template, slotValues) {
  let result = template
  for (const [slot, value] of Object.entries(slotValues)) {
    result = result.replaceAll(slot, value || slot)
  }
  return result
}

const STOP_WORDS = new Set([
  'the','a','an','and','or','but','in','on','at','to','for','of','with','by','from','up','about',
  'into','through','during','before','after','above','below','between','out','off','over','under',
  'again','further','then','once','here','there','when','where','why','how','all','both','each',
  'few','more','most','other','some','such','no','nor','not','only','own','same','so','than','too',
  'very','can','will','just','should','now','also','like','because','this','that','these','those',
  'been','being','have','has','had','do','does','did','would','could','shall','might','must',
  'need','dare','get','got','going','gone','come','came','make','made','take','took','know','knew',
  'think','thought','see','saw','want','wanted','look','looked','use','used','find','found','give',
  'gave','tell','told','work','worked','call','called','try','tried','ask','asked','seem','seemed',
  'feel','felt','leave','left','keep','kept','let','begin','began','show','showed','hear','heard',
  'play','played','run','ran','move','moved','live','lived','believe','bring','brought','happen',
  'happened','write','wrote','provide','sit','sat','stand','stood','lose','lost','pay','paid',
  'meet','met','include','continue','set','learn','change','lead','understand','watch','follow',
  'stop','create','speak','read','allow','add','spend','grow','open','walk','win','offer','remember',
  'love','consider','appear','buy','wait','serve','die','send','expect','build','stay','fall',
  'oh','um','uh','well','yeah','yes','okay','ok','right','really','actually','basically','literally',
  'just','like','you','your','we','our','they','their','its','my','me','him','her','them','us',
  'what','which','who','whom','whose','something','anything','everything','nothing','people','things',
  'way','time','year','day','thing','man','woman','child','world','life','hand','part','place',
  'going','dont','doesnt','didnt','wont','cant','isnt','arent','wasnt','werent','lets','thats',
  'ive','youre','were','theyre','hes','shes','its','whos','whats','lemme','gonna','wanna','gotta',
])

// ─── Name Detection ─────────────────────────────────────────────────────────
const KNOWN_BRANDS = new Set([
  'tesla','bitcoin','youtube','google','apple','amazon','microsoft','netflix','spotify',
  'twitter','facebook','instagram','tiktok','snapchat','uber','airbnb','spacex','openai',
  'chatgpt','nvidia','amd','intel','samsung','sony','disney','nike','adidas','costco',
  'walmart','robinhood','coinbase','ethereum','solana','stripe','shopify','figma','notion',
])

function looksLikePersonName(phrase) {
  const words = phrase.trim().split(/\s+/)
  if (words.length < 2 || words.length > 3) return false
  if (KNOWN_BRANDS.has(phrase.toLowerCase())) return false
  return words.every(w => /^[A-Z][a-z]{1,11}$/.test(w))
}

// ─── Hook Extraction ────────────────────────────────────────────────────────

function extractHooks(text) {
  const sentences = text.split(/[.!?\n]+/).filter(s => s.trim().length > 10)
  const hooks = []
  const seen = new Set()

  const addHook = (text, type, context) => {
    const key = text.toLowerCase()
    if (seen.has(key)) return
    if (looksLikePersonName(text)) return
    seen.add(key)
    hooks.push({ text, type, context })
  }

  const numberPatterns = /(\d+(?:,\d{3})*(?:\.\d+)?)\s*(%|x|dollars?|billion|million|thousand|days?|hours?|minutes?|mins?|months?|years?|weeks?|times?)/gi
  const dollarPattern = /\$\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*(?:billion|million|thousand|k|m|b)?/gi
  sentences.forEach(s => {
    let m
    const numRegex = new RegExp(numberPatterns.source, 'gi')
    while ((m = numRegex.exec(s)) !== null) {
      const num = m[1] + (m[2] ? ' ' + m[2].trim() : '')
      addHook(num, 'number', s.trim().slice(0, 80))
    }
    const dolRegex = new RegExp(dollarPattern.source, 'gi')
    while ((m = dolRegex.exec(s)) !== null) {
      addHook('$' + m[1], 'number', s.trim().slice(0, 80))
    }
  })

  const revelationWords = /\b(changed|ruined|discovered|realized|turns out|the truth|the real reason|the secret|mistake|wrong|nobody knows|most people)\b/i
  sentences.forEach(s => {
    if (revelationWords.test(s)) {
      const match = s.match(revelationWords)
      if (match) {
        const idx = match.index
        const before = s.slice(Math.max(0, idx - 40), idx).trim()
        const after = s.slice(idx, idx + 50).trim()
        const hookText = (before.split(/\s+/).slice(-3).join(' ') + ' ' + after.split(/\s+/).slice(0, 4).join(' ')).trim()
        const titleCased = hookText.replace(/\b\w/g, c => c.toUpperCase())
        if (titleCased.length > 5 && titleCased.length < 60) {
          addHook(titleCased, 'revelation', s.trim().slice(0, 80))
        }
      }
    }
  })

  const contrarianWords = /\b(actually|but here'?s the thing|the problem is|stop|don'?t|never|isn'?t what you think|you'?re wrong|counterintuitive|paradox)\b/i
  sentences.forEach(s => {
    if (contrarianWords.test(s)) {
      const match = s.match(contrarianWords)
      if (match) {
        const after = s.slice(match.index).trim()
        const hookText = after.split(/\s+/).slice(0, 6).join(' ')
        const titleCased = hookText.replace(/\b\w/g, c => c.toUpperCase())
        if (titleCased.length > 5 && titleCased.length < 60) {
          addHook(titleCased, 'contrarian', s.trim().slice(0, 80))
        }
      }
    }
  })

  const wordCounts = {}
  sentences.forEach(sentence => {
    const words = sentence.trim().split(/\s+/)
      .map(w => w.replace(/[^a-zA-Z0-9'-]/g, ''))
      .filter(w => w.length > 1)
    for (let len = 2; len <= 3; len++) {
      for (let i = 0; i <= words.length - len; i++) {
        const phraseWords = words.slice(i, i + len)
        const lower = phraseWords.map(w => w.toLowerCase())
        if (lower.every(w => STOP_WORDS.has(w))) continue
        if (STOP_WORDS.has(lower[0]) || STOP_WORDS.has(lower[lower.length - 1])) continue
        const phrase = lower.join(' ')
        if (phrase.length < 5) continue
        const titleCased = phrase.replace(/\b\w/g, c => c.toUpperCase())
        if (looksLikePersonName(titleCased)) continue
        wordCounts[phrase] = (wordCounts[phrase] || 0) + 1
      }
    }
  })

  const subjectPatterns = [/(?:about|called|is that|the key is)\s+(\w+(?:\s+\w+){0,2})/gi]
  const keywordSubjects = new Set()
  for (const regex of subjectPatterns) {
    let m
    while ((m = regex.exec(text)) !== null) {
      const phrase = m[1].trim().toLowerCase()
      if (phrase.length > 3 && !STOP_WORDS.has(phrase)) {
        const tc = phrase.replace(/\b\w/g, c => c.toUpperCase())
        if (!looksLikePersonName(tc)) keywordSubjects.add(phrase)
      }
    }
  }

  const topPhrases = Object.entries(wordCounts)
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
  for (const [phrase, count] of topPhrases) {
    const tc = phrase.replace(/\b\w/g, c => c.toUpperCase())
    addHook(tc, 'subject', `mentioned ${count} times`)
  }
  for (const phrase of keywordSubjects) {
    const tc = phrase.replace(/\b\w/g, c => c.toUpperCase())
    addHook(tc, 'subject', 'keyword extraction')
  }

  const stakesWords = /\b(biggest|worst|best|most important|life-changing|game-?changer|everything|nothing|critical|dangerous|massive|incredible|insane)\b/i
  sentences.forEach(s => {
    if (stakesWords.test(s)) {
      const match = s.match(stakesWords)
      if (match) {
        const around = s.slice(Math.max(0, match.index - 20), match.index + 40).trim()
        const hookText = around.split(/\s+/).slice(0, 6).join(' ')
        const titleCased = hookText.replace(/\b\w/g, c => c.toUpperCase())
        if (titleCased.length > 5 && titleCased.length < 60) {
          addHook(titleCased, 'stakes', s.trim().slice(0, 80))
        }
      }
    }
  })

  return hooks.slice(0, 15)
}

// ─── Transcript Analysis (for title mode fallback) ──────────────────────────

const AUDIENCE_KEYWORDS = [
  { keywords: ['finance','money','investing','stocks','investment','portfolio','dividend','trading','crypto','bitcoin','wealth'], audience: 'Investors, finance enthusiasts' },
  { keywords: ['tech','coding','programming','software','developer','javascript','python','api','code','frontend','backend'], audience: 'Developers, tech enthusiasts' },
  { keywords: ['health','fitness','diet','workout','exercise','nutrition','weight','muscle','cardio','gym'], audience: 'Health-conscious viewers, fitness enthusiasts' },
  { keywords: ['business','startup','entrepreneur','revenue','profit','company','founder','ceo','marketing','sales'], audience: 'Entrepreneurs, business owners' },
  { keywords: ['science','physics','math','research','experiment','theory','quantum','biology','chemistry','equation'], audience: 'Science enthusiasts, students' },
  { keywords: ['cooking','recipe','food','bake','kitchen','ingredient','meal','dish','chef'], audience: 'Home cooks, foodies' },
]

function analyzeTranscript(text) {
  const sentences = text.split(/[.!?\n]+/).filter(s => s.trim().length > 10)
  const hooks = extractHooks(text)

  const STAKES_WORDS = /\b(biggest|worst|best|most|life-changing|game-?changer|everything|nothing|critical|dangerous|massive|incredible|insane|never|always|every|nobody|everyone)\b/i
  const NUMBER_RE = /\d+/
  const SUPERLATIVE_RE = /\b(biggest|smallest|fastest|slowest|best|worst|most|least|highest|lowest|first|last)\b/i
  const CONTRARIAN_RE = /\b(actually|wrong|myth|lie|mistake|problem|don'?t|never|isn'?t|stop)\b/i

  let bestHookScore = -1
  let bestHook = ''
  for (const s of sentences) {
    const trimmed = s.trim()
    if (trimmed.length < 15 || trimmed.length > 120) continue
    let score = 0
    if (NUMBER_RE.test(trimmed) && STAKES_WORDS.test(trimmed)) score += 3
    if (SUPERLATIVE_RE.test(trimmed)) score += 2
    if (CONTRARIAN_RE.test(trimmed)) score += 2
    if (NUMBER_RE.test(trimmed)) score += 1
    if (trimmed.length < 60) score += 1
    if (score > bestHookScore) { bestHookScore = score; bestHook = trimmed }
  }
  if (bestHook.length > 65) {
    bestHook = bestHook.slice(0, 62).replace(/\s+\S*$/, '') + '…'
  }

  const wordCounts = {}
  sentences.forEach(sentence => {
    const words = sentence.trim().split(/\s+/)
      .map(w => w.replace(/[^a-zA-Z0-9'-]/g, ''))
      .filter(w => w.length > 1)
    for (let len = 1; len <= 3; len++) {
      for (let i = 0; i <= words.length - len; i++) {
        const phraseWords = words.slice(i, i + len)
        const lower = phraseWords.map(w => w.toLowerCase())
        if (lower.every(w => STOP_WORDS.has(w))) continue
        if (len > 1 && (STOP_WORDS.has(lower[0]) || STOP_WORDS.has(lower[lower.length - 1]))) continue
        if (len === 1 && STOP_WORDS.has(lower[0])) continue
        const phrase = phraseWords.join(' ')
        if (phrase.length < 3) continue
        const key = lower.join(' ')
        if (!wordCounts[key]) wordCounts[key] = { count: 0, display: phrase }
        wordCounts[key].count++
        if (/^[A-Z]/.test(phrase)) wordCounts[key].display = phrase
      }
    }
  })

  const topics = Object.entries(wordCounts)
    .filter(([key, { count }]) => key.length >= 4 && (count >= 3 || (count >= 2 && key.includes(' '))))
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 5)
    .map(([, { display }]) => display.replace(/\b\w/g, c => c.toUpperCase()))
    .filter((t, i, arr) => !arr.some((other, j) => j !== i && other.toLowerCase().includes(t.toLowerCase()) && other.length > t.length))
    .slice(0, 5)

  const textLower = text.toLowerCase()
  let audience = ''
  let bestAudienceScore = 0
  for (const { keywords, audience: aud } of AUDIENCE_KEYWORDS) {
    const score = keywords.filter(kw => textLower.includes(kw)).length
    if (score > bestAudienceScore) { bestAudienceScore = score; audience = aud }
  }
  if (!audience) audience = `General audience interested in ${topics[0] || 'this topic'}`

  const anglesByType = {}
  for (const h of hooks) {
    if (!anglesByType[h.type] && h.type !== 'subject') {
      anglesByType[h.type] = { type: h.type, text: h.text }
    }
  }

  return { hook: bestHook, topics, audience, angles: Object.values(anglesByType).slice(0, 4) }
}

// ─── Extract title components ───────────────────────────────────────────────

const TITLE_STOP_WORDS = new Set([
  'to','is','the','a','an','in','on','at','for','of','with','by','from','and','or','but',
  'are','was','were','be','been','being','have','has','had','do','does','did','will','would',
  'could','should','can','may','might','shall','must','into','through','during','before','after',
  'between','up','down','out','off','over','under','again','then','so','than','too','very',
  'its','it','they','them','their','we','our','you','your','my','me','him','her','us',
])

const ANGLE_WORDS = new Set([
  'wtf','omg','why','how','what','this','that','here','stop','don\'t','dont','never',
  'everything','nothing','actually','really','just','about','literally','seriously',
  'nobody','everyone','secretly','always','still','yet','even','ever','anymore',
])

function extractTitleComponents(title) {
  const words = title.split(/\s+/).map(w => w.replace(/[^a-zA-Z0-9'-]/g, '')).filter(Boolean)
  const angleFound = []
  const topicWords = []

  for (const w of words) {
    const lower = w.toLowerCase()
    if (TITLE_STOP_WORDS.has(lower)) continue
    if (ANGLE_WORDS.has(lower)) {
      angleFound.push(w)
    } else {
      topicWords.push(w)
    }
  }

  let topic = topicWords.join(' ')
  if (!topic) {
    const candidates = words.filter(w => !TITLE_STOP_WORDS.has(w.toLowerCase()))
    topic = candidates.sort((a, b) => b.length - a.length)[0] || words[0] || 'this'
  }

  return {
    topic,
    angle: angleFound.join(' '),
    fullTitle: title,
    keywords: [...topicWords, ...angleFound].filter(Boolean),
  }
}

// ─── Research Formulas ──────────────────────────────────────────────────────

const RESEARCH_FORMULAS = [
  { name: 'Perspective Shift', template: 'This [specific thing] about [topic] will change how you see [related topic]', techniques: ['curiosity gap', 'reframe'], strength: 4 },
  { name: 'Personal Challenge', template: 'I [did something challenging] for [specific time] - Here\'s what happened', techniques: ['personal story', 'curiosity gap'], strength: 5 },
  { name: 'Hidden Differences', template: '[Number] differences between [X] and [Y] that nobody talks about', techniques: ['listicle', 'exclusivity'], strength: 4 },
  { name: 'Unexpected Pattern', template: 'Why [successful people/things] all do [specific unexpected thing]', techniques: ['authority', 'curiosity gap'], strength: 4 },
  { name: 'Test Results', template: 'We tested [number] [methods/products] - Only [smaller number] actually worked', techniques: ['social proof', 'scarcity'], strength: 5 },
  { name: 'Collision', template: 'Watch what happens when [specific action] meets [unexpected element]', techniques: ['curiosity gap', 'tension'], strength: 3 },
  { name: 'Myth Buster', template: 'Everything you think you know about [topic] is wrong - Here\'s why', techniques: ['contrarian', 'authority'], strength: 4 },
  { name: 'Speed Result', template: '[Something surprising] happened in just [short time period]', techniques: ['urgency', 'curiosity gap'], strength: 3 },
  { name: 'Expert Errors', template: '[Number] things [experts/authority] got completely wrong about [topic]', techniques: ['contrarian', 'authority'], strength: 4 },
  { name: 'Suppressed Info', template: '[Authority/Platform] doesn\'t want you to know about [this specific thing]', techniques: ['conspiracy', 'exclusivity'], strength: 3 },
  { name: 'Discovery', template: 'What [he/she/this person] discovered... [Contradiction/Surprise]', techniques: ['curiosity gap', 'story'], strength: 3 },
  { name: 'Causal Surprise', template: 'Why [specific thing] causes [surprising outcome]: [Number] [concrete examples]', techniques: ['explanation', 'proof'], strength: 4 },
  { name: 'Counter-Advice', template: 'Don\'t [expected behavior] — [surprising alternative]', techniques: ['contrarian', 'direct address'], strength: 4 },
  { name: 'Reaction Bait', template: 'Watch what happens when [he/she/specific person] [unexpected action]', techniques: ['curiosity gap', 'voyeurism'], strength: 3 },
  { name: 'Hidden Problem', template: '[Problem nobody talks about]... [X]% of people [consequence]!', techniques: ['fear', 'statistics'], strength: 4 },
  { name: 'Shock Value', template: '[Shocking/Amazing] [specific outcome]!', techniques: ['emotion', 'brevity'], strength: 3 },
  { name: 'Unlikely Source', template: 'What [surprising source] reveals about [topic]', techniques: ['curiosity gap', 'authority'], strength: 3 },
  { name: 'Consensus Wrong', template: '[Experts/Studies/Everyone] got [topic] wrong — [revelation]', techniques: ['contrarian', 'authority'], strength: 4 },
  { name: 'Journey Insight', template: '[After doing X for Y time], I discovered [the one thing] that [specific result]', techniques: ['personal story', 'specificity'], strength: 5 },
  { name: 'Dramatic Reveal', template: 'This [specific thing]... [dramatic pause/revelation]', techniques: ['curiosity gap', 'tension'], strength: 3 },
  { name: 'Survival Rate', template: '[Number] [type of people] tried [thing] — Here\'s who actually succeeded', techniques: ['social proof', 'curiosity gap'], strength: 4 },
  { name: 'Transformation', template: '[Thing] went from [bad state] to [amazing state] in [time period]', techniques: ['transformation', 'specificity'], strength: 4 },
  { name: 'Backfire Effect', template: 'Why [thing everyone does] actually makes [problem] worse', techniques: ['contrarian', 'fear'], strength: 5 },
  { name: 'Precise Stat', template: '[Very specific number]% of [people] [surprising behavior/outcome]', techniques: ['statistics', 'specificity'], strength: 4 },
  { name: 'Double Mystery', template: 'How did [person] [achievement]? And why didn\'t anyone notice [related mystery]?', techniques: ['double curiosity gap', 'mystery'], strength: 4 },
]

// ─── Workspace Components ──────────────────────────────────────────────────

function WorkspaceTitle({ item, onRemove, onScore }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = () => {
    navigator.clipboard.writeText(item.title)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <div style={{ padding: 12, background: '#1B1B1F', borderRadius: 2, border: '1px solid #2A2A30', marginBottom: 8 }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#fff', lineHeight: 1.4, marginBottom: 4 }}>{item.title}</div>
          {item.formula && <div style={{ fontSize: '0.75rem', color: '#F0B060', marginBottom: 6 }}>{item.formula}</div>}
          <div style={{ display: 'flex', gap: 6 }}>
            <button onClick={handleCopy} style={{ padding: '3px 8px', fontSize: '0.75rem', background: copied ? '#22c55e' : '#161619', color: copied ? '#000' : '#aaa', border: 'none', borderRadius: 2, cursor: 'pointer' }}>
              {copied ? '✓' : '📋'}
            </button>
            <button onClick={() => onScore(item.title)} style={{ padding: '3px 8px', fontSize: '0.75rem', background: '#161619', color: '#aaa', border: 'none', borderRadius: 2, cursor: 'pointer' }}>Score</button>
            <button onClick={() => onRemove(item.id)} style={{ padding: '3px 8px', fontSize: '0.75rem', background: '#161619', color: '#ef4444', border: 'none', borderRadius: 2, cursor: 'pointer' }}>✕</button>
          </div>
        </div>
        {item.score != null && <ScoreRing score={item.score} grade={item.grade || '?'} size={48} />}
      </div>
    </div>
  )
}

function TitleWorkspace({ titles, onRemove, onClear }) {
  const navigate = useNavigate()
  const handleExport = () => {
    navigator.clipboard.writeText(titles.map(t => t.title).join('\n'))
  }
  return (
    <div style={{
      width: 300, minWidth: 300, maxWidth: 300, background: '#18181C',
      borderLeft: '1px solid #2A2A30', display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden',
    }}>
      <div style={{ padding: '16px 14px 12px', borderBottom: '1px solid #2A2A30', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '0.95rem', fontWeight: 700, color: '#fff' }}>Your Titles</span>
          {titles.length > 0 && <span style={{ padding: '1px 7px', fontSize: '0.7rem', fontWeight: 700, background: '#a855f7', color: '#fff', borderRadius: 10 }}>{titles.length}</span>}
        </div>
        {titles.length > 0 && <button onClick={onClear} style={{ fontSize: '0.75rem', color: '#888', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>Clear All</button>}
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
        {titles.length === 0 && (
          <div style={{ padding: 24, textAlign: 'center', color: '#888', fontSize: '0.85rem' }}>
            <div style={{ fontSize: '2rem', marginBottom: 8 }}>📝</div>
            Add titles to build your workspace
          </div>
        )}
        {titles.map(item => <WorkspaceTitle key={item.id} item={item} onRemove={onRemove} onScore={(title) => navigate('/scorer', { state: { title } })} />)}
      </div>
      {titles.length > 0 && (
        <div style={{ padding: 12, borderTop: '1px solid #2A2A30' }}>
          <button onClick={handleExport} style={{ width: '100%', padding: '10px 16px', fontSize: '0.85rem', fontWeight: 600, background: '#161619', color: '#fff', border: '1px solid #2A2A30', borderRadius: 2, cursor: 'pointer' }}>
            Export All to Clipboard
          </button>
        </div>
      )}
    </div>
  )
}

// ─── BEN Score Badge ────────────────────────────────────────────────────────

function BensBadge({ label, value }) {
  const color = value >= 8 ? '#22c55e' : value >= 6 ? '#eab308' : '#ef4444'
  return (
    <span style={{
      fontSize: '0.65rem', fontWeight: 700, color, padding: '1px 4px',
      background: color + '15', borderRadius: 3, letterSpacing: '0.02em',
    }}>
      {label}:{value?.toFixed(1)}
    </span>
  )
}

// ─── New Title Row (BEN-first) ──────────────────────────────────────────────

function BensTitleRow({ item, onSelect }) {
  const { ben, overall_score, title, packaging, inspired_by, rewritten, fabricated, verdict } = item
  const isCut = verdict === 'cut'

  const scoreColor = overall_score >= 8 ? '#22c55e' : overall_score >= 6 ? '#eab308' : '#ef4444'

  return (
    <div
      onClick={() => onSelect(item)}
      style={{
        display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px',
        background: '#161619', borderRadius: 6, border: '1px solid #2A2A30',
        cursor: 'pointer', transition: 'all 100ms', marginBottom: 8,
        opacity: isCut ? 0.5 : 1,
      }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = '#505050'; e.currentTarget.style.background = '#1B1B1F' }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = '#2A2A30'; e.currentTarget.style.background = '#161619' }}
    >
      {/* Score badge */}
      <div style={{
        width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: scoreColor + '18', border: `2px solid ${scoreColor}`, flexShrink: 0,
      }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 800, color: scoreColor }}>{overall_score?.toFixed(1)}</span>
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#fff', lineHeight: 1.4, marginBottom: 3 }}>{title}</div>
        {item.formula && (
          <div style={{ fontSize: '0.7rem', fontWeight: 600, color: '#F0B060', marginBottom: 4, fontFamily: 'monospace' }}>
            {item.formula}
          </div>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {ben && <>
            <BensBadge label="B" value={ben.b} />
            <BensBadge label="E" value={ben.e} />
            <BensBadge label="N" value={ben.n} />
          </>}
          {rewritten && <span style={{ fontSize: '0.6rem', fontWeight: 600, color: '#a855f7', background: '#a855f722', padding: '1px 6px', borderRadius: 3 }}>✏️</span>}
          {fabricated && <span style={{ fontSize: '0.6rem', fontWeight: 600, color: '#ef4444', background: '#ef444422', padding: '1px 6px', borderRadius: 3 }}>⚠</span>}
        </div>
      </div>
    </div>
  )
}

// ─── Title Detail View ──────────────────────────────────────────────────────

function TitleDetailView({ item, onBack, variations, loadingVariations }) {
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false)
  const { ben, ben_reasoning, overall_score, title, hook_summary, packaging, rewritten, rewrite_note } = item

  const scoreColor = overall_score >= 8 ? '#22c55e' : overall_score >= 6 ? '#eab308' : '#ef4444'

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const borderColor = (score) => score >= 8 ? '#22c55e' : score >= 6 ? '#eab308' : '#ef4444'

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '24px 20px' }}>
      {/* Back + actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer', fontSize: '0.85rem', padding: 0 }}>← Back to results</button>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => handleCopy(title)} style={{ padding: '6px 14px', fontSize: '0.8rem', fontWeight: 600, background: copied ? '#22c55e' : '#2A2A30', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}>
            {copied ? '✓ Copied' : '📋 Copy'}
          </button>
          <button onClick={() => navigate('/scorer', { state: { title } })} style={{ padding: '6px 14px', fontSize: '0.8rem', fontWeight: 600, background: '#a855f7', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}>
            Score this title
          </button>
        </div>
      </div>

      {/* Title + score */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 24 }}>
        <div style={{
          width: 64, height: 64, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: scoreColor + '18', border: `3px solid ${scoreColor}`, flexShrink: 0,
        }}>
          <span style={{ fontSize: '1.1rem', fontWeight: 800, color: scoreColor }}>{overall_score?.toFixed(1)}</span>
        </div>
        <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#fff', lineHeight: 1.4 }}>"{title}"</div>
      </div>

      {/* BEN cards */}
      {ben && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
          {[
            { key: 'b', label: 'Big', icon: '💥' },
            { key: 'e', label: 'Easy', icon: '🎯' },
            { key: 'n', label: 'New', icon: '✨' },
          ].map(({ key, label, icon }) => (
            <div key={key} style={{
              flex: '1 1 200px', padding: '12px 14px', background: '#1A1A1E', borderRadius: 6,
              borderTop: `3px solid ${borderColor(ben[key])}`,
            }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: borderColor(ben[key]), marginBottom: 6 }}>
                {icon} {label}: {ben[key]?.toFixed(1)}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#aaa', lineHeight: 1.5 }}>
                {ben_reasoning?.[key] || '—'}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Metadata */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 24 }}>
        {hook_summary && <div style={{ fontSize: '0.82rem', color: '#888' }}><strong style={{ color: '#aaa' }}>Hook:</strong> {hook_summary}</div>}
        {packaging && <div style={{ fontSize: '0.82rem', color: '#a855f7' }}><strong style={{ color: '#c084fc' }}>Packaging:</strong> {packaging.replace(/_/g, ' ')}</div>}
        {item.inspired_by && item.inspired_by !== 'original' && <div style={{ fontSize: '0.82rem', color: '#10B981' }}><strong style={{ color: '#34D399' }}>Formula:</strong> {item.inspired_by} (A/B tested)</div>}
        {rewritten && rewrite_note && <div style={{ fontSize: '0.82rem', color: '#a855f7' }}>✏️ Rewritten: {rewrite_note}</div>}
      </div>

      {/* Divider */}
      <div style={{ borderTop: '1px solid #2A2A30', margin: '24px 0' }} />

      {/* Variations */}
      <div>
        <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#fff', marginBottom: 16 }}>
          {loadingVariations ? (
            <>
              <style>{`@keyframes var-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }`}</style>
              <span style={{ animation: 'var-pulse 1.5s ease-in-out infinite' }}>Generating variations...</span>
            </>
          ) : (
            `Variations (${variations.length})`
          )}
        </div>
        {variations.map((v, i) => (
          <VariationRow key={i} index={i + 1} title={typeof v === 'string' ? v : v.title} />
        ))}
      </div>
    </div>
  )
}

function VariationRow({ index, title }) {
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false)
  return (
    <div
      style={{
        display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
        background: '#161619', borderRadius: 4, marginBottom: 6, transition: 'background 100ms',
      }}
      onMouseEnter={e => e.currentTarget.style.background = '#1B1B1F'}
      onMouseLeave={e => e.currentTarget.style.background = '#161619'}
    >
      <span style={{ fontSize: '0.75rem', color: '#555', fontWeight: 700, width: 20, flexShrink: 0 }}>{index}.</span>
      <span style={{ fontSize: '0.9rem', color: '#fff', flex: 1 }}>{title}</span>
      <button onClick={() => { navigator.clipboard.writeText(title); setCopied(true); setTimeout(() => setCopied(false), 1200) }} style={{ padding: '3px 8px', fontSize: '0.7rem', background: copied ? '#22c55e' : '#2A2A30', color: '#fff', border: 'none', borderRadius: 3, cursor: 'pointer' }}>
        {copied ? '✓' : 'Copy'}
      </button>
      <button onClick={() => navigate('/scorer', { state: { title } })} style={{ padding: '3px 8px', fontSize: '0.7rem', background: '#2A2A30', color: '#fff', border: 'none', borderRadius: 3, cursor: 'pointer' }}>
        Score
      </button>
    </div>
  )
}

// ─── Main Component ─────────────────────────────────────────────────────────

const Generator = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { request } = useApi()

  // States: 'landing' | 'input-title' | 'input-transcript' | 'analysis' | 'results'
  const [phase, setPhase] = useState('landing')
  const [mode, setMode] = useState(null) // 'title' | 'transcript'
  const [inputTitle, setInputTitle] = useState('')
  const [inputTranscript, setInputTranscript] = useState('')
  const [formulas, setFormulas] = useState(null)
  const [formulasLoading, setFormulasLoading] = useState(false)
  const [results, setResults] = useState([])
  const [cuts, setCuts] = useState([])
  const [meta, setMeta] = useState(null)
  const [generating, setGenerating] = useState(false)
  const [scoringPhase, setScoringPhase] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState(null)
  // cuts are merged into columns with lower scores
  const [columnData, setColumnData] = useState({ hook0: [], hook1: [], hook2: [], hook3: [] })
  const [hooks, setHooks] = useState([])
  const [angleTitles, setAngleTitles] = useState([])
  const [angleColumns, setAngleColumns] = useState([])
  const [anglesGenerating, setAnglesGenerating] = useState(false)
  const [workspaceTitles, setWorkspaceTitles] = useState([])
  const [nextId, setNextId] = useState(1)
  const [selectedTitle, setSelectedTitle] = useState(null)
  const [variations, setVariations] = useState([])
  const [loadingVariations, setLoadingVariations] = useState(false)
  const [inputFocused, setInputFocused] = useState(false)

  // Load formulas
  useEffect(() => {
    (async () => {
      setFormulasLoading(true)
      try {
        const data = await request('/api/title-formulas?days=0')
        setFormulas(data.formulas || [])
      } catch (e) {
        console.error('Failed to load formulas:', e)
        setFormulas([])
      } finally {
        setFormulasLoading(false)
      }
    })()
  }, [])

  // Pre-fill from navigation state
  useEffect(() => {
    if (location.state?.title) {
      setInputTitle(location.state.title)
      setMode('title')
      setPhase('input-title')
      navigate(location.pathname, { replace: true })
    }
  }, [location.state])

  const addTitle = useCallback(async (title, formula) => {
    if (!title || title.includes('[')) return
    const id = nextId
    setNextId(n => n + 1)
    const item = { id, title, formula, score: null, grade: null }
    setWorkspaceTitles(prev => [item, ...prev])
    try {
      const result = await request('/api/score', { method: 'POST', body: JSON.stringify({ title }) })
      setWorkspaceTitles(prev => prev.map(t => t.id === id ? { ...t, score: result.score, grade: result.grade } : t))
    } catch (e) { console.error('Failed to score:', e) }
  }, [nextId, request])

  const removeTitle = useCallback((id) => setWorkspaceTitles(prev => prev.filter(t => t.id !== id)), [])
  const clearTitles = useCallback(() => setWorkspaceTitles([]), [])

  // ─── Route titles into 4 columns ─────────────────────────────────────────

  useEffect(() => {
    const allTitles = [...results, ...cuts.map(c => ({ ...c, verdict: 'cut' }))]
    if (allTitles.length > 0) {
      const columns = { hook0: [], hook1: [], hook2: [], hook3: [] }
      for (const t of allTitles) {
        const key = `hook${t.hook_index ?? 0}`
        if (columns[key]) columns[key].push(t)
        else columns.hook3.push(t) // overflow to last column
      }
      for (const key of Object.keys(columns)) {
        columns[key].sort((a, b) => (b.overall_score || 0) - (a.overall_score || 0))
      }
      setColumnData(columns)
    } else {
      setColumnData({ hook0: [], hook1: [], hook2: [], hook3: [] })
    }
  }, [results, cuts])

  // ─── Auto-generate variations when detail view opens ────────────────────
  useEffect(() => {
    if (!selectedTitle) return
    setVariations([])
    setLoadingVariations(true)

    const topic = analysis?.entities_flat?.[0] || extractTitleComponents(inputTitle || selectedTitle.title).topic || ''
    const transcriptExcerpt = inputTranscript ? inputTranscript.slice(0, 2000) : ''

    request('/api/generate-title-variations', {
      method: 'POST',
      body: JSON.stringify({
        title: selectedTitle.title,
        formulaName: selectedTitle.inspired_by,
        topic,
        transcriptExcerpt,
      }),
    }).then(res => {
      setVariations(res.variations || [])
    }).catch(err => {
      console.error('Failed to generate variations:', err)
    }).finally(() => {
      setLoadingVariations(false)
    })
  }, [selectedTitle])

  // ─── Transcript mode: Analyze → Generate+Score → Critique ────────────────

  const handleAnalyze = useCallback(async () => {
    setAnalyzing(true)
    setAnalysis(null)
    setPhase('analysis')
    setResults([])
    setCuts([])
    setMeta(null)
    setGenerating(false)
    try {
      const result = await request('/api/analyze-script', {
        method: 'POST',
        body: JSON.stringify({
          transcript: inputTranscript,
          title: inputTitle || undefined,
        }),
      })
      setAnalysis(result.analysis)
      generateFromAnalysis(result.analysis)
    } catch (e) {
      console.error('Analysis failed:', e)
      setAnalysis({ error: 'Analysis failed. Try again.' })
    } finally {
      setAnalyzing(false)
    }
  }, [inputTranscript, inputTitle, request])

  const generateFromAnalysis = useCallback(async (analysisData) => {
    if (!analysisData || analysisData.error) return
    setGenerating(true)
    setScoringPhase(false)
    try {
      const topic = (analysisData.entities_flat || analysisData.entities || []).concat(
        analysisData.core_angle?.split(/\s+/).filter(w => w.length > 4).slice(0, 3) || []
      ).slice(0, 5).join(', ') || 'this topic'

      const transcriptExcerpt = inputTranscript.slice(0, 2000)

      const outlierPayload = formulas?.length
        ? formulas
            .sort((a, b) => (b.best_score || 0) - (a.best_score || 0))
            .slice(0, 12)
            .map(f => ({
              template: f.formula_template,
              name: f.formula_template,
              videoCount: f.video_count,
              channelCount: f.channel_count,
              avgMultiplier: f.avg_multiplier?.toFixed(1),
              proofTitles: (f.example_titles || [])
                .sort((a, b) => (b.multiplier || 0) - (a.multiplier || 0))
                .slice(0, 3)
                .map(ex => ({
                  title: ex.title,
                  views: ex.views,
                  multiplier: ex.multiplier?.toFixed(1),
                  channel: ex.channel_name,
                })),
            }))
        : []

      const researchPayload = RESEARCH_FORMULAS.slice(0, 15).map(rf => ({
        name: rf.name,
        template: rf.template,
        techniques: (rf.techniques || []).join(', '),
      }))

      const creatorhooksPayload = CREATORHOOKS_FORMULAS.slice(0, 20).map(f => ({
        name: f.name,
        template: f.template,
        technique: f.technique,
        category: f.category,
        avgCtrLift: f.avgCtrLift,
        winner: f.winner,
        loser: f.loser,
      }))

      setScoringPhase(true)

      // Fire both generation calls in parallel
      const mainGenPromise = request('/api/generate-titles-llm', {
        method: 'POST',
        body: JSON.stringify({
          topic,
          analysis: analysisData,
          transcriptExcerpt,
          outlierFormulas: outlierPayload,
          researchFormulas: researchPayload,
          creatorhooksFormulas: creatorhooksPayload,
        }),
      })

      setAnglesGenerating(true)
      const angleGenPromise = request('/api/generate-titles-by-angle', {
        method: 'POST',
        body: JSON.stringify({
          topic,
          analysis: analysisData,
          transcriptExcerpt: inputTranscript.slice(0, 4000),
        }),
      }).catch(e => {
        console.error('Angle generation error:', e)
        return { angles: [], titles: [] }
      })

      const [response, angleResponse] = await Promise.all([mainGenPromise, angleGenPromise])

      setHooks(response.hooks || [])
      setResults(response.titles || [])
      setCuts(response.cuts || [])
      setMeta(response.meta || null)

      setAngleColumns(angleResponse.angles || [])
      setAngleTitles(angleResponse.titles || [])
      setAnglesGenerating(false)
    } catch (error) {
      console.error('Generation error:', error)
    } finally {
      setGenerating(false)
      setScoringPhase(false)
      setAnglesGenerating(false)
    }
  }, [inputTranscript, formulas, request])

  // ─── Title mode: Generate from existing title ────────────────────────────

  const handleGenerate = useCallback(async () => {
    setGenerating(true)
    setPhase('results')
    setResults([])
    setCuts([])
    setMeta(null)

    try {
      const components = extractTitleComponents(inputTitle)
      const topic = components.topic

      const outlierPayload = formulas?.length
        ? formulas
            .sort((a, b) => (b.best_score || 0) - (a.best_score || 0))
            .slice(0, 12)
            .map(f => ({
              template: f.formula_template,
              name: f.formula_template,
              videoCount: f.video_count,
              channelCount: f.channel_count,
              avgMultiplier: f.avg_multiplier?.toFixed(1),
              proofTitles: (f.example_titles || [])
                .sort((a, b) => (b.multiplier || 0) - (a.multiplier || 0))
                .slice(0, 3)
                .map(ex => ({
                  title: ex.title,
                  views: ex.views,
                  multiplier: ex.multiplier?.toFixed(1),
                  channel: ex.channel_name,
                })),
            }))
        : []

      const researchPayload = RESEARCH_FORMULAS.slice(0, 15).map(rf => ({
        name: rf.name,
        template: rf.template,
        techniques: (rf.techniques || []).join(', '),
      }))

      const creatorhooksPayload = CREATORHOOKS_FORMULAS.slice(0, 20).map(f => ({
        name: f.name,
        template: f.template,
        technique: f.technique,
        category: f.category,
        avgCtrLift: f.avgCtrLift,
        winner: f.winner,
        loser: f.loser,
      }))

      setScoringPhase(true)

      const response = await request('/api/generate-titles-llm', {
        method: 'POST',
        body: JSON.stringify({
          topic,
          originalTitle: inputTitle,
          outlierFormulas: outlierPayload,
          researchFormulas: researchPayload,
          creatorhooksFormulas: creatorhooksPayload,
        }),
      })

      setHooks(response.hooks || [])
      setResults(response.titles || [])
      setCuts(response.cuts || [])
      setMeta(response.meta || null)
    } catch (error) {
      console.error('Generation error:', error)
    } finally {
      setGenerating(false)
      setScoringPhase(false)
    }
  }, [inputTitle, formulas, request])

  const handleBack = () => {
    if (phase === 'results') {
      setPhase(mode === 'title' ? 'input-title' : 'input-transcript')
    } else if (phase === 'analysis') {
      setPhase('input-transcript')
    } else {
      setPhase('landing')
      setMode(null)
    }
  }

  // ─── Render ─────────────────────────────────────────────────────────────

  // Landing state
  if (phase === 'landing') {
    const cards = [
      {
        title: 'Improve a Title',
        desc: "Already have a title? We'll enhance it using proven formulas",
        target: 'title',
        icon: (
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#B58AF6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
          </svg>
        ),
      },
      {
        title: 'Generate from Transcript',
        desc: "Paste your transcript and we'll extract the best titles",
        target: 'transcript',
        icon: (
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#B58AF6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <polyline points="10 9 9 9 8 9"/>
          </svg>
        ),
      },
    ]

    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: 'calc(100vh - 120px)', margin: '-48px -6vw',
        background: 'radial-gradient(ellipse at center, rgba(181,138,246,0.03) 0%, #0f0f0f 70%)',
        fontFamily: 'Roboto, sans-serif',
      }}>
        <div style={{ maxWidth: 800, textAlign: 'center' }}>
          {/* Header */}
          <div style={{ marginBottom: 48 }}>
            <h1 style={{
              fontSize: '2.8rem', fontWeight: 700, color: '#fff',
              margin: '0 0 12px 0', letterSpacing: '-0.02em',
              fontFamily: '"Bebas Neue", Roboto, sans-serif',
            }}>
              Title Generator
            </h1>
            <p style={{
              fontSize: '0.95rem', color: '#888', margin: 0,
              fontWeight: 400,
            }}>
              Create data-backed titles that get clicks
            </p>
          </div>

          {/* Cards */}
          <div style={{ display: 'flex', gap: 24, justifyContent: 'center' }}>
            {cards.map(card => (
              <div
                key={card.target}
                onClick={() => { setMode(card.target); setPhase(`input-${card.target}`) }}
                style={{
                  width: 340, padding: '48px 40px', background: '#1B1B1F',
                  border: '1px solid #2A2A30', borderLeft: '3px solid #B58AF6',
                  borderRadius: 2, cursor: 'pointer',
                  transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
                  textAlign: 'center',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-4px)'
                  e.currentTarget.style.boxShadow = '0 8px 24px rgba(181,138,246,0.2)'
                  e.currentTarget.style.background = '#212125'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.15)'
                  e.currentTarget.style.background = '#1B1B1F'
                }}
              >
                {/* Icon */}
                <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'center' }}>
                  {card.icon}
                </div>
                
                {/* Title */}
                <div style={{
                  fontSize: '1.25rem', fontWeight: 700, color: '#fff',
                  marginBottom: 12, letterSpacing: '-0.01em',
                }}>
                  {card.title}
                </div>
                
                {/* Description */}
                <div style={{
                  fontSize: '0.9rem', color: '#999', lineHeight: 1.6,
                  marginBottom: 20,
                }}>
                  {card.desc}
                </div>
                
                {/* Arrow */}
                <div style={{ fontSize: '1.4rem', color: '#B58AF6', fontWeight: 300 }}>
                  →
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Input states
  if (phase === 'input-title' || phase === 'input-transcript') {
    const isTitle = phase === 'input-title'
    
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: 'calc(100vh - 120px)', margin: '-48px -6vw',
        background: 'radial-gradient(ellipse at center, rgba(181,138,246,0.03) 0%, #0f0f0f 70%)',
        fontFamily: 'Roboto, sans-serif',
      }}>
        <div style={{ width: 560, maxWidth: '90vw' }}>
          <button onClick={handleBack} style={{
            background: 'none', border: 'none', color: '#888', cursor: 'pointer',
            fontSize: '0.85rem', marginBottom: 32, padding: 0,
            transition: 'color 150ms',
          }}
          onMouseEnter={e => e.currentTarget.style.color = '#B58AF6'}
          onMouseLeave={e => e.currentTarget.style.color = '#888'}
          >← Back</button>

          {/* Header */}
          <div style={{ marginBottom: 32 }}>
            <h1 style={{
              fontSize: '2.2rem', fontWeight: 700, color: '#fff',
              margin: '0 0 8px 0', letterSpacing: '-0.02em',
              fontFamily: '"Bebas Neue", Roboto, sans-serif',
            }}>
              {isTitle ? 'Improve a Title' : 'Generate from Transcript'}
            </h1>
            <p style={{ fontSize: '0.9rem', color: '#888', margin: 0 }}>
              {isTitle ? 'Enter your current title and we\'ll generate better alternatives' : 'Paste your transcript and we\'ll extract the best title ideas'}
            </p>
          </div>

          {/* Input field */}
          {isTitle ? (
            <input
              type="text"
              value={inputTitle}
              onChange={e => setInputTitle(e.target.value)}
              onFocus={() => setInputFocused(true)}
              onBlur={() => setInputFocused(false)}
              placeholder="Enter your current title..."
              autoFocus
              onKeyDown={e => e.key === 'Enter' && inputTitle.trim() && handleGenerate()}
              style={{
                width: '100%', padding: '16px 20px', fontSize: '1.05rem',
                background: '#1B1B1F',
                border: inputFocused ? '1px solid #B58AF6' : '1px solid #2A2A30',
                borderRadius: 2,
                color: '#fff', outline: 'none', fontFamily: 'Roboto, sans-serif',
                boxSizing: 'border-box',
                transition: 'border-color 200ms, box-shadow 200ms',
                boxShadow: inputFocused ? '0 0 0 3px rgba(181,138,246,0.1)' : 'none',
              }}
            />
          ) : (
            <textarea
              value={inputTranscript}
              onChange={e => setInputTranscript(e.target.value)}
              onFocus={() => setInputFocused(true)}
              onBlur={() => setInputFocused(false)}
              placeholder="Paste your transcript here..."
              autoFocus
              style={{
                width: '100%', minHeight: 240, padding: '16px 20px', fontSize: '0.95rem',
                background: '#1B1B1F',
                border: inputFocused ? '1px solid #B58AF6' : '1px solid #2A2A30',
                borderRadius: 2,
                color: '#fff', outline: 'none', fontFamily: 'Roboto, sans-serif',
                resize: 'vertical', boxSizing: 'border-box', lineHeight: 1.6,
                transition: 'border-color 200ms, box-shadow 200ms',
                boxShadow: inputFocused ? '0 0 0 3px rgba(181,138,246,0.1)' : 'none',
              }}
            />
          )}

          {/* Submit button */}
          <button
            onClick={isTitle ? handleGenerate : handleAnalyze}
            disabled={isTitle ? !inputTitle.trim() : !inputTranscript.trim()}
            style={{
              marginTop: 20, padding: '14px 32px', fontSize: '1.05rem', fontWeight: 600,
              background: (isTitle ? inputTitle.trim() : inputTranscript.trim()) ? '#B58AF6' : '#2A2A30',
              color: '#fff', border: 'none', borderRadius: 2,
              cursor: (isTitle ? inputTitle.trim() : inputTranscript.trim()) ? 'pointer' : 'not-allowed',
              width: '100%',
              transition: 'all 150ms',
              opacity: (isTitle ? inputTitle.trim() : inputTranscript.trim()) ? 1 : 0.5,
            }}
            onMouseEnter={e => {
              if ((isTitle ? inputTitle.trim() : inputTranscript.trim())) {
                e.currentTarget.style.background = '#9F6FE8'
                e.currentTarget.style.transform = 'translateY(-1px)'
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(181,138,246,0.3)'
              }
            }}
            onMouseLeave={e => {
              if ((isTitle ? inputTitle.trim() : inputTranscript.trim())) {
                e.currentTarget.style.background = '#B58AF6'
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = 'none'
              }
            }}
          >
            {isTitle ? 'Generate Titles →' : 'Analyze Script →'}
          </button>
        </div>
      </div>
    )
  }

  // ─── Column definitions ────────────────────────────────────────────────────

  const getColumnDefs = () => {
    if (hooks.length > 0) {
      return hooks.map((h, i) => ({
        key: `hook${i}`,
        icon: ['💡', '🎯', '🔬', '🏆'][i] || '📌',
        title: h.hook?.length > 50 ? h.hook.slice(0, 47) + '...' : h.hook || `Hook ${i + 1}`,
        subtitle: `${h.type || 'hook'} • ${h.source === 'opening' ? '📍 opening' : h.source === 'deep' ? '💎 deep cut' : 'hook'} • strength ${h.strength?.toFixed(1) || '?'}/10`,
        hookType: h.type || 'hook',
      }))
    }
    return [
      { key: 'hook0', icon: '💡', title: 'Hook 1', subtitle: 'Loading...', hookType: 'hook' },
      { key: 'hook1', icon: '🎯', title: 'Hook 2', subtitle: 'Loading...', hookType: 'hook' },
      { key: 'hook2', icon: '🔬', title: 'Hook 3', subtitle: 'Loading...', hookType: 'hook' },
      { key: 'hook3', icon: '🏆', title: 'Hook 4', subtitle: 'Loading...', hookType: 'hook' },
    ]
  }

  // ─── Method column classification ──────────────────────────────────────────

  const getMethodColumnData = () => {
    const allTitles = [...results, ...cuts.map(c => ({ ...c, verdict: 'cut' }))]

    const outlier = []
    const research = []
    const creatorhooks = []

    // Use server-side method_column classification (primary), fallback to fuzzy match
    const researchNamesList = RESEARCH_FORMULAS.map(f => f.name.toLowerCase())
    const creatorhooksNamesList = CREATORHOOKS_FORMULAS.map(f => f.name.toLowerCase())
    const serverResearchNames = [
      'bold claim', 'curiosity gap', 'reframe', 'quote', 'direct address',
      'specific + timeline', 'contrast', 'versus', 'emotional trigger',
      'quote / direct address',
    ]
    const allResearchNames = [...researchNamesList, ...serverResearchNames]
    const fuzzyMatch = (value, namesList) => {
      if (!value) return false
      const lower = value.toLowerCase()
      return namesList.some(name => lower.includes(name) || name.includes(lower))
    }

    for (const t of allTitles) {
      // Primary: use server-side classification
      if (t.method_column) {
        if (t.method_column === 'creatorhooks') creatorhooks.push(t)
        else if (t.method_column === 'research') research.push(t)
        else outlier.push(t)
      } else {
        // Fallback: fuzzy match
        const combined = (t.inspired_by || '') + ' ' + (t.packaging || '')
        if (fuzzyMatch(combined, creatorhooksNamesList)) creatorhooks.push(t)
        else if (fuzzyMatch(combined, allResearchNames)) research.push(t)
        else outlier.push(t)
      }
    }

    const sortDesc = arr => [...arr].sort((a, b) => (b.overall_score || 0) - (a.overall_score || 0))

    const placedTitles = new Set()
    const outlierTop = sortDesc(outlier).slice(0, 5)
    const researchTop = sortDesc(research).slice(0, 5)
    const creatorhooksTop = sortDesc(creatorhooks).slice(0, 5)
    for (const t of [...outlierTop, ...researchTop, ...creatorhooksTop]) {
      placedTitles.add(t.title)
    }
    const topPicks = sortDesc(allTitles).filter(t => !placedTitles.has(t.title)).slice(0, 3)

    return {
      outlier: outlierTop,
      research: researchTop,
      creatorhooks: creatorhooksTop,
      topPicks,
    }
  }

  const METHOD_COLUMNS = [
    { key: 'outlier', icon: '📊', title: 'Outlier Formulas', subtitle: 'Data-driven patterns from top performers', tag: 'outlier' },
    { key: 'research', icon: '🔬', title: 'Research Formulas', subtitle: 'Proven psychological techniques', tag: 'research' },
    { key: 'creatorhooks', icon: '🎣', title: 'Creator Hooks', subtitle: 'A/B tested creator patterns', tag: 'hooks' },
    { key: 'topPicks', icon: '🏆', title: 'Top Picks', subtitle: 'Highest scoring overall', tag: 'best' },
  ]

  const renderShimmerColumn = (colIndex) => (
    <div style={{ padding: '8px 0' }}>
      <style>{`
        @keyframes shimmer {
          0% { background-position: -200px 0; }
          100% { background-position: 200px 0; }
        }
      `}</style>
      {[0, 1, 2].map(i => (
        <div key={i} style={{
          display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px',
          background: '#161619', borderRadius: 6, border: '1px solid #2A2A30',
          marginBottom: 8, opacity: 1 - i * 0.15,
        }}>
          <div style={{
            width: 44, height: 44, borderRadius: '50%', flexShrink: 0,
            background: 'linear-gradient(90deg, #1B1B1F 25%, #252529 50%, #1B1B1F 75%)',
            backgroundSize: '400px 100%', animation: `shimmer 1.5s ease-in-out infinite`,
            animationDelay: `${i * 0.15}s`,
          }} />
          <div style={{ flex: 1 }}>
            <div style={{
              height: 14, borderRadius: 3, marginBottom: 8, width: `${75 - i * 8}%`,
              background: 'linear-gradient(90deg, #1B1B1F 25%, #252529 50%, #1B1B1F 75%)',
              backgroundSize: '400px 100%', animation: `shimmer 1.5s ease-in-out infinite`,
              animationDelay: `${i * 0.15 + 0.1}s`,
            }} />
            <div style={{
              height: 10, borderRadius: 3, width: `${50 - i * 5}%`,
              background: 'linear-gradient(90deg, #1B1B1F 25%, #252529 50%, #1B1B1F 75%)',
              backgroundSize: '400px 100%', animation: `shimmer 1.5s ease-in-out infinite`,
              animationDelay: `${i * 0.15 + 0.2}s`,
            }} />
          </div>
        </div>
      ))}
    </div>
  )

  const renderColumnHeader = (col) => (
    <div style={{ padding: '12px 14px 10px', borderBottom: '1px solid #2A2A30', flexShrink: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
        <span style={{ fontSize: '1rem' }}>{col.icon}</span>
        <span style={{
          fontSize: '0.6rem', fontWeight: 700, padding: '2px 6px', borderRadius: 8,
          background: '#a855f722', color: '#a855f7', textTransform: 'uppercase',
        }}>{col.tag || col.hookType}</span>
      </div>
      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#fff', lineHeight: 1.3, marginBottom: 3 }}>
        {col.title}
      </div>
      <div style={{ fontSize: '0.6rem', color: '#666' }}>{col.subtitle}</div>
    </div>
  )

  const renderFourColumns = () => {
    const COLUMNS = getColumnDefs()
    const methodData = getMethodColumnData()
    return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'auto' }}>
      {/* Meta stats bar */}
      {meta && !generating && (
        <div style={{ display: 'flex', gap: 12, padding: '8px 16px', background: '#161619', borderBottom: '1px solid #2A2A30', flexShrink: 0 }}>
          <span style={{ fontSize: '0.72rem', color: '#888' }}>Generated: {meta.generated}</span>
          <span style={{ fontSize: '0.72rem', color: '#22c55e' }}>Kept: {meta.kept}</span>
          <span style={{ fontSize: '0.72rem', color: '#ef4444' }}>Cut: {meta.cut}</span>
          {meta.anglesUsed > 0 && <span style={{ fontSize: '0.72rem', color: '#a855f7' }}>Hooks: {meta.anglesUsed}</span>}
        </div>
      )}

      {/* 4 method columns (packaging) — shown first */}
      <div style={{ display: 'flex', flexShrink: 0, minHeight: 0 }}>
        {METHOD_COLUMNS.map((col, ci) => (
          <div key={col.key} style={{
            flex: 1, display: 'flex', flexDirection: 'column',
            borderRight: ci < METHOD_COLUMNS.length - 1 ? '1px solid #2A2A30' : 'none',
          }}>
            {renderColumnHeader(col)}
            <div style={{ padding: '10px 10px' }}>
              {generating ? renderShimmerColumn(ci) : methodData[col.key].length > 0 ? (
                methodData[col.key].map((item, i) => (
                  <BensTitleRow key={i} item={item} onSelect={setSelectedTitle} />
                ))
              ) : results.length > 0 ? (
                <div style={{ padding: 16, textAlign: 'center', color: '#444', fontSize: '0.75rem' }}>No titles from this source</div>
              ) : !analyzing ? (
                <div style={{ padding: 16, textAlign: 'center', color: '#444', fontSize: '0.75rem' }}>Waiting...</div>
              ) : null}
            </div>
          </div>
        ))}
      </div>

      {/* Divider + Hook section */}
      <div style={{ flexShrink: 0 }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 16, padding: '20px 20px 12px',
          borderTop: '2px solid #2A2A30',
        }}>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#fff', letterSpacing: '-0.01em' }}>
            By Hook Source
          </div>
          <div style={{ flex: 1, height: 1, background: '#2A2A30' }} />
        </div>

        {/* 4 hook columns */}
        <div style={{ display: 'flex' }}>
          {COLUMNS.map((col, ci) => (
            <div key={col.key} style={{
              flex: 1, display: 'flex', flexDirection: 'column',
              borderRight: ci < COLUMNS.length - 1 ? '1px solid #2A2A30' : 'none',
            }}>
              {renderColumnHeader(col)}
              <div style={{ padding: '10px 10px' }}>
                {generating ? (
                  <div style={{ padding: '8px 0' }}>
                    <style>{`
                      @keyframes shimmer {
                        0% { background-position: -200px 0; }
                        100% { background-position: 200px 0; }
                      }
                    `}</style>
                    {[0, 1, 2, 3].map(i => (
                      <div key={i} style={{
                        display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px',
                        background: '#161619', borderRadius: 6, border: '1px solid #2A2A30',
                        marginBottom: 8, opacity: 1 - i * 0.15,
                      }}>
                        <div style={{
                          width: 44, height: 44, borderRadius: '50%', flexShrink: 0,
                          background: 'linear-gradient(90deg, #1B1B1F 25%, #252529 50%, #1B1B1F 75%)',
                          backgroundSize: '400px 100%', animation: `shimmer 1.5s ease-in-out infinite`,
                          animationDelay: `${i * 0.15}s`,
                        }} />
                        <div style={{ flex: 1 }}>
                          <div style={{
                            height: 14, borderRadius: 3, marginBottom: 8, width: `${75 - i * 8}%`,
                            background: 'linear-gradient(90deg, #1B1B1F 25%, #252529 50%, #1B1B1F 75%)',
                            backgroundSize: '400px 100%', animation: `shimmer 1.5s ease-in-out infinite`,
                            animationDelay: `${i * 0.15 + 0.1}s`,
                          }} />
                          <div style={{
                            height: 10, borderRadius: 3, width: `${50 - i * 5}%`,
                            background: 'linear-gradient(90deg, #1B1B1F 25%, #252529 50%, #1B1B1F 75%)',
                            backgroundSize: '400px 100%', animation: `shimmer 1.5s ease-in-out infinite`,
                            animationDelay: `${i * 0.15 + 0.2}s`,
                          }} />
                        </div>
                      </div>
                    ))}
                    <div style={{ textAlign: 'center', marginTop: 8 }}>
                      <span style={{ fontSize: '0.7rem', color: '#666' }}>
                        {scoringPhase ? 'Scoring...' : analyzing ? 'Analyzing...' : 'Generating...'}
                      </span>
                    </div>
                  </div>
                ) : columnData[col.key].length > 0 ? (
                  columnData[col.key].map((item, i) => (
                    <BensTitleRow key={i} item={item} onSelect={setSelectedTitle} />
                  ))
                ) : results.length > 0 ? (
                  <div style={{ padding: 16, textAlign: 'center', color: '#444', fontSize: '0.75rem' }}>No titles from this source</div>
                ) : !analyzing ? (
                  <div style={{ padding: 16, textAlign: 'center', color: '#444', fontSize: '0.75rem' }}>Waiting...</div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Divider + Angle section */}
      {(anglesGenerating || angleTitles.length > 0) && (
        <div style={{ flexShrink: 0 }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 16, padding: '20px 20px 12px',
            borderTop: '2px solid #2A2A30',
          }}>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#fff', letterSpacing: '-0.01em' }}>
              By Angle
            </div>
            <div style={{ fontSize: '0.7rem', color: '#666' }}>Different reasons to click</div>
            <div style={{ flex: 1, height: 1, background: '#2A2A30' }} />
          </div>

          <div style={{ display: 'flex', overflowX: angleColumns.length > 4 ? 'auto' : 'visible' }}>
            {anglesGenerating && angleColumns.length === 0 ? (
              // Shimmer placeholder while loading
              [0, 1, 2, 3].map(ci => (
                <div key={ci} style={{
                  flex: 1, minWidth: 220, display: 'flex', flexDirection: 'column',
                  borderRight: ci < 3 ? '1px solid #2A2A30' : 'none',
                }}>
                  <div style={{ padding: '12px 14px 10px', borderBottom: '1px solid #2A2A30' }}>
                    <div style={{ height: 12, width: '60%', borderRadius: 3, background: '#1B1B1F', marginBottom: 6 }} />
                    <div style={{ height: 10, width: '40%', borderRadius: 3, background: '#1B1B1F' }} />
                  </div>
                  {renderShimmerColumn(ci)}
                </div>
              ))
            ) : angleColumns.map((angle, ci) => {
              const EMOTION_COLORS = {
                surprise: '#F59E0B', fear: '#EF4444', curiosity: '#8B5CF6', outrage: '#DC2626',
                wonder: '#6366F1', trust: '#10B981', urgency: '#EA580C', cynicism: '#F97316',
                admiration: '#EC4899',
              }
              const emotionColor = EMOTION_COLORS[angle.emotion] || '#a855f7'
              const colTitles = angleTitles.filter(t => t.angle_index === ci)
                .sort((a, b) => (b.overall_score || 0) - (a.overall_score || 0))

              return (
                <div key={ci} style={{
                  flex: 1, minWidth: 220, display: 'flex', flexDirection: 'column',
                  borderRight: ci < angleColumns.length - 1 ? '1px solid #2A2A30' : 'none',
                }}>
                  <div style={{ padding: '12px 14px 10px', borderBottom: '1px solid #2A2A30', flexShrink: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                      <span style={{
                        fontSize: '0.6rem', fontWeight: 700, padding: '2px 6px', borderRadius: 8,
                        background: emotionColor + '22', color: emotionColor, textTransform: 'uppercase',
                      }}>{angle.emotion || 'angle'}</span>
                    </div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#fff', lineHeight: 1.3, marginBottom: 3 }}>
                      {angle.name}
                    </div>
                    <div style={{ fontSize: '0.6rem', color: '#666' }}>{angle.descriptor || ''}</div>
                  </div>
                  <div style={{ padding: '10px 10px' }}>
                    {colTitles.length > 0 ? colTitles.map((item, i) => (
                      <BensTitleRow key={i} item={item} onSelect={setSelectedTitle} />
                    )) : (
                      <div style={{ padding: 16, textAlign: 'center', color: '#444', fontSize: '0.75rem' }}>No titles</div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
  }

  // ─── Analysis phase (transcript mode) ─────────────────────────────────────

  if (phase === 'analysis') {
    const TRIGGER_COLORS = {
      curiosity: '#8B5CF6', fear: '#EF4444', surprise: '#F59E0B', fomo: '#F97316',
      anger: '#DC2626', excitement: '#10B981', awe: '#6366F1', controversy: '#E11D48',
      urgency: '#EA580C', nostalgia: '#A78BFA', empathy: '#EC4899', schadenfreude: '#F43F5E',
    }

    // Hook strength: average of top 4 hook strengths from title_hooks
    const topHookStrengths = (analysis?.title_hooks || []).sort((a, b) => (b.strength || 0) - (a.strength || 0)).slice(0, 4).map(h => h.strength || 0)
    const hookStrength = topHookStrengths.length ? Math.round(topHookStrengths.reduce((a, b) => a + b, 0) / topHookStrengths.length * 10) / 10 : 0
    const strengthColor = hookStrength >= 8 ? '#10B981' : hookStrength >= 6 ? '#F59E0B' : '#EF4444'

    return (
      <div style={{
        display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)', margin: '-48px -6vw',
        background: '#0f0f0f', fontFamily: 'Roboto, sans-serif', overflow: 'hidden',
      }}>
        {/* Analysis banner */}
        {analysis && !analysis.error && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 16, padding: '10px 20px',
            background: '#161619', borderBottom: '1px solid #2A2A30', flexShrink: 0,
          }}>
            <span style={{
              padding: '3px 8px', fontSize: '0.65rem', fontWeight: 700,
              background: '#a855f722', color: '#a855f7', borderRadius: 10,
              textTransform: 'uppercase', flexShrink: 0,
            }}>{analysis.video_type}</span>
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#ddd', flex: 1, lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {analysis.core_angle}
            </div>
            <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
              {(analysis.title_hooks || []).slice(0, 4).map((h, i) => (
                <span key={i} style={{
                  padding: '2px 6px', fontSize: '0.6rem', fontWeight: 600,
                  background: h.source === 'opening' ? '#10B98122' : '#a855f722',
                  color: h.source === 'opening' ? '#10B981' : '#a855f7', borderRadius: 8,
                }}>{h.type}</span>
              ))}
            </div>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: strengthColor, flexShrink: 0 }}>
              Hook {hookStrength}/10
            </span>
          </div>
        )}
        {analyzing && !analysis && (
          <div style={{ padding: '14px 20px', background: '#161619', borderBottom: '1px solid #2A2A30', flexShrink: 0 }}>
            <style>{`
              @keyframes analysis-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
              @keyframes progress-slide { 0% { transform: translateX(-100%); } 100% { transform: translateX(300%); } }
            `}</style>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <span style={{ fontSize: '0.85rem', color: '#a855f7', fontWeight: 700, animation: 'analysis-pulse 2s ease-in-out infinite' }}>
                🧠 Analyzing your script...
              </span>
              <span style={{ fontSize: '0.7rem', color: '#555' }}>
                {generating ? 'Generating titles across 4 sources' : scoringPhase ? 'Critiquing & scoring' : 'Deep 6-stage specialist analysis'}
              </span>
            </div>
            <div style={{ marginTop: 8, height: 3, background: '#1B1B1F', borderRadius: 2, overflow: 'hidden' }}>
              <div style={{
                width: '30%', height: '100%', background: 'linear-gradient(90deg, transparent, #a855f7, transparent)',
                animation: 'progress-slide 2s ease-in-out infinite',
              }} />
            </div>
          </div>
        )}

        {/* Back button bar */}
        <div style={{ padding: '8px 16px', borderBottom: '1px solid #2A2A30', flexShrink: 0 }}>
          <button onClick={handleBack} style={{
            background: 'none', border: 'none', color: '#888', cursor: 'pointer',
            fontSize: '0.75rem', padding: 0,
          }}>← Back</button>
        </div>

        {/* 4 columns or detail view */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {selectedTitle ? (
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <TitleDetailView item={selectedTitle} onBack={() => setSelectedTitle(null)} variations={variations} loadingVariations={loadingVariations} />
            </div>
          ) : renderFourColumns()}
        </div>
      </div>
    )
  }

  // ─── Results view (title mode) ────────────────────────────────────────────

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)', margin: '-48px -6vw',
      background: '#0f0f0f', fontFamily: 'Roboto, sans-serif', overflow: 'hidden',
    }}>
      <div style={{ padding: '12px 20px', borderBottom: '1px solid #2A2A30', flexShrink: 0 }}>
        <button onClick={handleBack} style={{
          background: 'none', border: 'none', color: '#888', cursor: 'pointer',
          fontSize: '0.8rem', padding: 0, marginBottom: 6,
        }}>← Back</button>
        <div style={{ fontSize: '1rem', fontWeight: 700, color: '#a855f7' }}>🏆 Title Improvements</div>
        <div style={{ fontSize: '0.72rem', color: '#666', marginTop: 2 }}>BEN-scored alternatives for "{inputTitle}"</div>
      </div>
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {selectedTitle ? (
          <div style={{ flex: 1, overflowY: 'auto' }}>
            <TitleDetailView item={selectedTitle} onBack={() => setSelectedTitle(null)} variations={variations} loadingVariations={loadingVariations} />
          </div>
        ) : renderFourColumns()}
      </div>
    </div>
  )
}

export default Generator
