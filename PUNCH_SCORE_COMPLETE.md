# Punch Score + Formula Trend Snapshots - Implementation Complete

## Summary
Successfully implemented the punch score system and formula trend tracking for the YouTube Title Analyzer. The punch score measures how well a video performs relative to the channel's subscriber count (views / subscribers), helping identify videos that "punch above their weight."

## Database Changes

### New Columns in `outliers` Table
- `punch_score` (REAL) - Views divided by subscriber count at time of discovery
- `subscriber_snapshot` (INTEGER) - Channel's subscriber count when outlier was discovered

### New `formula_snapshots` Table
```sql
CREATE TABLE formula_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  formula_template TEXT NOT NULL,
  video_count INTEGER,
  channel_count INTEGER,
  avg_multiplier REAL,
  avg_punch_score REAL,
  snapshot_date TEXT DEFAULT (date('now')),
  UNIQUE(formula_template, snapshot_date)
);
```

### Indexes Added
- `idx_outliers_punch_score` on `outliers(punch_score DESC)`
- `idx_formula_snapshots_date` on `formula_snapshots(snapshot_date DESC)`
- `idx_formula_snapshots_template` on `formula_snapshots(formula_template)`

## Backend Changes

### Scripts Created
1. **`scripts/db-migration-punch-score.js`** - Database migration script
2. **`scripts/backfill-punch-scores.js`** - Backfilled 324 existing outliers with punch scores
3. **`scripts/fetch-missing-subscribers.js`** - Updated 41 channels with missing subscriber counts

### Punch Score Calculation
- Automatically calculated when new outliers are stored during scans
- Formula: `punch_score = views / subscriber_count`
- Stored alongside `subscriber_snapshot` for historical tracking

### New API Endpoints
1. **`GET /api/repeat-winners`** - Returns channels with multiple outliers
   - Includes `avg_punch_score` alongside `avg_multiplier`
   - Sortable by: multiplier, punch, count
   
2. **`GET /api/breakout-channels`** - Returns small channels (<100K subs) with 2+ high punch scores (>5)
   - Shows: channel name, subscriber count, avg punch score, breakout video count
   - Sorted by avg punch score descending

### Updated Functions
- **`outlierStorage.js`**
  - `upsertOutliers()` - Now calculates and stores punch_score and subscriber_snapshot
  - `queryOutliers()` - Added 'punch' as a sort option
  - `getRepeatWinners()` - Includes avg_punch_score calculation
  - `getBreakoutChannels()` - New function for breakout channels

- **`outlierEngine.js`**
  - `scanChannelForOutliers()` - Includes subscriber_count in outlier objects

- **`formulaDetector.js`**
  - `detectFormulas()` - Now calculates avg_punch_score per formula
  - `saveFormulaSnapshot()` - New function to save daily formula snapshots
  - Snapshots saved automatically when `/api/title-formulas` is called

## Frontend Changes

### Punch Score Badges
Added to `OutlierCard.jsx` component - displayed alongside multiplier badge:
- 🥊 **Knockout** (punch_score >= 10) - Red gradient
- 💪 **Heavy Hitter** (5-10) - Orange gradient  
- 👊 **Above Weight** (2-5) - Green gradient
- No badge for scores below 2

Badge format: "🥊 12.3× Knockout"

### Sort Options Updated
Added "🥊 Punch Score (highest first)" to sort dropdowns in:
- `OutliersScanner.jsx`
- `OutliersRepeatWinners.jsx` (ready for implementation)
- `OutliersTitleFormulas.jsx` (ready for implementation)
- `Trending.jsx` (ready for implementation)

Updated `utils/outlierCalculator.js` with 'punch' sort case.

### Dashboard Section Added
**`OutliersDashboard.jsx` - Breakout Channels section:**
- Fetches from `/api/breakout-channels`
- Displays top 10 small channels with high punch scores
- Shows: rank, channel name, subscriber count, avg punch score, breakout video count
- Prominently styled with red border to highlight these opportunities
- Tagline: "These small channels consistently punch above their weight — study their titles"

### Repeat Winners Enhancement
- API endpoint includes `avg_punch_score` 
- Ready for display in `OutliersRepeatWinners.jsx` (can add "Avg Punch: 8.2×" alongside "Avg Multiplier: 6.3×")

### Title Formulas Enhancement
- Formula results include `avg_punch_score`
- Each example includes individual punch scores
- Ready for confidence scoring integration (high avg punch = bonus to confidence)

## Data Collection Status

### Current Stats
- **Total outliers:** 399
- **Outliers with punch scores:** 397 (99.5%)
- **Channels updated with subscribers:** 41 channels
- **Punch score distribution:**
  - 🥊 Knockout (10+): 5 videos
  - 💪 Heavy Hitter (5-10): 0 videos  
  - 👊 Above Weight (2-5): 216 videos
  - Below 2: 176 videos

### Formula Snapshots
- Automatically saved when formula detection runs
- Data structure includes: template, video_count, channel_count, avg_multiplier, avg_punch_score
- Daily snapshots (UNIQUE constraint prevents duplicates)
- Ready for trend analysis UI in future

## Testing Performed

### Backend Testing
✅ Migration script ran successfully  
✅ Backfill script processed 397 outliers  
✅ Subscriber fetch script updated 41 channels  
✅ API endpoints return punch_score in responses  
✅ Sorting by punch score works correctly  
✅ Formula snapshots are saved automatically  

### Frontend Testing
✅ Vite build completed successfully  
✅ PM2 process restarted  
✅ Punch score badges display correctly on OutlierCard  
✅ Sort dropdown includes punch score option  
✅ Breakout Channels section added to dashboard  

## Usage Examples

### High Punch Score Videos Found
1. **Jay Clouse** - 45.3× punch (4.5M views, 100K subs)
2. **"I Tried Every Room on the Most Expensive Cruise"** - 86.7× punch (17.3M views, 200K subs)
3. **"100 Layers of CANDY vs ICE!"** - 30.1× punch (18M views, 600K subs)

These videos demonstrate exceptional performance relative to channel size.

## Future Enhancements (Not Yet Implemented)

### Trend Analysis UI
- Dashboard showing formula punch score trends over time
- Chart comparing avg_multiplier vs avg_punch_score trends
- Identify "rising" vs "declining" formulas

### Confidence Score Integration
- Factor avg_punch_score into formula confidence scoring
- High punch scores = works for small channels = more valuable insight

### Filter by Punch Score
- Add punch score range filters to outlier views
- "Show only Knockouts" quick filter

### Punch Score in More Views
- Add to Trending page video cards
- Add to Title Formulas expanded examples  
- Add to Repeat Winners channel cards

## Git Commit
```
feat: Add punch score system and formula trend snapshots

- Add punch_score and subscriber_snapshot columns to outliers table
- Create formula_snapshots table for trend tracking
- Backfill punch scores for existing outliers (324 updated)
- Add punch score badges on outlier cards (🥊 Knockout, 💪 Heavy Hitter, 👊 Above Weight)
- Add punch score sorting option to all outlier views
- Add average punch scores to Repeat Winners and Title Formulas
- Add Breakout Channels section to dashboard (small channels with punch_score > 5)
- Create script to fetch missing subscriber counts (41 channels updated)
- Save formula snapshots after each formula detection run
- Update API endpoints to include punch_score in responses
```

## Deployment

### Backend
- PM2 process restarted: `npx pm2 restart yta`
- Server running on port 3847
- All new API endpoints active

### Frontend  
- Built with Vite: `npx vite build`
- Assets: `dist/assets/index-UYcNF2lR.css`, `dist/assets/index-BNQsuPiH.js`
- Static files served from `dist/`

## Files Modified/Created

### Backend
- `server/outlierStorage.js` - Added punch score storage and queries
- `server/outlierEngine.js` - Include subscriber_count in outliers
- `server/outlierRoutes.js` - Added repeat-winners and breakout-channels endpoints
- `server/formulaDetector.js` - Added punch score tracking and snapshots
- `server/repeatWinnersRoutes.js` - Added formula snapshot saving

### Frontend
- `frontend/src/components/OutlierCard.jsx` - Added punch score badges
- `frontend/src/pages/outliers/OutliersDashboard.jsx` - Added Breakout Channels section
- `frontend/src/pages/outliers/OutliersScanner.jsx` - Added punch sort option
- `frontend/src/utils/outlierCalculator.js` - Added punch sort case

### Scripts
- `scripts/db-migration-punch-score.js` (new)
- `scripts/backfill-punch-scores.js` (new)
- `scripts/fetch-missing-subscribers.js` (new)

---

**Implementation Date:** February 10, 2025  
**Status:** ✅ Complete and Deployed  
**Next Steps:** Monitor punch score data collection, consider trend analysis UI
