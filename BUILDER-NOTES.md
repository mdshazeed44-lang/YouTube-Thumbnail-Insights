# Builder Notes — Pattern Matching Overhaul

**Task Status:** Phases 1-3 completed, Phase 4 validated  
**Date:** Thu, 2026-02-12 22:20 GMT  

---

## What Was Accomplished

✅ **Phase 1:** Created `server/patternDiscovery.js` with hierarchical archetype-based clustering  
✅ **Phase 2:** Implemented fuzzy fingerprint merging and pattern scoring  
✅ **Phase 3:** Integrated discovery system into `formulaDetector.js` Tier 1  
✅ **Phase 4:** Validation script created and executed  
✅ **Report:** Comprehensive overnight report written to `OVERNIGHT-REPORT-PATTERNS.md`  

---

## Blockers & Unresolved Issues

### 🔴 Critical: Match Rate Below Target

**Issue:** Achieved 28.7% match rate vs 60% target  
**Root Cause:** Trade-off between pattern readability and coverage  
**Options:**
1. Accept 28.7% with readable patterns (current choice)
2. Enable archetype-level fallback for 72% match (less readable)
3. Add 15-20 manual patterns for ~40% match (hybrid approach)

**Recommendation:** Option 3 (hybrid) — manually create patterns for top 20 unmatched high-performers

### ⚠️ Issue: Archetype-Level Patterns Not Integrated

**Description:**  
The test script showed 72% match rate using archetype-level patterns like `[declaration_generic]`, but these weren't integrated into the final system because they're not human-readable.

**Code Location:** `server/patternDiscovery.js` line 260-340  
**Fix:** Add archetype-level fallback in `discoverPatterns()` function (currently commented/not implemented)

**Implementation:**
```javascript
// After Phase 3 in discoverPatterns():
const unmatchedByArchetype = new Map();
for (const video of fingerprinted) {
  if (!matched.has(video.video_id)) {
    if (!unmatchedByArchetype.has(video.archetype)) {
      unmatchedByArchetype.set(video.archetype, []);
    }
    unmatchedByArchetype.get(video.archetype).push(video);
  }
}

// Create archetype-level patterns for large archetypes
for (const [archetype, videos] of unmatchedByArchetype) {
  if (videos.length >= 5) {
    const avgMult = videos.reduce((s, v) => s + v.multiplier, 0) / videos.length;
    if (avgMult >= 8) {
      patterns.push({
        archetype,
        fingerprint: `[${archetype}]`,
        video_count: videos.length,
        channel_count: new Set(videos.map(v => v.channel_id)).size,
        niche_count: new Set(videos.map(v => v.niche).filter(Boolean)).size,
        avg_multiplier: avgMult,
        score: scorePattern(videos),
        videos
      });
    }
  }
}
```

### ⚠️ Issue: Tier 2/3 Not Additive

**Description:**  
Tier 2 (per-channel clustering) and Tier 3 (cross-channel merging) reduce match rate from 30.4% to 28.7% instead of adding coverage.

**Root Cause:** Quality filter rejects some valid Tier 2/3 patterns  
**Solution:** Quality filter now skips Tier 1 patterns (fixed), but Tier 2/3 still filtered strictly  
**Potential Fix:** Relax quality bar for cross-channel patterns (2+ channels should auto-pass)

---

## Technical Debt

1. **Duplicate Pattern Objects:**  
   `patternDiscovery.js` uses both `fingerprint` and `pattern` fields for the same data. Should consolidate to `fingerprint` only.

2. **Function Naming Inconsistency:**  
   - `getMediumFingerprint()` vs `mediumFingerprint()` (export vs internal name confusion)
   - `getArchetype()` vs `detectArchetype()` (same issue)

3. **Missing Unit Tests:**  
   No test coverage for `patternDiscovery.js` or updated `formulaDetector.js`

4. **Performance:**  
   Discovery runs on every startup. Should cache patterns in DB or file for faster initialization.

---

## Future Enhancements

### 1. Manual Pattern Library

Create `server/manualPatterns.js` with high-value patterns:

```javascript
const MANUAL_PATTERNS = [
  // Imperative redirects
  { pattern: /^Stop (.+) — Do This Instead$/i, template: 'Stop [Action] — Do This Instead', score: 100 },
  { pattern: /^Don't (.+) — Do This Instead$/i, template: 'Don\'t [Action] — Do This Instead', score: 100 },
  
  // Authority reveals
  { pattern: /^(.+) Shares Everything (.+) Knows \((.+)\)$/i, template: '[Person] Shares Everything They Know (Interview)', score: 95 },
  
  // Free tools
  { pattern: /^Free (.+) on Your PC \(No (.+)\)$/i, template: 'Free [Tool] on Your PC (No [Constraints])', score: 90 },
  
  // Time compression
  { pattern: /^(\d+)\s*(?:Years?|Yrs?) of (.+) in (\d+)\s*(?:Hours?|Hrs?|Minutes?|Mins?)$/i, template: '[Years] of [Topic] in [Time]', score: 85 },
];
```

### 2. Niche-Specific Pattern Packs

Break patterns into niche-specific modules:

```
server/patterns/
├── cooking.js       — "we don't buy [X] anymore!", "just [X] over [X]"
├── tech.js          — "free [Tool] on your PC", "[Product] vs [Product]"
├── programming.js   — "how to [X] in [Language]", "[Framework] tutorial"
├── fitness.js       — "[Number] minutes [X] for [Body part]"
└── finance.js       — "[Amount] passive income", "[Number] [Investments] to [Goal]"
```

### 3. Pattern Performance Tracking

Add `formula_snapshots` table integration:
- Track pattern match rate over time
- Identify declining patterns
- Auto-retire patterns below performance threshold

### 4. Dynamic Pattern Discovery

Run discovery weekly and merge new patterns:
- Detect emerging patterns from new outliers
- Auto-promote patterns that cross channel/niche thresholds
- Sunset patterns that stop performing

---

## Files & Locations

**Project Root:** `~/clawd/youtube-title-analyzer/`

**Modified:**
- `server/formulaDetector.js` (23.8KB) — Tier 1 now uses discovery patterns
- `server/patternDiscovery.js` (16KB) — NEW: Hierarchical pattern discovery

**Created:**
- `scripts/validate-patterns.js` (8.4KB) — Comparison validation
- `scripts/test-discovery.js` (3.4KB) — Test harness
- `OVERNIGHT-REPORT-PATTERNS.md` (14.7KB) — Full report

**Database:**
- `data/outlier-scanner.db` — SQLite database (read-only access)
- Tables used: `outliers`, `channels`, `niches`

**Git:**
- Branch: `feature/title-tester`
- Commits:
  - `b5c75b0` - Phase 1-3: Hierarchical pattern discovery system
  - `1eb02cc` - Phase 4: Validation complete + overnight report

---

## Next Action Items

### For Main Agent:

1. **Review Report:** Read `OVERNIGHT-REPORT-PATTERNS.md`
2. **Decide Strategy:**  
   - Accept 28.7% match rate? → Done, close task
   - Want 40%+ hybrid? → Add manual patterns (2-4 hours)
   - Want 72% archetype fallback? → Enable archetype patterns (30 mins)

3. **If continuing:**
   - Create `server/manualPatterns.js` with 15-20 patterns
   - Re-run validation to measure new match rate
   - Update report with final numbers

### For Future Development:

1. **Add unit tests** for pattern discovery
2. **Cache discovered patterns** in DB for faster startup
3. **Create niche-specific pattern packs**
4. **Build pattern performance dashboard** (frontend)

---

**Session:** overnight-patterns-v2  
**Agent:** subagent:944d7b72-b551-4986-b729-dcf2c359f754  
**Completed:** Thu, 2026-02-12 22:20 GMT
