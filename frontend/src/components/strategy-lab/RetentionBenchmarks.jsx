import React from 'react'

const RetentionBenchmarks = () => {
  const benchmarks = [
    {
      timeframe: '0-30 seconds',
      target: '85-95%',
      critical: 'Hook must land immediately',
      tactics: [
        'Bold opening claim or question',
        'Visual hook in first 3 seconds',
        'Tease the payoff without giving it away',
        'Set clear expectations',
      ],
    },
    {
      timeframe: '30 sec - 2 min',
      target: '60-75%',
      critical: 'Prove you\'re worth their time',
      tactics: [
        'Deliver on your opening promise quickly',
        'Pattern interrupt every 15-20 seconds',
        'Build momentum with pacing',
        'Show progress toward the payoff',
      ],
    },
    {
      timeframe: '2-5 minutes',
      target: '45-60%',
      critical: 'Maintain engagement through the valley',
      tactics: [
        'Layer in secondary hooks',
        'Use callbacks to earlier moments',
        'Introduce stakes or conflict',
        'Tease upcoming reveals',
      ],
    },
    {
      timeframe: '5-10 minutes',
      target: '35-50%',
      critical: 'Committed viewers only',
      tactics: [
        'Deliver major value moments',
        'Build toward the climax',
        'Use callbacks to title/thumbnail',
        'Reward patience with depth',
      ],
    },
    {
      timeframe: '10+ minutes',
      target: '25-40%',
      critical: 'Superfans and completionists',
      tactics: [
        'Deliver the ultimate payoff',
        'Easter eggs and bonuses',
        'Strong CTA (like/comment/subscribe)',
        'Set up next video',
      ],
    },
  ]

  const signals = [
    {
      emoji: '🔴',
      indicator: 'Massive drop at 0-10s',
      meaning: 'Title/thumbnail mismatch or weak hook',
      fix: 'Open with the exact promise from your title',
    },
    {
      emoji: '🟡',
      indicator: 'Steady decline (no valleys)',
      meaning: 'Predictable pacing, no surprises',
      fix: 'Add pattern interrupts every 20-30 seconds',
    },
    {
      emoji: '🟢',
      indicator: 'Spike at specific timestamp',
      meaning: 'Highly rewatchable or shareable moment',
      fix: 'Create more moments like this; consider clipping it',
    },
    {
      emoji: '🔴',
      indicator: 'Cliff at 50% mark',
      meaning: 'You ran out of value or broke a promise',
      fix: 'Deliver your best content earlier; don\'t save it for the end',
    },
    {
      emoji: '🟢',
      indicator: 'High average view duration',
      meaning: 'Strong satisfaction — content matches expectations',
      fix: 'Double down on this format/topic/style',
    },
  ]

  return (
    <div style={{ marginTop: 32 }}>
      <div style={{
        padding: '20px 24px',
        background: '#1B1B1F',
        borderRadius: '8px 8px 0 0',
        borderBottom: '2px solid #B58AF6',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ fontSize: 28 }}>📊</div>
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 700, color: '#ffffff', margin: 0 }}>
              Retention Benchmarks
            </h2>
            <p style={{ fontSize: 13, color: '#AAAAAA', margin: '4px 0 0 0' }}>
              What retention curves should look like at each stage
            </p>
          </div>
        </div>
      </div>

      <div style={{
        padding: 24,
        background: '#141416',
        borderRadius: '0 0 8px 8px',
      }}>
        {/* Benchmarks by Timeframe */}
        <div style={{ marginBottom: 32 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#ffffff', marginBottom: 16 }}>
            Retention Targets by Timeframe
          </h3>
          <div style={{ display: 'grid', gap: 16 }}>
            {benchmarks.map((bench, idx) => (
              <div
                key={idx}
                style={{
                  padding: 16,
                  background: '#1B1B1F',
                  borderRadius: 8,
                  border: '1px solid #2A2A2E',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#ffffff' }}>
                    {bench.timeframe}
                  </div>
                  <div style={{
                    fontSize: 15,
                    fontWeight: 800,
                    color: '#B58AF6',
                    background: '#B58AF622',
                    padding: '4px 12px',
                    borderRadius: 6,
                  }}>
                    {bench.target}
                  </div>
                </div>
                <div style={{ fontSize: 13, color: '#CCCCCC', marginBottom: 12, fontStyle: 'italic' }}>
                  {bench.critical}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {bench.tactics.map((tactic, i) => (
                    <div key={i} style={{ fontSize: 13, color: '#AAAAAA', display: 'flex', gap: 8 }}>
                      <span style={{ color: '#666666' }}>•</span>
                      <span>{tactic}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Warning Signals */}
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#ffffff', marginBottom: 16 }}>
            What Your Retention Graph Is Telling You
          </h3>
          <div style={{ display: 'grid', gap: 12 }}>
            {signals.map((signal, idx) => (
              <div
                key={idx}
                style={{
                  padding: 14,
                  background: '#1B1B1F',
                  borderRadius: 8,
                  border: '1px solid #2A2A2E',
                  display: 'grid',
                  gridTemplateColumns: '32px 1fr',
                  gap: 12,
                  alignItems: 'start',
                }}
              >
                <div style={{ fontSize: 20, textAlign: 'center' }}>{signal.emoji}</div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#ffffff', marginBottom: 4 }}>
                    {signal.indicator}
                  </div>
                  <div style={{ fontSize: 13, color: '#AAAAAA', marginBottom: 6 }}>
                    <strong style={{ color: '#CCCCCC' }}>Meaning:</strong> {signal.meaning}
                  </div>
                  <div style={{ fontSize: 13, color: '#AAAAAA' }}>
                    <strong style={{ color: '#CCCCCC' }}>Fix:</strong> {signal.fix}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pro Tip */}
        <div style={{
          marginTop: 24,
          padding: 16,
          background: '#B58AF611',
          border: '1px solid #B58AF633',
          borderRadius: 8,
        }}>
          <div style={{ fontSize: 13, color: '#CCCCCC', lineHeight: 1.6 }}>
            <strong style={{ color: '#B58AF6' }}>Pro Tip:</strong> Compare your retention graph to your
            best-performing videos in the same niche. Your goal isn't to hit universal benchmarks — it's
            to match or beat <em>your own</em> top performers. Every niche has different retention curves.
          </div>
        </div>
      </div>
    </div>
  )
}

export default RetentionBenchmarks
