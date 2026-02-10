import React, { useState, useRef, useCallback } from 'react'

const DualThumbSlider = ({ 
  min = 0, 
  max = 100, 
  valueMin, 
  valueMax, 
  onChange,
  formatLabel = (val) => val,
  logarithmic = false,
  step = 1,
  label = ''
}) => {
  const trackRef = useRef(null)
  const [dragging, setDragging] = useState(null) // 'min' | 'max' | null

  // Convert real value to track position (0-100%)
  const valueToPercent = useCallback((value) => {
    if (logarithmic) {
      const logMin = Math.log10(min)
      const logMax = Math.log10(max)
      const logValue = Math.log10(value)
      return ((logValue - logMin) / (logMax - logMin)) * 100
    }
    return ((value - min) / (max - min)) * 100
  }, [min, max, logarithmic])

  // Convert track position (0-100%) to real value
  const percentToValue = useCallback((percent) => {
    if (logarithmic) {
      const logMin = Math.log10(min)
      const logMax = Math.log10(max)
      const logValue = logMin + (percent / 100) * (logMax - logMin)
      return Math.pow(10, logValue)
    }
    return min + (percent / 100) * (max - min)
  }, [min, max, logarithmic])

  const handleMouseDown = (thumb) => (e) => {
    e.preventDefault()
    setDragging(thumb)
  }

  const handleMouseMove = useCallback((e) => {
    if (!dragging || !trackRef.current) return

    const rect = trackRef.current.getBoundingClientRect()
    const percent = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100))
    let newValue = percentToValue(percent)

    // Apply step
    if (step > 0) {
      newValue = Math.round(newValue / step) * step
    }

    // Constrain values
    if (dragging === 'min') {
      newValue = Math.min(newValue, valueMax - (logarithmic ? 0 : step))
      newValue = Math.max(newValue, min)
      onChange(newValue, valueMax)
    } else {
      newValue = Math.max(newValue, valueMin + (logarithmic ? 0 : step))
      newValue = Math.min(newValue, max)
      onChange(valueMin, newValue)
    }
  }, [dragging, percentToValue, valueMin, valueMax, min, max, step, onChange, logarithmic])

  const handleMouseUp = useCallback(() => {
    setDragging(null)
  }, [])

  React.useEffect(() => {
    if (dragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [dragging, handleMouseMove, handleMouseUp])

  const percentMin = valueToPercent(valueMin)
  const percentMax = valueToPercent(valueMax)

  return (
    <div style={{ marginBottom: 16 }}>
      {label && (
        <div style={{ 
          fontSize: 13, 
          fontWeight: 600, 
          color: 'var(--text-secondary)', 
          marginBottom: 12,
          textTransform: 'uppercase',
          letterSpacing: '0.5px'
        }}>
          {label}
        </div>
      )}
      
      {/* Value Labels */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        marginBottom: 12,
        fontSize: 14,
        fontWeight: 600,
        color: 'var(--text-primary)'
      }}>
        <span>{formatLabel(valueMin)}</span>
        <span>{formatLabel(valueMax)}</span>
      </div>

      {/* Track */}
      <div 
        ref={trackRef}
        style={{
          position: 'relative',
          height: 6,
          background: 'var(--bg-elevated)',
          borderRadius: 3,
          cursor: 'pointer',
          userSelect: 'none',
        }}
        onClick={(e) => {
          if (dragging) return
          const rect = trackRef.current.getBoundingClientRect()
          const percent = ((e.clientX - rect.left) / rect.width) * 100
          const clickValue = percentToValue(percent)
          
          // Snap to nearest thumb
          const distToMin = Math.abs(clickValue - valueMin)
          const distToMax = Math.abs(clickValue - valueMax)
          
          if (distToMin < distToMax) {
            onChange(Math.max(min, Math.min(clickValue, valueMax - step)), valueMax)
          } else {
            onChange(valueMin, Math.min(max, Math.max(clickValue, valueMin + step)))
          }
        }}
      >
        {/* Active Range */}
        <div style={{
          position: 'absolute',
          left: `${percentMin}%`,
          right: `${100 - percentMax}%`,
          height: '100%',
          background: 'linear-gradient(90deg, #3b82f6 0%, #a855f7 100%)',
          borderRadius: 3,
          transition: dragging ? 'none' : 'all 0.1s',
        }} />

        {/* Min Thumb */}
        <div
          style={{
            position: 'absolute',
            left: `${percentMin}%`,
            top: '50%',
            transform: 'translate(-50%, -50%)',
            width: 18,
            height: 18,
            background: 'var(--text-primary)',
            borderRadius: '50%',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
            cursor: 'grab',
            transition: dragging === 'min' ? 'none' : 'all 0.1s',
          }}
          onMouseDown={handleMouseDown('min')}
        />

        {/* Max Thumb */}
        <div
          style={{
            position: 'absolute',
            left: `${percentMax}%`,
            top: '50%',
            transform: 'translate(-50%, -50%)',
            width: 18,
            height: 18,
            background: 'var(--text-primary)',
            borderRadius: '50%',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
            cursor: 'grab',
            transition: dragging === 'max' ? 'none' : 'all 0.1s',
          }}
          onMouseDown={handleMouseDown('max')}
        />
      </div>
    </div>
  )
}

export default DualThumbSlider
