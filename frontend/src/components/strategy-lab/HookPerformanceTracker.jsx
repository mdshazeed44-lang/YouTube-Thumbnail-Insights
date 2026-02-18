import React, { useState, useEffect } from 'react';

const HookPerformanceTracker = () => {
  const [hookStats, setHookStats] = useState([]);
  const [totalIterations, setTotalIterations] = useState(0);
  const [loading, setLoading] = useState(true);

  // Hook patterns from Viral Hook Library (50 total)
  const HOOK_PATTERNS = [
    // FOMO & Curiosity (15)
    { pattern: "I Wish I Knew This Sooner", category: "FOMO & Curiosity", keywords: ["wish", "knew", "sooner"] },
    { pattern: "This Changed Everything", category: "FOMO & Curiosity", keywords: ["changed everything"] },
    { pattern: "Nobody Told Me About This", category: "FOMO & Curiosity", keywords: ["nobody told", "no one told"] },
    { pattern: "Why Didn't I Know This Before", category: "FOMO & Curiosity", keywords: ["why didn't", "didn't know", "before"] },
    { pattern: "The Secret Nobody Talks About", category: "FOMO & Curiosity", keywords: ["secret", "nobody talks", "no one talks"] },
    { pattern: "What They Don't Want You to Know", category: "FOMO & Curiosity", keywords: ["don't want you to know", "won't tell you"] },
    { pattern: "I Discovered Something Weird", category: "FOMO & Curiosity", keywords: ["discovered", "something weird", "strange"] },
    { pattern: "This Doesn't Make Sense", category: "FOMO & Curiosity", keywords: ["doesn't make sense", "makes no sense"] },
    { pattern: "I Can't Believe This Works", category: "FOMO & Curiosity", keywords: ["can't believe", "actually works"] },
    { pattern: "Something Strange is Happening", category: "FOMO & Curiosity", keywords: ["something strange", "something weird happening"] },
    { pattern: "You Won't Believe What Happened", category: "FOMO & Curiosity", keywords: ["won't believe what happened", "you won't believe"] },
    { pattern: "I Was Wrong About This", category: "FOMO & Curiosity", keywords: ["i was wrong", "was wrong about"] },
    { pattern: "This is Not What I Expected", category: "FOMO & Curiosity", keywords: ["not what i expected", "didn't expect"] },
    { pattern: "Everyone Gets This Wrong", category: "FOMO & Curiosity", keywords: ["everyone gets", "wrong", "people get"] },
    { pattern: "Here's What Really Happened", category: "FOMO & Curiosity", keywords: ["what really happened", "here's what"] },
    
    // Personal Journey (12)
    { pattern: "I Tried This for 30 Days", category: "Personal Journey", keywords: ["i tried", "for 30 days", "for a month"] },
    { pattern: "My Life Changed When I Did This", category: "Personal Journey", keywords: ["my life changed", "life changed when"] },
    { pattern: "I Spent $10,000 to Learn This", category: "Personal Journey", keywords: ["i spent", "to learn this"] },
    { pattern: "After Years of Doing This Wrong", category: "Personal Journey", keywords: ["after years", "doing this wrong"] },
    { pattern: "I Quit My Job to Try This", category: "Personal Journey", keywords: ["i quit my job", "quit to try"] },
    { pattern: "Starting from Zero, Here's What I Learned", category: "Personal Journey", keywords: ["starting from zero", "from scratch"] },
    { pattern: "How I Went from X to Y", category: "Personal Journey", keywords: ["how i went from", "from x to y"] },
    { pattern: "I Failed at This 100 Times", category: "Personal Journey", keywords: ["i failed", "failed 100 times", "failed at"] },
    { pattern: "My Biggest Mistake Was...", category: "Personal Journey", keywords: ["my biggest mistake", "biggest mistake was"] },
    { pattern: "I Tested This for 6 Months", category: "Personal Journey", keywords: ["i tested", "for 6 months", "tested this"] },
    { pattern: "Here's What I'd Do Differently", category: "Personal Journey", keywords: ["what i'd do differently", "do differently"] },
    { pattern: "I Wish Someone Told Me This", category: "Personal Journey", keywords: ["i wish someone told me", "wish someone told"] },
    
    // Value Delivery (10)
    { pattern: "Here's Exactly How to Do This", category: "Value Delivery", keywords: ["here's exactly how", "exactly how to"] },
    { pattern: "The Only Way This Actually Works", category: "Value Delivery", keywords: ["the only way", "actually works"] },
    { pattern: "Stop Doing This, Start Doing That", category: "Value Delivery", keywords: ["stop doing", "start doing"] },
    { pattern: "The Real Reason This Works", category: "Value Delivery", keywords: ["the real reason", "real reason this works"] },
    { pattern: "Everything You Need to Know About", category: "Value Delivery", keywords: ["everything you need", "need to know about"] },
    { pattern: "The Truth About X That Nobody Mentions", category: "Value Delivery", keywords: ["the truth about", "nobody mentions", "no one mentions"] },
    { pattern: "This is How X Really Works", category: "Value Delivery", keywords: ["this is how", "really works"] },
    { pattern: "The Science Behind Why This Works", category: "Value Delivery", keywords: ["the science behind", "science of why"] },
    { pattern: "What Experts Get Wrong About This", category: "Value Delivery", keywords: ["what experts get wrong", "experts get wrong"] },
    { pattern: "Here's the Part Everyone Misses", category: "Value Delivery", keywords: ["the part everyone misses", "what everyone misses"] },
    
    // Authority (8)
    { pattern: "After 10 Years, Here's What I Know", category: "Authority", keywords: ["after 10 years", "years of", "here's what i know"] },
    { pattern: "As a [Expert], I Can Tell You", category: "Authority", keywords: ["as a", "i can tell you"] },
    { pattern: "I Studied 1,000 Cases and Found This", category: "Authority", keywords: ["i studied", "cases and found", "analyzed"] },
    { pattern: "Data Shows This is the Best Way", category: "Authority", keywords: ["data shows", "research shows", "studies show"] },
    { pattern: "Experts Agree: This is the Problem", category: "Authority", keywords: ["experts agree", "scientists agree"] },
    { pattern: "According to Research, Here's Why", category: "Authority", keywords: ["according to research", "according to science"] },
    { pattern: "I've Seen This Work 1,000 Times", category: "Authority", keywords: ["i've seen this work", "seen this work"] },
    { pattern: "After Building X Companies, Here's What Matters", category: "Authority", keywords: ["after building", "here's what matters"] },
    
    // Comparison (5)
    { pattern: "X vs Y: Which is Better?", category: "Comparison", keywords: ["vs", "which is better", "versus"] },
    { pattern: "Why I Switched from X to Y", category: "Comparison", keywords: ["why i switched", "switched from"] },
    { pattern: "X is Better Than Y (Here's Proof)", category: "Comparison", keywords: ["better than", "here's proof", "here's why"] },
    { pattern: "Before vs After: The Results", category: "Comparison", keywords: ["before vs after", "before and after", "the results"] },
    { pattern: "Old Way vs New Way: What Changed", category: "Comparison", keywords: ["old way vs new", "what changed", "old vs new"] }
  ];

  useEffect(() => {
    analyzeHookPerformance();
  }, []);

  const analyzeHookPerformance = () => {
    try {
      // Get data from Title Iteration Tracker localStorage
      const trackerData = JSON.parse(localStorage.getItem('titleIterationTracker') || '{"videos": []}');
      const videos = trackerData.videos || [];

      let totalIters = 0;
      const hookPerformance = {};

      // Initialize hook stats
      HOOK_PATTERNS.forEach(hook => {
        hookPerformance[hook.pattern] = {
          pattern: hook.pattern,
          category: hook.category,
          usageCount: 0,
          totalCtrChange: 0,
          totalViewChange: 0,
          successfulChanges: 0,
          unsuccessfulChanges: 0,
          examples: []
        };
      });

      // Analyze each video's iterations
      videos.forEach(video => {
        if (!video.versions || video.versions.length < 2) return;

        // Compare each version to the previous one
        for (let i = 1; i < video.versions.length; i++) {
          const current = video.versions[i];
          const previous = video.versions[i - 1];
          totalIters++;

          // Calculate performance changes
          const ctrChange = current.ctr && previous.ctr ? current.ctr - previous.ctr : 0;
          const viewChange = current.views && previous.views ? 
            ((current.views - previous.views) / previous.views) * 100 : 0;

          const improved = ctrChange > 0 || viewChange > 5;

          // Check which hooks are present in the current title
          const titleLower = current.title.toLowerCase();
          HOOK_PATTERNS.forEach(hook => {
            const hasHook = hook.keywords.some(keyword => 
              titleLower.includes(keyword.toLowerCase())
            );

            if (hasHook) {
              const stats = hookPerformance[hook.pattern];
              stats.usageCount++;
              stats.totalCtrChange += ctrChange;
              stats.totalViewChange += viewChange;
              
              if (improved) {
                stats.successfulChanges++;
              } else {
                stats.unsuccessfulChanges++;
              }

              // Store example if it's a good one
              if (improved && stats.examples.length < 3) {
                stats.examples.push({
                  title: current.title,
                  ctrChange: ctrChange,
                  viewChange: viewChange
                });
              }
            }
          });
        }
      });

      // Calculate averages and success rates
      const statsArray = Object.values(hookPerformance)
        .filter(stat => stat.usageCount > 0)
        .map(stat => ({
          ...stat,
          avgCtrChange: stat.totalCtrChange / stat.usageCount,
          avgViewChange: stat.totalViewChange / stat.usageCount,
          successRate: (stat.successfulChanges / stat.usageCount) * 100
        }))
        .sort((a, b) => b.successRate - a.successRate);

      setHookStats(statsArray);
      setTotalIterations(totalIters);
      setLoading(false);

    } catch (error) {
      console.error('Error analyzing hook performance:', error);
      setLoading(false);
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      'FOMO & Curiosity': '#FF6B9D',
      'Personal Journey': '#4FC3F7',
      'Value Delivery': '#81C784',
      'Authority': '#FFB74D',
      'Comparison': '#BA68C8'
    };
    return colors[category] || '#888';
  };

  const getSuccessColor = (rate) => {
    if (rate >= 70) return '#4CAF50';
    if (rate >= 50) return '#FF9800';
    return '#F44336';
  };

  if (loading) {
    return (
      <div style={containerStyle}>
        <h2 style={titleStyle}>🎯 Hook Performance Tracker</h2>
        <p style={subtitleStyle}>Analyzing your title iterations...</p>
      </div>
    );
  }

  if (totalIterations === 0) {
    return (
      <div style={containerStyle}>
        <h2 style={titleStyle}>🎯 Hook Performance Tracker</h2>
        <p style={subtitleStyle}>
          This tool analyzes which hook patterns from the Viral Hook Library perform best in YOUR titles.
        </p>
        <div style={emptyStateStyle}>
          <p style={{ fontSize: '48px', margin: '0 0 16px 0' }}>📊</p>
          <h3 style={{ margin: '0 0 12px 0', color: '#fff' }}>No Title Data Yet</h3>
          <p style={{ margin: '0 0 24px 0', color: '#999', lineHeight: '1.6' }}>
            To see which hooks work best for you, start tracking title iterations in the Title Iteration Tracker.
            After you've tested a few title changes, come back here to see which hook patterns correlate with better performance.
          </p>
          <div style={{ color: '#B58AF6', fontSize: '14px' }}>
            <strong>You'll see:</strong>
            <ul style={{ textAlign: 'left', margin: '12px auto 0', maxWidth: '400px', lineHeight: '1.8' }}>
              <li>Which hooks improved CTR most</li>
              <li>Success rate for each pattern</li>
              <li>Real examples from your titles</li>
              <li>Recommendations based on your data</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  const topPerformers = hookStats.slice(0, 5);
  const strugglers = hookStats.filter(s => s.successRate < 40 && s.usageCount >= 2).slice(0, 3);

  return (
    <div style={containerStyle}>
      <h2 style={titleStyle}>🎯 Hook Performance Tracker</h2>
      <p style={subtitleStyle}>
        Which hook patterns from the Viral Hook Library perform best in YOUR titles? Based on {totalIterations} title iterations.
      </p>

      {/* Summary Stats */}
      <div style={summaryGridStyle}>
        <div style={statCardStyle}>
          <div style={statValueStyle}>{hookStats.length}</div>
          <div style={statLabelStyle}>Hooks Used</div>
        </div>
        <div style={statCardStyle}>
          <div style={statValueStyle}>{totalIterations}</div>
          <div style={statLabelStyle}>Total Iterations Analyzed</div>
        </div>
        <div style={statCardStyle}>
          <div style={statValueStyle}>
            {hookStats.length > 0 
              ? Math.round(hookStats.reduce((sum, s) => sum + s.successRate, 0) / hookStats.length) 
              : 0}%
          </div>
          <div style={statLabelStyle}>Avg Success Rate</div>
        </div>
      </div>

      {/* Top Performers */}
      {topPerformers.length > 0 && (
        <div style={{ marginTop: '32px' }}>
          <h3 style={sectionTitleStyle}>⭐ Your Best Performing Hooks</h3>
          <p style={{ color: '#999', fontSize: '14px', margin: '8px 0 16px 0' }}>
            These hook patterns correlate with the best performance improvements in your titles
          </p>
          <div style={hookListStyle}>
            {topPerformers.map((stat, idx) => (
              <div key={stat.pattern} style={hookCardStyle}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                      <span style={{ fontSize: '20px' }}>{idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '⭐'}</span>
                      <strong style={{ color: '#fff', fontSize: '15px' }}>{stat.pattern}</strong>
                    </div>
                    <div style={{ 
                      display: 'inline-block',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '11px',
                      fontWeight: '600',
                      backgroundColor: getCategoryColor(stat.category) + '22',
                      color: getCategoryColor(stat.category),
                      border: `1px solid ${getCategoryColor(stat.category)}44`
                    }}>
                      {stat.category}
                    </div>
                  </div>
                  <div style={{ 
                    fontSize: '24px', 
                    fontWeight: '700',
                    color: getSuccessColor(stat.successRate)
                  }}>
                    {Math.round(stat.successRate)}%
                  </div>
                </div>

                <div style={metricsGridStyle}>
                  <div>
                    <div style={metricLabelStyle}>Used</div>
                    <div style={metricValueStyle}>{stat.usageCount}×</div>
                  </div>
                  <div>
                    <div style={metricLabelStyle}>Avg CTR Change</div>
                    <div style={{
                      ...metricValueStyle,
                      color: stat.avgCtrChange > 0 ? '#4CAF50' : '#F44336'
                    }}>
                      {stat.avgCtrChange > 0 ? '+' : ''}{stat.avgCtrChange.toFixed(1)}%
                    </div>
                  </div>
                  <div>
                    <div style={metricLabelStyle}>Successful</div>
                    <div style={metricValueStyle}>{stat.successfulChanges}/{stat.usageCount}</div>
                  </div>
                </div>

                {stat.examples.length > 0 && (
                  <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #2a2a2a' }}>
                    <div style={{ fontSize: '11px', color: '#888', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Example from your titles:
                    </div>
                    <div style={{ 
                      fontSize: '13px', 
                      color: '#ddd',
                      fontStyle: 'italic',
                      lineHeight: '1.4'
                    }}>
                      "{stat.examples[0].title}"
                    </div>
                    <div style={{ fontSize: '12px', color: '#4CAF50', marginTop: '4px' }}>
                      ↑ CTR: +{stat.examples[0].ctrChange.toFixed(1)}%
                      {stat.examples[0].viewChange > 0 && ` · Views: +${stat.examples[0].viewChange.toFixed(0)}%`}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Strugglers */}
      {strugglers.length > 0 && (
        <div style={{ marginTop: '32px' }}>
          <h3 style={sectionTitleStyle}>⚠️ Hooks That Aren't Working for You</h3>
          <p style={{ color: '#999', fontSize: '14px', margin: '8px 0 16px 0' }}>
            These patterns have low success rates in your data — consider avoiding or testing different variations
          </p>
          <div style={hookListStyle}>
            {strugglers.map(stat => (
              <div key={stat.pattern} style={{...hookCardStyle, borderLeft: '3px solid #F44336'}}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <strong style={{ color: '#fff', fontSize: '14px' }}>{stat.pattern}</strong>
                  <div style={{ fontSize: '18px', fontWeight: '700', color: '#F44336' }}>
                    {Math.round(stat.successRate)}%
                  </div>
                </div>
                <div style={{ fontSize: '12px', color: '#999' }}>
                  Used {stat.usageCount}× · Only {stat.successfulChanges} improved performance
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All Hooks Table */}
      <div style={{ marginTop: '32px' }}>
        <h3 style={sectionTitleStyle}>📊 All Hooks Performance</h3>
        <div style={tableContainerStyle}>
          <table style={tableStyle}>
            <thead>
              <tr style={tableHeaderRowStyle}>
                <th style={{...tableHeaderStyle, textAlign: 'left'}}>Hook Pattern</th>
                <th style={{...tableHeaderStyle, textAlign: 'left'}}>Category</th>
                <th style={tableHeaderStyle}>Used</th>
                <th style={tableHeaderStyle}>Success Rate</th>
                <th style={tableHeaderStyle}>Avg CTR Change</th>
              </tr>
            </thead>
            <tbody>
              {hookStats.map(stat => (
                <tr key={stat.pattern} style={tableRowStyle}>
                  <td style={{...tableCellStyle, fontWeight: '500', color: '#fff'}}>{stat.pattern}</td>
                  <td style={tableCellStyle}>
                    <span style={{
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '11px',
                      backgroundColor: getCategoryColor(stat.category) + '22',
                      color: getCategoryColor(stat.category),
                      border: `1px solid ${getCategoryColor(stat.category)}44`
                    }}>
                      {stat.category}
                    </span>
                  </td>
                  <td style={{...tableCellStyle, textAlign: 'center'}}>{stat.usageCount}×</td>
                  <td style={{
                    ...tableCellStyle,
                    textAlign: 'center',
                    fontWeight: '600',
                    color: getSuccessColor(stat.successRate)
                  }}>
                    {Math.round(stat.successRate)}%
                  </td>
                  <td style={{
                    ...tableCellStyle,
                    textAlign: 'center',
                    fontWeight: '600',
                    color: stat.avgCtrChange > 0 ? '#4CAF50' : '#F44336'
                  }}>
                    {stat.avgCtrChange > 0 ? '+' : ''}{stat.avgCtrChange.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recommendations */}
      <div style={{ marginTop: '32px' }}>
        <h3 style={sectionTitleStyle}>💡 Recommendations</h3>
        <div style={recommendationsStyle}>
          {topPerformers.length > 0 && (
            <div style={recommendationCardStyle}>
              <strong style={{ color: '#4CAF50' }}>✓ Double Down:</strong> Your top hook "{topPerformers[0].pattern}" 
              has a {Math.round(topPerformers[0].successRate)}% success rate. Use it more often, especially for 
              videos in the {topPerformers[0].category.toLowerCase()} style.
            </div>
          )}
          {strugglers.length > 0 && (
            <div style={recommendationCardStyle}>
              <strong style={{ color: '#FF9800' }}>⚠ Test Carefully:</strong> {strugglers.length} hook{strugglers.length > 1 ? 's have' : ' has'} success 
              rates below 40%. Consider testing different variations or avoiding these patterns for now.
            </div>
          )}
          {hookStats.length >= 10 && (
            <div style={recommendationCardStyle}>
              <strong style={{ color: '#B58AF6' }}>📈 Good Sample Size:</strong> You've tested {hookStats.length} different 
              hooks across {totalIterations} iterations. This data is reliable enough to guide your title strategy.
            </div>
          )}
          {hookStats.length < 5 && (
            <div style={recommendationCardStyle}>
              <strong style={{ color: '#666' }}>🔬 Keep Testing:</strong> Try more hook patterns from the Viral Hook 
              Library to discover what resonates with your audience. Aim for at least 10 different hooks tested.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Styles
const containerStyle = {
  padding: '24px',
  maxWidth: '1200px'
};

const titleStyle = {
  fontSize: '28px',
  fontWeight: '700',
  margin: '0 0 8px 0',
  color: '#fff'
};

const subtitleStyle = {
  color: '#999',
  fontSize: '14px',
  margin: '0 0 24px 0',
  lineHeight: '1.6'
};

const emptyStateStyle = {
  textAlign: 'center',
  padding: '48px 24px',
  backgroundColor: '#1B1B1F',
  borderRadius: '8px',
  marginTop: '24px'
};

const summaryGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
  gap: '16px',
  marginTop: '24px'
};

const statCardStyle = {
  backgroundColor: '#1B1B1F',
  padding: '20px',
  borderRadius: '8px',
  textAlign: 'center'
};

const statValueStyle = {
  fontSize: '32px',
  fontWeight: '700',
  color: '#B58AF6',
  margin: '0 0 8px 0'
};

const statLabelStyle = {
  fontSize: '13px',
  color: '#888',
  textTransform: 'uppercase',
  letterSpacing: '0.5px'
};

const sectionTitleStyle = {
  fontSize: '20px',
  fontWeight: '600',
  color: '#fff',
  margin: '0 0 16px 0'
};

const hookListStyle = {
  display: 'grid',
  gap: '16px'
};

const hookCardStyle = {
  backgroundColor: '#1B1B1F',
  padding: '16px',
  borderRadius: '8px',
  borderLeft: '3px solid #B58AF6'
};

const metricsGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(3, 1fr)',
  gap: '12px',
  marginTop: '12px'
};

const metricLabelStyle = {
  fontSize: '11px',
  color: '#888',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
  marginBottom: '4px'
};

const metricValueStyle = {
  fontSize: '16px',
  fontWeight: '600',
  color: '#fff'
};

const tableContainerStyle = {
  overflowX: 'auto',
  marginTop: '16px'
};

const tableStyle = {
  width: '100%',
  borderCollapse: 'collapse'
};

const tableHeaderRowStyle = {
  borderBottom: '2px solid #2a2a2a'
};

const tableHeaderStyle = {
  padding: '12px 8px',
  textAlign: 'center',
  fontSize: '12px',
  fontWeight: '600',
  color: '#888',
  textTransform: 'uppercase',
  letterSpacing: '0.5px'
};

const tableRowStyle = {
  borderBottom: '1px solid #1f1f1f'
};

const tableCellStyle = {
  padding: '12px 8px',
  fontSize: '13px',
  color: '#ddd'
};

const recommendationsStyle = {
  display: 'grid',
  gap: '12px',
  marginTop: '16px'
};

const recommendationCardStyle = {
  backgroundColor: '#1B1B1F',
  padding: '16px',
  borderRadius: '8px',
  fontSize: '14px',
  color: '#ddd',
  lineHeight: '1.6',
  borderLeft: '3px solid #B58AF6'
};

export default HookPerformanceTracker;
