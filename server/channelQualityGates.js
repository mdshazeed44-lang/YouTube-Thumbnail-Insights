/**
 * Channel Quality Gates — Filter out low-quality channels before adding to database.
 * 
 * Prevents waste of API quota on channels unlikely to produce useful outliers:
 * - Compilation channels
 * - Shorts-heavy channels
 * - Inactive channels
 * - Too small/too new channels
 */

/**
 * Calculate days since last upload from channel data
 */
function daysSinceLastUpload(channelData) {
  if (!channelData.lastUploadDate) return 999;
  const lastUpload = new Date(channelData.lastUploadDate);
  const now = new Date();
  const diffTime = Math.abs(now - lastUpload);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

/**
 * Evaluate if a channel should be accepted or rejected.
 * 
 * @param {Object} channelData - Channel metadata
 * @param {number} channelData.subscriberCount
 * @param {number} channelData.videoCount
 * @param {string} channelData.lastUploadDate - ISO date string
 * @param {number} channelData.shortsRatio - Ratio of shorts (0-1)
 * @param {string} channelData.description
 * @param {string} channelData.title - Channel name
 * @returns {Object} { accepted: boolean, rejections: string[], review: string[] }
 */
function evaluateChannel(channelData) {
  const rejections = [];
  const review = []; // borderline cases for manual review
  
  // Hard rejects
  if (channelData.subscriberCount < 1000) {
    rejections.push('too_few_subscribers');
  }
  
  if (channelData.videoCount < 20) {
    rejections.push('too_few_videos');
  }
  
  // Last upload > 90 days ago = inactive
  const daysSince = daysSinceLastUpload(channelData);
  if (daysSince > 90) {
    rejections.push('inactive_channel');
  }
  
  // Shorts-heavy channels (>50% shorts)
  if (channelData.shortsRatio > 0.5) {
    rejections.push('shorts_channel');
  }
  
  // Compilation/repost channels
  const combinedText = `${channelData.description || ''} ${channelData.title || ''}`;
  if (/compilation|best of|clips|highlights|repost|react|reaction/i.test(combinedText)) {
    rejections.push('compilation_channel');
  }
  
  // Borderline cases (worth flagging but not auto-rejecting)
  if (channelData.subscriberCount >= 1000 && channelData.subscriberCount < 5000) {
    review.push('low_subscriber_count');
  }
  
  if (daysSince > 60 && daysSince <= 90) {
    review.push('borderline_inactive');
  }
  
  if (channelData.shortsRatio >= 0.3 && channelData.shortsRatio <= 0.5) {
    review.push('shorts_heavy');
  }
  
  return {
    accepted: rejections.length === 0,
    rejections,
    review,
    daysSinceLastUpload: daysSince,
  };
}

/**
 * Create a rejection record for logging.
 */
function createRejectionRecord(channelId, channelName, evaluation) {
  return {
    channel_id: channelId,
    channel_name: channelName,
    reason: evaluation.rejections.join(', '),
    details: JSON.stringify({
      rejections: evaluation.rejections,
      review: evaluation.review,
      daysSinceLastUpload: evaluation.daysSinceLastUpload,
    }),
  };
}

module.exports = {
  evaluateChannel,
  createRejectionRecord,
  daysSinceLastUpload,
};
