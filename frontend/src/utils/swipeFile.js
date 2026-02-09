const STORAGE_KEY = 'yta_swipe_file'

/**
 * Read swipe file from localStorage
 */
export function getSwipeFile() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
  } catch {
    return []
  }
}

/**
 * Save the full swipe file array to localStorage
 */
function persist(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 200)))
  // Dispatch event so components can react to changes
  window.dispatchEvent(new CustomEvent('swipefile-changed'))
}

/**
 * Generate a template from a title — replace niche-specific words with [TOPIC]
 */
export function generateTemplate(title) {
  const keepWords = new Set([
    'the','a','an','how','why','what','when','where','who','which',
    'is','are','was','were','be','been','have','has','had','do','does','did',
    'will','would','should','could','can','may','might','must',
    'to','of','in','for','on','with','at','by','from','about','as','into',
    'through','during','before','after','between','under','over',
    'again','then','once','here','there','all','both','each','few',
    'more','most','other','some','no','not','only','own','same',
    'so','than','too','very','just','but','and','or','if','because',
    'you','your','my','i','me','we','us','they','them','he','she','it',
    'this','that','these','those',
    // Power / structure words worth keeping
    'secret','revealed','shocking','never','always','mistake','truth',
    'exposed','finally','biggest','warning','worst','best','tried',
    'tested','impossible','nobody','banned','insane','crazy',
    'changed','life','days','weeks','months','years','hours',
    'why','how','every','stop',
  ])

  // Replace numbers with [NUMBER] but keep contextual ones (e.g. "30 days")
  let t = title.replace(/\$[\d,.]+[MBKmk]?/g, '[AMOUNT]')
  t = t.replace(/(\d+)\s*(days?|weeks?|months?|years?|hours?)/gi, '[NUMBER] $2')

  const words = t.split(/(\s+)/)
  let lastWasTopic = false

  const result = words.map(word => {
    if (/^\s+$/.test(word)) return word
    const clean = word.replace(/[^a-zA-Z\[\]]/g, '').toLowerCase()
    if (keepWords.has(clean) || /^\[/.test(word) || word.length <= 2) {
      lastWasTopic = false
      return word
    }
    // Proper nouns and topic-specific words → [TOPIC]
    if (/^[A-Z]/.test(word) && word.length > 2) {
      if (lastWasTopic) return ''
      lastWasTopic = true
      return '[TOPIC]'
    }
    lastWasTopic = false
    return word
  })

  return result.join('').replace(/\[TOPIC\]\s*,?\s*\[TOPIC\]/g, '[TOPIC]').replace(/\s{2,}/g, ' ').trim()
}

/**
 * Save an item to the swipe file
 * @param {Object} item - { title, channelName, niche, multiplier, patternType, patternIcon }
 * @returns {{ success: boolean, alreadySaved?: boolean }}
 */
export function saveToSwipeFile(item) {
  const items = getSwipeFile()

  // Dedupe by original title
  if (items.some(i => i.title === item.title)) {
    return { success: false, alreadySaved: true }
  }

  // Auto-generate tags from pattern type and niche
  const autoTags = []
  if (item.patternType) autoTags.push(item.patternType)
  if (item.niche) autoTags.push(item.niche)

  const entry = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    title: item.title,
    template: generateTemplate(item.title),
    channelName: item.channelName || item.channel || '',
    niche: item.niche || '',
    multiplier: item.multiplier || 0,
    patternType: item.patternType || item.pattern || '',
    patternIcon: item.patternIcon || '',
    tags: [...new Set([...autoTags, ...(item.tags || [])])],
    notes: '',
    savedAt: new Date().toISOString(),
  }

  items.unshift(entry)
  persist(items)
  return { success: true }
}

/**
 * Update notes for a swipe file item
 */
export function updateSwipeNote(id, notes) {
  const items = getSwipeFile()
  const item = items.find(i => i.id === id)
  if (item) {
    item.notes = notes
    persist(items)
  }
}

/**
 * Update tags for a swipe file item
 */
export function updateSwipeTags(id, tags) {
  const items = getSwipeFile()
  const item = items.find(i => i.id === id)
  if (item) {
    item.tags = tags
    persist(items)
  }
}

/**
 * Get all unique tags across the swipe file
 */
export function getAllTags() {
  const items = getSwipeFile()
  const tags = new Set()
  items.forEach(i => (i.tags || []).forEach(t => tags.add(t)))
  return [...tags].sort()
}

/**
 * Remove an item from the swipe file
 */
export function removeFromSwipeFile(id) {
  const items = getSwipeFile().filter(i => i.id !== id)
  persist(items)
  return items
}

/**
 * Check if a title is already saved
 */
export function isTitleSaved(title) {
  return getSwipeFile().some(i => i.title === title)
}

/**
 * Export swipe file as markdown
 */
export function exportAsMarkdown() {
  const items = getSwipeFile()
  if (items.length === 0) return ''

  let md = `# 📋 YouTube Title Swipe File\n`
  md += `> Exported ${new Date().toLocaleDateString()} — ${items.length} titles\n\n`

  items.forEach((item, i) => {
    md += `## ${i + 1}. ${item.title}\n\n`
    md += `- **Template:** ${item.template}\n`
    md += `- **Channel:** ${item.channelName || 'Unknown'}\n`
    if (item.niche) md += `- **Niche:** ${item.niche}\n`
    md += `- **Multiplier:** ${item.multiplier ? item.multiplier.toFixed(1) + 'x' : 'N/A'}\n`
    if (item.patternType) md += `- **Pattern:** ${item.patternIcon || ''} ${item.patternType}\n`
    if (item.notes) md += `- **Notes:** ${item.notes}\n`
    md += `- **Saved:** ${new Date(item.savedAt).toLocaleDateString()}\n`
    md += '\n---\n\n'
  })

  return md
}
