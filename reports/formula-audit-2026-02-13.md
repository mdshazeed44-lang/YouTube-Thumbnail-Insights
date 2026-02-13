# Formula Data Quality Audit
**Date:** 2026-02-13  
**API Endpoint:** http://localhost:3847/api/title-formulas

## Detailed Formula Analysis

```
  [1ch                 ] "We [THING]" — 31.8x, 4 vids, 1 ch
  [1ch, <3vids         ] "[THING] short" — 26.0x, 2 vids, 1 ch
  [1ch                 ] "[THING] in just [DURATION]" — 21.2x, 3 vids, 1 ch
  [1ch                 ] "Not [THING] this [THING]" — 18.4x, 3 vids, 1 ch
  [1ch                 ] "[THING] you learn this [THING] you will never [THING] [NUMBER]" — 17.6x, 3 vids, 1 ch
  [1ch                 ] "[NUMBER] [THING] to start [THING] [NUMBER]" — 10.8x, 6 vids, 1 ch
  [1ch                 ] "[THING] the old [THING]" — 16.1x, 3 vids, 1 ch
  [1ch, <3vids         ] "No [THING] the [THING] and [THING]" — 15.1x, 2 vids, 1 ch
  [1ch                 ] "Not [THING] this [THING] into [THING] you will be [THING] at the results" — 9.4x, 5 vids, 1 ch
  [1ch                 ] "No [THING] don t [THING] your old [THING]" — 10.8x, 4 vids, 1 ch
  [1ch                 ] "[NUMBER] best [THING] to grow [THING]" — 7.6x, 5 vids, 1 ch
  [1ch                 ] "[THING] vs [THING]" — 7.0x, 3 vids, 1 ch
  [1ch, <3vids         ] "Easy [THING] to make at [THING]" — 6.4x, 2 vids, 1 ch
  [1ch, <3vids         ] "I [THING] with [THING] this every [THING] simple [THING]" — 5.7x, 2 vids, 1 ch
  [1ch, <3vids         ] "The best [THING] [NUMBER]" — 4.1x, 2 vids, 1 ch
```

## Audit Summary

| Metric | Count | Percentage |
|--------|-------|------------|
| **Total formulas** | 15 | 100% |
| **Single channel only** | 15/15 | 100% |
| **3+ consecutive slots (unreadable)** | 0/15 | 0% |
| **Under 3 proof videos** | 5/15 | 33% |
| **Fails ALL three checks (weak)** | 0/15 | 0% |

## Quality Flags

- **1ch**: Formula appears in only one channel (may be channel-specific, not universal)
- **3+slots**: Three or more consecutive placeholder slots (reduces readability)
- **<3vids**: Fewer than 3 proof videos (weak statistical evidence)

## Key Findings

- ✅ **No unreadable formulas**: Zero formulas with 3+ consecutive slots
- ⚠️ **100% single-channel**: All 15 formulas appear in only one channel, suggesting they may be channel-specific rather than universal patterns
- ⚠️ **33% weak evidence**: 5 formulas have fewer than 3 proof videos
- ✅ **No critically weak formulas**: Zero formulas fail all three quality checks
