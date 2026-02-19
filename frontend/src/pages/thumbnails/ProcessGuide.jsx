import React from 'react'
import RelatedTools from './RelatedTools'
import ProcessWorkflow from './ProcessWorkflow'
import ProcessTools from './ProcessTools'

export default function ProcessGuide() {
  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }}>
      <ProcessWorkflow />
      <ProcessTools />
      <RelatedTools links={[
        { tab: 'checklist', label: 'Pre-Publish Checklist', icon: '✅', reason: 'Streamline your process' },
        { tab: 'brief', label: 'Brief Generator', icon: '📋', reason: 'Start your process with a brief' },
        { tab: 'abtesting', label: 'A/B Testing Guide', icon: '🧪', reason: 'Test like MrBeast does' },
      ]} />
    </div>
  )
}
