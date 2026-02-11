/**
 * Unified YouTube API Quota System
 * 
 * ONE counter for ALL YouTube API calls across the entire codebase.
 * Hard limit: 9,000 units per day.
 * 
 * Usage:
 *   const { canSpend, trackUsage, getRemainingBudget, getQuotaStatus } = require('./apiQuota');
 * 
 *   // Before API call:
 *   if (!canSpend(100)) {
 *     return res.status(429).json({ error: "Daily API limit reached" });
 *   }
 * 
 *   // Make API call...
 * 
 *   // After successful API call:
 *   trackUsage(100, 'search');
 */

const fs = require('fs');
const path = require('path');

const QUOTA_FILE = path.join(__dirname, '../data/api-quota.json');
const DAILY_LIMIT = 9000;

// In-memory state for speed
let quotaData = {
  date: null,
  used: 0,
  calls: {},
  history: [],
  lastCall: null
};

/**
 * Load quota data from disk
 */
function loadQuotaData() {
  try {
    if (fs.existsSync(QUOTA_FILE)) {
      const raw = fs.readFileSync(QUOTA_FILE, 'utf8');
      const loaded = JSON.parse(raw);
      
      // Check if we need to reset for a new day
      const today = new Date().toISOString().split('T')[0];
      if (loaded.date !== today) {
        console.log(`[apiQuota] New day detected. Resetting quota. Previous: ${loaded.used} units on ${loaded.date}`);
        
        // Archive yesterday's data to history
        if (loaded.date && loaded.used > 0) {
          if (!loaded.history) loaded.history = [];
          loaded.history.unshift({
            date: loaded.date,
            used: loaded.used
          });
          // Keep only last 30 days of history
          loaded.history = loaded.history.slice(0, 30);
        }
        
        // Reset for new day
        quotaData = {
          date: today,
          used: 0,
          calls: {},
          history: loaded.history || [],
          lastCall: null
        };
        saveQuotaData();
      } else {
        quotaData = loaded;
      }
      
      console.log(`[apiQuota] Loaded: ${quotaData.used} / ${DAILY_LIMIT} units used today`);
    } else {
      // Initialize new file
      const today = new Date().toISOString().split('T')[0];
      quotaData = {
        date: today,
        used: 0,
        calls: {},
        history: [],
        lastCall: null
      };
      saveQuotaData();
      console.log(`[apiQuota] Initialized new quota file`);
    }
  } catch (error) {
    console.error('[apiQuota] Error loading quota data:', error);
    // Start fresh if corrupted
    const today = new Date().toISOString().split('T')[0];
    quotaData = {
      date: today,
      used: 0,
      calls: {},
      history: [],
      lastCall: null
    };
  }
}

/**
 * Save quota data to disk
 */
function saveQuotaData() {
  try {
    fs.writeFileSync(QUOTA_FILE, JSON.stringify(quotaData, null, 2), 'utf8');
  } catch (error) {
    console.error('[apiQuota] Error saving quota data:', error);
  }
}

/**
 * Check if date has changed and reset if needed
 */
function checkDateReset() {
  const today = new Date().toISOString().split('T')[0];
  if (quotaData.date !== today) {
    console.log(`[apiQuota] Day changed. Resetting quota. Previous: ${quotaData.used} units on ${quotaData.date}`);
    
    // Archive yesterday's data
    if (quotaData.date && quotaData.used > 0) {
      if (!quotaData.history) quotaData.history = [];
      quotaData.history.unshift({
        date: quotaData.date,
        used: quotaData.used
      });
      quotaData.history = quotaData.history.slice(0, 30);
    }
    
    // Reset
    quotaData.date = today;
    quotaData.used = 0;
    quotaData.calls = {};
    quotaData.lastCall = null;
    saveQuotaData();
  }
}

/**
 * Check if we can spend the specified units without exceeding the daily limit
 * @param {number} units - Number of API units to spend
 * @returns {boolean} - True if we can spend these units
 */
function canSpend(units) {
  checkDateReset();
  return (quotaData.used + units) <= DAILY_LIMIT;
}

/**
 * Track API usage after a successful call
 * @param {number} units - Number of API units consumed
 * @param {string} source - Source label (e.g., 'pipeline', 'search', 'trending')
 */
function trackUsage(units, source = 'unknown') {
  checkDateReset();
  
  quotaData.used += units;
  quotaData.lastCall = new Date().toISOString();
  
  // Track by source
  if (!quotaData.calls[source]) {
    quotaData.calls[source] = 0;
  }
  quotaData.calls[source] += units;
  
  console.log(`[apiQuota] Used ${units} units for '${source}'. Total: ${quotaData.used} / ${DAILY_LIMIT}`);
  
  // Save to disk
  saveQuotaData();
}

/**
 * Get remaining budget for today
 * @returns {number} - Units remaining
 */
function getRemainingBudget() {
  checkDateReset();
  return Math.max(0, DAILY_LIMIT - quotaData.used);
}

/**
 * Get current quota status (for API endpoint)
 * @returns {object} - Quota status object
 */
function getQuotaStatus() {
  checkDateReset();
  
  return {
    date: quotaData.date,
    limit: DAILY_LIMIT,
    used: quotaData.used,
    remaining: getRemainingBudget(),
    percentUsed: Math.round((quotaData.used / DAILY_LIMIT) * 100),
    calls: quotaData.calls,
    lastCall: quotaData.lastCall,
    history: quotaData.history || []
  };
}

// Load data on module initialization
loadQuotaData();

module.exports = {
  canSpend,
  trackUsage,
  getRemainingBudget,
  getQuotaStatus,
  DAILY_LIMIT
};
