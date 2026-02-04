import React from 'react';

// Lightweight Phrase Heatmap component (grid view).
// Shows phrases with intensity class based on score (caller provides data).

export default function PhraseHeatmap({phrases = []}) {
  // phrases: [{phrase: 'how to bake', score: 0.8}, ...]
  const max = phrases.reduce((m, p) => Math.max(m, p.score || 0), 0) || 1;
  return (
    <div className="phrase-heatmap" style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '8px'}}>
      {phrases.map((p, i) => {
        const intensity = Math.round(((p.score || 0) / max) * 4); // 0..4
        return (
          <div key={i} className={`phrase-cell intensity-${intensity}`} style={{padding: '10px', borderRadius: 6, background: `var(--heat-${intensity})`}}>
            <div style={{fontSize: '0.95rem', fontWeight: 600}}>{p.phrase}</div>
            <div style={{fontSize: '0.8rem', opacity: 0.8}}>{Math.round((p.score||0)*100)}%</div>
          </div>
        );
      })}
    </div>
  );
}
