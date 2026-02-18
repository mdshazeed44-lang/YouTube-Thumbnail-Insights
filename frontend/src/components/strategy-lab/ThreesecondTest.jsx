import React, { useState, useEffect, useRef } from 'react';

export default function ThreesecondTest() {
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [phase, setPhase] = useState('input'); // input | countdown | rating | results
  const [countdown, setCountdown] = useState(3);
  const [rating, setRating] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (imageFile) {
      const url = URL.createObjectURL(imageFile);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else if (imageUrl) {
      setPreviewUrl(imageUrl);
    } else {
      setPreviewUrl('');
    }
  }, [imageFile, imageUrl]);

  useEffect(() => {
    if (phase === 'countdown' && countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (phase === 'countdown' && countdown === 0) {
      setPhase('rating');
    }
  }, [phase, countdown]);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImageUrl('');
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      setImageFile(file);
      setImageUrl('');
    }
  };

  const handleUrlChange = (e) => {
    setImageUrl(e.target.value);
    setImageFile(null);
  };

  const startTest = () => {
    if (!previewUrl) return;
    setPhase('countdown');
    setCountdown(3);
    setRating(null);
  };

  const submitRating = (score) => {
    setRating(score);
    setPhase('results');
  };

  const reset = () => {
    setPhase('input');
    setImageUrl('');
    setImageFile(null);
    setPreviewUrl('');
    setRating(null);
    setCountdown(3);
  };

  const getFeedback = () => {
    if (rating >= 4) {
      return {
        verdict: '✅ Strong Thumbnail',
        tips: [
          'Thumbnail grabbed attention immediately',
          'Clear focal point and readable text (if any)',
          'Consider A/B testing minor variations to optimize further'
        ]
      };
    } else if (rating === 3) {
      return {
        verdict: '⚠️ Decent But Could Improve',
        tips: [
          'Thumbnail is acceptable but not compelling',
          'Check: Is the focal point clear? Can text be read at small size?',
          'Consider stronger contrast or a simpler composition',
          'Test with a friend who doesn\'t know the context'
        ]
      };
    } else {
      return {
        verdict: '❌ Needs Work',
        tips: [
          'Thumbnail failed to grab attention in 3 seconds',
          'Too cluttered? Text unreadable? No clear focal point?',
          'Simplify: One clear subject, high contrast, minimal text',
          'Study top performers in your niche — what patterns do you see?',
          'Remember: 50%+ of viewers are on mobile'
        ]
      };
    }
  };

  return (
    <div style={{
      background: '#1B1B1F',
      padding: '24px',
      borderRadius: '8px',
      maxWidth: '800px',
      margin: '0 auto'
    }}>
      <h2 style={{
        fontSize: '24px',
        fontWeight: '600',
        color: '#ffffff',
        marginBottom: '8px'
      }}>
        3-Second Thumbnail Test
      </h2>
      <p style={{
        color: '#888',
        marginBottom: '24px',
        fontSize: '14px'
      }}>
        Upload or paste a thumbnail URL, see it at mobile size for 3 seconds, then rate it honestly.
      </p>

      {phase === 'input' && (
        <div>
          <div style={{ marginBottom: '16px' }}>
            <label style={{
              display: 'block',
              color: '#ccc',
              marginBottom: '8px',
              fontSize: '14px'
            }}>
              Upload Image
            </label>
            <div
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              style={{
                width: '100%',
                padding: '40px 20px',
                background: '#141416',
                border: '2px dashed #B58AF633',
                borderRadius: '8px',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#B58AF6'
                e.currentTarget.style.background = '#1B1B1F'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#B58AF633'
                e.currentTarget.style.background = '#141416'
              }}
            >
              <div style={{
                fontSize: '48px',
                marginBottom: '12px',
                opacity: 0.6,
              }}>
                📤
              </div>
              <div style={{
                color: '#B58AF6',
                fontSize: '15px',
                fontWeight: '600',
                marginBottom: '8px',
              }}>
                Drop thumbnail here or click to upload
              </div>
              <div style={{
                color: '#888',
                fontSize: '13px',
              }}>
                Supports JPG, PNG, WebP
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              style={{
                display: 'none'
              }}
            />
          </div>

          <div style={{
            margin: '16px 0',
            color: '#666',
            textAlign: 'center',
            fontSize: '12px'
          }}>
            — OR —
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{
              display: 'block',
              color: '#ccc',
              marginBottom: '8px',
              fontSize: '14px'
            }}>
              Image URL
            </label>
            <input
              type="text"
              value={imageUrl}
              onChange={handleUrlChange}
              placeholder="https://example.com/thumbnail.jpg"
              style={{
                width: '100%',
                padding: '10px',
                background: '#141416',
                border: '1px solid #333',
                borderRadius: '4px',
                color: '#fff',
                fontSize: '14px'
              }}
            />
          </div>

          {previewUrl && (
            <div style={{
              marginTop: '24px',
              textAlign: 'center'
            }}>
              <p style={{
                color: '#888',
                fontSize: '13px',
                marginBottom: '12px'
              }}>
                Preview (actual mobile size):
              </p>
              <div style={{
                display: 'inline-block',
                border: '2px solid #333',
                borderRadius: '4px',
                overflow: 'hidden',
                marginBottom: '16px'
              }}>
                <img
                  src={previewUrl}
                  alt="Thumbnail preview"
                  style={{
                    width: '168px',
                    height: '94px',
                    objectFit: 'cover',
                    display: 'block'
                  }}
                />
              </div>
              <div>
                <button
                  onClick={startTest}
                  style={{
                    padding: '12px 32px',
                    background: '#B58AF6',
                    color: '#000',
                    border: 'none',
                    borderRadius: '4px',
                    fontSize: '15px',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  Start 3-Second Test
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {phase === 'countdown' && (
        <div style={{
          textAlign: 'center',
          padding: '40px 20px'
        }}>
          <div style={{
            marginBottom: '24px'
          }}>
            <img
              src={previewUrl}
              alt="Thumbnail"
              style={{
                width: '168px',
                height: '94px',
                objectFit: 'cover',
                borderRadius: '4px',
                display: 'inline-block'
              }}
            />
          </div>
          <div style={{
            fontSize: '72px',
            fontWeight: '700',
            color: '#B58AF6',
            marginBottom: '8px'
          }}>
            {countdown}
          </div>
          <p style={{
            color: '#888',
            fontSize: '14px'
          }}>
            Look at it like you're scrolling...
          </p>
        </div>
      )}

      {phase === 'rating' && (
        <div style={{
          textAlign: 'center',
          padding: '40px 20px'
        }}>
          <h3 style={{
            fontSize: '20px',
            color: '#fff',
            marginBottom: '16px'
          }}>
            Did it grab your attention?
          </h3>
          <p style={{
            color: '#888',
            fontSize: '14px',
            marginBottom: '24px'
          }}>
            Be honest. Would you click it while scrolling?
          </p>
          <div style={{
            display: 'flex',
            gap: '12px',
            justifyContent: 'center',
            flexWrap: 'wrap'
          }}>
            {[1, 2, 3, 4, 5].map(score => (
              <button
                key={score}
                onClick={() => submitRating(score)}
                style={{
                  width: '60px',
                  height: '60px',
                  background: '#141416',
                  border: '2px solid #333',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '24px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#B58AF6';
                  e.currentTarget.style.background = '#1B1B1F';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#333';
                  e.currentTarget.style.background = '#141416';
                }}
              >
                {score}
              </button>
            ))}
          </div>
          <p style={{
            color: '#666',
            fontSize: '12px',
            marginTop: '16px'
          }}>
            1 = Ignored it • 5 = Instant click
          </p>
        </div>
      )}

      {phase === 'results' && (
        <div style={{ padding: '20px 0' }}>
          <div style={{
            textAlign: 'center',
            marginBottom: '24px'
          }}>
            <div style={{
              fontSize: '48px',
              marginBottom: '8px'
            }}>
              {rating}/5
            </div>
            <h3 style={{
              fontSize: '20px',
              color: '#B58AF6',
              marginBottom: '16px'
            }}>
              {getFeedback().verdict}
            </h3>
          </div>

          <div style={{
            background: '#141416',
            padding: '20px',
            borderRadius: '6px',
            marginBottom: '24px'
          }}>
            <h4 style={{
              fontSize: '15px',
              color: '#ccc',
              marginBottom: '12px',
              fontWeight: '600'
            }}>
              Recommendations:
            </h4>
            <ul style={{
              listStyle: 'none',
              padding: 0,
              margin: 0
            }}>
              {getFeedback().tips.map((tip, i) => (
                <li key={i} style={{
                  color: '#999',
                  fontSize: '14px',
                  marginBottom: '8px',
                  paddingLeft: '20px',
                  position: 'relative'
                }}>
                  <span style={{
                    position: 'absolute',
                    left: 0,
                    color: '#B58AF6'
                  }}>
                    •
                  </span>
                  {tip}
                </li>
              ))}
            </ul>
          </div>

          <div style={{
            display: 'flex',
            gap: '12px',
            justifyContent: 'center'
          }}>
            <button
              onClick={reset}
              style={{
                padding: '10px 24px',
                background: '#141416',
                color: '#fff',
                border: '1px solid #333',
                borderRadius: '4px',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              Test Another
            </button>
            <button
              onClick={startTest}
              style={{
                padding: '10px 24px',
                background: '#B58AF6',
                color: '#000',
                border: 'none',
                borderRadius: '4px',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              Retest This One
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
