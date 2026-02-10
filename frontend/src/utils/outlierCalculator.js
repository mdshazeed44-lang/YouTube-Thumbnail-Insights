/**
 * Calculate median-based outliers from raw video data
 * More accurate than mean-based approach for channels with wide view variance
 */

export function calculateOutliers(videos, threshold = 3) {
  if (!videos || videos.length === 0) {
    return { medianViews: 0, outliers: [] }
  }

  // Safety net: filter out any Shorts that slipped through the API layer
  const preFilterCount = videos.length
  const cleanVideos = videos.filter(v => {
    if (v.isShort) return false
    if (/#shorts?/i.test(v.title)) return false
    const dur = parseInt(v.duration || v.durationSeconds || 0)
    // Under 3 minutes = Short or clip, not real long-form
    if (dur > 0 && dur < 180) return false
    return true
  })
  if (cleanVideos.length < preFilterCount) {
    console.warn(
      `[outlier-calc] Safety net caught ${preFilterCount - cleanVideos.length} Shorts that bypassed API filter`
    )
  }
  if (cleanVideos.length === 0) {
    return { medianViews: 0, outliers: [] }
  }

  // Sort videos by published date (newest first)
  const sortedVideos = [...cleanVideos].sort((a, b) => {
    const dateA = new Date(a.publishedAt || a.published_at)
    const dateB = new Date(b.publishedAt || b.published_at)
    return dateB - dateA
  })

  // All videos are already Shorts-free (filtered at top). Use for baseline.
  // Take last 50 for baseline calculation.
  const baselineVideos = sortedVideos.slice(0, 50)
  
  if (baselineVideos.length === 0) {
    return { medianViews: 0, outliers: [] }
  }

  // Trimmed median: sort by views, drop top 5 and bottom 5, median of remaining
  const viewCounts = baselineVideos
    .map(v => parseInt(v.views || v.viewCount || 0))
    .sort((a, b) => a - b)
  
  const dropCount = Math.min(5, Math.floor(viewCounts.length * 0.1))
  const trimmedViews = viewCounts.slice(dropCount, viewCounts.length - dropCount)
  let medianViews = calculateMedian(trimmedViews.length > 0 ? trimmedViews : viewCounts)

  // Sanity check: if median is below 1K but channel has videos with 100K+ views,
  // the median is corrupted — fall back to trimmed mean of all long-form videos
  const maxViews = Math.max(...sortedVideos.map(v => parseInt(v.views || v.viewCount || 0)))
  if (medianViews < 1000 && maxViews >= 100000) {
    console.warn(
      `[outlier-calc] Sanity check failed: median=${medianViews} but max=${maxViews}. ` +
      `Falling back to trimmed mean of ${sortedVideos.length} long-form videos.`
    )
    const allViews = sortedVideos
      .map(v => parseInt(v.views || v.viewCount || 0))
      .sort((a, b) => a - b)
    const trimN = Math.floor(allViews.length * 0.1)
    const trimmedAll = allViews.slice(trimN, allViews.length - trimN)
    medianViews = trimmedAll.length > 0
      ? Math.round(trimmedAll.reduce((a, b) => a + b, 0) / trimmedAll.length)
      : calculateMedian(allViews)
  }

  // Find outliers: any video above threshold * median
  const outliers = sortedVideos
    .filter(video => {
      const views = parseInt(video.views || video.viewCount || 0)
      return views >= medianViews * threshold
    })
    .map(video => {
      const views = parseInt(video.views || video.viewCount || 0)
      const multiplier = medianViews > 0 ? views / medianViews : 0
      
      // Recency weight: recent videos get full credit, older ones decay
      const publishDate = new Date(video.publishedAt || video.published_at)
      const monthsAgo = (Date.now() - publishDate.getTime()) / (30.44 * 24 * 60 * 60 * 1000)
      let recencyWeight = 1.0
      if (monthsAgo > 12) recencyWeight = 0.5
      else if (monthsAgo > 6) recencyWeight = 0.7
      else if (monthsAgo > 3) recencyWeight = 0.85

      // Series/part detection
      const isSeries = /\b(part\s*\d|ep\.?\s*\d|episode\s*\d|#\d{1,3}\b|\bpt\.?\s*\d)/i.test(video.title)

      return {
        ...video,
        id: video.id || video.videoId,
        title: video.title,
        thumbnail: video.thumbnail || video.thumbnails?.high?.url || '',
        views: views,
        publishedAt: video.publishedAt || video.published_at,
        multiplier: parseFloat(multiplier.toFixed(2)),
        recencyWeightedMultiplier: parseFloat((multiplier * recencyWeight).toFixed(2)),
        recencyWeight,
        isSeries,
        viewsFormatted: formatViews(views),
        url: `https://www.youtube.com/watch?v=${video.id || video.videoId}`,
      }
    })
    .sort((a, b) => b.recencyWeightedMultiplier - a.recencyWeightedMultiplier) // Default: recency-weighted

  return {
    medianViews,
    outliers,
  }
}

/**
 * Calculate median from sorted array of numbers
 */
function calculateMedian(sortedNumbers) {
  if (sortedNumbers.length === 0) return 0
  
  const mid = Math.floor(sortedNumbers.length / 2)
  
  if (sortedNumbers.length % 2 === 0) {
    return (sortedNumbers[mid - 1] + sortedNumbers[mid]) / 2
  } else {
    return sortedNumbers[mid]
  }
}

/**
 * Format view count for display
 */
function formatViews(views) {
  if (views >= 1000000) {
    return (views / 1000000).toFixed(1) + 'M'
  } else if (views >= 1000) {
    return (views / 1000).toFixed(1) + 'K'
  }
  return views.toString()
}

/**
 * Filter outliers by time period
 */
export function filterOutliersByTime(outliers, timePeriod) {
  if (timePeriod === 'all') return outliers

  const now = new Date()
  let cutoffDate = new Date()

  switch (timePeriod) {
    case 'week':
      cutoffDate.setDate(now.getDate() - 7)
      break
    case 'month':
      cutoffDate.setMonth(now.getMonth() - 1)
      break
    case '3months':
      cutoffDate.setMonth(now.getMonth() - 3)
      break
    case 'year':
      cutoffDate.setFullYear(now.getFullYear() - 1)
      break
    default:
      return outliers
  }

  return outliers.filter(outlier => {
    const publishDate = new Date(outlier.publishedAt)
    return publishDate >= cutoffDate
  })
}

/**
 * Sort outliers by different criteria
 */
export function sortOutliers(outliers, sortBy) {
  const sorted = [...outliers]

  switch (sortBy) {
    case 'multiplier':
      return sorted.sort((a, b) => b.multiplier - a.multiplier)
    case 'punch':
      return sorted.sort((a, b) => {
        const punchA = a.punch_score || 0
        const punchB = b.punch_score || 0
        return punchB - punchA
      })
    case 'recencyWeighted':
      return sorted.sort((a, b) => (b.recencyWeightedMultiplier || b.multiplier) - (a.recencyWeightedMultiplier || a.multiplier))
    case 'views':
      return sorted.sort((a, b) => b.views - a.views)
    case 'recent':
      return sorted.sort((a, b) => {
        const dateA = new Date(a.publishedAt)
        const dateB = new Date(b.publishedAt)
        return dateB - dateA
      })
    case 'channelName':
      return sorted.sort((a, b) => {
        const nameA = (a.channelName || '').toLowerCase()
        const nameB = (b.channelName || '').toLowerCase()
        return nameA.localeCompare(nameB)
      })
    case 'titleScore':
      // If title scores exist, sort by them
      return sorted.sort((a, b) => {
        const scoreA = a.titleScore || 0
        const scoreB = b.titleScore || 0
        return scoreB - scoreA
      })
    default:
      return sorted
  }
}

// ============================================
// Repeat Winners Detection
// ============================================

const POWER_HOOKS = [
  'changed my life', 'you need to', 'you have to', 'you should',
  'not clickbait', 'i was wrong', 'the truth', 'no one talks about',
  'nobody tells you', 'stop doing', 'never do this', 'don\'t make this mistake',
  'game changer', 'mind blowing', 'life changing',
]

/**
 * Extract structural features from a title for matching
 */
function extractFeatures(title) {
  const lower = title.toLowerCase()
  const words = lower.split(/\s+/)
  const first3 = words.slice(0, 3).join(' ')
  const last3 = words.slice(-3).join(' ')

  const features = {}

  // Opening structure (first 2-3 words pattern)
  const openingMatch = lower.match(/^(i tried|i tested|i spent|i built|i made|i used|i bought|i quit|i went|i did|i ate|i lived|i survived|how to|how i|why i|why you|what happens|the truth about|this is why|here'?s why|here'?s how|here'?s what|stop doing|don'?t|never)/)
  if (openingMatch) features.opening = openingMatch[1]

  // Number format: "N things/ways/reasons/etc"
  const numMatch = lower.match(/\b(\d+)\s+(ways?|things?|reasons?|secrets?|mistakes?|rules?|hacks?|tips?|steps?|signs?|lessons?|facts?)/i)
  if (numMatch) features.numberFormat = `[N] ${numMatch[2]}`

  // Emotional hooks
  for (const hook of POWER_HOOKS) {
    if (lower.includes(hook)) {
      features.emotionalHook = hook
      break
    }
  }

  // Bracket/parenthetical content
  const bracketMatch = title.match(/\(([^)]{2,})\)|\[([^\]]{2,})\]/)
  if (bracketMatch) {
    features.bracket = (bracketMatch[1] || bracketMatch[2]).toLowerCase().trim()
  }

  // Power position words (first 3 and last 3)
  features.first3 = first3
  features.last3 = last3

  return features
}

/**
 * Check if two titles share structural similarity
 * Returns array of matching pattern descriptions
 */
function findSharedPatterns(featA, featB) {
  const matches = []

  if (featA.opening && featA.opening === featB.opening) {
    matches.push({ type: 'opening', desc: `"${featA.opening}..." opening` })
  }

  if (featA.numberFormat && featA.numberFormat === featB.numberFormat) {
    matches.push({ type: 'numberFormat', desc: `"${featA.numberFormat}" list format` })
  }

  if (featA.emotionalHook && featA.emotionalHook === featB.emotionalHook) {
    matches.push({ type: 'emotionalHook', desc: `"${featA.emotionalHook}" hook` })
  }

  if (featA.bracket && featB.bracket) {
    // Exact bracket match or very similar
    if (featA.bracket === featB.bracket) {
      matches.push({ type: 'bracket', desc: `(${featA.bracket}) parenthetical` })
    }
  }

  // Power position: first 3 words match
  if (featA.first3 === featB.first3 && featA.first3.split(/\s+/).length >= 2) {
    // Don't double-count if already matched as opening
    if (!matches.some(m => m.type === 'opening')) {
      matches.push({ type: 'powerStart', desc: `"${featA.first3}..." start` })
    }
  }

  // Power position: last 3 words match
  if (featA.last3 === featB.last3 && featA.last3.split(/\s+/).length >= 2) {
    matches.push({ type: 'powerEnd', desc: `..."${featA.last3}" ending` })
  }

  return matches
}

/**
 * Detect repeat winners — creators who keep using the same title structure
 * and it keeps becoming an outlier
 * @param {Array} outliers - All outlier objects with channelId, channelName, title, multiplier
 * @returns {Array} Repeat winner clusters sorted by streak then avg multiplier
 */
export function detectRepeatWinners(outliers) {
  if (!outliers || outliers.length < 2) return []

  // Group by channel
  const byChannel = {}
  for (const o of outliers) {
    const cid = o.channelId || o.channelName
    if (!byChannel[cid]) byChannel[cid] = { name: o.channelName, outliers: [] }
    byChannel[cid].outliers.push(o)
  }

  const clusters = []

  for (const [channelId, channel] of Object.entries(byChannel)) {
    if (channel.outliers.length < 2) continue

    // Extract features for each outlier
    const featured = channel.outliers.map(o => ({
      outlier: o,
      features: extractFeatures(o.title),
    }))

    // Find clusters via union-find style grouping by pattern type
    // Group by each pattern type to find repeat uses
    const patternGroups = {} // key: "type:value" → [outlier indices]

    for (let i = 0; i < featured.length; i++) {
      const f = featured[i].features
      if (f.opening) {
        const key = `opening:${f.opening}`
        if (!patternGroups[key]) patternGroups[key] = { type: 'opening', desc: `Uses "${f.opening}..." format`, indices: [] }
        patternGroups[key].indices.push(i)
      }
      if (f.numberFormat) {
        const key = `numFmt:${f.numberFormat}`
        if (!patternGroups[key]) patternGroups[key] = { type: 'numberFormat', desc: `Uses "${f.numberFormat}" list format`, indices: [] }
        patternGroups[key].indices.push(i)
      }
      if (f.emotionalHook) {
        const key = `hook:${f.emotionalHook}`
        if (!patternGroups[key]) patternGroups[key] = { type: 'emotionalHook', desc: `Uses "${f.emotionalHook}" hook`, indices: [] }
        patternGroups[key].indices.push(i)
      }
      if (f.bracket) {
        const key = `bracket:${f.bracket}`
        if (!patternGroups[key]) patternGroups[key] = { type: 'bracket', desc: `Uses (${f.bracket}) parenthetical`, indices: [] }
        patternGroups[key].indices.push(i)
      }
    }

    // Only keep groups with 2+ matches (actual repeats)
    for (const [key, group] of Object.entries(patternGroups)) {
      if (group.indices.length < 2) continue

      const matchingOutliers = group.indices.map(i => featured[i].outlier)
      const avgMultiplier = matchingOutliers.reduce((s, o) => s + (o.multiplier || 0), 0) / matchingOutliers.length

      clusters.push({
        channelId,
        channelName: channel.name,
        patternType: group.type,
        patternDesc: group.desc,
        streak: matchingOutliers.length,
        avgMultiplier: parseFloat(avgMultiplier.toFixed(1)),
        outliers: matchingOutliers.sort((a, b) => (b.multiplier || 0) - (a.multiplier || 0)),
      })
    }
  }

  // Sort: streak desc, then avg multiplier desc
  clusters.sort((a, b) => {
    if (b.streak !== a.streak) return b.streak - a.streak
    return b.avgMultiplier - a.avgMultiplier
  })

  return clusters
}
