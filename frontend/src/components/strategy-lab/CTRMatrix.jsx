import React from 'react'

const CTRMatrix = () => {
  const scenarios = [
    {
      title: 'High Impressions + Low CTR',
      problem: 'People see your video but don\'t click',
      fix: 'Packaging (Title + Thumbnail)',
      color: '#FF0000',
      solutions: [
        'Test new thumbnail with emotional face',
        'Try curiosity-driven title formula',
        'Add specific numbers to title',
        'Ensure mobile readability'
      ]
    },
    {
      title: 'Low Impressions + High CTR',
      problem: 'Great packaging, but YouTube isn\'t showing it',
      fix: 'SEO (Keywords + Description)',
      color: '#f59e0b',
      solutions: [
        'Add search keywords to title',
        'Optimize description with keywords',
        'Use relevant tags',
        'Consider title flip strategy'
      ]
    },
    {
      title: 'High CTR + Low AVD',
      problem: 'Misleading packaging - people click but bounce',
      fix: 'Accuracy (Match Promise)',
      color: '#a78bfa',
      solutions: [
        'Ensure title matches content',
        'Deliver on thumbnail promise',
        'Improve hook (first 30 seconds)',
        'Don\'t over-promise'
      ]
    },
    {
      title: 'Good CTR + Good AVD',
      problem: 'Video is performing well',
      fix: 'Document & Replicate',
      color: '#10B981',
      solutions: [
        'Save title/thumbnail formula',
        'Note what worked (pattern library)',
        'Replicate framework in future videos',
        'Test minor variations'
      ]
    }
  ]

  const benchmarks = [
    { range: 'Below 5%:', label: 'Weak packaging', color: '#FF0000' },
    { range: '5-8%:', label: 'Average', color: '#f59e0b' },
    { range: '8-12%:', label: 'Good', color: '#3ea6ff' },
    { range: 'Above 12%:', label: 'Excellent', color: '#10B981' }
  ]

  return (
    <div style={{
      background: '#181818',
      border: '1px solid #303030',
      borderRadius: 12,
      padding: 24,
      marginBottom: 24,
    }}>
      <h3 style={{
        fontSize: 18,
        fontWeight: 700,
        color: '#ffffff',
        marginBottom: 8,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
      }}>
        <span>🎯</span> CTR Decision Matrix
        <span style={{
          fontSize: 11,
          background: '#f59e0b22',
          color: '#f59e0b',
          padding: '2px 8px',
          borderRadius: 4,
          fontWeight: 600,
        }}>
          Diagnostic Tool
        </span>
      </h3>
      <p style={{ fontSize: 13, color: '#AAAAAA', marginBottom: 20, lineHeight: 1.6 }}>
        Not sure what's wrong? Use this matrix to diagnose the problem and know exactly what to fix.
      </p>

      {/* Decision grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: 16,
      }}>
        {scenarios.map((scenario, idx) => (
          <div key={idx} style={{
            background: `${scenario.color}11`,
            border: `2px solid ${scenario.color}`,
            borderRadius: 10,
            padding: 16,
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 12,
            }}>
              <div style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: scenario.color,
              }} />
              <div style={{ fontSize: 14, fontWeight: 700, color: '#ffffff' }}>
                {scenario.title}
              </div>
            </div>
            <div style={{
              fontSize: 12,
              color: '#AAAAAA',
              marginBottom: 10,
              lineHeight: 1.5,
            }}>
              <strong style={{ color: scenario.color }}>
                {idx === 3 ? 'Status:' : 'Problem:'}
              </strong> {scenario.problem}
            </div>
            <div style={{
              background: '#12121288',
              borderRadius: 6,
              padding: 10,
            }}>
              <div style={{ fontSize: 11, color: scenario.color, fontWeight: 700, marginBottom: 6 }}>
                {idx === 3 ? 'STRATEGY:' : 'FIX:'} {scenario.fix}
              </div>
              <ul style={{
                fontSize: 12,
                color: '#AAAAAA',
                margin: 0,
                paddingLeft: 16,
                lineHeight: 1.6,
              }}>
                {scenario.solutions.map((sol, i) => (
                  <li key={i}>{sol}</li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>

      {/* Benchmark reference */}
      <div style={{
        marginTop: 16,
        background: '#12121288',
        border: '1px solid #303030',
        borderRadius: 8,
        padding: 12,
      }}>
        <div style={{ fontSize: 12, color: '#888', marginBottom: 8 }}>
          <strong>CTR Benchmarks:</strong>
        </div>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 12,
          fontSize: 12,
        }}>
          {benchmarks.map((bench, idx) => (
            <div key={idx}>
              <span style={{ color: bench.color, fontWeight: 700 }}>{bench.range}</span>{' '}
              <span style={{ color: '#AAAAAA' }}>{bench.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default CTRMatrix
