import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useApi } from '../hooks/useApi'
import ScoreRing from '../components/ScoreRing'

// ─── Constants ──────────────────────────────────────────────────────────────

const CATEGORIES = [
  'How-To', 'Educational', 'Listicle', 'Personal', 'Challenge', 'Contrarian',
  'Comparison', 'Result', 'Curiosity Gap', 'Recipe', 'Superlative', 'Timely', 'Easy/Quick'
]

const CATEGORY_COLORS = {
  'How-To': '#3b82f6', 'Educational': '#8b5cf6', 'Listicle': '#06b6d4',
  'Personal': '#ec4899', 'Challenge': '#f97316', 'Contrarian': '#ef4444',
  'Comparison': '#14b8a6', 'Result': '#22c55e', 'Curiosity Gap': '#eab308',
  'Recipe': '#f59e0b', 'Superlative': '#a855f7', 'Timely': '#0ea5e9', 'Easy/Quick': '#10b981'
}

function formatViews(n) {
  if (!n) return '0'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(0) + 'K'
  return n.toString()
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
  // Check First Last pattern — each word capitalized, 2-12 chars, all alpha
  return words.every(w => /^[A-Z][a-z]{1,11}$/.test(w))
}

// ─── Hook Extraction (replaces extractTopics) ───────────────────────────────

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

  // 1. Numbers + context
  const numberPatterns = /(\d+(?:,\d{3})*(?:\.\d+)?)\s*(%|x|dollars?|billion|million|thousand|days?|hours?|minutes?|mins?|months?|years?|weeks?|times?)/gi
  const dollarPattern = /\$\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*(?:billion|million|thousand|k|m|b)?/gi
  sentences.forEach(s => {
    let m
    const numRegex = new RegExp(numberPatterns.source, 'gi')
    while ((m = numRegex.exec(s)) !== null) {
      const num = m[1] + (m[2] ? ' ' + m[2].trim() : '')
      const ctx = s.trim().slice(0, 80)
      addHook(num, 'number', ctx)
    }
    const dolRegex = new RegExp(dollarPattern.source, 'gi')
    while ((m = dolRegex.exec(s)) !== null) {
      const ctx = s.trim().slice(0, 80)
      addHook('$' + m[1], 'number', ctx)
    }
  })

  // 2. Transformation/revelation language
  const revelationWords = /\b(changed|ruined|discovered|realized|turns out|the truth|the real reason|the secret|mistake|wrong|nobody knows|most people)\b/i
  sentences.forEach(s => {
    if (revelationWords.test(s)) {
      const clean = s.trim().slice(0, 80)
      // Extract the clause — take ~6 words around the signal word
      const match = s.match(revelationWords)
      if (match) {
        const idx = match.index
        const before = s.slice(Math.max(0, idx - 40), idx).trim()
        const after = s.slice(idx, idx + 50).trim()
        const hookText = (before.split(/\s+/).slice(-3).join(' ') + ' ' + after.split(/\s+/).slice(0, 4).join(' ')).trim()
        const titleCased = hookText.replace(/\b\w/g, c => c.toUpperCase())
        if (titleCased.length > 5 && titleCased.length < 60) {
          addHook(titleCased, 'revelation', clean)
        }
      }
    }
  })

  // 3. Contrarian/surprising claims
  const contrarianWords = /\b(actually|but here'?s the thing|the problem is|stop|don'?t|never|isn'?t what you think|you'?re wrong|counterintuitive|paradox)\b/i
  sentences.forEach(s => {
    if (contrarianWords.test(s)) {
      const clean = s.trim().slice(0, 80)
      const match = s.match(contrarianWords)
      if (match) {
        const after = s.slice(match.index).trim()
        const hookText = after.split(/\s+/).slice(0, 6).join(' ')
        const titleCased = hookText.replace(/\b\w/g, c => c.toUpperCase())
        if (titleCased.length > 5 && titleCased.length < 60) {
          addHook(titleCased, 'contrarian', clean)
        }
      }
    }
  })

  // 4. Core subject — repeated noun phrases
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
        // Skip person names
        const titleCased = phrase.replace(/\b\w/g, c => c.toUpperCase())
        if (looksLikePersonName(titleCased)) continue
        wordCounts[phrase] = (wordCounts[phrase] || 0) + 1
      }
    }
  })
  
  // Subject phrases from keyword signals
  const subjectPatterns = [
    /(?:about|called|is that|the key is)\s+(\w+(?:\s+\w+){0,2})/gi,
  ]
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

  // 5. Stakes/emotional language
  const stakesWords = /\b(biggest|worst|best|most important|life-changing|game-?changer|everything|nothing|critical|dangerous|massive|incredible|insane)\b/i
  sentences.forEach(s => {
    if (stakesWords.test(s)) {
      const clean = s.trim().slice(0, 80)
      const match = s.match(stakesWords)
      if (match) {
        const around = s.slice(Math.max(0, match.index - 20), match.index + 40).trim()
        const hookText = around.split(/\s+/).slice(0, 6).join(' ')
        const titleCased = hookText.replace(/\b\w/g, c => c.toUpperCase())
        if (titleCased.length > 5 && titleCased.length < 60) {
          addHook(titleCased, 'stakes', clean)
        }
      }
    }
  })

  return hooks.slice(0, 15)
}

// ─── Smart Title Generation (replaces generateFromTopics) ───────────────────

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

  // Try preferred type first
  if (preferredType) {
    const match = hooks.find(h => h.type === preferredType)
    if (match) return match
  }

  // Try category affinity
  for (const [type, categories] of Object.entries(HOOK_CATEGORY_AFFINITY)) {
    if (categories.includes(category)) {
      const match = hooks.find(h => h.type === type)
      if (match) return match
    }
  }

  // Fallback to first subject hook, then any hook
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
  
  // Skip if still has unfilled brackets or is too short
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

    // Generate variations using different hooks in slot[0]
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

// ─── AI Title Generation ────────────────────────────────────────────────────

async function generateAITitles(formula, topic, proofExamples, requestFn) {
  const result = await requestFn('/api/generate-titles-from-formula', {
    method: 'POST',
    body: JSON.stringify({ formula, topic, proofExamples: proofExamples || [] })
  })
  return result.titles || []
}

// ─── AI Titles List (simple, no broken variations) ──────────────────────────

function AITitlesList({ titles, onAddTitle }) {
  const [expandedFormula, setExpandedFormula] = useState(null)

  // Group by formula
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
      <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        ✨ AI-Generated Titles — one per formula, click to see more
      </div>
      {grouped.map((group, gi) => {
        const isExpanded = expandedFormula === group.formula
        const firstTitle = group.titles[0]
        const restTitles = group.titles.slice(1)

        return (
          <div key={gi} style={{ marginBottom: 4 }}>
            {/* Primary title row — always visible */}
            <div
              onClick={() => setExpandedFormula(isExpanded ? null : group.formula)}
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '10px 14px',
                background: isExpanded ? 'var(--bg-card)' : 'var(--bg-surface)',
                borderRadius: 2,
                border: `1px solid ${isExpanded ? 'var(--accent)' : 'var(--border-default)'}`,
                cursor: 'pointer', transition: 'all 100ms',
              }}
            >
              <div style={{
                fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)',
                minWidth: 20, textAlign: 'center',
              }}>
                {gi + 1}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 3 }}>
                  {firstTitle.title}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#F0B060' }}>{group.formula}</span>
                  {group.category && (
                    <span style={{
                      padding: '1px 6px', fontSize: '0.6rem', fontWeight: 600,
                      background: (CATEGORY_COLORS[group.category] || 'var(--accent)') + '30',
                      color: CATEGORY_COLORS[group.category] || 'var(--accent)',
                      borderRadius: 2,
                    }}>{group.category}</span>
                  )}
                  {restTitles.length > 0 && (
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                      +{restTitles.length} more
                    </span>
                  )}
                </div>
              </div>
              <button onClick={(e) => { e.stopPropagation(); onAddTitle(firstTitle.title, firstTitle.formula) }} style={{
                padding: '6px 14px', fontSize: '0.8rem', fontWeight: 600,
                background: 'var(--accent)', color: '#fff',
                border: 'none', borderRadius: 2, cursor: 'pointer', whiteSpace: 'nowrap',
              }}>Add</button>
              {restTitles.length > 0 && (
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {isExpanded ? '▼' : '▶'}
                </span>
              )}
            </div>

            {/* Expanded variations */}
            {isExpanded && restTitles.length > 0 && (
              <div style={{
                marginLeft: 32, borderLeft: '2px solid var(--accent)',
                padding: '6px 0 6px 12px', marginTop: 2, marginBottom: 4,
              }}>
                {restTitles.map((t, ti) => (
                  <div key={ti} style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '6px 10px', marginBottom: 3,
                    background: 'var(--bg-surface)', borderRadius: 2,
                  }}>
                    <div style={{ flex: 1, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                      {t.title}
                    </div>
                    <button onClick={() => onAddTitle(t.title, t.formula)} style={{
                      padding: '4px 10px', fontSize: '0.75rem', fontWeight: 600,
                      background: 'var(--bg-card)', color: 'var(--text-secondary)',
                      border: '1px solid var(--border-default)', borderRadius: 2, cursor: 'pointer',
                    }}>Add</button>
                  </div>
                ))}
              </div>
            )}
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
      <div style={{
        fontSize: '0.9rem', color: 'var(--accent)',
        animation: 'aititle-pulse 1.5s ease-in-out infinite',
      }}>{text || 'Generating titles...'}</div>
    </div>
  )
}

// ─── Sub-Components ─────────────────────────────────────────────────────────

function FormulaPicker({ formulas, selectedFormula, onSelect, loading }) {
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState(null)

  const filtered = useMemo(() => {
    if (!formulas) return []
    let list = [...formulas].sort((a, b) => (b.best_score || 0) - (a.best_score || 0))
    if (search) {
      const q = search.toLowerCase()
      list = list.filter(f => f.formula_template.toLowerCase().includes(q) || (f.category || '').toLowerCase().includes(q))
    }
    if (activeCategory) {
      list = list.filter(f => f.category === activeCategory)
    }
    return list
  }, [formulas, search, activeCategory])

  return (
    <div style={{
      width: 280, minWidth: 280, maxWidth: 280,
      background: '#18181C',
      borderRight: '1px solid var(--border-default)',
      display: 'flex', flexDirection: 'column',
      height: '100%', overflow: 'hidden',
    }}>
      {/* Search */}
      <div style={{ padding: '16px 12px 8px' }}>
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search formulas..."
          style={{
            width: '100%', padding: '8px 12px', fontSize: '0.85rem',
            background: 'var(--bg-surface)', border: '1px solid var(--border-default)',
            borderRadius: 2, color: 'var(--text-primary)', outline: 'none',
            boxSizing: 'border-box',
          }}
        />
      </div>

      {/* Category chips */}
      <div style={{
        padding: '4px 12px 12px', display: 'flex', flexWrap: 'wrap', gap: 4,
      }}>
        {CATEGORIES.map(cat => (
          <button key={cat} onClick={() => setActiveCategory(activeCategory === cat ? null : cat)} style={{
            padding: '3px 8px', fontSize: '0.7rem', fontWeight: 600,
            background: activeCategory === cat ? (CATEGORY_COLORS[cat] || 'var(--accent)') : 'var(--bg-surface)',
            color: activeCategory === cat ? '#fff' : 'var(--text-secondary)',
            border: 'none', borderRadius: 2, cursor: 'pointer',
            transition: 'all 150ms',
          }}>
            {cat}
          </button>
        ))}
      </div>

      {/* Formula list */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 0 12px' }}>
        {loading && <div style={{ padding: 16, color: 'var(--text-muted)', fontSize: '0.85rem' }}>Loading formulas...</div>}
        {filtered.map((formula, i) => {
          const isSelected = selectedFormula?.formula_template === formula.formula_template
          return (
            <div
              key={i}
              onClick={() => onSelect(formula)}
              style={{
                padding: '10px 12px',
                borderLeft: isSelected ? '3px solid var(--accent)' : '3px solid transparent',
                background: isSelected ? 'var(--bg-surface)' : 'transparent',
                cursor: 'pointer',
                transition: 'all 100ms',
              }}
              onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'var(--bg-card)' }}
              onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent' }}
            >
              <div style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-primary)', lineHeight: 1.4, marginBottom: 4 }}>
                {formula.formula_template.split(/(\[[^\]]+\])/).map((part, j) =>
                  part.startsWith('[') ? <span key={j} style={{ color: '#F0B060', fontWeight: 600 }}>{part}</span> : part
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                {formula.category && (
                  <span style={{
                    padding: '1px 6px', fontSize: '0.65rem', fontWeight: 600,
                    background: (CATEGORY_COLORS[formula.category] || 'var(--accent)') + '30',
                    color: CATEGORY_COLORS[formula.category] || 'var(--accent)',
                    borderRadius: 2,
                  }}>
                    {formula.category}
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {formula.video_count || 0} videos · {formula.channel_count || 0} channels · {(formula.avg_multiplier || 0).toFixed(1)}×
              </div>
            </div>
          )
        })}
        {!loading && filtered.length === 0 && (
          <div style={{ padding: 16, color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center' }}>No formulas found</div>
        )}
      </div>
    </div>
  )
}

function ProofExamples({ examples }) {
  if (!examples || examples.length === 0) return null
  const shown = examples.slice(0, 3)
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Proof — Real Viral Titles
      </div>
      {shown.map((ex, i) => (
        <div key={i} style={{
          display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px',
          background: 'var(--bg-surface)', borderRadius: 2, marginBottom: 4,
        }}>
          <div style={{ flex: 1, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{ex.title}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
            {ex.channel_name}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
            {formatViews(ex.views)}
          </div>
          {ex.multiplier && (
            <span style={{
              padding: '2px 6px', fontSize: '0.7rem', fontWeight: 700,
              background: 'var(--success)', color: '#000', borderRadius: 2,
            }}>
              {ex.multiplier.toFixed(1)}×
            </span>
          )}
        </div>
      ))}
    </div>
  )
}

function SlotFiller({ formula, topic, onAssemble, onAddTitle, requestFn }) {
  const slots = useMemo(() => parseSlots(formula.formula_template), [formula.formula_template])
  const [values, setValues] = useState({})
  const [aiTitles, setAiTitles] = useState([])
  const [generating, setGenerating] = useState(false)
  const [genError, setGenError] = useState(null)

  // Pre-fill first slot with topic
  useEffect(() => {
    if (topic && slots.length > 0) {
      setValues(prev => {
        const next = { ...prev }
        if (!next[slots[0]]) next[slots[0]] = topic
        return next
      })
    }
  }, [topic, slots])

  const assembled = useMemo(() => assembleTitle(formula.formula_template, values), [formula.formula_template, values])

  const handleChange = useCallback((slot, val) => {
    setValues(prev => ({ ...prev, [slot]: val }))
  }, [])

  const handleGenerateMore = useCallback(async () => {
    if (!requestFn) return
    setGenerating(true)
    setGenError(null)
    try {
      const assembledTopic = Object.values(values).filter(Boolean).join(' - ') || topic || ''
      const titles = await generateAITitles(
        formula.formula_template,
        assembledTopic,
        (formula.example_titles || []).slice(0, 3).map(e => e.title || e),
        requestFn
      )
      setAiTitles(titles.map(t => ({
        title: t, formula: formula.formula_template,
        category: formula.category, source: 'ai',
      })))
    } catch (e) {
      setGenError('Failed to generate: ' + (e.message || 'Unknown error'))
    } finally {
      setGenerating(false)
    }
  }, [formula, values, topic, requestFn])

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: slots.length > 2 ? '1fr 1fr' : '1fr', gap: 12, marginBottom: 16 }}>
        {slots.map(slot => (
          <div key={slot}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#F0B060', marginBottom: 4 }}>
              {slot.replace(/[\[\]]/g, '')}
            </label>
            <input
              type="text"
              value={values[slot] || ''}
              onChange={e => handleChange(slot, e.target.value)}
              placeholder={slot.replace(/[\[\]]/g, '')}
              style={{
                width: '100%', padding: '8px 12px', fontSize: '0.9rem',
                background: 'var(--bg-surface)', border: '1px solid var(--border-default)',
                borderRadius: 2, color: 'var(--text-primary)', outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>
        ))}
      </div>

      {/* Live preview */}
      <div style={{
        padding: '14px 16px', background: '#18181C', borderRadius: 2,
        border: '1px solid var(--border-default)', marginBottom: 16,
      }}>
        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Preview</div>
        <div style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.4 }}>
          {assembled.split(/(\[[^\]]+\])/).map((part, j) =>
            part.startsWith('[') ? <span key={j} style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>{part}</span> : part
          )}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <button
          onClick={() => onAssemble(assembled, formula.formula_template)}
          disabled={Object.values(values).every(v => !v)}
          style={{
            padding: '10px 24px', fontSize: '0.9rem', fontWeight: 600,
            background: Object.values(values).some(v => v) ? 'var(--accent)' : 'var(--border-default)',
            color: '#fff', border: 'none', borderRadius: 2, cursor: 'pointer',
            transition: 'all 150ms',
          }}
        >
          Add to Workspace →
        </button>
        {requestFn && (
          <button
            onClick={handleGenerateMore}
            disabled={generating}
            style={{
              padding: '10px 18px', fontSize: '0.85rem', fontWeight: 600,
              background: 'var(--bg-surface)', color: 'var(--text-secondary)',
              border: '1px solid var(--border-default)', borderRadius: 2, cursor: 'pointer',
            }}
          >
            {generating ? '⏳ Generating...' : '✨ Generate More'}
          </button>
        )}
      </div>

      {generating && <GeneratingSpinner />}
      {genError && <div style={{ marginTop: 12, color: 'var(--danger)', fontSize: '0.85rem' }}>{genError}</div>}
      {aiTitles.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <AITitlesList titles={aiTitles} onAddTitle={onAddTitle} />
        </div>
      )}
    </div>
  )
}

function SuggestionsList({ suggestions, onAddTitle }) {
  const [expandedIdx, setExpandedIdx] = useState(null)

  return (
    <div>
      <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Title Suggestions — one per formula, ranked by strength
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {suggestions.map((s, i) => {
          const isExpanded = expandedIdx === i
          return (
            <div key={i}>
              <div
                onClick={() => setExpandedIdx(isExpanded ? null : i)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 14px', background: isExpanded ? 'var(--bg-card)' : 'var(--bg-surface)',
                  borderRadius: 2, border: `1px solid ${isExpanded ? 'var(--accent)' : 'var(--border-default)'}`,
                  cursor: 'pointer', transition: 'all 100ms',
                }}
              >
                <div style={{
                  fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)',
                  minWidth: 20, textAlign: 'center',
                }}>
                  {i + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 3 }}>
                    {s.title}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#F0B060' }}>
                      {s.formula}
                    </span>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                      {s.videoCount} videos · {s.channelCount} ch · {(s.avgMultiplier || 0).toFixed(1)}×
                    </span>
                    {s.category && (
                      <span style={{
                        padding: '1px 6px', fontSize: '0.6rem', fontWeight: 600,
                        background: (CATEGORY_COLORS[s.category] || 'var(--accent)') + '30',
                        color: CATEGORY_COLORS[s.category] || 'var(--accent)',
                        borderRadius: 2,
                      }}>
                        {s.category}
                      </span>
                    )}
                  </div>
                </div>
                <button onClick={(e) => { e.stopPropagation(); onAddTitle(s.title, s.formula) }} style={{
                  padding: '6px 14px', fontSize: '0.8rem', fontWeight: 600,
                  background: 'var(--accent)', color: '#fff',
                  border: 'none', borderRadius: 2, cursor: 'pointer', whiteSpace: 'nowrap',
                }}>
                  Add
                </button>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: 4 }}>
                  {isExpanded ? '▼' : '▶'}
                </span>
              </div>

              {/* Expanded variations */}
              {isExpanded && s.variations && s.variations.length > 1 && (
                <div style={{
                  marginLeft: 32, borderLeft: '2px solid var(--accent)',
                  padding: '8px 0 8px 12px', marginTop: 2, marginBottom: 4,
                }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600 }}>
                    More variations using "{s.formula}"
                  </div>
                  {s.variations.map((v, vi) => (
                    <div key={vi} style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '6px 10px', marginBottom: 3,
                      background: 'var(--bg-surface)', borderRadius: 2,
                    }}>
                      <div style={{ flex: 1, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                        {v.title}
                      </div>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {v.topic}
                      </span>
                      <button onClick={() => onAddTitle(v.title, s.formula)} style={{
                        padding: '4px 10px', fontSize: '0.75rem', fontWeight: 600,
                        background: 'var(--bg-card)', color: 'var(--text-secondary)',
                        border: '1px solid var(--border-default)', borderRadius: 2, cursor: 'pointer',
                      }}>
                        Add
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

const HOOK_TYPE_COLORS = {
  number: '#06b6d4',
  subject: '#a855f7',
  revelation: '#f59e0b',
  contrarian: '#ef4444',
  stakes: '#f97316',
}

const ANGLE_TYPE_COLORS = {
  contrarian: '#ef4444',
  revelation: '#f59e0b',
  stakes: '#f97316',
  number: '#06b6d4',
  subject: '#a855f7',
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

  // --- Hook: find best single sentence ---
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
    // Prefer shorter, punchier sentences
    if (trimmed.length < 60) score += 1
    if (score > bestHookScore) {
      bestHookScore = score
      bestHook = trimmed
    }
  }
  // Clean up to ~60 chars
  if (bestHook.length > 65) {
    const cut = bestHook.slice(0, 62).replace(/\s+\S*$/, '')
    bestHook = cut + '…'
  }

  // --- Topics: noun phrases including proper nouns ---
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
        // For single words, skip stop words
        if (len === 1 && STOP_WORDS.has(lower[0])) continue
        const phrase = phraseWords.join(' ')
        if (phrase.length < 3) continue
        // Keep original casing for proper noun detection
        const key = lower.join(' ')
        if (!wordCounts[key]) wordCounts[key] = { count: 0, display: phrase }
        wordCounts[key].count++
        // Prefer capitalized version
        if (/^[A-Z]/.test(phrase)) wordCounts[key].display = phrase
      }
    }
  })

  const topics = Object.entries(wordCounts)
    .filter(([key, { count }]) => {
      if (key.length < 4) return false
      // Multi-word phrases need count >= 2, proper nouns/names need >= 2
      return count >= 3 || (count >= 2 && key.includes(' '))
    })
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 5)
    .map(([, { display }]) => {
      // Title case
      return display.replace(/\b\w/g, c => c.toUpperCase())
    })
    // Deduplicate substrings
    .filter((t, i, arr) => !arr.some((other, j) => j !== i && other.toLowerCase().includes(t.toLowerCase()) && other.length > t.length))
    .slice(0, 5)

  // --- Audience ---
  const textLower = text.toLowerCase()
  let audience = ''
  let bestAudienceScore = 0
  for (const { keywords, audience: aud } of AUDIENCE_KEYWORDS) {
    const score = keywords.filter(kw => textLower.includes(kw)).length
    if (score > bestAudienceScore) {
      bestAudienceScore = score
      audience = aud
    }
  }
  if (!audience) {
    audience = `General audience interested in ${topics[0] || 'this topic'}`
  }

  // --- Angles: from hooks, grouped by type, max 4 ---
  const anglesByType = {}
  for (const h of hooks) {
    if (!anglesByType[h.type] && h.type !== 'subject') {
      anglesByType[h.type] = { type: h.type, text: h.text }
    }
  }
  const angles = Object.values(anglesByType).slice(0, 4)

  return { hook: bestHook, topics, audience, angles }
}

// ─── Generate From Analysis ─────────────────────────────────────────────────

function generateFromAnalysis(analysis, formulas) {
  if (!formulas?.length) return []

  // Build synthetic hooks from analysis
  const syntheticHooks = []

  // Hook as revelation/curiosity
  if (analysis.hook) {
    syntheticHooks.push({ text: analysis.hook, type: 'revelation', context: 'main hook' })
  }

  // Topics as subjects
  for (const t of (analysis.topics || [])) {
    syntheticHooks.push({ text: t, type: 'subject', context: 'topic' })
  }

  // Angles mapped to their types
  for (const a of (analysis.angles || [])) {
    syntheticHooks.push({ text: a.text, type: a.type, context: 'angle' })
  }

  if (syntheticHooks.length === 0) return []

  // Use the existing smart generation
  return generateSmartTitles(syntheticHooks, formulas)
}

// ─── TranscriptAnalyzer Component ───────────────────────────────────────────

function TranscriptAnalyzer({ onTopicSelect, onAddTitle, formulas, requestFn }) {
  const [text, setText] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [suggestions, setSuggestions] = useState([])
  const [aiSuggestions, setAiSuggestions] = useState([])
  const [generating, setGenerating] = useState(false)
  const [genError, setGenError] = useState(null)
  const [newTopic, setNewTopic] = useState('')

  const handleAnalyze = useCallback(() => {
    if (!text.trim()) return
    const words = text.trim().split(/\s+/)
    const truncated = words.slice(0, 5000).join(' ')
    const result = analyzeTranscript(truncated)
    setAnalysis(result)
    setSuggestions([])
    setAiSuggestions([])
    setGenError(null)
  }, [text])

  const handleGenerate = useCallback(async () => {
    if (!analysis || !formulas?.length) return

    // If we have requestFn, use AI generation
    if (requestFn) {
      setGenerating(true)
      setGenError(null)
      setAiSuggestions([])
      try {
        const topFormulas = [...formulas].sort((a, b) => (b.best_score || 0) - (a.best_score || 0)).slice(0, 5)
        const topicStr = [analysis.hook, ...(analysis.topics || []).slice(0, 2)].filter(Boolean).join(' - ')

        // Single batch API call — much faster than parallel individual calls
        const batchResult = await requestFn('/api/generate-titles-batch', {
          method: 'POST',
          body: JSON.stringify({
            formulas: topFormulas.map(f => ({
              formula: f.formula_template,
              category: f.category,
              proofExamples: (f.example_titles || []).slice(0, 2),
            })),
            topic: topicStr,
            hook: analysis.hook,
            audience: analysis.audience,
          })
        })

        // Flatten results
        const seen = new Set()
        const all = []
        for (const group of (batchResult.results || [])) {
          for (const title of group.titles) {
            const key = title.toLowerCase()
            if (!seen.has(key)) {
              seen.add(key)
              all.push({ title, formula: group.formula, category: group.category, source: 'ai' })
            }
          }
        }
        setAiSuggestions(all)
      } catch (e) {
        setGenError('Failed to generate titles: ' + (e.message || 'Unknown error'))
      } finally {
        setGenerating(false)
      }
    } else {
      // Fallback to local generation
      const titles = generateFromAnalysis(analysis, formulas)
      setSuggestions(titles)
    }
  }, [analysis, formulas, requestFn])

  const updateAnalysis = useCallback((updates) => {
    setAnalysis(prev => prev ? { ...prev, ...updates } : prev)
  }, [])

  const removeTopic = useCallback((idx) => {
    setAnalysis(prev => {
      if (!prev) return prev
      const topics = [...prev.topics]
      topics.splice(idx, 1)
      return { ...prev, topics }
    })
  }, [])

  const addTopic = useCallback(() => {
    if (!newTopic.trim() || !analysis) return
    setAnalysis(prev => ({ ...prev, topics: [...prev.topics, newTopic.trim()] }))
    setNewTopic('')
  }, [newTopic, analysis])

  const sectionHeader = { fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }
  const inputStyle = {
    width: '100%', padding: '10px 14px', fontSize: '0.95rem',
    background: 'var(--bg-surface)', border: '1px solid var(--border-default)',
    borderRadius: 2, color: 'var(--text-primary)', outline: 'none',
    fontFamily: 'var(--font-body)', boxSizing: 'border-box',
  }

  return (
    <div>
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder="Paste your transcript — we'll analyze the first ~5000 words for hooks and topics"
        style={{
          width: '100%', minHeight: 150, padding: 16, fontSize: '0.95rem',
          background: 'var(--bg-surface)', border: '1px solid var(--border-default)',
          borderRadius: 2, color: 'var(--text-primary)', outline: 'none',
          fontFamily: 'var(--font-body)', resize: 'vertical', boxSizing: 'border-box',
        }}
      />
      <button
        onClick={handleAnalyze}
        disabled={!text.trim()}
        style={{
          marginTop: 12, padding: '10px 24px', fontSize: '0.9rem', fontWeight: 600,
          background: text.trim() ? 'var(--accent)' : 'var(--border-default)',
          color: '#fff', border: 'none', borderRadius: 2, cursor: 'pointer',
        }}
      >
        Analyze Transcript
      </button>

      {analysis && (
        <div style={{
          marginTop: 24, padding: 24,
          background: 'var(--bg-surface)', border: '1px solid var(--border-default)',
          borderRadius: 2,
        }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 20, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Transcript Analysis
          </div>

          {/* Hook */}
          <div style={{ marginBottom: 20 }}>
            <div style={sectionHeader}>🎯 The Hook</div>
            <input
              type="text"
              value={analysis.hook}
              onChange={e => updateAnalysis({ hook: e.target.value })}
              style={{ ...inputStyle, fontSize: '1.1rem', fontWeight: 600 }}
            />
          </div>

          {/* Topics */}
          <div style={{ marginBottom: 20 }}>
            <div style={sectionHeader}>📌 Key Topics</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
              {analysis.topics.map((topic, i) => (
                <span key={i} style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: '4px 10px', fontSize: '0.8rem', fontWeight: 500,
                  background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                  borderRadius: 2, color: 'var(--text-primary)',
                }}>
                  {topic}
                  <button onClick={() => removeTopic(i)} style={{
                    background: 'none', border: 'none', color: 'var(--text-muted)',
                    cursor: 'pointer', padding: 0, fontSize: '0.75rem', lineHeight: 1,
                  }}>✕</button>
                </span>
              ))}
              <form onSubmit={e => { e.preventDefault(); addTopic() }} style={{ display: 'inline-flex' }}>
                <input
                  type="text"
                  value={newTopic}
                  onChange={e => setNewTopic(e.target.value)}
                  placeholder="+ add topic"
                  style={{
                    padding: '4px 10px', fontSize: '0.8rem', width: 110,
                    background: 'transparent', border: '1px dashed var(--border-default)',
                    borderRadius: 2, color: 'var(--text-secondary)', outline: 'none',
                  }}
                />
              </form>
            </div>
          </div>

          {/* Audience */}
          <div style={{ marginBottom: 20 }}>
            <div style={sectionHeader}>👥 Target Audience</div>
            <input
              type="text"
              value={analysis.audience}
              onChange={e => updateAnalysis({ audience: e.target.value })}
              style={inputStyle}
            />
          </div>

          {/* Angles */}
          {analysis.angles.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <div style={sectionHeader}>💡 Angles</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {analysis.angles.map((angle, i) => {
                  const color = ANGLE_TYPE_COLORS[angle.type] || 'var(--accent)'
                  return (
                    <div
                      key={i}
                      onClick={() => onTopicSelect(angle.text)}
                      style={{
                        padding: '8px 12px',
                        background: 'var(--bg-card)',
                        borderLeft: `3px solid ${color}`,
                        borderRadius: 2,
                        cursor: 'pointer',
                        display: 'flex', alignItems: 'center', gap: 10,
                        transition: 'background 100ms',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-surface)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'var(--bg-card)'}
                    >
                      <span style={{
                        padding: '2px 6px', fontSize: '0.6rem', fontWeight: 700,
                        background: color + '25', color: color, borderRadius: 2,
                        textTransform: 'uppercase', letterSpacing: '0.03em', whiteSpace: 'nowrap',
                      }}>
                        {angle.type}
                      </span>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>{angle.text}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Generate button */}
          <button
            onClick={handleGenerate}
            disabled={generating}
            style={{
              width: '100%', padding: '12px 24px', fontSize: '0.95rem', fontWeight: 600,
              background: generating ? 'var(--border-default)' : 'var(--accent)', color: '#fff',
              border: 'none', borderRadius: 2, cursor: 'pointer',
            }}
          >
            {generating ? '⏳ Generating...' : 'Generate Titles →'}
          </button>
        </div>
      )}

      {generating && <GeneratingSpinner />}
      {genError && <div style={{ marginTop: 12, padding: 12, color: 'var(--danger)', fontSize: '0.85rem', background: 'var(--bg-surface)', borderRadius: 2 }}>{genError}</div>}

      {aiSuggestions.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <AITitlesList titles={aiSuggestions} onAddTitle={onAddTitle} />
        </div>
      )}

      {suggestions.length > 0 && aiSuggestions.length === 0 && (
        <div style={{ marginTop: 24 }}>
          <SuggestionsList suggestions={suggestions} onAddTitle={onAddTitle} />
        </div>
      )}
    </div>
  )
}

function WorkspaceTitle({ item, onRemove, onCopy, onScore }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(item.title)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
    onCopy?.(item.title)
  }

  return (
    <div style={{
      padding: 12, background: 'var(--bg-card)', borderRadius: 2,
      border: '1px solid var(--border-default)', marginBottom: 8,
    }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.4, marginBottom: 4 }}>
            {item.title}
          </div>
          {item.formula && (
            <div style={{ fontSize: '0.75rem', color: '#F0B060', marginBottom: 6 }}>{item.formula}</div>
          )}
          <div style={{ display: 'flex', gap: 6 }}>
            <button onClick={handleCopy} style={{
              padding: '3px 8px', fontSize: '0.75rem', background: copied ? 'var(--success)' : 'var(--bg-surface)',
              color: copied ? '#000' : 'var(--text-secondary)', border: 'none', borderRadius: 2, cursor: 'pointer',
            }}>
              {copied ? '✓' : '📋'}
            </button>
            <button onClick={() => onScore(item.title)} style={{
              padding: '3px 8px', fontSize: '0.75rem', background: 'var(--bg-surface)',
              color: 'var(--text-secondary)', border: 'none', borderRadius: 2, cursor: 'pointer',
            }}>
              Score
            </button>
            <button onClick={() => onRemove(item.id)} style={{
              padding: '3px 8px', fontSize: '0.75rem', background: 'var(--bg-surface)',
              color: 'var(--danger)', border: 'none', borderRadius: 2, cursor: 'pointer',
            }}>
              ✕
            </button>
          </div>
        </div>
        {item.score != null && (
          <ScoreRing score={item.score} grade={item.grade || '?'} size={48} />
        )}
      </div>
    </div>
  )
}

function TitleWorkspace({ titles, onRemove, onClear, onScore }) {
  const navigate = useNavigate()

  const handleExport = () => {
    const text = titles.map(t => t.title).join('\n')
    navigator.clipboard.writeText(text)
  }

  const handleScoreNav = (title) => {
    navigate('/scorer', { state: { title } })
  }

  return (
    <div style={{
      width: 320, minWidth: 320, maxWidth: 320,
      background: '#18181C',
      borderLeft: '1px solid var(--border-default)',
      display: 'flex', flexDirection: 'column',
      height: '100%', overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '16px 14px 12px',
        borderBottom: '1px solid var(--border-default)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>Your Titles</span>
          {titles.length > 0 && (
            <span style={{
              padding: '1px 7px', fontSize: '0.7rem', fontWeight: 700,
              background: 'var(--accent)', color: '#fff', borderRadius: 10,
            }}>
              {titles.length}
            </span>
          )}
        </div>
        {titles.length > 0 && (
          <button onClick={onClear} style={{
            fontSize: '0.75rem', color: 'var(--text-muted)', background: 'none',
            border: 'none', cursor: 'pointer', textDecoration: 'underline',
          }}>
            Clear All
          </button>
        )}
      </div>

      {/* Titles list */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
        {titles.length === 0 && (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <div style={{ fontSize: '2rem', marginBottom: 8 }}>📝</div>
            Add titles from the generator to build your workspace
          </div>
        )}
        {titles.map(item => (
          <WorkspaceTitle
            key={item.id}
            item={item}
            onRemove={onRemove}
            onScore={handleScoreNav}
          />
        ))}
      </div>

      {/* Export */}
      {titles.length > 0 && (
        <div style={{ padding: 12, borderTop: '1px solid var(--border-default)' }}>
          <button onClick={handleExport} style={{
            width: '100%', padding: '10px 16px', fontSize: '0.85rem', fontWeight: 600,
            background: 'var(--bg-surface)', color: 'var(--text-primary)',
            border: '1px solid var(--border-default)', borderRadius: 2, cursor: 'pointer',
          }}>
            Export All to Clipboard
          </button>
        </div>
      )}
    </div>
  )
}

function GeneratorWorkspace({ formulas, selectedFormula, onSelectFormula, topic, setTopic, onAddTitle, requestFn }) {
  const [mode, setMode] = useState('topic')
  const [topicAiTitles, setTopicAiTitles] = useState([])
  const [topicGenerating, setTopicGenerating] = useState(false)
  const [topicGenError, setTopicGenError] = useState(null)

  const handleTopicFromTranscript = useCallback((t) => {
    setTopic(t)
    setMode('topic')
  }, [setTopic])

  const handleTopicAIGenerate = useCallback(async () => {
    if (!topic || !formulas?.length || !requestFn) return
    setTopicGenerating(true)
    setTopicGenError(null)
    setTopicAiTitles([])
    try {
      const topFormulas = [...formulas].sort((a, b) => (b.best_score || 0) - (a.best_score || 0)).slice(0, 5)
      const batchResult = await requestFn('/api/generate-titles-batch', {
        method: 'POST',
        body: JSON.stringify({
          formulas: topFormulas.map(f => ({
            formula: f.formula_template,
            category: f.category,
            proofExamples: (f.example_titles || []).slice(0, 2),
          })),
          topic,
        })
      })
      const seen = new Set()
      const all = []
      for (const group of (batchResult.results || [])) {
        for (const title of group.titles) {
          const key = title.toLowerCase()
          if (!seen.has(key)) {
            seen.add(key)
            all.push({ title, formula: group.formula, category: group.category, source: 'ai' })
          }
        }
      }
      setTopicAiTitles(all)
    } catch (e) {
      setTopicGenError('Failed to generate: ' + (e.message || 'Unknown error'))
    } finally {
      setTopicGenerating(false)
    }
  }, [topic, formulas, requestFn])

  const topFormulas = useMemo(() => {
    if (!formulas) return []
    return [...formulas].sort((a, b) => (b.best_score || 0) - (a.best_score || 0)).slice(0, 5)
  }, [formulas])

  const quickGenFormulas = useMemo(() => {
    if (!formulas || !topic || selectedFormula) return []
    return [...formulas].sort((a, b) => (b.best_score || 0) - (a.best_score || 0)).slice(0, 6)
  }, [formulas, topic, selectedFormula])

  return (
    <div style={{
      flex: 1, background: 'var(--bg-card)',
      display: 'flex', flexDirection: 'column',
      height: '100%', overflow: 'hidden',
    }}>
      {/* Tabs */}
      <div style={{
        display: 'flex', borderBottom: '1px solid var(--border-default)',
      }}>
        {['topic', 'transcript'].map(m => (
          <button key={m} onClick={() => setMode(m)} style={{
            padding: '12px 24px', fontSize: '0.85rem', fontWeight: 600,
            background: 'transparent',
            color: mode === m ? 'var(--text-primary)' : 'var(--text-muted)',
            border: 'none', borderBottom: mode === m ? '2px solid var(--accent)' : '2px solid transparent',
            cursor: 'pointer', textTransform: 'capitalize',
          }}>
            {m === 'topic' ? 'Topic' : 'Transcript'}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
        {mode === 'topic' ? (
          <div>
            {/* Topic input */}
            <input
              type="text"
              value={topic}
              onChange={e => setTopic(e.target.value)}
              placeholder="What's your video about?"
              style={{
                width: '100%', padding: '14px 18px', fontSize: '1.1rem',
                background: 'var(--bg-surface)', border: '1px solid var(--border-default)',
                borderRadius: 2, color: 'var(--text-primary)', outline: 'none',
                fontFamily: 'var(--font-body)', marginBottom: 24, boxSizing: 'border-box',
              }}
            />

            {/* AI Generate button for topic mode */}
            {topic && !selectedFormula && requestFn && (
              <div style={{ marginBottom: 20 }}>
                <button
                  onClick={handleTopicAIGenerate}
                  disabled={topicGenerating}
                  style={{
                    padding: '10px 20px', fontSize: '0.9rem', fontWeight: 600,
                    background: topicGenerating ? 'var(--border-default)' : 'var(--accent)',
                    color: '#fff', border: 'none', borderRadius: 2, cursor: 'pointer',
                  }}
                >
                  {topicGenerating ? '⏳ Generating...' : '✨ Generate with AI'}
                </button>
                {topicGenerating && <GeneratingSpinner />}
                {topicGenError && <div style={{ marginTop: 8, color: 'var(--danger)', fontSize: '0.85rem' }}>{topicGenError}</div>}
                {topicAiTitles.length > 0 && (
                  <div style={{ marginTop: 16 }}>
                    <AITitlesList titles={topicAiTitles} onAddTitle={onAddTitle} />
                  </div>
                )}
              </div>
            )}

            {/* Formula selected → show details */}
            {selectedFormula ? (
              <div>
                {/* Formula template large */}
                <div style={{
                  fontSize: 24, fontFamily: 'var(--font-display)', color: 'var(--text-primary)',
                  marginBottom: 20, lineHeight: 1.3,
                }}>
                  {selectedFormula.formula_template.split(/(\[[^\]]+\])/).map((part, j) =>
                    part.startsWith('[') ? <span key={j} style={{ color: '#F0B060' }}>{part}</span> : part
                  )}
                </div>

                <ProofExamples examples={selectedFormula.example_titles} />

                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Fill in the slots
                </div>
                <SlotFiller
                  formula={selectedFormula}
                  topic={topic}
                  onAssemble={(title, formula) => onAddTitle(title, formula)}
                  onAddTitle={onAddTitle}
                  requestFn={requestFn}
                />
              </div>
            ) : topic ? (
              /* Quick Generate when topic entered but no formula */
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Quick Generate
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {quickGenFormulas.map((f, i) => {
                    const slots = parseSlots(f.formula_template)
                    // Smart fill: try to match topic to the most appropriate slot
                    let filled = f.formula_template
                    if (slots.length > 0) {
                      // Find best slot for a generic topic (prefer [Thing], [Topic], [Subject])
                      const topicSlots = ['[Thing]', '[Topic]', '[Subject]']
                      const bestSlot = slots.find(s => topicSlots.some(ts => s.toLowerCase().includes(ts.slice(1,-1).toLowerCase()))) || slots[0]
                      filled = assembleTitle(f.formula_template, { [bestSlot]: topic })
                    }
                    return (
                      <div key={i} style={{
                        display: 'flex', alignItems: 'center', gap: 12,
                        padding: '10px 14px', background: 'var(--bg-surface)',
                        borderRadius: 2, border: '1px solid var(--border-default)',
                      }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>{filled}</div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{f.formula_template}</div>
                        </div>
                        <button onClick={() => onAddTitle(filled, f.formula_template)} style={{
                          padding: '6px 14px', fontSize: '0.8rem', fontWeight: 600,
                          background: 'var(--accent)', color: '#fff',
                          border: 'none', borderRadius: 2, cursor: 'pointer', whiteSpace: 'nowrap',
                        }}>
                          Add
                        </button>
                        <button onClick={() => onSelectFormula(f)} style={{
                          padding: '6px 10px', fontSize: '0.75rem',
                          background: 'var(--bg-card)', color: 'var(--text-secondary)',
                          border: '1px solid var(--border-default)', borderRadius: 2, cursor: 'pointer', whiteSpace: 'nowrap',
                        }}>
                          Edit
                        </button>
                      </div>
                    )
                  })}
                </div>

                {/* Also show formula grid below */}
                <div style={{ marginTop: 32, fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Or pick a formula
                </div>
                <FormulaGrid formulas={topFormulas} onSelect={onSelectFormula} />
              </div>
            ) : (
              /* No formula, no topic → show top formulas grid */
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Popular Formulas — Click to Start
                </div>
                <FormulaGrid formulas={topFormulas} onSelect={onSelectFormula} />
              </div>
            )}
          </div>
        ) : (
          <TranscriptAnalyzer onTopicSelect={handleTopicFromTranscript} onAddTitle={onAddTitle} formulas={formulas} requestFn={requestFn} />
        )}
      </div>
    </div>
  )
}

function FormulaGrid({ formulas, onSelect }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
      {formulas.map((f, i) => (
        <div key={i} onClick={() => onSelect(f)} style={{
          padding: 14, background: 'var(--bg-surface)', borderRadius: 2,
          border: '1px solid var(--border-default)', cursor: 'pointer',
          transition: 'border-color 100ms',
        }}
        onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
        onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border-default)'}
        >
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6, lineHeight: 1.3 }}>
            {f.formula_template.split(/(\[[^\]]+\])/).map((part, j) =>
              part.startsWith('[') ? <span key={j} style={{ color: '#F0B060' }}>{part}</span> : part
            )}
          </div>
          {f.category && (
            <span style={{
              padding: '2px 6px', fontSize: '0.65rem', fontWeight: 600,
              background: (CATEGORY_COLORS[f.category] || 'var(--accent)') + '30',
              color: CATEGORY_COLORS[f.category] || 'var(--accent)',
              borderRadius: 2,
            }}>
              {f.category}
            </span>
          )}
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 6 }}>
            {f.video_count || 0} videos · {(f.avg_multiplier || 0).toFixed(1)}×
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Method Selector Card ───────────────────────────────────────────────────

const METHODS = [
  { id: 'transcript', icon: '📝', title: 'From Transcript', desc: 'Generate titles from a video transcript or topic' },
  { id: 'formulas',   icon: '🔬', title: 'From Outlier Formulas', desc: 'Generate titles using proven viral formulas' },
  { id: 'strategy',   icon: '📚', title: 'From Strategy Guide', desc: 'Generate titles using expert strategies', soon: true },
  { id: 'best',       icon: '⭐', title: 'Best Match', desc: 'Combines all methods for the best results', soon: true },
]

function MethodCard({ method, selected, onClick }) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        flex: '1 1 200px',
        maxWidth: 240,
        padding: '22px 20px',
        background: selected ? '#212121' : hovered ? '#1e1e1e' : '#181818',
        border: `1.5px solid ${selected ? '#fff' : hovered ? '#505050' : '#303030'}`,
        borderRadius: 12,
        cursor: method.soon ? 'default' : 'pointer',
        transition: 'all 150ms ease',
        position: 'relative',
        opacity: method.soon ? 0.55 : 1,
      }}
    >
      {method.soon && (
        <span style={{
          position: 'absolute', top: 10, right: 10,
          padding: '2px 8px', fontSize: '0.6rem', fontWeight: 700,
          background: '#303030', color: '#888', borderRadius: 6,
          textTransform: 'uppercase', letterSpacing: '0.05em',
        }}>Soon</span>
      )}
      <div style={{ fontSize: '1.6rem', marginBottom: 10 }}>{method.icon}</div>
      <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#fff', marginBottom: 6, lineHeight: 1.3 }}>
        {method.title}
      </div>
      <div style={{ fontSize: '0.8rem', color: '#AAAAAA', lineHeight: 1.4 }}>
        {method.desc}
      </div>
    </div>
  )
}

function ComingSoon({ method }) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '80px 24px', textAlign: 'center',
    }}>
      <div style={{ fontSize: '3rem', marginBottom: 16 }}>{method.icon}</div>
      <div style={{ fontSize: '1.2rem', fontWeight: 600, color: '#fff', marginBottom: 8 }}>{method.title}</div>
      <div style={{ fontSize: '0.9rem', color: '#AAAAAA', maxWidth: 400 }}>
        This method is coming soon. We're building something special — stay tuned.
      </div>
    </div>
  )
}

// ─── Main Component ─────────────────────────────────────────────────────────

const Generator = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { request } = useApi()

  const [activeMethod, setActiveMethod] = useState('transcript')
  const [formulas, setFormulas] = useState(null)
  const [formulasLoading, setFormulasLoading] = useState(true)
  const [selectedFormula, setSelectedFormula] = useState(null)
  const [topic, setTopic] = useState('')
  const [workspaceTitles, setWorkspaceTitles] = useState([])
  const [nextId, setNextId] = useState(1)

  // Load formulas
  useEffect(() => {
    (async () => {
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
      setTopic(location.state.title)
      setActiveMethod('formulas')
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
      const result = await request('/api/score', {
        method: 'POST',
        body: JSON.stringify({ title })
      })
      setWorkspaceTitles(prev => prev.map(t =>
        t.id === id ? { ...t, score: result.score, grade: result.grade } : t
      ))
    } catch (e) {
      console.error('Failed to score:', e)
    }
  }, [nextId, request])

  const removeTitle = useCallback((id) => {
    setWorkspaceTitles(prev => prev.filter(t => t.id !== id))
  }, [])

  const clearTitles = useCallback(() => {
    setWorkspaceTitles([])
  }, [])

  const currentMethod = METHODS.find(m => m.id === activeMethod)

  return (
    <div style={{
      display: 'flex',
      height: 'calc(100vh - 120px)',
      margin: '-48px -6vw',
      overflow: 'hidden',
    }}>
      {/* Main content area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Method selector cards */}
        <div style={{
          padding: '24px 32px 20px',
          borderBottom: '1px solid var(--border-default)',
          background: '#0f0f0f',
        }}>
          <div style={{
            display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center',
          }}>
            {METHODS.map(m => (
              <MethodCard
                key={m.id}
                method={m}
                selected={activeMethod === m.id}
                onClick={() => !m.soon && setActiveMethod(m.id)}
              />
            ))}
          </div>
        </div>

        {/* Method content */}
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex' }}>
          {activeMethod === 'transcript' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: 24, background: 'var(--bg-card)' }}>
              <TranscriptAnalyzer
                onTopicSelect={(t) => { setTopic(t); setActiveMethod('formulas') }}
                onAddTitle={addTitle}
                formulas={formulas}
                requestFn={request}
              />
            </div>
          )}

          {activeMethod === 'formulas' && (
            <>
              <FormulaPicker
                formulas={formulas}
                selectedFormula={selectedFormula}
                onSelect={setSelectedFormula}
                loading={formulasLoading}
              />
              <GeneratorWorkspace
                formulas={formulas}
                selectedFormula={selectedFormula}
                onSelectFormula={setSelectedFormula}
                topic={topic}
                setTopic={setTopic}
                onAddTitle={addTitle}
                requestFn={request}
              />
            </>
          )}

          {(activeMethod === 'strategy' || activeMethod === 'best') && (
            <div style={{ flex: 1, background: 'var(--bg-card)' }}>
              <ComingSoon method={currentMethod} />
            </div>
          )}
        </div>
      </div>

      {/* Title workspace sidebar */}
      <TitleWorkspace
        titles={workspaceTitles}
        onRemove={removeTitle}
        onClear={clearTitles}
      />
    </div>
  )
}

export default Generator
