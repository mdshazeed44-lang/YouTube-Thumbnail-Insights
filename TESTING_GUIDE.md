# Outlier Scanner Testing Guide

## Quick Start
```bash
# Frontend should already be running on http://localhost:5173
# Backend should be running on http://localhost:3847
# Navigate to: http://localhost:5173/outliers
```

## Test Sequence

### Test 1: Niche Filters ✓
**What to look for:**
1. Above the "Discover" button, you should see a row of filter pills:
   - All, Tech & Science, Gaming, Education, Entertainment, News, Howto & Style, Sports, People & Blogs
2. Click "Tech & Science" - it should highlight with purple/pink gradient
3. Click "Gaming" - both should be highlighted
4. Click "All" - both specific filters should deselect
5. The description text should update to show selected niches

**Expected behavior:**
- Pills change color when selected (purple gradient vs gray)
- Multiple can be selected at once
- "All" clears all selections
- Counter shows "X niches selected"

### Test 2: Discover with Niche Filter ✓
**What to test:**
1. Select "Tech & Science" only
2. Click "Discover Outliers from Trending"
3. Watch the scanning progress

**Expected behavior:**
- Should scan fewer channels (only tech/science from trending)
- Progress bar shows "Scanning X/Y channels"
- Excludes music & trailer videos

### Test 3: Preset Packs ✓
**What to look for:**
1. Below the Discover button, you should see "🎯 Preset Packs"
2. Grid of 6 cards: 💻 Tech, 💰 Finance, 📚 Education, 🎮 Gaming, 💪 Fitness, 📈 Business
3. Each card shows channel count and preview

**What to test:**
1. Click "💻 Tech" card
2. Should immediately start scanning 5 channels (MKBHD, Linus Tech Tips, etc.)

**Expected behavior:**
- Cards have hover effect (lift up, purple border, shadow)
- Clicking auto-loads channels and starts scan
- Shows selected channels below
- Cards are disabled while scanning

### Test 4: Outlier of the Day ✓
**What to look for (after scanning):**
1. At the top of results, a large card with gold gradient border
2. Shows "🏆 Outlier of the Day"
3. Larger thumbnail (240x135px)
4. Prominent multiplier badge (gold)
5. Inline "What made this different" analysis

**Expected behavior:**
- Shows the highest multiplier outlier
- Gold/orange color scheme
- Analysis loads automatically (not expandable)
- Click title to navigate to Scorer

### Test 5: "Why?" Analysis ✓
**What to test:**
1. On any outlier card (below Outlier of the Day), click "❓ Why?" button
2. Button should change to "✓ Why?" (blue background)
3. Expandable section appears below with analysis

**Expected behavior:**
- Shows loading state: "Analyzing what made this viral..."
- Then shows bullet points with emoji icons:
  - 🔢 Number usage comparison
  - ❓ Question format comparison
  - 😊 Emoji usage comparison
  - 📏/✂️ Length difference
  - ⚡ Power words detection
  - 🔠 Capitalization comparison
- Each bullet shows specific percentages/comparisons

### Test 6: Save Pattern ✓
**What to test:**
1. On any outlier card, click "💾 Save Pattern"
2. Button should change states:
   - "💾 Saving..." (brief)
   - "✅ Saved!" (2 seconds)
   - "✓ Saved" (permanent, grayed out)

**Test localStorage:**
```js
// Open browser console (F12)
JSON.parse(localStorage.getItem('yta_swipe_file'))
// Should show array of saved patterns
```

**Expected pattern format:**
- Numbers replaced with [NUMBER]
- Proper nouns replaced with [TOPIC]
- Structure words preserved
- Example: "How I Made $10,000 in 30 Days" → "How I Made $[NUMBER] in [NUMBER] Days"

### Test 7: Scoring Display ✓
**What to look for:**
1. Each outlier card should have a score badge
2. Shows "Scoring..." briefly
3. Then shows "Score: X/100 (Grade)"

**Expected behavior:**
- Loads in background (don't block UI)
- Shows score next to multiplier badge
- Dark gray background badge

## LocalStorage Inspection

```js
// Check saved patterns
localStorage.getItem('yta_swipe_file')

// Clear saved patterns (for testing)
localStorage.removeItem('yta_swipe_file')

// Expected format
[
  {
    "title": "I Tried Coding for 100 Days",
    "pattern": "I Tried [TOPIC] for [NUMBER] Days",
    "multiplier": 5.3,
    "channel": "Tech Channel",
    "savedAt": "2024-02-08T20:00:00.000Z"
  }
]
```

## UI Elements Checklist

- [ ] Niche filter pills render correctly
- [ ] Preset pack cards in grid layout
- [ ] Outlier of the Day has gold border
- [ ] "Why?" button toggles expandable section
- [ ] "Save Pattern" shows state changes
- [ ] Score badges appear on all cards
- [ ] Multiplier badges use tier colors (gold/purple/blue)
- [ ] All buttons have hover effects
- [ ] Progress bar during scanning
- [ ] Responsive layout (cards stack on mobile)

## Known Edge Cases

1. **No outliers found**: Should show empty state
2. **API fails**: Should show error in console, continue scanning
3. **Pattern already saved**: Shows "✓ Saved" immediately
4. **No differences detected**: "Why?" shows message about consistent performance
5. **localStorage full**: Save will fail gracefully (error logged)

## Performance Notes

- Each outlier triggers 2 API calls:
  1. POST /api/score (for scoring)
  2. GET /api/channels/{id}/videos (when "Why?" clicked)
- Score calls are batched/debounced
- "Why?" analysis only happens on click (lazy load)
- Outlier of the Day pre-loads "Why?" analysis

## Verification Commands

```bash
# Check all new files exist
ls -la ~/clawd/youtube-title-analyzer/frontend/src/components/ | grep -E "NicheFilter|PresetPacks|OutlierOfTheDay"
ls -la ~/clawd/youtube-title-analyzer/frontend/src/data/
ls -la ~/clawd/youtube-title-analyzer/frontend/src/utils/ | grep outlier

# Verify no build errors
cd ~/clawd/youtube-title-analyzer/frontend && npm run build

# Check dev server
curl -s http://localhost:5173 > /dev/null && echo "✅ Dev server running" || echo "❌ Dev server down"
```

## Success Criteria

✅ All 6 enhancements implemented
✅ All components under 200 lines
✅ No build errors
✅ No git commits made
✅ No modifications to server.js or public/
✅ Dev server running on 5173
✅ Backend running on 3847

## Visual Reference

### Niche Filters
```
Filter by niche:
[All] [Tech & Science] [Gaming] [Education] [Entertainment] [News] [Howto & Style] [Sports] [People & Blogs]
                                  ↑ Selected (purple gradient)
```

### Preset Packs
```
🎯 Preset Packs
┌─────────────┐ ┌─────────────┐ ┌─────────────┐
│ 💻 Tech     │ │ 💰 Finance  │ │ 📚 Education│
│ 5 channels  │ │ 3 channels  │ │ 4 channels  │
│ MKBHD, Li...│ │ Graham St...│ │ Kurzgesagt..│
└─────────────┘ └─────────────┘ └─────────────┘
```

### Outlier of the Day
```
🏆━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
│  Outlier of the Day                         │
│  [Thumbnail]  Title: "How I..."             │
│               Channel • 2 days ago          │
│               [5.3x average views]          │
│               💡 What made this different:   │
│               🔢 Uses numbers rarely used   │
│               ❓ Poses a question format     │
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### Outlier Card with Why Expanded
```
┌──────────────────────────────────────────────┐
│ [Thumbnail] Title                            │
│             Channel • 3 days ago             │
│             [3.2x average] [Score: 85/100 (A)]│
│             [Use in Scorer] [Copy] [✓ Why?] [💾 Save Pattern] │
│                                              │
│ ┃ 💡 What made this different:              │
│ ┃ 🔢 Uses specific numbers (15% vs 45%)     │
│ ┃ ❓ Poses a question (usually statements)  │
│ ┃ ⚡ Uses power words: "secret", "revealed" │
└──────────────────────────────────────────────┘
```

## Troubleshooting

**Niche filters not working?**
- Check console for errors
- Verify NICHE_CATEGORIES is imported correctly
- Check trending API returns categoryId field

**Preset packs not loading?**
- Verify CHANNEL_PRESETS.js is in src/data/
- Check import path in OutlierScanner.jsx
- Verify channel IDs are valid

**Why analysis not showing?**
- Check API endpoint: GET /api/channels/{id}/videos
- Verify analyzeWhyOutlier function in outlierAnalysis.js
- Check console for fetch errors

**Save pattern not working?**
- Check localStorage permissions in browser
- Open console and manually test localStorage
- Verify extractPattern and saveToSwipeFile functions

**Outlier of the Day not appearing?**
- Only shows after scanning completes
- Requires at least 1 outlier found
- Check topOutlier variable in OutlierScanner.jsx
