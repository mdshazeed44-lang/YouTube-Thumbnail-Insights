# Trending Heat Score System - Implementation Summary

## Changes Completed

### Backend: `/api/outliers/trending` endpoint in `server.js` (line ~2377)

#### Dual-Source System Implemented:

1. **HIGH VELOCITY Source** (from `outliers` table):
   - Filters: `multiplier >= 3`, `views >= 50000`, `published_at >= -7 days`
   - Returns videos with proven velocity (outliers)
   - Tagged with `badges: ["OUTLIER"]`

2. **BIG NUMBERS Source** (from `pipeline_videos` table):
   - Filters: `views >= 150000`, `published_at >= -14 days`, `duration_seconds >= 180`
   - Returns videos with high raw view counts
   - Tagged with `badges: ["TRENDING"]`
   - Now includes `c.median_views` join to enable multiplier estimation

#### Deduplication Logic:
- Videos appearing in both sources get merged with `badges: ["OUTLIER", "TRENDING"]`
- Outlier data takes precedence (has multiplier, tier, etc.)
- For TRENDING-only videos: multiplier is estimated as `views / median_views` (if available)

#### Heat Score Formula:
```javascript
multiplier_boost = Math.log(multiplier) * 10
view_boost = Math.log(views / 50000) * 5
days_old = (now - published_at) / 86400000
recency_decay = 1 / (1 + days_old * 0.15)
heat = (multiplier_boost + view_boost) * recency_decay
```

#### Response:
- Videos sorted by heat score (descending)
- Limited to top 100
- Each video includes: `heat`, `badges`, `multiplier` (or null), all existing fields

#### Niche Filter:
- Still works: `?niche=X` filters both queries

---

### Frontend: `frontend/src/pages/Trending.jsx`

#### Changes Made:

1. **Removed Time Range Dropdown**
   - Backend now handles time windows internally (7d for velocity, 14d for big numbers)
   - Removed `timeFilter` state and dropdown UI
   - Removed dependency on `timeFilter` in `useEffect`

2. **Added Heat Score Display**
   - Shows as `🔥 17.2` next to video title
   - Gold color (`#f59e0b`)
   - Positioned in flex layout with title

3. **Added Badge Rendering**
   - **OUTLIER badge**: 
     - Background: `#f59e0b` (gold)
     - Text: black
     - Meaning: High multiplier (velocity outlier)
   - **TRENDING badge**:
     - Background: `#8b5cf6` (purple)  
     - Text: white
     - Meaning: High raw view count
   - Videos can have both badges if they appear in both sources
   - Badges displayed as small pills above channel name

4. **Updated Stats Display**
   - Changed `outlier.channelMedian` to `outlier.medianViews` for consistency
   - Added null check for `outlier.multiplier` (since TRENDING-only videos might not have it)

---

## Testing Recommendations

1. **Backend Testing**:
   ```bash
   curl "http://localhost:3001/api/outliers/trending" | jq '.outliers[] | {title, heat, badges, multiplier}'
   ```
   - Verify heat scores are calculated
   - Verify badges array is present
   - Check for both OUTLIER and TRENDING videos

2. **Frontend Testing**:
   - Load the Trending page
   - Verify heat scores show up (🔥 icon with number)
   - Verify badges render correctly (gold for OUTLIER, purple for TRENDING)
   - Verify no time range dropdown appears
   - Test niche and channel size filters still work

3. **Edge Cases to Verify**:
   - Videos with only OUTLIER badge (high velocity, <150K views)
   - Videos with only TRENDING badge (>150K views, but <3x multiplier)
   - Videos with BOTH badges (the sweet spot)
   - Videos without median_views (multiplier should be null, heat uses view_boost only)

---

## Files Modified

1. `server.js` (line ~2377-2480)
2. `frontend/src/pages/Trending.jsx`

---

## Notes

- Database schema verified: `channels.median_views` exists ✓
- Backend syntax validated ✓
- No dev servers started (as requested)
- No other endpoints modified (as requested)
