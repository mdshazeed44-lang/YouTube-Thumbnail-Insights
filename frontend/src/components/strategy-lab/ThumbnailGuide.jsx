import React from 'react'
import { THUMBNAIL_PSYCHOLOGY } from './shared/constants'
import { ColorPaletteCard, FaceEmotionCard, CompositionRuleCard } from './ThumbnailCards'

const ThumbnailGuide = () => {
  return (
    <div style={{ marginTop: 40, marginBottom: 40 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: '#ffffff', margin: 0 }}>
          🎨 Thumbnail Psychology Guide
        </h2>
        <span style={{ fontSize: 12, color: '#888', fontWeight: 500 }}>
          From ThumbnailTest, Derral Eves, vidIQ research
        </span>
      </div>
      <p style={{ fontSize: 13, color: '#AAAAAA', marginBottom: 24, lineHeight: 1.6 }}>
        Viewers decide whether to watch within <strong style={{ color: '#FF0000' }}>3 seconds</strong>. 
        Your thumbnail must grab attention, raise curiosity, and communicate clearly. Here's the science.
      </p>

      {/* Color Theory Section */}
      <div style={{ marginBottom: 32 }}>
        <h3 style={{
          fontSize: 18,
          fontWeight: 700,
          color: '#ffffff',
          marginBottom: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}>
          <span>🌈</span> Color Theory That Converts
        </h3>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: 16,
        }}>
          {THUMBNAIL_PSYCHOLOGY.colors.map((color, idx) => (
            <ColorPaletteCard key={idx} colorInfo={color} />
          ))}
        </div>
      </div>

      {/* Face Psychology Section */}
      <div style={{ marginBottom: 32 }}>
        <h3 style={{
          fontSize: 18,
          fontWeight: 700,
          color: '#ffffff',
          marginBottom: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}>
          <span>😲</span> The Power of Human Faces
        </h3>
        <div style={{
          background: '#FF000011',
          border: '1px solid #FF000033',
          borderRadius: 8,
          padding: 12,
          marginBottom: 16,
          fontSize: 13,
          color: '#AAAAAA',
          lineHeight: 1.5,
        }}>
          <strong style={{ color: '#FF0000' }}>⚠️ Critical Warning:</strong> Misleading viewers with fake emotions 
          damages trust and long-term CTR. The emotion must match your video content.
        </div>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: 16,
        }}>
          {THUMBNAIL_PSYCHOLOGY.faces.map((face, idx) => (
            <FaceEmotionCard key={idx} face={face} />
          ))}
        </div>
      </div>

      {/* Composition Rules Section */}
      <div style={{ marginBottom: 32 }}>
        <h3 style={{
          fontSize: 18,
          fontWeight: 700,
          color: '#ffffff',
          marginBottom: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}>
          <span>📐</span> Composition Rules
        </h3>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: 16,
        }}>
          {THUMBNAIL_PSYCHOLOGY.composition.map((rule, idx) => (
            <CompositionRuleCard key={idx} rule={rule} />
          ))}
        </div>
      </div>

      {/* The 3-Second Test */}
      <div style={{
        background: 'linear-gradient(135deg, #FF0000 0%, #FF006644 100%)',
        border: '1px solid #FF0000',
        borderRadius: 12,
        padding: 24,
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 36, marginBottom: 12 }}>⏱️</div>
        <h3 style={{ fontSize: 20, fontWeight: 700, color: '#ffffff', marginBottom: 12 }}>
          The 3-Second Test
        </h3>
        <p style={{
          fontSize: 14,
          color: '#ffffff',
          lineHeight: 1.6,
          maxWidth: 600,
          margin: '0 auto 16px',
        }}>
          Show your thumbnail to a stranger for 3 seconds. Can they tell you what the video is about?
        </p>
        <div style={{ fontSize: 13, color: '#ffffff', fontWeight: 600 }}>
          If not → redesign. This is the universal test from Derral Eves, Paddy Galloway, and Colin & Samir.
        </div>
      </div>
    </div>
  )
}

export default ThumbnailGuide
