import React from 'react'

const QuickTips = () => {
  const tips = [
    {
      title: 'Numbers Beat Vague Claims',
      description: '"4 habits" beats "some habits" • "20+ hours" beats "lots of time" • +36% higher CTR',
      color: '#FF0000'
    },
    {
      title: 'Problem-First, Solution-Second',
      description: '"Why your videos get no views" beats "YouTube algorithm explained" - people search for pain',
      color: '#3ea6ff'
    },
    {
      title: 'The Title Flip Strategy',
      description: 'Launch with curiosity → flip to SEO after 48-72 hours → captures both Browse and Search traffic',
      color: '#10B981'
    }
  ]

  return (
    <div style={{
      background: '#181818',
      border: '1px solid #303030',
      borderRadius: 12,
      padding: 24,
      marginBottom: 32,
    }}>
      <h3 style={{
        fontSize: 18,
        fontWeight: 700,
        color: '#ffffff',
        marginBottom: 16,
      }}>
        💡 Quick Tips
      </h3>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: 16,
      }}>
        {tips.map((tip, idx) => (
          <div key={idx}>
            <div style={{ fontSize: 14, fontWeight: 600, color: tip.color, marginBottom: 6 }}>
              {tip.title}
            </div>
            <div style={{ fontSize: 13, color: '#AAAAAA', lineHeight: 1.5 }}>
              {tip.description}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default QuickTips
