# Manual Browser Testing Checklist
**Date:** 2026-02-08  
**Server:** http://localhost:3847  
**Status:** Ready for testing (all 21/21 duplicate IDs fixed)

## 🎯 Pre-Test Setup
- [x] Server running on port 3847
- [x] All duplicate IDs eliminated (21/21 fixed)
- [x] JavaScript syntax valid
- [x] Scoring API working (tested: returns score 52 for test title)
- [x] Trending API working (tested: returns real YouTube data)
- [ ] Browser DevTools console open (check for errors)

## 🏠 Tab 1: Home Dashboard
**Location:** Click "🏠 Home" tab

### Visual Check
- [ ] Dashboard cards load correctly
- [ ] Session stats display
- [ ] Recent activity shows
- [ ] Quick actions visible

### Console Check
- [ ] No `getElementById` errors
- [ ] No 404 errors for assets

**Status:** ⬜ Not Tested | ✅ Pass | ❌ Fail  
**Notes:**

---

## 🔥 Tab 2: Trending
**Location:** Click "🔥 Trending" tab

### Basic Loading
- [ ] Click "Load Trending" button
- [ ] Videos load and display
- [ ] Video titles, views, thumbnails appear
- [ ] No console errors

### Filters & Controls
- [ ] **Region selector** - Change region (US → UK → JP)
- [ ] **Category selector** - Change category (All → Gaming → Tech)
- [ ] **Text filter** - Type search term, results filter
- [ ] **Pattern filters** - Test each:
  - [ ] Questions only (?)
  - [ ] Emojis present (😊)
  - [ ] Numbers present (#)
  - [ ] Brackets present ([])
- [ ] **Outlier filter** - Toggle on/off
- [ ] **Min/Max view filters** - Adjust sliders

### Dropdown Menus
- [ ] **Analyze ▾ dropdown** - Opens correctly
  - [ ] "Analyze Selected" option works
  - [ ] "Bulk Analysis" option works
- [ ] **Export ▾ dropdown** - Opens correctly
  - [ ] CSV export works
  - [ ] JSON export works
- [ ] **Analytics ▾ dropdown** - Opens correctly
  - [ ] Pattern analysis works
  - [ ] Timeline view works

### Standalone Buttons
- [ ] "Refresh Trending" button
- [ ] "Clear Filters" button
- [ ] Video card click (opens detail)

**Status:** ⬜ Not Tested | ✅ Pass | ❌ Fail  
**Notes:**

---

## 🌐 Tab 3: Cross-Niche
**Location:** Click "🌐 Cross-Niche" tab

### Niche Selection
- [ ] Niche checkboxes appear
- [ ] Select 2-3 niches
- [ ] Selection count updates

### Scan Functionality
- [ ] Click "🔍 Scan Niches" button (id: `scan-cross-niche`)
- [ ] Loading indicator appears
- [ ] Results populate
- [ ] Cross-niche patterns display

### Results
- [ ] Pattern cards show niche names
- [ ] Common themes highlighted
- [ ] No console errors

**Status:** ⬜ Not Tested | ✅ Pass | ❌ Fail  
**Notes:**

---

## 📊 Tab 4: Analysis
**Location:** Click "📈 Analysis" tab

### Channel Comparison (Fixed IDs)
- [ ] Select multiple channels
- [ ] Click "Run Comparison"
- [ ] Loading spinner appears (id: `channel-compare-loading`)
- [ ] Results matrix displays (id: `channel-compare-results`)
- [ ] Insights list populates (id: `channel-compare-insights-list`)

### Analysis Panels
- [ ] Pattern frequency chart
- [ ] Word cloud
- [ ] Performance metrics
- [ ] Timeline view

**Status:** ⬜ Not Tested | ✅ Pass | ❌ Fail  
**Notes:**

---

## ✨ Tab 5: Score Title (CRITICAL - Most Changes)
**Location:** Click "✨ Score Title" tab

### Title Input
- [ ] Type a title in textarea (id: `title-input`)
- [ ] Character counter updates (0/100)
- [ ] Undo/Redo buttons work
- [ ] Voice input button clickable

### Scoring
- [ ] Click "Score Title" button
- [ ] Score appears (0-100)
- [ ] Grade displays (F to A+)
- [ ] Loading state shows correctly

### Collapsible Panels (30+ panels - test sample)
Test 5-10 random panels by clicking header:
- [ ] 🎯 Curiosity Gap (id: `curiosity-gap-toggle`)
- [ ] 🪝 Hook Strength (recommendations: `scorer-hook-recommendations`)
- [ ] 📊 Readability
- [ ] 🔥 Freshness
- [ ] 🎭 Emotional Intensity
- [ ] 🌍 Market Scout (recommendations: `market-scout-recommendations-list`)
- [ ] 🏆 Tournament Mode
- [ ] 📜 Recent Titles
- [ ] 🔍 Panel Search Filter

### Panel Search Filter
- [ ] Click search icon (🔍)
- [ ] Type search term (e.g., "emotion")
- [ ] Only matching panels show
- [ ] Clear search restores all panels

### Recent Titles Picker
- [ ] Click 📜 dropdown
- [ ] Previously scored titles appear
- [ ] Clicking a title loads it

### Quick Cleanup
- [ ] Type messy title
- [ ] Click cleanup button
- [ ] Title normalized

### A/B Compare Modal
- [ ] Click "Compare" button
- [ ] Modal opens
- [ ] Input two titles
- [ ] Compare results show

### ⚠️ REMOVED: Scorer Creator Mode
- [ ] **Verify REMOVED** - No duplicate Creator Mode section in Scorer tab
- [ ] Header Creator Mode still accessible globally

**Status:** ⬜ Not Tested | ✅ Pass | ❌ Fail  
**Notes:**

---

## 🎬 Tab 6: Generator
**Location:** Click "🎬 Generator" tab

### Video Analysis
- [ ] Paste URL: `https://www.youtube.com/watch?v=UF8uR6Z6KLc`
- [ ] Input appears (id: `generator-url-input`)
- [ ] Click "Analyze Video"
- [ ] Video metadata loads
- [ ] Suggested titles appear

### Outcomes Compare (Fixed IDs)
- [ ] Open Outcomes Compare modal
- [ ] Input two title variations
- [ ] Loading appears (id: `outcomes-compare-loading`)
- [ ] Insights display (id: `outcomes-compare-insights-list`)
- [ ] Word changes highlighted

### Generator Options
- [ ] Style selector (formal/casual/clickbait)
- [ ] Length preference (short/medium/long)
- [ ] Keyword emphasis
- [ ] Generate variations button

**Status:** ⬜ Not Tested | ✅ Pass | ❌ Fail  
**Notes:**

---

## 📁 Tab 7: Swipe File
**Location:** Click "📚 Swipe File" tab

### Basic Functions
- [ ] Saved titles display
- [ ] Search/filter swipe file
- [ ] Add new entry
- [ ] Edit existing entry
- [ ] Delete entry (with confirmation)

### Organization
- [ ] Tag filtering
- [ ] Sort options (date, score, category)
- [ ] Pagination works

**Status:** ⬜ Not Tested | ✅ Pass | ❌ Fail  
**Notes:**

---

## 👀 Tab 8: Tracker
**Location:** Click "👀 Tracker" tab

### Channel Tracking
- [ ] Add channel URL or @handle
- [ ] Channel appears in tracked list
- [ ] Recent videos load
- [ ] Stats update

### Monitoring
- [ ] View channel timeline
- [ ] Performance charts
- [ ] Title pattern analysis
- [ ] Alert settings

**Status:** ⬜ Not Tested | ✅ Pass | ❌ Fail  
**Notes:**

---

## 🔧 Tab 9: Optimizer
**Location:** Click "🔧 Optimizer" tab

### Optimization Tools
- [ ] Load existing title
- [ ] Suggestions panel populates
- [ ] Apply suggestion
- [ ] Before/after comparison
- [ ] Re-score optimized title

### Bulk Operations
- [ ] Upload CSV of titles
- [ ] Batch optimize
- [ ] Export results

**Status:** ⬜ Not Tested | ✅ Pass | ❌ Fail  
**Notes:**

---

## 🌟 Global Features

### Header Elements
- [ ] 🎭 **Creator Mode Toggle** (Header) - Toggle on/off
  - [ ] Panel shows/hides (id: `creator-mode-panel`)
  - [ ] Channel select dropdown (id: `creator-channel-select`)
  - [ ] Channel URL input (id: `creator-channel-input`)
  - [ ] "Load Style" button (id: `creator-load-fingerprint`)
  - [ ] "Clear" button (id: `creator-clear-fingerprint`)
  - [ ] Fingerprint summary (id: `creator-fingerprint-summary`)
- [ ] 🌙 Theme toggle - Light/dark mode switch
- [ ] 🏆 Achievements icon - Click opens achievements
- [ ] 🔔 Notifications icon - Click shows notifications
- [ ] ⚡ Quota meter - Displays API usage

### Command Palette (⌘K)
- [ ] Press ⌘K (or Ctrl+K)
- [ ] Palette opens
- [ ] Type to search commands
- [ ] Arrow keys navigate
- [ ] Enter executes command
- [ ] Esc closes palette

### Keyboard Shortcuts
- [ ] ⌘1 - Go to Trending
- [ ] ⌘2 - Go to Analysis
- [ ] ⌘3 - Go to Scorer
- [ ] ⌘4 - Go to Tracker
- [ ] ⌘K - Open Command Palette

**Status:** ⬜ Not Tested | ✅ Pass | ❌ Fail  
**Notes:**

---

## 🔍 Console Error Check (CRITICAL)

Open Browser DevTools Console (F12 or Cmd+Opt+I) and check for:

### Red Errors (BLOCKING)
- [ ] No `Uncaught TypeError: Cannot read property ... of null`
- [ ] No `getElementById` returning null
- [ ] No 404 errors for JS/CSS files
- [ ] No CORS errors

### Yellow Warnings (REVIEW)
- [ ] List any deprecation warnings
- [ ] List any performance warnings

### Network Tab
- [ ] All assets load (200 status)
- [ ] No failed API calls (check /api/score, /api/trending)
- [ ] Reasonable load times (<2s for initial load)

**Console Output:**
```
(Paste any errors or warnings here)
```

---

## 🐛 Bug Template

When you find a bug, document it like this:

### Bug #1: [Short Description]
**Severity:** 🔴 Critical | 🟡 Medium | 🟢 Low  
**Location:** Tab name / Feature name  
**Steps to Reproduce:**
1. Step 1
2. Step 2
3. Step 3

**Expected Behavior:** What should happen  
**Actual Behavior:** What actually happens  
**Console Error:** (paste error message)  
**Screenshot:** (if applicable)

---

## ✅ Final Checklist

- [ ] All 9 tabs tested
- [ ] All dropdown menus work
- [ ] All buttons functional
- [ ] All forms submit correctly
- [ ] No console errors
- [ ] Mobile responsive (test on narrow viewport)
- [ ] Keyboard navigation works
- [ ] Creator Mode (header) works globally
- [ ] No duplicate Creator Mode in Scorer tab ✅

---

## 📝 Test Summary

**Date Tested:** ___________  
**Browser:** Chrome / Firefox / Safari  
**OS:** macOS / Windows / Linux  

**Total Features Tested:** _____ / 50+  
**Pass Rate:** _____%  
**Critical Bugs Found:** _____  
**Medium Bugs Found:** _____  
**Low Priority Issues:** _____  

**Overall Status:** 🟢 Ready to Deploy | 🟡 Minor Fixes Needed | 🔴 Major Issues

**Tester Notes:**
