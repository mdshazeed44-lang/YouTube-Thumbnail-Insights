import React, { useState, useRef, useEffect } from 'react';

function ThumbnailPsychologyDecoder() {
  const [imageUrl, setImageUrl] = useState('');
  const [imageSrc, setImageSrc] = useState('');
  const [analyzed, setAnalyzed] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const fileInputRef = useRef(null);
  const canvasRef = useRef(null);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      setImageSrc(event.target.result);
      setImageUrl('');
      setAnalyzed(false);
    };
    reader.readAsDataURL(file);
  };

  const handleUrlLoad = () => {
    if (!imageUrl.trim()) return;
    setImageSrc(imageUrl);
    setAnalyzed(false);
  };

  const handlePaste = async () => {
    try {
      const clipboardItems = await navigator.clipboard.read();
      for (const item of clipboardItems) {
        if (item.types.includes('image/png') || item.types.includes('image/jpeg')) {
          const blob = await item.getType(item.types.find(t => t.startsWith('image/')));
          const reader = new FileReader();
          reader.onload = (e) => {
            setImageSrc(e.target.result);
            setImageUrl('');
            setAnalyzed(false);
          };
          reader.readAsDataURL(blob);
          return;
        }
      }
      alert('No image found in clipboard');
    } catch (err) {
      alert('Clipboard access denied or failed');
    }
  };

  useEffect(() => {
    if (imageSrc && analyzed) {
      analyzeImage();
    }
  }, [imageSrc, analyzed]);

  const analyzeImage = () => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    
    img.onload = () => {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const pixels = imageData.data;

      // Color Analysis
      const colors = analyzeColors(pixels);
      
      // Composition Analysis
      const composition = analyzeComposition(canvas.width, canvas.height);
      
      // Contrast Analysis
      const contrast = analyzeContrast(pixels);
      
      // Face Detection Proxy (brightness in center region)
      const faceProxy = analyzeFaceProxy(pixels, canvas.width, canvas.height);
      
      // Emotional Triggers
      const emotions = analyzeEmotionalTriggers(colors, contrast, faceProxy);
      
      // Overall Score
      const overallScore = calculateOverallScore(colors, composition, contrast, faceProxy);

      setAnalysis({
        colors,
        composition,
        contrast,
        faceProxy,
        emotions,
        overallScore
      });
    };

    img.onerror = () => {
      alert('Failed to load image for analysis');
      setAnalyzed(false);
    };

    img.src = imageSrc;
  };

  const analyzeColors = (pixels) => {
    const colorCounts = { warm: 0, cool: 0, neutral: 0 };
    const rgbSums = { r: 0, g: 0, b: 0 };
    const pixelCount = pixels.length / 4;

    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];

      rgbSums.r += r;
      rgbSums.g += g;
      rgbSums.b += b;

      // Classify as warm/cool/neutral
      if (r > g && r > b) colorCounts.warm++;
      else if (b > r && b > g) colorCounts.cool++;
      else colorCounts.neutral++;
    }

    const avgR = rgbSums.r / pixelCount;
    const avgG = rgbSums.g / pixelCount;
    const avgB = rgbSums.b / pixelCount;

    const warmPerc = (colorCounts.warm / pixelCount) * 100;
    const coolPerc = (colorCounts.cool / pixelCount) * 100;

    let dominantPalette = 'Neutral/Balanced';
    let psychology = 'Balanced emotional appeal';
    
    if (warmPerc > 40) {
      dominantPalette = 'Warm (Red/Orange/Yellow)';
      psychology = 'Urgency, energy, excitement, passion';
    } else if (coolPerc > 40) {
      dominantPalette = 'Cool (Blue/Purple/Green)';
      psychology = 'Trust, calm, authority, professionalism';
    }

    // Saturation proxy
    const saturation = Math.abs(avgR - avgG) + Math.abs(avgG - avgB) + Math.abs(avgB - avgR);
    const saturationLevel = saturation > 50 ? 'High' : saturation > 25 ? 'Medium' : 'Low';

    return {
      dominantPalette,
      psychology,
      saturationLevel,
      warmPerc: warmPerc.toFixed(1),
      coolPerc: coolPerc.toFixed(1),
      score: warmPerc > 35 || coolPerc > 35 ? 8 : 6
    };
  };

  const analyzeComposition = (width, height) => {
    const aspectRatio = (width / height).toFixed(2);
    const isYouTubeLandscape = aspectRatio >= 1.7 && aspectRatio <= 1.8;

    return {
      aspectRatio,
      isOptimal: isYouTubeLandscape,
      recommendation: isYouTubeLandscape 
        ? 'Perfect 16:9 aspect ratio for YouTube' 
        : 'Consider 16:9 (1920×1080 or 1280×720) for optimal display',
      ruleOfThirds: 'Position key elements at intersection points (1/3 and 2/3 lines)',
      visualFlow: 'Use diagonal lines, faces, or arrows to guide eye movement',
      score: isYouTubeLandscape ? 9 : 6
    };
  };

  const analyzeContrast = (pixels) => {
    const luminanceValues = [];
    
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];
      const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
      luminanceValues.push(luminance);
    }

    const maxLum = Math.max(...luminanceValues);
    const minLum = Math.min(...luminanceValues);
    const contrastRatio = maxLum / (minLum + 1); // Avoid division by zero

    let level = 'Low';
    let psychology = 'May lack visual impact';
    let score = 4;

    if (contrastRatio > 10) {
      level = 'High';
      psychology = 'Strong visual pop, grabs attention';
      score = 9;
    } else if (contrastRatio > 5) {
      level = 'Medium';
      psychology = 'Decent separation, room to improve';
      score = 7;
    }

    return {
      level,
      ratio: contrastRatio.toFixed(1),
      psychology,
      score
    };
  };

  const analyzeFaceProxy = (pixels, width, height) => {
    // Analyze center region (proxy for face/subject presence)
    const centerX = Math.floor(width / 2);
    const centerY = Math.floor(height / 2);
    const regionSize = Math.floor(Math.min(width, height) / 4);

    let skinToneCount = 0;
    let totalPixels = 0;

    for (let y = centerY - regionSize; y < centerY + regionSize; y++) {
      for (let x = centerX - regionSize; x < centerX + regionSize; x++) {
        if (x < 0 || x >= width || y < 0 || y >= height) continue;
        
        const i = (y * width + x) * 4;
        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];

        // Skin tone heuristic: R>95, G>40, B>20, R>G, R>B, |R-G|>15
        if (r > 95 && g > 40 && b > 20 && r > g && r > b && Math.abs(r - g) > 15) {
          skinToneCount++;
        }
        totalPixels++;
      }
    }

    const skinPercentage = (skinToneCount / totalPixels) * 100;
    const hasFaceProxy = skinPercentage > 5;

    return {
      detected: hasFaceProxy,
      confidence: skinPercentage > 15 ? 'High' : skinPercentage > 5 ? 'Medium' : 'Low',
      psychology: hasFaceProxy 
        ? 'Human faces increase trust, relatability, and click-through (especially expressive faces)'
        : 'No clear face detected — consider adding human element for emotional connection',
      score: hasFaceProxy ? 8 : 5
    };
  };

  const analyzeEmotionalTriggers = (colors, contrast, faceProxy) => {
    const triggers = [];

    if (colors.warmPerc > 40) {
      triggers.push({
        trigger: 'Warm Colors (Red/Orange/Yellow)',
        effect: 'Urgency, excitement, action-oriented',
        strength: 'Strong'
      });
    }

    if (colors.coolPerc > 40) {
      triggers.push({
        trigger: 'Cool Colors (Blue/Purple)',
        effect: 'Trust, authority, calm confidence',
        strength: 'Strong'
      });
    }

    if (contrast.level === 'High') {
      triggers.push({
        trigger: 'High Contrast',
        effect: 'Visual pop, grabs attention in feed',
        strength: 'Very Strong'
      });
    }

    if (faceProxy.detected) {
      triggers.push({
        trigger: 'Human Face/Subject',
        effect: 'Relatability, emotional connection, trust',
        strength: 'Very Strong'
      });
    }

    if (colors.saturationLevel === 'High') {
      triggers.push({
        trigger: 'High Saturation',
        effect: 'Energy, vibrancy, stands out in feed',
        strength: 'Medium'
      });
    }

    return triggers.length > 0 ? triggers : [{ 
      trigger: 'Minimal Triggers Detected', 
      effect: 'Consider adding contrast, faces, or bold colors', 
      strength: 'Weak' 
    }];
  };

  const calculateOverallScore = (colors, composition, contrast, faceProxy) => {
    const avg = (colors.score + composition.score + contrast.score + faceProxy.score) / 4;
    return Math.round(avg * 10) / 10;
  };

  const getScoreColor = (score) => {
    if (score >= 8) return '#4ade80';
    if (score >= 6) return '#fbbf24';
    return '#f87171';
  };

  const handleAnalyze = () => {
    if (!imageSrc) {
      alert('Please upload, paste, or enter an image URL first');
      return;
    }
    setAnalyzed(true);
  };

  return (
    <div style={{ 
      background: '#1B1B1F', 
      borderRadius: '2px', 
      padding: '24px', 
      marginBottom: '20px',
      border: '1px solid #2A2A2E'
    }}>
      <h3 style={{ 
        color: '#B58AF6', 
        fontSize: '20px', 
        marginBottom: '8px',
        fontWeight: '600'
      }}>
        🧠 Thumbnail Psychology Decoder
      </h3>
      <p style={{ 
        color: '#9CA3AF', 
        fontSize: '14px', 
        marginBottom: '20px',
        lineHeight: '1.5'
      }}>
        Upload a thumbnail to analyze color psychology, facial expressions, composition, contrast, and emotional triggers.
      </p>

      {/* Image Input */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
          <button
            onClick={() => fileInputRef.current?.click()}
            style={{
              padding: '10px 16px',
              background: '#2A2A2E',
              color: '#E5E7EB',
              border: '1px solid #3F3F46',
              borderRadius: '2px',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            📁 Upload Image
          </button>
          <button
            onClick={handlePaste}
            style={{
              padding: '10px 16px',
              background: '#2A2A2E',
              color: '#E5E7EB',
              border: '1px solid #3F3F46',
              borderRadius: '2px',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            📋 Paste from Clipboard
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept="image/*"
            style={{ display: 'none' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <input
            type="text"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Or paste image URL..."
            style={{
              flex: 1,
              padding: '10px 12px',
              background: '#141416',
              color: '#E5E7EB',
              border: '1px solid #3F3F46',
              borderRadius: '2px',
              fontSize: '14px'
            }}
          />
          <button
            onClick={handleUrlLoad}
            disabled={!imageUrl.trim()}
            style={{
              padding: '10px 16px',
              background: imageUrl.trim() ? '#B58AF6' : '#3F3F46',
              color: imageUrl.trim() ? '#141416' : '#6B7280',
              border: 'none',
              borderRadius: '2px',
              cursor: imageUrl.trim() ? 'pointer' : 'not-allowed',
              fontSize: '14px',
              fontWeight: '500'
            }}
          >
            Load URL
          </button>
        </div>
      </div>

      {/* Image Preview */}
      {imageSrc && (
        <div style={{ marginBottom: '20px' }}>
          <div style={{ 
            background: '#141416', 
            padding: '16px', 
            borderRadius: '2px',
            border: '1px solid #3F3F46'
          }}>
            <img 
              src={imageSrc} 
              alt="Thumbnail preview" 
              style={{ 
                maxWidth: '100%', 
                height: 'auto',
                borderRadius: '2px',
                display: 'block'
              }} 
            />
          </div>
          <button
            onClick={handleAnalyze}
            style={{
              marginTop: '12px',
              padding: '12px 24px',
              background: '#B58AF6',
              color: '#141416',
              border: 'none',
              borderRadius: '2px',
              cursor: 'pointer',
              fontSize: '16px',
              fontWeight: '600',
              width: '100%'
            }}
          >
            🔍 Analyze Psychology
          </button>
        </div>
      )}

      {/* Hidden canvas for image analysis */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {/* Analysis Results */}
      {analyzed && analysis && (
        <div style={{ marginTop: '24px' }}>
          {/* Overall Score */}
          <div style={{
            background: '#141416',
            padding: '20px',
            borderRadius: '2px',
            marginBottom: '20px',
            border: '2px solid #B58AF6',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '14px', color: '#9CA3AF', marginBottom: '8px' }}>
              Overall Psychology Score
            </div>
            <div style={{ 
              fontSize: '48px', 
              fontWeight: '700',
              color: getScoreColor(analysis.overallScore)
            }}>
              {analysis.overallScore}/10
            </div>
          </div>

          {/* Color Psychology */}
          <div style={{
            background: '#141416',
            padding: '16px',
            borderRadius: '2px',
            marginBottom: '16px',
            border: '1px solid #3F3F46'
          }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '12px'
            }}>
              <h4 style={{ color: '#E5E7EB', fontSize: '16px', fontWeight: '600', margin: 0 }}>
                🎨 Color Psychology
              </h4>
              <span style={{ 
                color: getScoreColor(analysis.colors.score),
                fontSize: '18px',
                fontWeight: '700'
              }}>
                {analysis.colors.score}/10
              </span>
            </div>
            <div style={{ color: '#9CA3AF', fontSize: '14px', lineHeight: '1.6' }}>
              <div><strong style={{ color: '#E5E7EB' }}>Palette:</strong> {analysis.colors.dominantPalette}</div>
              <div><strong style={{ color: '#E5E7EB' }}>Effect:</strong> {analysis.colors.psychology}</div>
              <div><strong style={{ color: '#E5E7EB' }}>Saturation:</strong> {analysis.colors.saturationLevel}</div>
              <div style={{ marginTop: '8px', fontSize: '13px', color: '#6B7280' }}>
                Warm: {analysis.colors.warmPerc}% | Cool: {analysis.colors.coolPerc}%
              </div>
            </div>
          </div>

          {/* Composition */}
          <div style={{
            background: '#141416',
            padding: '16px',
            borderRadius: '2px',
            marginBottom: '16px',
            border: '1px solid #3F3F46'
          }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '12px'
            }}>
              <h4 style={{ color: '#E5E7EB', fontSize: '16px', fontWeight: '600', margin: 0 }}>
                📐 Composition
              </h4>
              <span style={{ 
                color: getScoreColor(analysis.composition.score),
                fontSize: '18px',
                fontWeight: '700'
              }}>
                {analysis.composition.score}/10
              </span>
            </div>
            <div style={{ color: '#9CA3AF', fontSize: '14px', lineHeight: '1.6' }}>
              <div><strong style={{ color: '#E5E7EB' }}>Aspect Ratio:</strong> {analysis.composition.aspectRatio} {analysis.composition.isOptimal ? '✓' : ''}</div>
              <div><strong style={{ color: '#E5E7EB' }}>Recommendation:</strong> {analysis.composition.recommendation}</div>
              <div style={{ marginTop: '8px', fontSize: '13px', color: '#6B7280' }}>
                💡 {analysis.composition.ruleOfThirds}
              </div>
            </div>
          </div>

          {/* Contrast */}
          <div style={{
            background: '#141416',
            padding: '16px',
            borderRadius: '2px',
            marginBottom: '16px',
            border: '1px solid #3F3F46'
          }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '12px'
            }}>
              <h4 style={{ color: '#E5E7EB', fontSize: '16px', fontWeight: '600', margin: 0 }}>
                ⚡ Contrast & Visual Pop
              </h4>
              <span style={{ 
                color: getScoreColor(analysis.contrast.score),
                fontSize: '18px',
                fontWeight: '700'
              }}>
                {analysis.contrast.score}/10
              </span>
            </div>
            <div style={{ color: '#9CA3AF', fontSize: '14px', lineHeight: '1.6' }}>
              <div><strong style={{ color: '#E5E7EB' }}>Level:</strong> {analysis.contrast.level} (Ratio: {analysis.contrast.ratio})</div>
              <div><strong style={{ color: '#E5E7EB' }}>Effect:</strong> {analysis.contrast.psychology}</div>
            </div>
          </div>

          {/* Face/Subject Detection */}
          <div style={{
            background: '#141416',
            padding: '16px',
            borderRadius: '2px',
            marginBottom: '16px',
            border: '1px solid #3F3F46'
          }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '12px'
            }}>
              <h4 style={{ color: '#E5E7EB', fontSize: '16px', fontWeight: '600', margin: 0 }}>
                👤 Human Element
              </h4>
              <span style={{ 
                color: getScoreColor(analysis.faceProxy.score),
                fontSize: '18px',
                fontWeight: '700'
              }}>
                {analysis.faceProxy.score}/10
              </span>
            </div>
            <div style={{ color: '#9CA3AF', fontSize: '14px', lineHeight: '1.6' }}>
              <div><strong style={{ color: '#E5E7EB' }}>Detected:</strong> {analysis.faceProxy.detected ? 'Yes' : 'No'} ({analysis.faceProxy.confidence} confidence)</div>
              <div><strong style={{ color: '#E5E7EB' }}>Impact:</strong> {analysis.faceProxy.psychology}</div>
            </div>
          </div>

          {/* Emotional Triggers */}
          <div style={{
            background: '#141416',
            padding: '16px',
            borderRadius: '2px',
            border: '1px solid #3F3F46'
          }}>
            <h4 style={{ 
              color: '#E5E7EB', 
              fontSize: '16px', 
              fontWeight: '600', 
              marginBottom: '12px',
              marginTop: 0
            }}>
              💫 Emotional Triggers Detected
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {analysis.emotions.map((emo, idx) => (
                <div 
                  key={idx}
                  style={{
                    background: '#1B1B1F',
                    padding: '12px',
                    borderRadius: '2px',
                    border: '1px solid #3F3F46'
                  }}
                >
                  <div style={{ 
                    color: '#E5E7EB', 
                    fontSize: '14px', 
                    fontWeight: '600',
                    marginBottom: '4px'
                  }}>
                    {emo.trigger}
                    <span style={{ 
                      marginLeft: '8px',
                      fontSize: '12px',
                      color: emo.strength === 'Very Strong' ? '#4ade80' : 
                             emo.strength === 'Strong' ? '#fbbf24' : '#9CA3AF',
                      fontWeight: '500'
                    }}>
                      {emo.strength}
                    </span>
                  </div>
                  <div style={{ color: '#9CA3AF', fontSize: '13px' }}>
                    {emo.effect}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Improvement Suggestions */}
          <div style={{
            background: '#1B1B1F',
            padding: '16px',
            borderRadius: '2px',
            marginTop: '20px',
            border: '1px solid #B58AF6'
          }}>
            <h4 style={{ 
              color: '#B58AF6', 
              fontSize: '16px', 
              fontWeight: '600', 
              marginBottom: '12px',
              marginTop: 0
            }}>
              💡 Improvement Suggestions
            </h4>
            <ul style={{ 
              color: '#E5E7EB', 
              fontSize: '14px', 
              lineHeight: '1.8',
              margin: 0,
              paddingLeft: '20px'
            }}>
              {analysis.contrast.score < 7 && (
                <li>Increase contrast between subject and background for better visual pop</li>
              )}
              {!analysis.faceProxy.detected && (
                <li>Consider adding a human face or expressive element for emotional connection</li>
              )}
              {!analysis.composition.isOptimal && (
                <li>Resize to 16:9 aspect ratio (1920×1080 or 1280×720) for YouTube</li>
              )}
              {analysis.colors.saturationLevel === 'Low' && (
                <li>Boost color saturation to make the thumbnail stand out in feed</li>
              )}
              {analysis.colors.score < 7 && (
                <li>Use bold warm colors (red/orange/yellow) for urgency or cool colors (blue/purple) for authority</li>
              )}
              {analysis.emotions.length < 3 && (
                <li>Layer multiple psychological triggers: contrast + face + bold colors = maximum impact</li>
              )}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

export default ThumbnailPsychologyDecoder;
