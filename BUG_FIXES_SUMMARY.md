# Bug Fixes Summary - 2026-02-10

## CRITICAL BUGS (Priority 1)

### ✅ Bug #1: Scan hanging at 1/10 when filtering by niche
**Status:** FIXED
**Changes:**
- Added `fetchWithTimeout` helper with 30-second timeout per channel
- Progress now shows: "Scanning [Channel Name] (X/Y)..." instead of just "X/Y"
- Wrapped each channel scan in try/catch with proper error tracking
- Progress bar always advances even on failure
- Shows summary at end: "Scanned 8/10 channels. 2 failed: [channel names]"
- Applied to both `performDeepScan` and `performQuickScan` functions

**Files Modified:**
- `frontend/src/pages/OutlierScanner.jsx`

---

### ✅ Bug #2: "Viral Right Now" showing old/low-view videos
**Status:** FIXED
**Changes:**
- Added 60-day recency filter - only videos from last 60 days show in "Viral Right Now"
- Backend filters old videos at scan time
- Low-view videos no longer marked as "Viral" (see Bug #3)

**Files Modified:**
- `server.js` (viral trending endpoint)
- `server/outlierEngine.js`

---

### ✅ Bug #3: Badge/tier system rework
**Status:** FIXED
**New Tier System:**
- **Mega Viral**: 10x+ multiplier AND 500K+ views
- **Viral**: 5x+ multiplier AND 100K+ views
- **Strong Outlier**: 3x+ multiplier AND 50K+ views
- **Channel Outlier**: 3x+ multiplier but under 50K views (clearly labeled)

**Files Modified:**
- `server/outlierEngine.js` (getTier function)
- `server.js` (viral trending endpoint)
- `frontend/src/components/ViralRightNow.jsx` (tier styling)

---

## UI/UX FIXES (Priority 2)

### ✅ Bug #4: Alphabetize niche filter chips
**Status:** FIXED
**Changes:**
- Niche chips now sorted alphabetically by label (stripped of emoji)
- "All" remains first
- Applied to both Quick Discover and main Outlier Scanner

**Files Modified:**
- `frontend/src/components/NicheFilter.jsx`

---

### ✅ Bug #5: Niche category mismatch
**Status:** FIXED
**Changes:**
- Updated `NICHE_CATEGORIES` to match database niches table
- Replaced YouTube category names with actual database niche IDs:
  - ai_programming
  - business_finance
  - finance_investing
  - fitness
  - gaming
  - marketing_creator
  - self_improvement
  - tech_ai
- Each mapped to appropriate YouTube API category IDs for trending discovery

**Files Modified:**
- `frontend/src/components/NicheFilter.jsx`

---

### ✅ Bug #6: Channel count is wrong
**Status:** FIXED
**Changes:**
- Added `channelCount` query to `getStats()` in outlierStorage.js
- Returns count of active channels from database (152 channels)
- Updated `/api/outliers/stats` to include `channelCount`
- OutlierDashboard now shows: "X outliers from Y channels"

**Files Modified:**
- `server/outlierStorage.js`
- `server/outlierRoutes.js`
- `frontend/src/pages/OutlierDashboard.jsx`

---

### ✅ Bug #7: Add sort options to outlier display
**Status:** FIXED
**New Sort Options:**
- Multiplier (highest first) - DEFAULT
- Views (highest first)
- Date (newest first)
- Channel Name (A-Z)

**Changes:**
- Added `channelName` sort to `sortOutliers()` function
- Updated sort dropdown labels to match requirements
- Changed default sort from 'recencyWeighted' to 'multiplier'

**Files Modified:**
- `frontend/src/utils/outlierCalculator.js`
- `frontend/src/pages/OutlierScanner.jsx`

---

## DATA QUALITY (Priority 3)

### ✅ Bug #8: Shorts contamination check
**Status:** VERIFIED - NO ISSUES FOUND
**Results:**
- 0 Shorts found in outliers table
- Shortest video: 196 seconds (3.27 minutes)
- Filter working correctly (180-second / 3-minute threshold)

**No changes needed.**

---

### ✅ Bug #9: Corrupted channel cleanup verification
**Status:** FIXED
**Channels Removed:**
1. Freedom in Thought ✓
2. TwitchFails ✓
3. Mike Shake ✓
4. Bald Omni Man ✓
5. Noel Deyzel ✓
6. Mike and Matty ✓
7. Rose Han ✓
8. Omar Isuf (OmarIsuf) ✓ - **Found and deactivated**

**Database Changes:**
- Deactivated OmarIsuf channel: `UPDATE channels SET is_active = 0 WHERE name = 'OmarIsuf'`

---

## Commits Made

1. `f1e9821` - Bug #1 fix: Add 30s timeout per channel, better progress tracking, and failure summary
2. `067f494` - Bug #2 & #3 fix: Rework tier system with view thresholds and add 60-day recency filter
3. `6293389` - Bug #4 fix: Alphabetize niche filter chips
4. `cbe751f` - Bug #5 fix: Fix niche category mismatch between UI and database
5. `1850310` - Bug #6 fix: Show accurate channel count from database
6. `7cef17b` - Bug #7 fix: Add Channel Name sort and update sort options

---

## Next Steps

1. ✅ Restart PM2 process: `pm2 restart yta`
2. ✅ Verify Vite picks up frontend changes (HMR)
3. Test each fix manually:
   - Scan with niche filter - verify timeout handling
   - Check "Viral Right Now" - verify recent videos only
   - Check tier badges - verify view thresholds applied
   - Check niche chips - verify alphabetical order
   - Check OutlierDashboard - verify channel count
   - Test sort options - verify all work correctly
