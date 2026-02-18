# Strategy Lab - Build State

## Built Components ✅

### Interactive Tools (17)
- **BENScoreCalculator.jsx** — Client-side title scoring on Big/Easy/New framework with improvement suggestions
- **TitleFlipTimer.jsx** — Set title reminders to flip from curiosity→SEO after 48-72hrs (localStorage persistence)
- **TitleIterationTracker.jsx** — Track title evolution over time with performance metrics (views, CTR), diff highlighting, pattern detection, localStorage persistence
- **TitlePerformanceDashboard.jsx** — Aggregate analytics from Iteration Tracker: success rates, top performers, pattern detection (questions/numbers/power words/parentheses), actionable insights
- **HookPerformanceTracker.jsx** — Analyzes which hook patterns from Viral Hook Library correlate with best performance in user's actual title iterations. Shows success rates, avg CTR changes, top performers, strugglers, pattern recommendations based on real data
- **ThreesecondTest.jsx** — Upload/paste thumbnail, view at mobile size for 3 seconds, rate it, get actionable feedback
- **ThumbnailABPreview.jsx** — Upload/paste/URL two thumbnail options, view side-by-side at mobile size (375px), rate each 1-10, get comparison verdict with context-aware insights (dead heat / edges ahead / wins clearly / dominates)
- **ThumbnailPsychologyDecoder.jsx** — Upload/paste/URL thumbnail, analyze color psychology (warm/cool palette), composition (aspect ratio), contrast (visual pop), human element detection, emotional triggers, overall psychology score 0-10, actionable improvement suggestions
- **ABTestPlanner.jsx** — Plan and track A/B tests with sample size calculator (power analysis), statistical significance testing (z-score, confidence levels 90/95/99%), winner declaration, localStorage persistence
- **FormulaWorksheet.jsx** — Pick a formula, fill in blanks, generate 5 variations with different packaging techniques (client-side)
- **PatternToTitleGenerator.jsx** — Select proven cross-niche patterns from scanner database, input topic, generate 5 title variations using different packaging techniques (live API integration)
- **NicheFormulaFinder.jsx** — Select your niche from 14 options, discover proven title formulas filtered from scanner database with score/multiplier metrics, cross-channel confidence tags, example titles, copy-to-clipboard, sortable by score/multiplier/title count
- **NicheGapExplorer.jsx** — Select your niche, discover proven formulas from OTHER niches with zero/minimal usage in yours — untapped differentiation opportunities with cross-channel validation, example titles, and opportunity explanations (live API integration via /api/scanner/niche-gaps)
- **RetentionAnalyzer.jsx** — Input retention % at 6 checkpoints, get benchmark comparison, problem detection, and tactical improvement suggestions
- **TitlePsychologyAnalyzer.jsx** — Paste any title to detect psychological triggers, formulas, and hook patterns with overall psychology score and improvement suggestions
- **PackagingScorecard.jsx** — Rate title+thumbnail combos on 6 dimensions (CTR Potential, Message Clarity, Curiosity Gap, Brand Fit, Retention Promise, Mobile Readability) with overall score, visual preview, and specific improvement suggestions
- **CrossNicheAnalyzer.jsx** — Live API integration displaying discovered patterns from scanner database, sortable by score/multiplier/title count, filterable by confidence level (cross-channel vs single), modal drill-down with niche coverage and example titles

### Reference & Search Tools (12)
- **Header.jsx** — Strategy Lab intro/overview
- **HookPatterns.jsx** — 18 viral opening line patterns
- **ViralHookLibrary.jsx** — Expanded hook library with 50 patterns, search, category filtering, view threshold slider, favorites (localStorage), copy-to-clipboard, click-to-expand details with multiple examples and variations
- **TitleFormulas.jsx** — 7 proven title formulas
- **PowerWordsLibrary.jsx** — Searchable library of 40+ psychological triggers (curiosity/urgency/authority/fear/hope/specificity/controversy/personal) with examples, psychology explanations, and impact levels — filter by category or intensity
- **QuickTips.jsx** — Quick reference tips
- **ThumbnailGuide.jsx** — Thumbnail design guide
- **PackagingWorkflow.jsx** — Pre-production packaging workflow
- **PreProductionChecklist.jsx** — Pre-production checklist cards
- **CTRMatrix.jsx** — CTR optimization matrix
- **RetentionBenchmarks.jsx** — Retention targets by timeframe (0-30s through 10+ min) with tactics and warning signals decoder
- **ABTestingGuide.jsx** — Advanced A/B testing guide (when/what/how to test, timing strategies, results interpretation, common mistakes, decision tree)

### Support Components
- **ThumbnailCards.jsx** — Sub-components library (ColorPaletteCard, FaceEmotionCard, CompositionRuleCard) — no default export, used by other components

## Architecture
- Main page: `/Users/deavidcarbutt/clawd/youtube-title-analyzer/frontend/src/pages/StrategyLab.jsx` (thin shell, ~100 lines)
- Components: `frontend/src/components/strategy-lab/`
- All components match dark theme (#141416 bg, #1B1B1F surfaces, #B58AF6 purple accents)
- Inline styles only (no CSS files)

## Flow & Positioning
Three horizontal tabs organize content by use case:

**Reference Tab:**
- Hook Patterns → Viral Hook Library → Title Formulas → Power Words Library → Thumbnail Guide → Quick Tips

**Tools Tab:**
- Title Psychology Analyzer → BEN Score Calculator → Title Flip Timer → Title Iteration Tracker → Title Performance Dashboard → Hook Performance Tracker → 3-Second Test → Thumbnail A/B Preview → Thumbnail Psychology Decoder → A/B Test Planner → Formula Worksheet → Pattern-to-Title Generator → Niche Formula Finder → Retention Analyzer → Cross-Niche Analyzer

**Workflows Tab:**
- Packaging Scorecard → Packaging Workflow → Pre-Production Checklist → CTR Matrix → Retention Benchmarks → A/B Testing Guide

## Next Priority (in order)
1. Topic Idea Generator (input broad category, get proven topic angles based on scanner database)
2. Title Split Testing Tracker (track multiple title variations for same video, compare performance, identify winning patterns)
3. Polish existing tools based on user feedback

## Known Issues
- None

## Last Cycle Summary
**Built:** Niche Gap Explorer — discover proven formulas untapped in your niche  
**Details:**
- Select your niche from 14 options (AI & Tech, Investing, Business, etc.)
- Queries discovered_patterns table for cross-niche winners (≥2 niches, score ≥40)
- Filters for patterns with zero/minimal usage in selected niche
- Displays: formula, score, avg multiplier, proven-in niches, usage in your niche
- Gap types: ZERO USAGE / MINIMAL USAGE / LOW USAGE
- Expandable cards with example titles and opportunity explanations
- New API route: /api/scanner/niche-gaps (niche name → nicheId mapping)
- Positioned in Tools tab after Niche Formula Finder (logical grouping)
**Commit:** 4d1427f  
**Date:** 2026-02-18 14:01 GMT  
**Build:** ✅ Zero errors, 140 modules transformed, 647ms build time  
**Visual:** Browser control unavailable (dev server runs clean)
