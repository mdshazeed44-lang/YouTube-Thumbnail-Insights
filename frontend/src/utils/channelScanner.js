/**
 * Scan channels for outliers
 */
export async function scanChannels(channels, threshold, onProgress) {
  const allResults = []
  const channelData = {}
  
  for (let i = 0; i < channels.length; i++) {
    const channel = channels[i]
    onProgress({ current: i + 1, total: channels.length, channelName: channel.title })
    
    try {
      const response = await fetch(`/api/channels/${channel.id}/outliers?threshold=${threshold}`)
      const data = await response.json()
      
      if (data.outliers && data.outliers.length > 0) {
        allResults.push(...data.outliers.map(outlier => ({
          ...outlier,
          channelId: channel.id,
          channelName: channel.title,
          avgViews: data.avgViews,
        })))
        channelData[channel.id] = { name: channel.title, avgViews: data.avgViews }
      }
    } catch (error) {
      console.error(`Failed to scan ${channel.title}:`, error)
    }
  }
  
  allResults.sort((a, b) => b.multiplier - a.multiplier)
  return { allResults, channelData }
}

/**
 * Filter channels by selected niches
 */
export function filterChannelsByNiche(videos, selectedNiches, nicheCategories) {
  if (selectedNiches.length === 0) return videos
  
  const allowedCategoryIds = new Set()
  selectedNiches.forEach(nicheKey => {
    const niche = nicheCategories[nicheKey]
    if (niche && niche.ids) {
      niche.ids.forEach(id => allowedCategoryIds.add(id))
    }
  })
  
  return videos.filter(v => allowedCategoryIds.has(v.categoryId))
}

/**
 * Extract unique channels from video list
 */
export function extractUniqueChannels(videos) {
  const seen = new Set()
  const channels = []
  
  for (const v of videos) {
    if (v.channelId && !seen.has(v.channelId)) {
      seen.add(v.channelId)
      channels.push({ id: v.channelId, title: v.channelTitle, thumbnail: '' })
    }
  }
  
  return channels
}
