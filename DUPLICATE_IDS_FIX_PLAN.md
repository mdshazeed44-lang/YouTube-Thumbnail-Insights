# Duplicate ID Fix Plan

## Audit Run: 2026-02-08

Found **20 duplicate element IDs** that break getElementById references:

## Duplicate IDs with Locations

1. **audience-insights** (lines 5966, 8403) - Both in Scorer tab
2. **audience-verdict** (lines 5964, 8283) - Both in Scorer tab
3. **best-day** (lines 3251, 8917) - Analysis tab & another section
4. **challenge-content** (lines 414, 3549) - Home card & Challenge modal
5. **challenge-difficulty** (lines 417, 3565) - Home card & Challenge modal
6. **compare-insights-list** (lines 11516, 13649) - Multiple compare sections
7. **compare-loading** (lines 11493, 13678) - Multiple compare sections
8. **compare-results** (lines 5701, 11500) - Multiple sections
9. **context-best** (lines 5735, 6163) - Scorer tab contexts
10. **creator-channel-input** (lines 59, 4799) - Header & Scorer tab
11. **creator-channel-select** (lines 56, 4796) - Header & Scorer tab
12. **creator-clear-fingerprint** (lines 53, 4801) - Header & Scorer tab
13. **creator-fingerprint-summary** (lines 64, 4803) - Header & Scorer tab
14. **creator-load-fingerprint** (lines 62, 4800) - Header & Scorer tab
15. **creator-mode-panel** (lines 49, 4794) - Header & Scorer tab
16. **creator-mode-toggle** (lines 35, 4789) - Header & Scorer tab
17. **ea-tab-leaderboard** (lines 1574, 2090) - Duplicate tab sections
18. **hook-recommendations** (lines 2019, 6904) - Multiple sections
19. **load-from-history** (lines 12499, 13502) - Generator & Optimizer tabs
20. **recommendations-list** (lines 1629, 9005) - Multiple sections
21. **success-patterns-panel** (lines 4398, 10463) - Scorer & Tracker tabs

## Fix Strategy

### Phase 1: Creator Mode Duplicates (Header vs Scorer)
- **Keep header versions as-is** (lines 35-64) - primary controls
- **Rename Scorer tab versions** (lines 4789-4803) with `scorer-creator-` prefix

### Phase 2: Scorer Tab Internal Duplicates
- `audience-insights`: Rename second occurrence (line 8403) to `audience-targeting-insights`
- `audience-verdict`: Rename second occurrence (line 8283) to `audience-targeting-verdict`
- `context-best`: Rename second occurrence (line 6163) to `context-best-when`

### Phase 3: Challenge Duplicates (Home vs Modal)
- Keep home card versions (lines 414, 417)
- Rename modal versions (lines 3549, 3565) with `challenge-modal-` prefix

### Phase 4: Compare Section Duplicates
- Identify which compare sections these belong to
- Add section-specific prefixes

### Phase 5: Cross-Tab Duplicates
- `success-patterns-panel`: Keep Scorer version (line 4398), rename Tracker version (line 10463) to `tracker-success-patterns-panel`
- `load-from-history`: Rename Generator version (line 12499) to `generator-load-from-history`, Optimizer version (line 13502) to `optimizer-load-from-history`

## JavaScript Update Checklist

After renaming IDs in HTML, search and update all JS references in:
- `public/app.js`
- `public/ui/*.js`
- Any other JS files that reference these IDs

## Testing Checklist

After fixes, test:
1. Creator Mode toggle (header) - should work independently
2. Scorer tab Creator Mode section - should work independently
3. All buttons in each tab - verify correct elements are targeted
4. Console - check for "element not found" errors

## Commit Strategy

Fix and commit in phases:
1. Creator Mode duplicates
2. Scorer internal duplicates
3. Challenge duplicates
4. Compare section duplicates
5. Cross-tab duplicates

Each commit: test the affected tab, verify no regressions.
