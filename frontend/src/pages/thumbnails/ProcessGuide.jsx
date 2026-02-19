import React, { useState } from 'react'
import RelatedTools from './RelatedTools'
import ProcessWorkflow from './ProcessWorkflow'
import ProcessTools from './ProcessTools'

const searchInput = {
  width: '100%',
  padding: '10px 14px 10px 36px',
  background: '#141416',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  color: '#EAEAF0',
  fontSize: 14,
  outline: 'none',
  marginBottom: 20,
  boxSizing: 'border-box',
}

export default function ProcessGuide() {
  const [search, setSearch] = useState('')

  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }}>
      <div style={{ position: 'relative' }}>
        <span style={{ position: 'absolute', left: 12, top: 10, fontSize: 16, color: '#5A5A64', pointerEvents: 'none' }}>🔍</span>
        <input
          type="text"
          placeholder="Search process steps, tools, tips..."
          style={searchInput}
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>
      <ProcessWorkflow search={search} />
      <ProcessTools search={search} />
      <RelatedTools links={[
        { tab: 'checklist', label: 'Pre-Publish Checklist', icon: '✅', reason: 'Streamline your process' },
        { tab: 'brief', label: 'Brief Generator', icon: '📋', reason: 'Start your process with a brief' },
        { tab: 'abtesting', label: 'A/B Testing Guide', icon: '🧪', reason: 'Test like MrBeast does' },
      ]} />
    </div>
  )
}
