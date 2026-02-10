/**
 * Format large numbers into human-readable strings
 * @param {number} count - The number to format
 * @returns {string} Formatted string (e.g., "1.2M", "52.8K")
 */
export function formatViews(count) {
  if (!count && count !== 0) return '0';
  
  const num = Number(count);
  
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  }
  return num.toString();
}

/**
 * Convert ISO date string to relative time (e.g., "2 hours ago")
 * @param {string} dateString - ISO 8601 date string
 * @returns {string} Relative time string
 */
export function timeAgo(dateString) {
  if (!dateString) return 'Unknown date';
  
  const now = new Date();
  const past = new Date(dateString);
  
  // Handle invalid dates
  if (isNaN(past.getTime())) return 'Unknown date';
  
  const diffMs = now - past;
  
  const seconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);
  
  if (years > 0) return years === 1 ? '1 year ago' : `${years} years ago`;
  if (months > 0) return months === 1 ? '1 month ago' : `${months} months ago`;
  if (weeks > 0) return weeks === 1 ? '1 week ago' : `${weeks} weeks ago`;
  if (days > 0) return days === 1 ? '1 day ago' : `${days} days ago`;
  if (hours > 0) return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
  if (minutes > 0) return minutes === 1 ? '1 minute ago' : `${minutes} minutes ago`;
  return 'just now';
}
