import React from 'react'
import TitleFlip from './TitleFlip'
import CTRMatrix from './CTRMatrix'
import PreProductionChecklist from './PreProductionChecklist'

const PackagingWorkflow = () => {
  return (
    <div style={{ marginTop: 40, marginBottom: 40 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: '#ffffff', margin: 0 }}>
          🎬 Packaging Strategy Workflow
        </h2>
        <span style={{
          background: '#10B98122',
          color: '#10B981',
          padding: '4px 10px',
          borderRadius: 6,
          fontSize: 12,
          fontWeight: 700,
        }}>
          NEW
        </span>
        <span style={{ fontSize: 12, color: '#888', fontWeight: 500 }}>
          From vidIQ, Paddy Galloway, Derral Eves research
        </span>
      </div>
      <p style={{ fontSize: 13, color: '#AAAAAA', marginBottom: 24, lineHeight: 1.6 }}>
        The complete workflow from pre-production to optimization. Use these frameworks to maximize CTR, 
        diagnose problems, and know exactly when to make changes.
      </p>

      <TitleFlip />
      <CTRMatrix />
      <PreProductionChecklist />
    </div>
  )
}

export default PackagingWorkflow
