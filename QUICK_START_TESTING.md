# Quick Start - Manual Testing Guide

## 🚀 Ready to Test? Start Here!

### Step 1: Open the App
```
http://localhost:3847
```
**Server Status:** ✅ Running (verified)

---

### Step 2: Open Browser DevTools
**Chrome/Edge:** Press `F12` or `Cmd+Option+I` (Mac) / `Ctrl+Shift+I` (Windows)  
**Firefox:** Press `F12` or `Cmd+Option+K` (Mac) / `Ctrl+Shift+K` (Windows)  
**Safari:** `Cmd+Option+C`

**Click the "Console" tab** - Watch for red errors!

---

### Step 3: Quick Smoke Test (5 minutes)

#### Test 1: Scorer Tab (Most Critical)
1. Click **"✨ Score Title"** tab
2. Type a title: `"How to Learn Python in 2024 (Complete Guide)"`
3. Click **"Score Title"** button
4. ✅ Score should appear (0-100)
5. ✅ Grade should show (A+ to F)
6. ✅ No red errors in console

**If this fails, STOP and report the error.**

#### Test 2: Trending Tab
1. Click **"🔥 Trending"** tab
2. Click **"Load Trending"** button
3. ✅ Videos should load (titles, views, thumbnails)
4. ✅ No red errors in console

**If this fails, STOP and report the error.**

#### Test 3: Cross-Niche Tab
1. Click **"🌐 Cross-Niche"** tab
2. Check 2-3 niche boxes (Gaming, Tech, etc.)
3. Click **"🔍 Scan Niches"** button
4. ✅ Results should load
5. ✅ No red errors in console

**If this fails, STOP and report the error.**

#### Test 4: Generator Tab
1. Click **"🎬 Generator"** tab
2. Paste URL: `https://www.youtube.com/watch?v=UF8uR6Z6KLc`
3. Click **"Analyze Video"** button
4. ✅ Video info should load
5. ✅ Suggested titles should appear
6. ✅ No red errors in console

**If this fails, STOP and report the error.**

---

### Step 4: Console Error Check

Look for these **BLOCKING ERRORS** (red text):
```
❌ Uncaught TypeError: Cannot read property 'X' of null
❌ getElementById(...) is null
❌ addEventListener of undefined
❌ 404 (Not Found) for JS/CSS files
```

**If you see any of these, note the exact error message and report it.**

Yellow warnings are usually OK (but note them for later).

---

### Step 5: Full Testing (Use Detailed Checklist)

If the smoke tests pass, continue with comprehensive testing:

📋 **See:** `MANUAL_TEST_CHECKLIST.md` for the full 50+ feature test plan

---

## 🐛 Found a Bug? Report It Like This

### Bug Report Template
```markdown
### Bug: [Short description]
**Tab:** [Which tab?]
**Steps:**
1. Click X
2. Type Y
3. Click Z

**Expected:** [What should happen]
**Actual:** [What actually happened]

**Console Error:**
[Paste the red error from console here]
```

**Add to:** `PROGRESS.md` under a new "Bugs Found" section

---

## ✅ All Tests Pass? You're Done!

If all tabs work and console is clean:
1. Mark tests as ✅ PASS in `MANUAL_TEST_CHECKLIST.md`
2. Update `PROGRESS.md` with "Manual Testing Complete"
3. **Ready to deploy!** 🚀

---

## 📚 Full Documentation

- **Quick Start:** This file (you are here)
- **Detailed Checklist:** `MANUAL_TEST_CHECKLIST.md` (50+ tests)
- **Automated Results:** `AUTOMATED_TEST_RESULTS.md` (code tests)
- **Progress Log:** `PROGRESS.md` (what's been done)
- **Subagent Reports:** `SUBAGENT_REPORT.md`, `TEST_REPORT.md` (previous runs)

---

## 💡 Pro Tips

### Tip 1: Test Systematically
- Test one tab at a time
- Check console after each action
- Document bugs immediately

### Tip 2: Test Edge Cases
- Empty inputs
- Very long titles (100 chars)
- Special characters (emoji, symbols)
- Multiple rapid clicks

### Tip 3: Test Global Features
- Click theme toggle (🌙) - Light/dark mode
- Press ⌘K - Command palette should open
- Click achievements (🏆)
- Click notifications (🔔)

### Tip 4: Test Collapsible Panels (Scorer Tab)
Click headers to open/close:
- Should toggle smoothly
- Content should show/hide
- No console errors

### Tip 5: Test Dropdowns (Trending Tab)
- "Analyze ▾" dropdown
- "Export ▾" dropdown
- "Analytics ▾" dropdown
- Each should open and close cleanly

---

## 🎯 Priority Testing Order

If time is limited, test in this order:

**High Priority:**
1. ✨ Scorer Tab (most changes, most critical)
2. 🔥 Trending Tab (complex filters, dropdowns)
3. 🎬 Generator Tab (test with real YouTube URL)
4. 🌐 Cross-Niche Tab (test scan button)

**Medium Priority:**
5. 📊 Analysis Tab (channel comparison)
6. 👀 Tracker Tab
7. 🏠 Home Dashboard

**Low Priority:**
8. 📁 Swipe File
9. 🔧 Optimizer

---

## ⏱️ Time Estimates

- **Quick Smoke Test:** 5 minutes
- **Basic Tab Testing:** 30 minutes (all 9 tabs)
- **Comprehensive Testing:** 2-3 hours (all features)
- **Bug Fixing:** Variable (depends on issues found)

---

## 🚨 Emergency: Server Not Running

If you get "Cannot connect" error:

```bash
cd ~/clawd/youtube-title-analyzer
node server.js
```

Should see: `YouTube Title Analyzer running at http://localhost:3847`

---

## ✅ Final Checklist Before Reporting Complete

- [ ] All 9 tabs tested
- [ ] All buttons clicked
- [ ] All forms submitted
- [ ] Console checked (no red errors)
- [ ] Global features tested (theme, command palette)
- [ ] Bugs documented (if any)
- [ ] PROGRESS.md updated

**Status:** 🟢 Ready to Deploy | 🟡 Minor Fixes Needed | 🔴 Major Issues

---

**Good luck! You got this!** 💪

*If stuck, refer to the detailed MANUAL_TEST_CHECKLIST.md*
