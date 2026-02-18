import { useState } from 'react';

/**
 * TopicIdeaGenerator — Discover proven topic angles based on scanner database
 * 
 * Input: Broad category/niche
 * Output: Topic clusters with performance metrics and example titles
 * Data source: Outliers table in scanner database
 */
export default function TopicIdeaGenerator() {
  const [selectedNiche, setSelectedNiche] = useState('');
  const [loading, setLoading] = useState(false);
  const [topics, setTopics] = useState([]);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  const niches = [
    'AI & Tech',
    'Investing & Finance',
    'Business & Entrepreneurship',
    'Health & Fitness',
    'Personal Development',
    'Education & Learning',
    'Gaming',
    'Marketing & Creator Economy',
    'Motivation & Inspiration',
    'Science & Technology',
    'Travel & Adventure',
    'Food & Cooking',
    'Automotive'
  ];

  const fetchTopics = async (niche) => {
    if (!niche) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const res = await fetch(`/api/scanner/topic-ideas?niche=${encodeURIComponent(niche)}`);
      if (!res.ok) {
        throw new Error(`API error: ${res.status}`);
      }
      
      const data = await res.json();
      setTopics(data.topics || []);
      setStats({
        totalOutliers: data.totalOutliers,
        topicsFound: data.topics?.length || 0
      });
    } catch (err) {
      console.error('Topic fetch error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleNicheChange = (niche) => {
    setSelectedNiche(niche);
    fetchTopics(niche);
  };

  const getScoreColor = (score) => {
    if (score >= 15) return '#4ade80'; // green
    if (score >= 10) return '#fbbf24'; // yellow
    return '#f87171'; // red
  };

  const copyTopic = (topic) => {
    navigator.clipboard.writeText(topic);
  };

  return (
    <div style={{
      background: '#1B1B1F',
      borderRadius: '8px',
      padding: '32px',
      marginBottom: '24px'
    }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <h2 style={{
          fontSize: '24px',
          fontWeight: '700',
          color: '#fff',
          marginBottom: '8px',
          fontFamily: '"Bebas Neue", sans-serif',
          letterSpacing: '0.5px'
        }}>
          💡 Topic Idea Generator
        </h2>
        <p style={{
          color: '#999',
          fontSize: '15px',
          lineHeight: '1.6'
        }}>
          Discover proven topic angles based on what's already working in your niche. 
          Analyzed from {stats ? stats.totalOutliers.toLocaleString() : '1,000s of'} viral videos in the scanner database.
        </p>
      </div>

      {/* Niche Selector */}
      <div style={{ marginBottom: '24px' }}>
        <label style={{
          display: 'block',
          color: '#ccc',
          fontSize: '14px',
          fontWeight: '600',
          marginBottom: '12px'
        }}>
          Select Your Niche
        </label>
        <select
          value={selectedNiche}
          onChange={(e) => handleNicheChange(e.target.value)}
          style={{
            width: '100%',
            maxWidth: '400px',
            padding: '12px 16px',
            background: '#141416',
            border: '1px solid #2a2a2e',
            borderRadius: '6px',
            color: '#fff',
            fontSize: '15px',
            cursor: 'pointer',
            outline: 'none'
          }}
        >
          <option value="">Choose a niche...</option>
          {niches.map(niche => (
            <option key={niche} value={niche}>{niche}</option>
          ))}
        </select>
      </div>

      {/* Stats Bar */}
      {stats && !loading && (
        <div style={{
          display: 'flex',
          gap: '16px',
          marginBottom: '24px',
          padding: '16px',
          background: '#141416',
          borderRadius: '6px',
          border: '1px solid #2a2a2e'
        }}>
          <div>
            <div style={{ color: '#999', fontSize: '13px', marginBottom: '4px' }}>
              Topics Found
            </div>
            <div style={{ color: '#B58AF6', fontSize: '20px', fontWeight: '700' }}>
              {stats.topicsFound}
            </div>
          </div>
          <div style={{
            width: '1px',
            background: '#2a2a2e'
          }}></div>
          <div>
            <div style={{ color: '#999', fontSize: '13px', marginBottom: '4px' }}>
              Viral Videos Analyzed
            </div>
            <div style={{ color: '#4ade80', fontSize: '20px', fontWeight: '700' }}>
              {stats.totalOutliers}
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div style={{
          textAlign: 'center',
          padding: '48px',
          color: '#999'
        }}>
          <div style={{
            display: 'inline-block',
            width: '32px',
            height: '32px',
            border: '3px solid #2a2a2e',
            borderTop: '3px solid #B58AF6',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            marginBottom: '16px'
          }}></div>
          <div>Analyzing {selectedNiche} viral videos...</div>
          <style>{`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div style={{
          padding: '16px',
          background: 'rgba(248, 113, 113, 0.1)',
          border: '1px solid rgba(248, 113, 113, 0.3)',
          borderRadius: '6px',
          color: '#f87171',
          fontSize: '14px'
        }}>
          Error loading topics: {error}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && selectedNiche && topics.length === 0 && (
        <div style={{
          textAlign: 'center',
          padding: '48px',
          color: '#999'
        }}>
          No topics found for {selectedNiche}. The database might need more videos from this niche.
        </div>
      )}

      {/* Topics Grid */}
      {!loading && topics.length > 0 && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '16px'
        }}>
          {topics.map((topic, idx) => (
            <div
              key={idx}
              style={{
                background: '#141416',
                border: '1px solid #2a2a2e',
                borderRadius: '6px',
                padding: '20px',
                transition: 'all 0.2s',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#B58AF6';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#2a2a2e';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
              onClick={() => copyTopic(topic.topic)}
            >
              {/* Topic Title & Score */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: '12px'
              }}>
                <div style={{
                  fontSize: '17px',
                  fontWeight: '600',
                  color: '#fff',
                  flex: 1,
                  lineHeight: '1.3'
                }}>
                  {topic.topic}
                </div>
                <div style={{
                  fontSize: '20px',
                  fontWeight: '700',
                  color: getScoreColor(topic.score),
                  marginLeft: '12px'
                }}>
                  {topic.score}
                </div>
              </div>

              {/* Metrics Row */}
              <div style={{
                display: 'flex',
                gap: '16px',
                marginBottom: '12px',
                fontSize: '13px'
              }}>
                <div>
                  <span style={{ color: '#999' }}>Occurrences:</span>{' '}
                  <span style={{ color: '#fff', fontWeight: '600' }}>{topic.occurrences}</span>
                </div>
                <div>
                  <span style={{ color: '#999' }}>Avg Multi:</span>{' '}
                  <span style={{ color: '#4ade80', fontWeight: '600' }}>{topic.avgMultiplier}×</span>
                </div>
                <div>
                  <span style={{ color: '#999' }}>Max:</span>{' '}
                  <span style={{ color: '#fbbf24', fontWeight: '600' }}>{topic.maxMultiplier}×</span>
                </div>
              </div>

              {/* Example Titles */}
              <div style={{
                borderTop: '1px solid #2a2a2e',
                paddingTop: '12px',
                marginTop: '12px'
              }}>
                <div style={{
                  fontSize: '12px',
                  color: '#999',
                  marginBottom: '8px',
                  fontWeight: '600'
                }}>
                  EXAMPLE TITLES:
                </div>
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}>
                  {topic.exampleTitles.map((title, i) => (
                    <div
                      key={i}
                      style={{
                        fontSize: '13px',
                        color: '#ccc',
                        lineHeight: '1.4',
                        paddingLeft: '12px',
                        borderLeft: '2px solid #2a2a2e'
                      }}
                    >
                      {title}
                    </div>
                  ))}
                </div>
              </div>

              {/* Copy Hint */}
              <div style={{
                marginTop: '12px',
                fontSize: '11px',
                color: '#666',
                textAlign: 'center',
                fontStyle: 'italic'
              }}>
                Click to copy topic
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Usage Tip */}
      {!loading && topics.length > 0 && (
        <div style={{
          marginTop: '24px',
          padding: '16px',
          background: 'rgba(181, 138, 246, 0.1)',
          border: '1px solid rgba(181, 138, 246, 0.3)',
          borderRadius: '6px',
          fontSize: '14px',
          color: '#B58AF6'
        }}>
          <strong>💡 Usage Tip:</strong> These topics represent proven winning angles in {selectedNiche}. 
          Use them as inspiration for your next video idea, then run the topic through the Pattern-to-Title Generator 
          or Formula Worksheet to create optimized titles.
        </div>
      )}
    </div>
  );
}
