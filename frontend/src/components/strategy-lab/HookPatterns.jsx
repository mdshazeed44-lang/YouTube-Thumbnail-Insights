import React from 'react'
import { HOOK_PATTERNS } from './shared/constants'

const HookPatternCard = ({ hook }) => {
  return (
    <div
      style={{
        background: '#181818',
        border: '1px solid #303030',
        borderRadius: 8,
        padding: 16,
        transition: 'all 0.2s ease',
        position: 'relative',
        overflow: 'hidden',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = '#212121'
        e.currentTarget.style.borderColor = hook.color
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = '#181818'
        e.currentTarget.style.borderColor = '#303030'
      }}
    >
      {/* Accent bar */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 2,
          background: hook.color,
        }}
      />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
        <span style={{ fontSize: 24, lineHeight: 1 }}>{hook.icon}</span>
        <div style={{ flex: 1 }}>
          <h4 style={{
            fontSize: 14,
            fontWeight: 700,
            color: '#ffffff',
            marginBottom: 4,
            fontFamily: "'Roboto', sans-serif",
          }}>
            {hook.pattern}
          </h4>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 }}>
            <span style={{ color: hook.color, fontWeight: 700 }}>
              {hook.views} views
            </span>
            <span style={{ color: '#666' }}>•</span>
            <span style={{ color: '#888' }}>{hook.category}</span>
          </div>
        </div>
      </div>

      {/* Example */}
      <div style={{
        background: '#121212',
        border: `1px solid ${hook.color}33`,
        borderRadius: 6,
        padding: 10,
        marginBottom: 8,
      }}>
        <div style={{ fontSize: 11, color: '#888', marginBottom: 4 }}>Example:</div>
        <div style={{
          fontSize: 12,
          color: '#ffffff',
          lineHeight: 1.4,
          fontStyle: 'italic',
        }}>
          "{hook.example}"
        </div>
      </div>

      {/* When to use */}
      <div>
        <div style={{ fontSize: 11, color: hook.color, fontWeight: 700, marginBottom: 4 }}>
          When to Use:
        </div>
        <div style={{ fontSize: 12, color: '#AAAAAA', lineHeight: 1.4 }}>
          {hook.whenToUse}
        </div>
      </div>
    </div>
  )
}

const HookPatterns = () => {
  const categories = ['FOMO & Curiosity', 'Personal Journey', 'Value Delivery', 'Authority', 'Comparison']

  return (
    <div style={{ marginBottom: 40 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <h2 style={{
          fontSize: 20,
          fontWeight: 700,
          color: '#ffffff',
          margin: 0,
        }}>
          🎣 Viral Hook Pattern Library
        </h2>
        <span style={{
          fontSize: 12,
          color: '#888',
          fontWeight: 500,
        }}>
          From vidIQ research - 18 proven opening lines
        </span>
      </div>
      <p style={{
        fontSize: 13,
        color: '#AAAAAA',
        marginBottom: 20,
        lineHeight: 1.6,
      }}>
        The first 3-8 seconds of your video determine retention. These 18 hook patterns have generated 
        over 200M views combined. Use them to grab attention instantly.
      </p>

      {/* Category filters */}
      <div style={{ marginBottom: 20 }}>
        {['All', ...categories].map(cat => (
          <button
            key={cat}
            onClick={() => {
              const section = document.getElementById(`hooks-${cat.toLowerCase().replace(/\s+/g, '-')}`)
              if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }}
            style={{
              background: '#181818',
              border: '1px solid #303030',
              borderRadius: 6,
              padding: '8px 14px',
              marginRight: 8,
              marginBottom: 8,
              fontSize: 12,
              color: '#AAAAAA',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#212121'
              e.currentTarget.style.borderColor = '#B58AF6'
              e.currentTarget.style.color = '#ffffff'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#181818'
              e.currentTarget.style.borderColor = '#303030'
              e.currentTarget.style.color = '#AAAAAA'
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Hook patterns by category */}
      {categories.map(category => {
        const categoryHooks = HOOK_PATTERNS.filter(h => h.category === category)
        const categoryColor = categoryHooks[0]?.color || '#B58AF6'
        
        return (
          <div 
            key={category} 
            id={`hooks-${category.toLowerCase().replace(/\s+/g, '-')}`}
            style={{ marginBottom: 24 }}
          >
            <h3 style={{
              fontSize: 16,
              fontWeight: 700,
              color: categoryColor,
              marginBottom: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}>
              {category}
              <span style={{ fontSize: 11, color: '#888', fontWeight: 500 }}>
                ({categoryHooks.length} patterns)
              </span>
            </h3>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 12,
            }}>
              {categoryHooks.map(hook => (
                <HookPatternCard key={hook.id} hook={hook} />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default HookPatterns
