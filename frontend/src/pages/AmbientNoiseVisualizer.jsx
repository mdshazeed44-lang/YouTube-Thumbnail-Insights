import React, { useState, useEffect } from 'react'

const keyframesCSS = `
@keyframes pulse {
  0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.8; }
  50% { transform: translate(-50%, -50%) scale(1.1); opacity: 0.6; }
}
@keyframes float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  33% { transform: translateY(-30px) rotate(2deg); }
  66% { transform: translateY(15px) rotate(-1deg); }
}
@keyframes visualizer-slider::-webkit-slider-thumb {
  appearance: none;
}

.vis-slider {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 2px;
  background: #D6D6D6;
  outline: none;
  border-radius: 1px;
  cursor: pointer;
}
.vis-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #000000;
  cursor: pointer;
}
.vis-slider::-moz-range-thumb {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #000000;
  border: none;
  cursor: pointer;
}
.vis-slider::-webkit-slider-runnable-track {
  height: 2px;
  border-radius: 1px;
}
.vis-slider::-moz-range-track {
  height: 2px;
  background: #D6D6D6;
  border-radius: 1px;
}

@media (min-width: 1440px) {
  .vis-container {
    border-radius: 16px !important;
    box-shadow: 0 8px 32px rgba(0,0,0,0.08) !important;
  }
}
`

const AmbientNoiseVisualizer = () => {
  const [complexity, setComplexity] = useState(75)
  const [smoothing, setSmoothing] = useState(40)

  useEffect(() => {
    const style = document.createElement('style')
    style.textContent = keyframesCSS
    document.head.appendChild(style)
    return () => document.head.removeChild(style)
  }, [])

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100%',
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      WebkitFontSmoothing: 'antialiased',
    }}>
      <div
        className="vis-container"
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 380px',
          maxWidth: 1400,
          width: '100%',
          maxHeight: 900,
          height: 700,
          background: '#E5E5E5',
          overflow: 'hidden',
          borderRadius: 0,
        }}
      >
        {/* Left: Visualizer Panel */}
        <div style={{
          background: '#DDDDDD',
          display: 'flex',
          flexDirection: 'column',
          padding: 32,
          position: 'relative',
          overflow: 'hidden',
        }}>
          <div style={{
            flex: 1,
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            {/* Green rectangle */}
            <div style={{
              position: 'absolute',
              width: 150,
              height: 400,
              background: '#9EF0BA',
              top: '20%',
              left: '20%',
              mixBlendMode: 'multiply',
              animation: 'float 6s ease-in-out infinite',
            }} />
            {/* Black circle */}
            <div style={{
              position: 'absolute',
              width: 300,
              height: 300,
              borderRadius: '50%',
              background: '#000000',
              opacity: 0.8,
              top: '50%',
              left: '50%',
              mixBlendMode: 'multiply',
              animation: 'pulse 4s ease-in-out infinite',
            }} />
            {/* Center line */}
            <div style={{
              position: 'absolute',
              width: 2,
              height: '100%',
              background: '#000000',
              left: '50%',
              transform: 'translateX(-50%)',
              mixBlendMode: 'multiply',
            }} />
          </div>
          {/* Overlay meta */}
          <div style={{
            fontFamily: "'SF Mono', 'Fira Code', monospace",
            fontSize: 12,
            color: '#707070',
            position: 'absolute',
            bottom: 32,
            left: 32,
          }}>
            RENDER_ID: 884-A1 | PROCESSING NOISE GATE
          </div>
        </div>

        {/* Right: Controls Panel */}
        <aside style={{
          padding: 40,
          display: 'flex',
          flexDirection: 'column',
          gap: 32,
        }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: 12, color: '#707070', fontWeight: 500, marginBottom: 8 }}>Input Source</div>
              <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em', color: '#000', lineHeight: 1.1, marginBottom: 12 }}>
                PCM Stream 01
              </div>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: '#9EF0BA',
                color: '#000',
                fontSize: 12,
                fontWeight: 500,
                padding: '4px 10px',
                borderRadius: 0,
              }}>
                <span style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: '#000',
                  flexShrink: 0,
                }} />
                Signal Detected
              </div>
            </div>
            <div style={{
              background: '#F2DEDE',
              color: '#8B0000',
              fontSize: 12,
              fontWeight: 600,
              padding: '4px 12px',
              borderRadius: 4,
              whiteSpace: 'nowrap',
            }}>
              High Gain
            </div>
          </div>

          {/* Metric grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            alignItems: 'center',
            gap: 16,
            borderTop: '1px solid #D6D6D6',
            borderBottom: '1px solid #D6D6D6',
            padding: '24px 0',
          }}>
            <div>
              <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', color: '#000' }}>20Hz</div>
              <div style={{ fontSize: 12, color: '#707070', marginTop: 4 }}>Low Cut</div>
            </div>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M4 10h12M12 6l4 4-4 4" stroke="#707070" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', color: '#000' }}>20kHz</div>
              <div style={{ fontSize: 12, color: '#707070', marginTop: 4 }}>High Cut</div>
            </div>
          </div>

          {/* Sliders */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 12, color: '#707070', fontWeight: 500 }}>Complexity</span>
                <span style={{ fontSize: 12, color: '#000', fontWeight: 600 }}>{complexity}%</span>
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#000', marginBottom: 8 }}>Fast Fourier Transform (FFT)</div>
              <input
                type="range"
                className="vis-slider"
                min={0}
                max={100}
                value={complexity}
                onChange={e => setComplexity(Number(e.target.value))}
              />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 12, color: '#707070', fontWeight: 500 }}>Smoothing</span>
                <span style={{ fontSize: 12, color: '#000', fontWeight: 600 }}>{smoothing}%</span>
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#000', marginBottom: 8 }}>Linear Interpolation 4x</div>
              <input
                type="range"
                className="vis-slider"
                min={0}
                max={100}
                value={smoothing}
                onChange={e => setSmoothing(Number(e.target.value))}
              />
            </div>
          </div>

          {/* Action area */}
          <div style={{
            marginTop: 'auto',
            borderTop: '1px solid #D6D6D6',
            paddingTop: 24,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <div>
              <div style={{ fontSize: 12, color: '#707070', fontWeight: 500 }}>Buffer Size</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#000', marginTop: 4 }}>From 512 samples</div>
            </div>
            <button style={{
              background: '#000',
              color: '#fff',
              border: 'none',
              borderRadius: 4,
              padding: '10px 24px',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}>
              Capture
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default AmbientNoiseVisualizer
