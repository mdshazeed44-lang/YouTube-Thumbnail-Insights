import React, { useMemo } from 'react'
import { detectPatterns } from '../utils/patternDetector'

/**
 * Finds patterns that perform well in OTHER niches but are underused in the user's niche.
 * Requires outliers to have a `niche` or `channelName` field.
 */
const CrossNicheOpportunities = ({ outliers, userNiche }) => {
  const opportunities = useMemo(() => {
    if (!outliers || outliers.length < 4 || !userNiche) return []

    const lower = userNiche.toLowerCase()

    // Tag each outlier with its niche (from preset pack niche or inferred)
    const nicheTagged = outliers.map(o => ({
      ...o,
      niche: o.niche || 'Unknown',
    }))

    // Check if an outlier belongs to the user's niche
    const isUserNiche = (o) => {
      const n = (o.niche || '').toLowerCase()
      return lower.split(/\s+/).some(w => w.length > 2 && n.includes(w)) ||
             n.split(/\s+/).some(w => w.length > 2 && lower.includes(w))
    }

    const userOutliers = nicheTagged.filter(isUserNiche)
    const otherOutliers = nicheTagged.filter(o => !isUserNiche(o))

    if (otherOutliers.length < 3) return []

    // Detect patterns in other niches
    const otherPatterns = detectPatterns(otherOutliers)
    // Detect patterns in user's niche (if any)
    const userPatterns = detectPatterns(userOutliers)
    const userPatternKeys = new Set(userPatterns.map(p => p.key))

    // Find patterns with avg multiplier > 4x in other niches, underused in user's niche
    const results = []
    for (const pattern of otherPatterns) {
      if (pattern.avgMultiplier < 4) continue

      const inUserNiche = userPatternKeys.has(pattern.key)
      const userCount = inUserNiche
        ? userPatterns.find(p => p.key === pattern.key)?.count || 0
        : 0

      // Untapped = 0-1 examples in user's niche
      if (userCount <= 1) {
        // Collect which niches use this pattern
        const niches = [...new Set(pattern.outliers.map(o => o.niche).filter(Boolean))]

        results.push({
          ...pattern,
          niches,
          userNicheCount: userCount,
        })
      }
    }

    return results.sort((a, b) => b.avgMultiplier - a.avgMultiplier).slice(0, 6)
  }, [outliers, userNiche])

  if (opportunities.length === 0) return null

  return (
    <div style={{ marginBottom: '32px' }}>
      <h2 style={{
        fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)',
        marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '10px',
      }}>
        🔮 Cross-Niche Opportunities
      </h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '20px' }}>
        Title formats crushing it in other niches but barely used in <strong style={{ color: 'var(--accent)' }}>{userNiche}</strong>
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {opportunities.map((opp) => (
          <div key={opp.key} style={{
            background: 'linear-gradient(135deg, #1a1a2e 0%, #1e1040 100%)',
            border: '1px solid #a855f740',
            borderRadius: '12px', padding: '18px',
          }}>
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
              gap: '12px', marginBottom: '10px',
            }}>
              <div>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px',
                }}>
                  <span style={{ fontSize: '20px' }}>{opp.icon}</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '16px' }}>
                    {opp.name}
                  </span>
                  <span style={{
                    background: '#fbbf2420', color: '#fbbf24',
                    padding: '2px 10px', borderRadius: '10px',
                    fontSize: '12px', fontWeight: 700,
                  }}>
                    🔮 Untapped
                  </span>
                </div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                  Works in <strong style={{ color: 'var(--text-primary)' }}>{opp.niches.join(', ')}</strong>
                  {opp.userNicheCount === 0
                    ? ` — not used in ${userNiche} yet`
                    : ` — only ${opp.userNicheCount} example in ${userNiche}`}
                </div>
              </div>
              <div style={{
                background: '#a855f720', color: 'var(--accent)',
                padding: '4px 12px', borderRadius: '8px',
                fontSize: '15px', fontWeight: 700, whiteSpace: 'nowrap',
              }}>
                avg {opp.avgMultiplier.toFixed(1)}x
              </div>
            </div>

            {/* Example titles */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginLeft: '28px' }}>
              {opp.outliers.slice(0, 3).map((o, i) => (
                <div key={i} style={{ fontSize: '13px', display: 'flex', gap: '8px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>•</span>
                  <span style={{ color: '#d1d5db' }}>"{o.title}"</span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '12px', flexShrink: 0 }}>
                    — {o.channelName} ({o.multiplier?.toFixed(1)}x)
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default CrossNicheOpportunities
