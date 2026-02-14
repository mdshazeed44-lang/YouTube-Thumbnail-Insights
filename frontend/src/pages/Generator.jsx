import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useApi } from '../hooks/useApi'
import ScoreRing from '../components/ScoreRing'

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

// ─── Smart Title Generation ─────────────────────────────────────────────────

const HOOK_CATEGORY_AFFINITY = {
  subject:     ['How-To', 'Educational', 'Easy/Quick', 'Recipe'],
  number:      ['Listicle', 'Result', 'Timely'],
  revelation:  ['Curiosity Gap', 'Personal'],
  contrarian:  ['Contrarian', 'Comparison'],
  stakes:      ['Challenge', 'Superlative'],
}

const SLOT_HOOK_PREFERENCE = {
  '[Thing]': 'subject', '[Topic]': 'subject', '[Subject]': 'subject',
  '[Number]': 'number', '[Count]': 'number',
  '[Duration]': 'number', '[Time]': 'number',
  '[Result]': 'stakes', '[Goal]': 'stakes', '[Outcome]': 'stakes',
  '[Problem]': 'contrarian', '[Mistake]': 'contrarian',
  '[Secret]': 'revelation', '[Truth]': 'revelation', '[Reason]': 'revelation',
}

function findBestHookForSlot(slotName, hooks, category) {
  const slotKey = Object.keys(SLOT_HOOK_PREFERENCE).find(k =>
    slotName.toLowerCase().includes(k.slice(1, -1).toLowerCase())
  )
  const preferredType = slotKey ? SLOT_HOOK_PREFERENCE[slotKey] : null
  if (preferredType) {
    const match = hooks.find(h => h.type === preferredType)
    if (match) return match
  }
  for (const [type, categories] of Object.entries(HOOK_CATEGORY_AFFINITY)) {
    if (categories.includes(category)) {
      const match = hooks.find(h => h.type === type)
      if (match) return match
    }
  }
  return hooks.find(h => h.type === 'subject') || hooks[0]
}

function smartFillFormula(formula, hooks) {
  const slots = parseSlots(formula.formula_template)
  if (slots.length === 0) return null
  const slotValues = {}
  const usedHooks = []
  for (const slot of slots) {
    const hook = findBestHookForSlot(slot, hooks, formula.category)
    if (hook) {
      slotValues[slot] = hook.text
      usedHooks.push(hook)
    }
  }
  const title = assembleTitle(formula.formula_template, slotValues)
  if (/\[[^\]]+\]/.test(title)) return null
  if (title.length < 10) return null
  return { title, hookUsed: usedHooks[0]?.text || '', slotValues }
}

function generateSmartTitles(hooks, formulas) {
  if (!hooks.length || !formulas?.length) return []
  const topFormulas = [...formulas].sort((a, b) => (b.best_score || 0) - (a.best_score || 0)).slice(0, 30)
  const results = []
  for (const formula of topFormulas) {
    const primary = smartFillFormula(formula, hooks)
    if (!primary) continue
    const slots = parseSlots(formula.formula_template)
    const variations = []
    for (const hook of hooks) {
      const filled = assembleTitle(formula.formula_template, { [slots[0]]: hook.text })
      if (!/\[[^\]]+\]/.test(filled) && filled.length >= 10) {
        variations.push({ title: filled, topic: hook.text, hookType: hook.type })
      }
    }
    results.push({
      title: primary.title,
      formula: formula.formula_template,
      category: formula.category,
      hookUsed: primary.hookUsed,
      videoCount: formula.video_count,
      channelCount: formula.channel_count,
      avgMultiplier: formula.avg_multiplier,
      bestScore: formula.best_score || 0,
      variations,
    })
  }
  results.sort((a, b) => b.bestScore - a.bestScore)
  return results.slice(0, 20)
}

// ─── Transcript Analysis ────────────────────────────────────────────────────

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

function generateFromAnalysis(analysis, formulas) {
  if (!formulas?.length) return []
  const syntheticHooks = []
  if (analysis.hook) syntheticHooks.push({ text: analysis.hook, type: 'revelation', context: 'main hook' })
  for (const t of (analysis.topics || [])) syntheticHooks.push({ text: t, type: 'subject', context: 'topic' })
  for (const a of (analysis.angles || [])) syntheticHooks.push({ text: a.text, type: a.type, context: 'angle' })
  if (syntheticHooks.length === 0) return []
  return generateSmartTitles(syntheticHooks, formulas)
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
  // Fallback: if topic is empty, use longest non-stop-word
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

// Legacy wrapper for transcript mode
function extractKeywords(title) {
  const { keywords } = extractTitleComponents(title)
  return keywords.slice(0, 8)
}

function fillResearchFormula(template, keywordsOrComponents) {
  const slots = parseSlots(template)
  if (slots.length === 0) return template

  // Accept either components object or keywords array
  const components = Array.isArray(keywordsOrComponents)
    ? { topic: keywordsOrComponents[0] || 'this', keywords: keywordsOrComponents }
    : keywordsOrComponents
  const topic = components.topic || 'this'
  const topicSingular = topic.replace(/s$/, '')

  const values = {}
  for (const slot of slots) {
    const s = slot.toLowerCase()
    // Topic/thing/subject slots
    if (s.includes('topic') || s.includes('thing') || s.includes('subject')) {
      values[slot] = topic
    }
    // Related topic
    else if (s.includes('related topic')) { values[slot] = topic }
    // Numbers
    else if (s === '[very specific number]') { values[slot] = '73' }
    else if (s === '[smaller number]') { values[slot] = '3' }
    else if (s.includes('number')) { values[slot] = '7' }
    // X and Y
    else if (s === '[x]') { values[slot] = topic }
    else if (s === '[y]') { values[slot] = 'what experts promised' }
    // Time slots
    else if (s.includes('short time') || s === '[duration]') { values[slot] = '30 days' }
    else if (s.includes('time') || s.includes('period')) { values[slot] = '6 months' }
    else if (s === '[specific time]') { values[slot] = '30 days' }
    else if (s === '[after doing x for y time]') { values[slot] = 'After testing every ' + topicSingular + ' for 30 days' }
    // People/authority
    else if (s.includes('experts') || s.includes('authority') || s.includes('platform')) { values[slot] = 'experts' }
    else if (s.includes('successful people') || s.includes('successful things')) { values[slot] = 'top ' + topic + ' brands' }
    else if (s.includes('type of people')) { values[slot] = 'creators' }
    else if (s === '[people]') { values[slot] = 'people' }
    else if (s === '[person]') { values[slot] = topic + ' CEO' }
    else if (s.includes('he/she/specific') || s.includes('he/she/this')) { values[slot] = 'one insider' }
    // Actions/challenges
    else if (s.includes('did something challenging')) { values[slot] = 'tested every ' + topicSingular }
    else if (s.includes('specific action') || s.includes('unexpected action')) { values[slot] = 'using ' + topic }
    else if (s.includes('expected behavior')) { values[slot] = 'upgrade your ' + topicSingular }
    else if (s.includes('thing everyone does')) { values[slot] = 'upgrading ' + topic + ' every year' }
    // Outcomes/results
    else if (s.includes('specific outcome')) { values[slot] = 'truth about ' + topic }
    else if (s.includes('surprising outcome') || s.includes('surprising behavior')) { values[slot] = 'are switching away' }
    else if (s.includes('specific result')) { values[slot] = 'changed everything' }
    else if (s.includes('achievement')) { values[slot] = 'predict this' }
    else if (s.includes('consequence')) { values[slot] = "don't realize this" }
    // Revelations/surprises
    else if (s.includes('surprising alternative')) { values[slot] = 'what actually works' }
    else if (s.includes('unexpected element')) { values[slot] = 'a complete beginner' }
    else if (s.includes('specific unexpected') || s.includes('the one thing')) { values[slot] = 'this one thing' }
    else if (s.includes('contradiction') || s.includes('surprise')) { values[slot] = 'and it changes everything' }
    else if (s.includes('revelation')) { values[slot] = "here's the real story" }
    else if (s.includes('dramatic pause')) { values[slot] = 'and nobody is talking about it' }
    else if (s.includes('related mystery')) { values[slot] = 'until now' }
    else if (s.includes('surprising source')) { values[slot] = 'a leaked report' }
    // Problems/states
    else if (s.includes('problem nobody')) { values[slot] = 'The ' + topic + ' problem nobody talks about' }
    else if (s.includes('problem')) { values[slot] = 'the problem worse' }
    else if (s.includes('bad state')) { values[slot] = 'a joke' }
    else if (s.includes('amazing state')) { values[slot] = 'industry-leading' }
    // Misc
    else if (s.includes('methods') || s.includes('products')) { values[slot] = topic + ' options' }
    else if (s.includes('shocking') || s.includes('amazing')) { values[slot] = 'Shocking' }
    else if (s.includes('concrete examples')) { values[slot] = 'examples that prove it' }
    else if (s.includes('something surprising')) { values[slot] = 'Something incredible' }
    // Fallback: use topic
    else { values[slot] = topic }
  }
  return assembleTitle(template, values)
}

// ─── Post-generation filter ─────────────────────────────────────────────────

function filterBadTitles(titles, topic) {
  const topicLower = (topic || '').toLowerCase()
  return titles.filter(t => {
    const title = t.title || t
    if (/\[/.test(title)) return false
    if (title.length < 15) return false
    // Topic repeated 3+ times
    if (topicLower && (title.toLowerCase().split(topicLower).length - 1) >= 3) return false
    // Broken patterns
    if (/^How to \[/.test(title)) return false
    return true
  })
}

// ─── AI Titles List & Spinner (kept from original) ──────────────────────────

function AITitlesList({ titles, onAddTitle }) {
  const [expandedFormula, setExpandedFormula] = useState(null)
  const grouped = useMemo(() => {
    const map = {}
    for (const t of titles) {
      const key = t.formula || 'Other'
      if (!map[key]) map[key] = { formula: t.formula, category: t.category, titles: [] }
      map[key].titles.push(t)
    }
    return Object.values(map)
  }, [titles])

  return (
    <div>
      {grouped.map((group, gi) => {
        const isExpanded = expandedFormula === group.formula
        const firstTitle = group.titles[0]
        const restTitles = group.titles.slice(1)
        return (
          <div key={gi} style={{ marginBottom: 4 }}>
            <div onClick={() => setExpandedFormula(isExpanded ? null : group.formula)} style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px',
              background: isExpanded ? '#1B1B1F' : '#161619', borderRadius: 2,
              border: `1px solid ${isExpanded ? '#a855f7' : '#2A2A30'}`, cursor: 'pointer',
            }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#fff', marginBottom: 3 }}>{firstTitle.title}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#F0B060' }}>{group.formula}</span>
                  {restTitles.length > 0 && <span style={{ fontSize: '0.65rem', color: '#888' }}>+{restTitles.length} more</span>}
                </div>
              </div>
              <button onClick={(e) => { e.stopPropagation(); onAddTitle(firstTitle.title, firstTitle.formula) }} style={{
                padding: '6px 14px', fontSize: '0.8rem', fontWeight: 600,
                background: '#a855f7', color: '#fff', border: 'none', borderRadius: 2, cursor: 'pointer',
              }}>Add</button>
            </div>
            {isExpanded && restTitles.map((t, ti) => (
              <div key={ti} style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '6px 10px 6px 32px',
                marginTop: 2, background: '#161619', borderRadius: 2,
              }}>
                <div style={{ flex: 1, fontSize: '0.9rem', color: '#fff' }}>{t.title}</div>
                <button onClick={() => onAddTitle(t.title, t.formula)} style={{
                  padding: '4px 10px', fontSize: '0.75rem', fontWeight: 600,
                  background: '#1B1B1F', color: '#aaa', border: '1px solid #2A2A30', borderRadius: 2, cursor: 'pointer',
                }}>Add</button>
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}

function GeneratingSpinner({ text }) {
  return (
    <div style={{ padding: 24, textAlign: 'center' }}>
      <style>{`@keyframes aititle-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }`}</style>
      <div style={{ fontSize: '0.9rem', color: '#a855f7', animation: 'aititle-pulse 1.5s ease-in-out infinite' }}>
        {text || 'Generating titles...'}
      </div>
    </div>
  )
}

// ─── Workspace Components (kept from original) ─────────────────────────────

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
            Add titles from either column to build your workspace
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

// ─── Title Row Component ────────────────────────────────────────────────────

function TitleRow({ title, formulaName, onAdd, accent = '#F0B060', topic, transcriptExcerpt, requestFn }) {
  const [expanded, setExpanded] = useState(false)
  const [variations, setVariations] = useState([])
  const [loading, setLoading] = useState(false)

  const handleExpand = useCallback(async () => {
    if (expanded) { setExpanded(false); return }
    setExpanded(true)
    if (variations.length > 0) return // Already loaded

    setLoading(true)
    try {
      const response = await requestFn('/api/generate-title-variations', {
        method: 'POST',
        body: JSON.stringify({ title, formulaName, topic, transcriptExcerpt }),
      })
      setVariations(response.variations || [])
    } catch (e) {
      console.error('Failed to generate variations:', e)
    } finally {
      setLoading(false)
    }
  }, [expanded, variations, title, formulaName, topic, transcriptExcerpt, requestFn])

  return (
    <div style={{ marginBottom: expanded ? 16 : 6 }}>
      <div
        onClick={handleExpand}
        style={{
          display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px',
          background: expanded ? '#1B1B1F' : '#161619', borderRadius: 6,
          border: `1px solid ${expanded ? accent + '88' : '#2A2A30'}`,
          borderBottom: expanded ? `2px solid ${accent}66` : undefined,
          borderBottomLeftRadius: expanded ? 0 : 6,
          borderBottomRightRadius: expanded ? 0 : 6,
          cursor: 'pointer', transition: 'all 100ms',
        }}
      >
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#fff', marginBottom: 4, lineHeight: 1.4 }}>{title}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '0.7rem', fontWeight: 600, color: accent, background: accent + '18', padding: '2px 8px', borderRadius: 3 }}>{formulaName}</span>
            <span style={{ fontSize: '0.65rem', color: '#666' }}>{expanded ? '▼ variations' : '▶ click for variations'}</span>
          </div>
        </div>
        <button onClick={(e) => { e.stopPropagation(); onAdd(title, formulaName) }} style={{
          padding: '6px 14px', fontSize: '0.8rem', fontWeight: 600,
          background: '#2A2A30', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', whiteSpace: 'nowrap',
        }}>Add</button>
      </div>

      {expanded && (
        <div style={{
          background: '#111114', borderRadius: '0 0 6px 6px',
          border: `1px solid ${accent}44`, borderTop: 'none',
          padding: '8px 12px 8px 20px',
        }}>
          {loading && (
            <div style={{ padding: '8px 0', fontSize: '0.8rem', color: accent, opacity: 0.7 }}>
              <style>{`@keyframes var-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }`}</style>
              <span style={{ animation: 'var-pulse 1.5s ease-in-out infinite', display: 'inline-block' }}>Generating variations...</span>
            </div>
          )}
          {variations.map((v, vi) => (
            <div key={vi} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '7px 10px', marginBottom: 4,
              background: '#1A1A1E', borderRadius: 4,
              borderLeft: `3px solid ${accent}44`,
            }}>
              <div style={{ flex: 1, fontSize: '0.85rem', color: '#ccc', lineHeight: 1.4 }}>{v}</div>
              <button onClick={() => onAdd(v, formulaName)} style={{
                padding: '4px 10px', fontSize: '0.75rem', fontWeight: 600,
                background: '#1B1B1F', color: '#aaa', border: '1px solid #2A2A30', borderRadius: 3, cursor: 'pointer',
              }}>Add</button>
            </div>
          ))}
        </div>
      )}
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
  const [outlierResults, setOutlierResults] = useState([])
  const [researchResults, setResearchResults] = useState([])
  const [generating, setGenerating] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState(null)
  const [lastTopic, setLastTopic] = useState('')
  const [lastTranscriptExcerpt, setLastTranscriptExcerpt] = useState('')
  const [workspaceTitles, setWorkspaceTitles] = useState([])
  const [nextId, setNextId] = useState(1)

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

  const handleAnalyze = useCallback(async () => {
    setAnalyzing(true)
    setAnalysis(null)
    setPhase('analysis')
    try {
      const result = await request('/api/analyze-script', {
        method: 'POST',
        body: JSON.stringify({
          transcript: inputTranscript,
          title: inputTitle || undefined,
        }),
      })
      setAnalysis(result.analysis)
    } catch (e) {
      console.error('Analysis failed:', e)
      setAnalysis({ error: 'Analysis failed. Try again.' })
    } finally {
      setAnalyzing(false)
    }
  }, [inputTranscript, inputTitle, request])

  const handleConfirmAnalysis = useCallback(() => {
    console.log('✅ Confirmed analysis:', JSON.stringify(analysis, null, 2))
    // TODO: wire to generation step
  }, [analysis])

  const updateAnalysisField = useCallback((field, value) => {
    setAnalysis(prev => ({ ...prev, [field]: value }))
  }, [])

  const handleGenerate = useCallback(async () => {
    setGenerating(true)
    setPhase('results')
    setOutlierResults([])
    setResearchResults([])

    try {
      const components = mode === 'title'
        ? extractTitleComponents(inputTitle)
        : { topic: '', angle: '' }

      let topic = components.topic
      let transcriptExcerpt = ''

      if (mode === 'transcript') {
        const analysis = analyzeTranscript(inputTranscript.slice(0, 25000))
        topic = (analysis.topics || []).slice(0, 3).join(', ') || 'this topic'
        const cleanTranscript = inputTranscript.replace(/\d+:\d+\s*/g, '').trim()
        transcriptExcerpt = cleanTranscript.slice(0, 2000)
      }

      setLastTopic(topic)
      setLastTranscriptExcerpt(transcriptExcerpt)

      // Build formula payloads — include real proof titles so LLM can see what actually worked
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

      // Call LLM endpoint
      const response = await request('/api/generate-titles-llm', {
        method: 'POST',
        body: JSON.stringify({
          topic,
          angle: components.angle || undefined,
          originalTitle: mode === 'title' ? inputTitle : undefined,
          transcriptExcerpt: mode === 'transcript' ? transcriptExcerpt : undefined,
          outlierFormulas: outlierPayload,
          researchFormulas: researchPayload,
        }),
      })

      // Map results into display format
      if (response.outlierTitles?.length) {
        setOutlierResults(response.outlierTitles.map(t => ({
          title: t.title,
          formulaName: t.formulaName,
        })))
      }
      if (response.researchTitles?.length) {
        setResearchResults(response.researchTitles.map(t => ({
          title: t.title,
          formulaName: t.formulaName,
        })))
      }

      // If LLM returned nothing, fall back to mechanical generation
      if (!response.outlierTitles?.length && !response.researchTitles?.length) {
        // Mechanical fallback for outliers
        if (formulas?.length) {
          const hooks = [{ text: topic, type: 'subject', context: 'title topic' }]
          if (components.angle) hooks.push({ text: components.angle, type: 'revelation', context: 'title angle' })
          const results = mode === 'title'
            ? filterBadTitles(generateSmartTitles(hooks, formulas), topic)
            : generateFromAnalysis(analyzeTranscript(inputTranscript.slice(0, 25000)), formulas)
          setOutlierResults(results)
        }
        // Mechanical fallback for research
        const keywords = mode === 'title' ? extractKeywords(inputTitle) : [topic]
        const researchTitles = RESEARCH_FORMULAS.map(rf => {
          const filled = fillResearchFormula(rf.template, mode === 'title' ? components : keywords)
          if (/\[[^\]]+\]/.test(filled)) return null
          return { title: filled, formulaName: rf.name, template: rf.template }
        }).filter(Boolean)
        setResearchResults(filterBadTitles(researchTitles, topic))
      }
    } catch (error) {
      console.error('Generation error:', error)
      // Full mechanical fallback on error
      const components = extractTitleComponents(inputTitle || 'topic')
      const topic = components.topic
      if (formulas?.length) {
        const hooks = [{ text: topic, type: 'subject', context: 'fallback' }]
        setOutlierResults(filterBadTitles(generateSmartTitles(hooks, formulas), topic))
      }
      const researchTitles = RESEARCH_FORMULAS.map(rf => {
        const filled = fillResearchFormula(rf.template, components)
        if (/\[[^\]]+\]/.test(filled)) return null
        return { title: filled, formulaName: rf.name }
      }).filter(Boolean)
      setResearchResults(filterBadTitles(researchTitles, topic))
    } finally {
      setGenerating(false)
    }
  }, [mode, inputTitle, inputTranscript, formulas, request])

  const handleBack = () => {
    if (phase === 'results') {
      setPhase('analysis')
    } else if (phase === 'analysis') {
      setPhase(mode === 'title' ? 'input-title' : 'input-transcript')
    } else {
      setPhase('landing')
      setMode(null)
    }
  }

  // ─── Render ─────────────────────────────────────────────────────────────

  // Landing state
  if (phase === 'landing') {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: 'calc(100vh - 120px)', margin: '-48px -6vw',
        background: '#0f0f0f', fontFamily: 'Roboto, sans-serif',
      }}>
        <div style={{ display: 'flex', gap: 24 }}>
          {[
            { icon: '✏️', title: 'Improve a Title', desc: "Already have a title? We'll enhance it using proven formulas", target: 'title' },
            { icon: '📝', title: 'Generate from Transcript', desc: "Paste your transcript and we'll extract the best titles", target: 'transcript' },
          ].map(card => (
            <div
              key={card.target}
              onClick={() => { setMode(card.target); setPhase(`input-${card.target}`) }}
              style={{
                width: 300, padding: '40px 32px', background: '#1B1B1F',
                border: '1px solid #2A2A30', borderRadius: 2, cursor: 'pointer',
                transition: 'border-color 150ms, background 150ms',
                textAlign: 'center',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#505050'; e.currentTarget.style.background = '#212125' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#2A2A30'; e.currentTarget.style.background = '#1B1B1F' }}
            >
              <div style={{ fontSize: '2.5rem', marginBottom: 16 }}>{card.icon}</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 600, color: '#fff', marginBottom: 10 }}>{card.title}</div>
              <div style={{ fontSize: '0.85rem', color: '#aaa', lineHeight: 1.5 }}>{card.desc}</div>
            </div>
          ))}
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
        background: '#0f0f0f', fontFamily: 'Roboto, sans-serif',
      }}>
        <div style={{ width: 500, maxWidth: '90vw' }}>
          <button onClick={handleBack} style={{
            background: 'none', border: 'none', color: '#888', cursor: 'pointer',
            fontSize: '0.85rem', marginBottom: 24, padding: 0,
          }}>← Back</button>

          <div style={{ fontSize: '1.3rem', fontWeight: 600, color: '#fff', marginBottom: 8 }}>
            {isTitle ? '✏️ Improve a Title' : '📝 Generate from Transcript'}
          </div>
          <div style={{ fontSize: '0.85rem', color: '#aaa', marginBottom: 24 }}>
            {isTitle ? 'Enter your current title and we\'ll generate better alternatives' : 'Paste your transcript and we\'ll extract the best title ideas'}
          </div>

          {isTitle ? (
            <input
              type="text"
              value={inputTitle}
              onChange={e => setInputTitle(e.target.value)}
              placeholder="Enter your current title..."
              autoFocus
              onKeyDown={e => e.key === 'Enter' && inputTitle.trim() && handleGenerate()}
              style={{
                width: '100%', padding: '14px 18px', fontSize: '1.1rem',
                background: '#1B1B1F', border: '1px solid #2A2A30', borderRadius: 2,
                color: '#fff', outline: 'none', fontFamily: 'Roboto, sans-serif', boxSizing: 'border-box',
              }}
            />
          ) : (
            <textarea
              value={inputTranscript}
              onChange={e => setInputTranscript(e.target.value)}
              placeholder="Paste your transcript here..."
              autoFocus
              style={{
                width: '100%', minHeight: 200, padding: '14px 18px', fontSize: '0.95rem',
                background: '#1B1B1F', border: '1px solid #2A2A30', borderRadius: 2,
                color: '#fff', outline: 'none', fontFamily: 'Roboto, sans-serif',
                resize: 'vertical', boxSizing: 'border-box',
              }}
            />
          )}

          <button
            onClick={isTitle ? handleGenerate : handleAnalyze}
            disabled={isTitle ? !inputTitle.trim() : !inputTranscript.trim()}
            style={{
              marginTop: 16, padding: '12px 32px', fontSize: '1rem', fontWeight: 600,
              background: (isTitle ? inputTitle.trim() : inputTranscript.trim()) ? '#a855f7' : '#2A2A30',
              color: '#fff', border: 'none', borderRadius: 2, cursor: 'pointer', width: '100%',
            }}
          >
            {isTitle ? 'Generate →' : 'Analyze Script →'}
          </button>
        </div>
      </div>
    )
  }

  // Analysis card view
  if (phase === 'analysis') {
    const TRIGGER_OPTIONS = ['curiosity', 'fear', 'surprise', 'fomo', 'anger', 'excitement', 'awe', 'controversy', 'urgency', 'nostalgia', 'empathy', 'schadenfreude']
    const VIDEO_TYPES = ['explainer', 'opinion/rant', 'personal_experiment', 'comparison', 'tutorial', 'story/narrative', 'listicle', 'reaction', 'prediction', 'investigative', 'review', 'debate']
    const TRIGGER_COLORS = {
      curiosity: '#8B5CF6', fear: '#EF4444', surprise: '#F59E0B', fomo: '#F97316',
      anger: '#DC2626', excitement: '#10B981', awe: '#6366F1', controversy: '#E11D48',
      urgency: '#EA580C', nostalgia: '#A78BFA', empathy: '#EC4899', schadenfreude: '#F43F5E',
    }

    const toggleTrigger = (trigger) => {
      const current = analysis?.emotional_triggers || []
      const updated = current.includes(trigger) ? current.filter(t => t !== trigger) : [...current, trigger]
      updateAnalysisField('emotional_triggers', updated)
    }

    const updateClaim = (index, value) => {
      const claims = [...(analysis?.key_claims || [])]
      claims[index] = value
      updateAnalysisField('key_claims', claims)
    }

    const removeClaim = (index) => {
      const claims = (analysis?.key_claims || []).filter((_, i) => i !== index)
      updateAnalysisField('key_claims', claims)
    }

    const addClaim = () => {
      updateAnalysisField('key_claims', [...(analysis?.key_claims || []), ''])
    }

    const introStrength = typeof analysis?.intro_strength === 'object'
      ? analysis.intro_strength
      : typeof analysis?.intro_strength === 'number'
        ? analysis.intro_strength
        : typeof analysis?.intro_strength === 'string'
          ? parseInt(analysis.intro_strength)
          : 0
    const introStrengthNum = typeof introStrength === 'number' ? introStrength : 0
    const introReason = analysis?.intro_strength_reason
      || (typeof analysis?.intro_strength === 'string' && analysis.intro_strength.includes('—')
        ? analysis.intro_strength.split('—').slice(1).join('—').trim()
        : '')

    const fieldLabel = (text) => (
      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>{text}</div>
    )

    const editableText = (value, field, opts = {}) => (
      <textarea
        value={value || ''}
        onChange={e => updateAnalysisField(field, e.target.value)}
        rows={opts.rows || 2}
        style={{
          width: '100%', padding: '10px 12px', fontSize: '0.88rem', lineHeight: 1.5,
          background: '#161619', border: '1px solid #2A2A30', borderRadius: 6,
          color: '#e0e0e0', outline: 'none', fontFamily: 'Roboto, sans-serif',
          resize: 'vertical', boxSizing: 'border-box', transition: 'border-color 150ms',
        }}
        onFocus={e => e.target.style.borderColor = '#505050'}
        onBlur={e => e.target.style.borderColor = '#2A2A30'}
      />
    )

    return (
      <div style={{
        display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
        minHeight: 'calc(100vh - 120px)', margin: '-48px -6vw',
        background: '#0f0f0f', fontFamily: 'Roboto, sans-serif', padding: '40px 20px',
        overflowY: 'auto',
      }}>
        <div style={{ width: 680, maxWidth: '90vw' }}>
          <button onClick={handleBack} style={{
            background: 'none', border: 'none', color: '#888', cursor: 'pointer',
            fontSize: '0.85rem', marginBottom: 20, padding: 0,
          }}>← Back to transcript</button>

          {/* Header */}
          <div style={{ marginBottom: 28 }}>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#fff', marginBottom: 6 }}>
              🧠 Script Analysis
            </div>
            <div style={{ fontSize: '0.85rem', color: '#888' }}>
              Opus analyzed your intro. Review and edit before generating titles.
            </div>
          </div>

          {/* Loading state */}
          {analyzing && (
            <div style={{
              padding: 48, textAlign: 'center',
              background: '#1B1B1F', border: '1px solid #2A2A30', borderRadius: 8,
            }}>
              <style>{`@keyframes analysis-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }`}</style>
              <div style={{ fontSize: '2rem', marginBottom: 16 }}>🧠</div>
              <div style={{
                fontSize: '1rem', color: '#a855f7', fontWeight: 600,
                animation: 'analysis-pulse 2s ease-in-out infinite',
              }}>
                Reading your intro...
              </div>
              <div style={{ fontSize: '0.8rem', color: '#666', marginTop: 8 }}>
                Opus is analyzing the hook, claims, and emotional triggers
              </div>
            </div>
          )}

          {/* Error state */}
          {analysis?.error && (
            <div style={{
              padding: 24, background: '#1B1B1F', border: '1px solid #EF444466',
              borderRadius: 8, textAlign: 'center', color: '#EF4444',
            }}>
              {analysis.error}
              <button onClick={handleAnalyze} style={{
                display: 'block', margin: '12px auto 0', padding: '8px 20px',
                background: '#2A2A30', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer',
              }}>Retry</button>
            </div>
          )}

          {/* Analysis card */}
          {analysis && !analysis.error && (
            <div style={{
              background: '#1B1B1F', border: '1px solid #2A2A30', borderRadius: 8,
              overflow: 'hidden',
            }}>
              {/* Top row: video type + intro strength */}
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '16px 20px', borderBottom: '1px solid #2A2A30',
                background: '#161619',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {fieldLabel('Video Type')}
                  <select
                    value={analysis.video_type || ''}
                    onChange={e => updateAnalysisField('video_type', e.target.value)}
                    style={{
                      padding: '6px 10px', fontSize: '0.85rem', fontWeight: 600,
                      background: '#1B1B1F', border: '1px solid #2A2A30', borderRadius: 4,
                      color: '#fff', outline: 'none', cursor: 'pointer',
                    }}
                  >
                    {VIDEO_TYPES.map(vt => <option key={vt} value={vt}>{vt}</option>)}
                  </select>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Intro Strength</span>
                  <div style={{ display: 'flex', gap: 3 }}>
                    {[1,2,3,4,5].map(n => (
                      <div
                        key={n}
                        onClick={() => {
                          // Update the numeric part
                          const newStrength = typeof analysis.intro_strength === 'string'
                            ? `${n}${analysis.intro_strength.replace(/^\d+/, '')}`
                            : n
                          updateAnalysisField('intro_strength', newStrength)
                        }}
                        style={{
                          width: 28, height: 28, borderRadius: 4, display: 'flex',
                          alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                          fontSize: '0.8rem', fontWeight: 700,
                          background: n <= introStrengthNum ? (introStrengthNum >= 4 ? '#10B981' : introStrengthNum >= 3 ? '#F59E0B' : '#EF4444') : '#0f0f0f',
                          color: n <= introStrengthNum ? '#fff' : '#555',
                          border: `1px solid ${n <= introStrengthNum ? 'transparent' : '#2A2A30'}`,
                        }}
                      >{n}</div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Intro strength reason (if present) */}
              {introReason && (
                <div style={{ padding: '10px 20px', borderBottom: '1px solid #2A2A30', background: '#161619' }}>
                  <div style={{ fontSize: '0.78rem', color: '#888', fontStyle: 'italic', lineHeight: 1.5 }}>
                    💡 {introReason}
                  </div>
                </div>
              )}

              <div style={{ padding: '20px' }}>
                {/* Core Angle */}
                <div style={{ marginBottom: 20 }}>
                  {fieldLabel('Core Angle — What makes this video different')}
                  {editableText(analysis.core_angle, 'core_angle', { rows: 2 })}
                </div>

                {/* Hook */}
                <div style={{ marginBottom: 20 }}>
                  {fieldLabel('Hook — The curiosity gap the intro creates')}
                  {editableText(analysis.hook, 'hook', { rows: 2 })}
                </div>

                {/* Emotional Triggers */}
                <div style={{ marginBottom: 20 }}>
                  {fieldLabel('Emotional Triggers')}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {TRIGGER_OPTIONS.map(trigger => {
                      const active = (analysis.emotional_triggers || []).includes(trigger)
                      const color = TRIGGER_COLORS[trigger] || '#888'
                      return (
                        <button
                          key={trigger}
                          onClick={() => toggleTrigger(trigger)}
                          style={{
                            padding: '5px 12px', fontSize: '0.78rem', fontWeight: 600,
                            background: active ? color + '22' : '#0f0f0f',
                            color: active ? color : '#555',
                            border: `1px solid ${active ? color + '66' : '#2A2A30'}`,
                            borderRadius: 20, cursor: 'pointer', transition: 'all 100ms',
                          }}
                        >{trigger}</button>
                      )
                    })}
                  </div>
                </div>

                {/* Entities */}
                <div style={{ marginBottom: 20 }}>
                  {fieldLabel('Key Entities — People, companies, products')}
                  <input
                    type="text"
                    value={(analysis.entities || []).join(', ')}
                    onChange={e => updateAnalysisField('entities', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
                    style={{
                      width: '100%', padding: '10px 12px', fontSize: '0.88rem',
                      background: '#161619', border: '1px solid #2A2A30', borderRadius: 6,
                      color: '#e0e0e0', outline: 'none', fontFamily: 'Roboto, sans-serif', boxSizing: 'border-box',
                    }}
                    onFocus={e => e.target.style.borderColor = '#505050'}
                    onBlur={e => e.target.style.borderColor = '#2A2A30'}
                  />
                </div>

                {/* Audience */}
                <div style={{ marginBottom: 20 }}>
                  {fieldLabel('Target Audience')}
                  {editableText(analysis.audience, 'audience', { rows: 2 })}
                </div>

                {/* Stakes */}
                <div style={{ marginBottom: 20 }}>
                  {fieldLabel('Stakes — Why should the viewer care right now?')}
                  {editableText(analysis.stakes, 'stakes', { rows: 2 })}
                </div>

                {/* Key Claims */}
                <div style={{ marginBottom: 8 }}>
                  {fieldLabel('Key Claims — Specific things from the intro that could drive a title')}
                  {(analysis.key_claims || []).map((claim, i) => (
                    <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                      <input
                        type="text"
                        value={claim}
                        onChange={e => updateClaim(i, e.target.value)}
                        style={{
                          flex: 1, padding: '8px 12px', fontSize: '0.85rem',
                          background: '#161619', border: '1px solid #2A2A30', borderRadius: 6,
                          color: '#e0e0e0', outline: 'none', fontFamily: 'Roboto, sans-serif',
                        }}
                        onFocus={e => e.target.style.borderColor = '#505050'}
                        onBlur={e => e.target.style.borderColor = '#2A2A30'}
                      />
                      <button
                        onClick={() => removeClaim(i)}
                        style={{
                          padding: '0 10px', background: 'none', border: '1px solid #2A2A30',
                          borderRadius: 6, color: '#555', cursor: 'pointer', fontSize: '0.9rem',
                        }}
                      >×</button>
                    </div>
                  ))}
                  <button
                    onClick={addClaim}
                    style={{
                      padding: '6px 14px', fontSize: '0.78rem', fontWeight: 600,
                      background: '#0f0f0f', border: '1px solid #2A2A30', borderRadius: 6,
                      color: '#888', cursor: 'pointer', marginTop: 4,
                    }}
                  >+ Add claim</button>
                </div>
              </div>
            </div>
          )}

          {/* Generate button */}
          {analysis && !analysis.error && !analyzing && (
            <button
              onClick={handleConfirmAnalysis}
              style={{
                marginTop: 20, padding: '14px 32px', fontSize: '1.05rem', fontWeight: 700,
                background: '#a855f7', color: '#fff', border: 'none', borderRadius: 6,
                cursor: 'pointer', width: '100%', transition: 'background 150ms',
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#9333ea'}
              onMouseLeave={e => e.currentTarget.style.background = '#a855f7'}
            >
              Generate Titles →
            </button>
          )}
        </div>
      </div>
    )
  }

  // Results view
  return (
    <div style={{
      display: 'flex', height: 'calc(100vh - 120px)', margin: '-48px -6vw',
      background: '#0f0f0f', fontFamily: 'Roboto, sans-serif', overflow: 'hidden',
    }}>
      {/* Left: Outlier Data */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid #2A2A30' }}>
          <button onClick={handleBack} style={{
            background: 'none', border: 'none', color: '#888', cursor: 'pointer',
            fontSize: '0.8rem', padding: 0, marginBottom: 12,
          }}>← Back</button>
          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#a855f7' }}>📊 From Outlier Data</div>
          <div style={{ fontSize: '0.8rem', color: '#888', marginTop: 4 }}>Patterns mined from real viral YouTube videos</div>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
          {(formulasLoading || generating) && <GeneratingSpinner text={generating ? "AI is generating titles..." : "Loading formulas..."} />}
          {outlierResults.length === 0 && !formulasLoading && !generating && (
            <div style={{ padding: 24, textAlign: 'center', color: '#888', fontSize: '0.85rem' }}>
              No matching outlier formulas found. Try a different input.
            </div>
          )}
          {outlierResults.map((r, i) => (
            <TitleRow key={i} title={r.title} formulaName={r.formulaName || r.formula} onAdd={addTitle} accent="#F0B060" topic={lastTopic} transcriptExcerpt={lastTranscriptExcerpt} requestFn={request} />
          ))}
        </div>
      </div>

      {/* Divider */}
      <div style={{ width: 1, background: '#303030' }} />

      {/* Right: Research */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid #2A2A30' }}>
          <div style={{ height: 28 }} /> {/* spacer to align with back button on left */}
          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#eab308' }}>🔬 From Research</div>
          <div style={{ fontSize: '0.8rem', color: '#888', marginTop: 4 }}>Techniques backed by 538M impressions of A/B testing</div>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
          {generating && <GeneratingSpinner text="AI is generating titles..." />}
          {researchResults.length === 0 && !generating && (
            <div style={{ padding: 24, textAlign: 'center', color: '#888', fontSize: '0.85rem' }}>
              No research titles generated. Try a different input.
            </div>
          )}
          {researchResults.map((r, i) => (
            <TitleRow key={i} title={r.title} formulaName={r.formulaName} onAdd={addTitle} accent="#eab308" topic={lastTopic} transcriptExcerpt={lastTranscriptExcerpt} requestFn={request} />
          ))}
        </div>
      </div>

      {/* Workspace sidebar */}
      <TitleWorkspace titles={workspaceTitles} onRemove={removeTitle} onClear={clearTitles} />
    </div>
  )
}

export default Generator
