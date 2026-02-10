import React, { useMemo } from 'react'

/**
 * Analyzes punctuation, capitalization, and other micro-patterns
 * in outlier titles and shows the highest-performing styles.
 */
const TitleInsights = ({ outliers }) => {
  const insights = useMemo(() => {
    if (!outliers || outliers.length < 5) return null

    // --- Punctuation analysis ---
    const punctGroups = { 'Question ?': [], 'Ellipsis ...': [], 'Exclamation !': [], 'Dash — /': [], 'No ending punct': [] }
    outliers.forEach(o => {
      const t = o.title.trim()
      if (t.endsWith('?')) punctGroups['Question ?'].push(o)
      else if (t.endsWith('...') || t.endsWith('…')) punctGroups['Ellipsis ...'].push(o)
      else if (t.endsWith('!')) punctGroups['Exclamation !'].push(o)
      else if (/[—\-–|:]/.test(t)) punctGroups['Dash — /'].push(o)
      else punctGroups['No ending punct'].push(o)
    })

    const punctStats = Object.entries(punctGroups)
      .filter(([, items]) => items.length >= 2)
      .map(([name, items]) => ({
        name,
        count: items.length,
        avgMult: parseFloat((items.reduce((s, o) => s + o.multiplier, 0) / items.length).toFixed(1)),
      }))
      .sort((a, b) => b.avgMult - a.avgMult)

    // --- Capitalization analysis ---
    const capGroups = { 'ALL CAPS': [], 'Title Case': [], 'Sentence case': [], 'Mixed (partial CAPS)': [] }
    outliers.forEach(o => {
      const t = o.title
      const words = t.split(/\s+/)
      const allCapsWords = words.filter(w => w.length > 2 && w === w.toUpperCase() && /[A-Z]/.test(w))
      
      if (allCapsWords.length === words.length) capGroups['ALL CAPS'].push(o)
      else if (allCapsWords.length >= 1) capGroups['Mixed (partial CAPS)'].push(o)
      else if (words.every(w => /^[A-Z]/.test(w) || w.length <= 3)) capGroups['Title Case'].push(o)
      else capGroups['Sentence case'].push(o)
    })

    const capStats = Object.entries(capGroups)
      .filter(([, items]) => items.length >= 2)
      .map(([name, items]) => ({
        name,
        count: items.length,
        avgMult: parseFloat((items.reduce((s, o) => s + o.multiplier, 0) / items.length).toFixed(1)),
      }))
      .sort((a, b) => b.avgMult - a.avgMult)

    return { punctStats, capStats }
  }, [outliers])

  if (!insights) return null

  const InsightRow = ({ label, value, count, best }) => (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '8px 12px',
      background: best ? '#a855f715' : 'transparent',
      borderRadius: '6px',
    }}>
      <span style={{ color: '#d1d5db', fontSize: '13px' }}>
        {best && '🏆 '}{label}
        <span style={{ color: 'var(--text-muted)', marginLeft: '6px' }}>({count})</span>
      </span>
      <span style={{
        color: best ? 'var(--accent)' : 'var(--text-secondary)',
        fontWeight: 700, fontSize: '14px',
      }}>
        {value}x avg
      </span>
    </div>
  )

  return (
    <div style={{
      display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '24px',
    }}>
      {/* Punctuation */}
      {insights.punctStats.length > 0 && (
        <div style={{
          background: 'var(--bg-card)', border: '1px solid var(--border-default)',
          borderRadius: '10px', padding: '16px',
        }}>
          <h3 style={{ color: 'var(--text-primary)', fontSize: '15px', fontWeight: 700, marginBottom: '10px' }}>
            ✏️ Ending Punctuation
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {insights.punctStats.map((s, i) => (
              <InsightRow key={s.name} label={s.name} value={s.avgMult} count={s.count} best={i === 0} />
            ))}
          </div>
        </div>
      )}

      {/* Capitalization */}
      {insights.capStats.length > 0 && (
        <div style={{
          background: 'var(--bg-card)', border: '1px solid var(--border-default)',
          borderRadius: '10px', padding: '16px',
        }}>
          <h3 style={{ color: 'var(--text-primary)', fontSize: '15px', fontWeight: 700, marginBottom: '10px' }}>
            🔤 Capitalization Style
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {insights.capStats.map((s, i) => (
              <InsightRow key={s.name} label={s.name} value={s.avgMult} count={s.count} best={i === 0} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default TitleInsights
