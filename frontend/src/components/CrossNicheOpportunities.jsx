import React, { useMemo, useEffect, useState } from 'react'
import { detectPatterns } from '../utils/patternDetector'

/**
 * Finds patterns that perform well in OTHER niches but are underused in the user's niche.
 * Auto-selects a default niche if userNiche is not provided.
 */
const CrossNicheOpportunities = ({ outliers, userNiche: propUserNiche }) => {
  const [displayNiche, setDisplayNiche] = useState(propUserNiche || '')

  // Auto-select niche if not provided
  useEffect(() => {
    if (!propUserNiche && outliers && outliers.length > 0) {
      // Find the niche with the most outliers or gaps
      const nicheCounts = {}
      outliers.forEach(o => {
        const niche = o.niche || o.niche_id || 'Unknown'
        nicheCounts[niche] = (nicheCounts[niche] || 0) + 1
      })
      
      // Pick the niche with most representation
      const topNiche = Object.entries(nicheCounts)
        .sort((a, b) => b[1] - a[1])[0]?.[0]
      
      if (topNiche && topNiche !== 'Unknown') {
        setDisplayNiche(topNiche)
      }
    } else if (propUserNiche) {
      setDisplayNiche(propUserNiche)
    }
  }, [propUserNiche, outliers])

  const opportunities = useMemo(() => {
    if (!outliers || outliers.length < 4 || !displayNiche) return []

    const lower = displayNiche.toLowerCase()

    // Tag each outlier with its niche
    const nicheTagged = outliers.map(o => ({
      ...o,
      niche: o.niche || o.niche_id || 'Unknown',
    }))

    // Check if an outlier belongs to the display niche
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
    // Detect patterns in user's niche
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
  }, [outliers, displayNiche])

  if (opportunities.length === 0) {
    // Show a helpful message if no opportunities but niche is selected
    if (displayNiche && outliers && outliers.length > 0) {
      return (
        <div style={{ marginBottom: '32px' }}>
          <h2 style={{
            fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)',
            marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '10px',
          }}>
            🔮 Cross-Niche Opportunities
          </h2>
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: '12px',
            padding: '24px',
            textAlign: 'center',
          }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>✨</div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
              No untapped cross-niche patterns found for <strong style={{ color: 'var(--accent)' }}>{displayNiche}</strong>
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: 8 }}>
              This means you're already leveraging the best patterns from other niches!
            </p>
          </div>
        </div>
      )
    }
    return null
  }

  return (
    <div style={{ marginBottom: '32px' }}>
      <h2 style={{
        fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)',
        marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '10px',
      }}>
        🔮 Cross-Niche Opportunities
      </h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '20px' }}>
        Title formats crushing it in other niches but barely used in <strong style={{ color: 'var(--accent)' }}>{displayNiche}</strong>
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
                    ? ` — not used in ${displayNiche} yet`
                    : ` — only ${opp.userNicheCount} example in ${displayNiche}`}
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
