const accent = '#B58AF6'

export const card = {
  background: '#1B1B1F',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '24px',
  marginBottom: 20,
}

export const sectionTitle = {
  fontSize: 20,
  fontWeight: 700,
  color: '#EAEAF0',
  margin: '0 0 16px 0',
  display: 'flex',
  alignItems: 'center',
  gap: 10,
}

export const quoteBox = {
  background: 'rgba(181,138,246,0.06)',
  borderLeft: `3px solid ${accent}`,
  padding: '12px 16px',
  margin: '12px 0',
  borderRadius: 2,
  color: '#EAEAF0',
  fontSize: 14,
  lineHeight: 1.6,
  fontStyle: 'italic',
}

export const sourceTag = {
  color: '#5A5A64',
  fontSize: 12,
  fontStyle: 'italic',
}

export const tabRow = {
  display: 'flex',
  gap: 0,
  marginBottom: 24,
  borderBottom: '1px solid #2A2A30',
}

export const tabStyle = (active) => ({
  padding: '10px 20px',
  cursor: 'pointer',
  color: active ? accent : '#8A8A94',
  borderBottom: active ? `2px solid ${accent}` : '2px solid transparent',
  fontWeight: active ? 700 : 500,
  fontSize: 14,
  background: 'none',
  border: 'none',
  borderBottomWidth: 2,
  borderBottomStyle: 'solid',
  borderBottomColor: active ? accent : 'transparent',
  transition: 'all 0.2s',
})

export const statBox = {
  background: 'rgba(181,138,246,0.08)',
  borderRadius: 2,
  padding: '16px',
  textAlign: 'center',
  flex: 1,
  minWidth: 140,
}

export const statNum = {
  fontSize: 28,
  fontWeight: 700,
  color: accent,
  margin: 0,
}

export const statLabel = {
  fontSize: 12,
  color: '#8A8A94',
  margin: '4px 0 0 0',
}

export const tipCard = (color = accent) => ({
  background: '#141416',
  border: `1px solid ${color}33`,
  borderRadius: 2,
  padding: '16px',
  marginBottom: 12,
})

export const tipTitle = {
  fontSize: 15,
  fontWeight: 700,
  color: '#EAEAF0',
  margin: '0 0 8px 0',
}

export const tipText = {
  fontSize: 13,
  color: '#B0B0BA',
  margin: 0,
  lineHeight: 1.6,
}

export const checkItem = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: 8,
  marginBottom: 8,
  fontSize: 13,
  color: '#B0B0BA',
  lineHeight: 1.5,
}

export const sizeDemo = (w, h) => ({
  width: w,
  height: h,
  background: '#2A2A30',
  borderRadius: 2,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: '#5A5A64',
  fontSize: 10,
  flexShrink: 0,
})

export const TABS = ['📱 Mobile', '🖥️ Desktop', '📺 TV', '🎬 Shorts', '🌙 Dark Mode', '🔍 Surfaces']
