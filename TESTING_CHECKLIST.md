# Manual Testing Checklist - Post Duplicate ID Fix

**Run after duplicate ID fixes to verify no regressions**

---

## Pre-Testing Setup

- [ ] Server running on http://localhost:3847
- [ ] Browser console open (F12 → Console tab)
- [ ] Clear localStorage: `localStorage.clear()` in console
- [ ] Hard refresh: Cmd+Shift+R (Mac) or Ctrl+Shift+R (Windows/Linux)

---

## Tab-by-Tab Testing

### 🏠 Home Tab
- [ ] Dashboard loads without console errors
- [ ] Quick Actions card populates
- [ ] Performance stats show correctly
- [ ] Score Journey chart renders
- [ ] Daily Goals update
- [ ] Challenge card loads
- [ ] Analytics card displays (even if not connected)
- [ ] Click "Start Challenge" → modal opens

### 🔥 Trending Tab
- [ ] Click "Load Trending" → videos appear
- [ ] Region selector works
- [ ] Category selector works
- [ ] Sort options work (views, heat score, velocity)
- [ ] Age filter works (Last 24h, 48h, etc.)
- [ ] Pattern filter works (questions, numbers, etc.)
- [ ] Click any video title → loads in Scorer
- [ ] Outlier filter works (2x, 3x, 5x)
- [ ] Archive button saves snapshot

### 🌐 Cross-Niche Tab
- [ ] Click "Scan Cross-Niche" button (ID: scan-cross-niche)
- [ ] Select multiple categories → results appear
- [ ] Pattern comparison shows
- [ ] Export works

### 📊 Analysis Tab
- [ ] Pattern History loads
- [ ] Peak Publishing Times shows heatmap
- [ ] Best day displays correctly (ID: best-day - should show e.g., "Monday")
- [ ] Category Timeline renders
- [ ] Regional Comparison works
- [ ] Niche Publishing Times displays

### ✨ Score Title Tab

#### Basic Scoring
- [ ] Type a title → score appears
- [ ] Character count updates (0/100)
- [ ] Score circle fills
- [ ] Grade badge shows (A+, A, B+, etc.)
- [ ] Personal context shows (above/below your average)

#### Analysis Panels (Check for console errors)
- [ ] Title Anatomy expands
- [ ] Psychology Deep Dive expands
- [ ] Test Audience expands
  - [ ] Audience verdict displays (ID: audience-verdict)
  - [ ] Targeting insights appear (ID: audience-targeting-insights) - **FIXED**
- [ ] Context Optimizer expands
  - [ ] Best fit context shows (ID: context-best-fit) - **FIXED**
- [ ] Trending Rank Preview shows
- [ ] Similar Trending Titles finds matches
- [ ] Content Safety Scanner runs
- [ ] Burnout Detector warns if needed
- [ ] Voice & Tone Analyzer displays
- [ ] Sentiment Analyzer shows word highlighting
- [ ] Word Impact Analyzer colors words

#### Creator Mode (Header)
- [ ] Toggle Creator Mode in header → panel appears
- [ ] Select tracked channel → loads style
- [ ] Paste channel URL → loads style
- [ ] Fingerprint summary updates
- [ ] Clear button works

#### Creator Mode (Scorer - Non-Functional)
- [ ] Toggle in Scorer tab → **should not work** (no JS attached)
- [ ] Note: This is expected - scorer creator mode is non-functional

### 🎬 Generator Tab
- [ ] Paste YouTube URL (ID: generator-url-input)
- [ ] Click "Analyze Video" → fetches title
- [ ] Video data displays (views, channel, etc.)
- [ ] Title Brainstormer generates ideas
- [ ] Tournament modal opens
  - [ ] Load from history works (ID: tournament-load-from-history) - **FIXED**
- [ ] Rapid Fire mode works

### 📁 Swipe File Tab
- [ ] Add new title → saves
- [ ] Edit title → updates
- [ ] Delete title → removes
- [ ] Tag system works
- [ ] Search/filter works
- [ ] Export works

### 👀 Tracker Tab
- [ ] Add channel to track → saves
- [ ] Load tracked channel → shows titles
- [ ] Success Patterns panel expands (ID: tracker-success-patterns-panel) - **FIXED**
  - [ ] Analyzes successful published titles
  - [ ] Shows pattern strengths
  - [ ] Badge updates

### 🔧 Optimizer Tab
- [ ] Title Remix opens
  - [ ] Add title inputs
  - [ ] Load from history works (ID: remix-load-from-history) - **FIXED**
  - [ ] Generate remixes → results appear
- [ ] A/B Compare works
  - [ ] Enter two titles
  - [ ] Compare → results show (ID: compare-results)
- [ ] Publish Timing Optimizer expands
  - [ ] Best day recommendation shows (ID: timing-best-day) - **FIXED**

---

## Cross-Feature Testing

### Modals
- [ ] Daily Challenge modal opens (ID: challenge-modal-content) - **FIXED**
  - [ ] Challenge difficulty shows (ID: challenge-modal-difficulty) - **FIXED**
  - [ ] Submit challenge works
- [ ] Title Wizard modal opens
- [ ] Tournament modal opens
- [ ] All modals close with X button
- [ ] All modals close with backdrop click

### Command Palette (⌘K)
- [ ] Open with ⌘K → search works
- [ ] Commands execute correctly
- [ ] Close with Escape

### Theme Toggle
- [ ] Click theme toggle → switches dark/light
- [ ] All tabs render correctly in both themes

---

## Console Error Check

**Look for these specific errors (should NOT appear):**

- ❌ `Cannot read property of null (getElementById)` 
- ❌ `Uncaught TypeError: ... is null`
- ❌ References to old duplicate IDs
- ❌ Missing element warnings

---

## Specific Fixed ID Verification

Test the specific IDs that were fixed:

| Original ID | New ID | Location | Test |
|---|---|---|---|
| audience-targeting-insights | - | Scorer targeting section | [ ] Insights appear |
| audience-targeting-verdict | - | Scorer targeting section | [ ] Verdict shows |
| context-best-fit | - | Context Optimizer | [ ] Best context displays |
| challenge-modal-content | - | Challenge modal | [ ] Modal content renders |
| challenge-modal-difficulty | - | Challenge modal | [ ] Difficulty badge shows |
| tournament-load-from-history | - | Tournament modal | [ ] History loads |
| remix-load-from-history | - | Remix modal | [ ] History loads |
| timing-best-day | - | Publish Timing | [ ] Best day shows |
| tracker-success-patterns-panel | - | Tracker tab | [ ] Panel expands |
| outcomes-compare-loading | - | Outcomes compare | [ ] Loading shows |
| outcomes-compare-insights-list | - | Outcomes compare | [ ] Insights list |

---

## Performance Check

- [ ] Page loads in < 3 seconds
- [ ] No memory leaks (check browser task manager)
- [ ] Smooth tab switching
- [ ] No layout shift/flicker

---

## Regression Check

Things that should still work exactly as before:

- [ ] Score calculation accuracy (spot check known titles)
- [ ] Trending data loads correctly
- [ ] Archive saves/loads correctly
- [ ] LocalStorage persistence works
- [ ] Achievements unlock properly
- [ ] Notifications appear

---

## Sign-Off

- [ ] All critical features work
- [ ] No console errors during normal use
- [ ] All fixed IDs verified
- [ ] Theme toggle works across all tabs
- [ ] Mobile responsive (if applicable)

**Tester Name:** _______________  
**Date:** _______________  
**Browser/Version:** _______________  
**Pass/Fail:** _______________  
**Notes:** _______________

---

## Quick Smoke Test (5 min)

If you're short on time, test these critical paths:

1. [ ] Load Trending → videos appear
2. [ ] Score a title → panels expand
3. [ ] Open Challenge modal → loads
4. [ ] Check browser console → no errors
5. [ ] Test Creator Mode in header → works

If all 5 pass, the duplicate ID fixes are likely working correctly.
