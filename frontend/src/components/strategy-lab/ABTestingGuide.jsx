import React from 'react';

export default function ABTestingGuide() {
  return (
    <div className="section-card">
      <h2>📊 Advanced A/B Testing Guide</h2>
      
      <div className="guide-section">
        <h3>When to A/B Test</h3>
        <div className="test-scenarios">
          <div className="scenario-card">
            <strong>✅ Good Candidates:</strong>
            <ul>
              <li>High-value evergreen content (will drive traffic for months)</li>
              <li>New series launches (pattern will repeat across episodes)</li>
              <li>Underperforming videos with good retention (packaging problem, not content)</li>
              <li>Testing a new formula/hook style across your niche</li>
            </ul>
          </div>
          <div className="scenario-card">
            <strong>❌ Skip Testing:</strong>
            <ul>
              <li>News/trending topics (window too short, timeliness matters more)</li>
              <li>Videos already performing above niche average CTR</li>
              <li>One-off experiments (not enough future value from the insight)</li>
              <li>When you don't have enough traffic (see sample size below)</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="guide-section">
        <h3>What to Test</h3>
        <div className="test-variables">
          <div className="variable-card">
            <h4>Title Only</h4>
            <p className="test-premise">Same thumbnail, two title approaches</p>
            <ul>
              <li><strong>Hook style:</strong> curiosity gap vs. bold claim</li>
              <li><strong>Specificity:</strong> "10 tips" vs. "Exactly what I did"</li>
              <li><strong>Framing:</strong> problem vs. solution angle</li>
              <li><strong>Length:</strong> punchy (40 chars) vs. detailed (65 chars)</li>
            </ul>
          </div>
          <div className="variable-card">
            <h4>Thumbnail Only</h4>
            <p className="test-premise">Same title, two thumbnail variants</p>
            <ul>
              <li><strong>Emotion:</strong> shock vs. curiosity vs. excitement</li>
              <li><strong>Text amount:</strong> 3 words vs. none</li>
              <li><strong>Composition:</strong> face-focused vs. context-heavy</li>
              <li><strong>Color scheme:</strong> high-contrast vs. brand-consistent</li>
            </ul>
          </div>
          <div className="variable-card">
            <h4>Both (Advanced)</h4>
            <p className="test-premise">Two complete packaging strategies</p>
            <ul>
              <li><strong>When:</strong> Testing fundamentally different positioning</li>
              <li><strong>Example:</strong> "Beginner guide" package vs. "Expert deep-dive" package</li>
              <li><strong>Risk:</strong> Can't isolate which element drove the win</li>
              <li><strong>Reward:</strong> Tests the full viewer perception/promise match</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="guide-section">
        <h3>How to Set Up Tests</h3>
        <div className="setup-grid">
          <div className="setup-card">
            <h4>Timing Strategy</h4>
            <table className="timing-table">
              <thead>
                <tr>
                  <th>Channel Size</th>
                  <th>Test Duration</th>
                  <th>Why</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>&lt;10K subs</td>
                  <td>48-72 hours</td>
                  <td>Most impressions happen early, need quick signal</td>
                </tr>
                <tr>
                  <td>10K-100K</td>
                  <td>24-48 hours</td>
                  <td>Faster velocity, can declare winner sooner</td>
                </tr>
                <tr>
                  <td>100K+</td>
                  <td>12-24 hours</td>
                  <td>High traffic volume = statistical significance fast</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="setup-card">
            <h4>Sample Size Reality Check</h4>
            <div className="sample-guide">
              <p><strong>Minimum impressions needed:</strong> ~1,000 per variant</p>
              <p><strong>Why:</strong> Below that, noise dominates signal</p>
              <p><strong>Example:</strong> If your typical video gets 500 impressions in first 24h, you need to wait 48h+ or skip A/B testing</p>
              <p className="warning-note">⚠️ YouTube's A/B test tool splits traffic 50/50 — if you only get 800 impressions total, each variant sees ~400. Not enough.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="guide-section">
        <h3>Reading Results</h3>
        <div className="results-grid">
          <div className="metric-priority">
            <h4>Primary Metric: CTR</h4>
            <p>This is what you're optimizing. Winner = higher CTR.</p>
            <div className="significance-guide">
              <strong>When to trust the result:</strong>
              <ul>
                <li><strong>Clear win:</strong> 15%+ CTR difference, 1K+ impressions each → Trust it</li>
                <li><strong>Marginal:</strong> 5-10% difference → Needs more data or higher sample</li>
                <li><strong>Noise:</strong> &lt;5% difference → Variants performed equally, pick your favorite</li>
              </ul>
            </div>
          </div>
          <div className="metric-priority">
            <h4>Secondary Check: AVD/Retention</h4>
            <p>Confirms the winner didn't just clickbait</p>
            <div className="retention-check">
              <strong>Red flag scenarios:</strong>
              <ul>
                <li>Winner has +20% CTR but -15% AVD → Overpromised, viewers bounced</li>
                <li>Winner has worse 0-30s retention → Misleading hook</li>
              </ul>
              <p className="insight">💡 <strong>Ideal:</strong> CTR winner also has equal or better retention = true packaging improvement</p>
            </div>
          </div>
        </div>
      </div>

      <div className="guide-section">
        <h3>Common Mistakes</h3>
        <div className="mistakes-grid">
          <div className="mistake-card">
            <h4>❌ Testing too many variables</h4>
            <p>Changing title, thumbnail, AND upload time makes results unreadable</p>
            <p className="fix">✅ Change ONE thing at a time</p>
          </div>
          <div className="mistake-card">
            <h4>❌ Calling it too early</h4>
            <p>Declaring a winner after 6 hours and 200 impressions</p>
            <p className="fix">✅ Wait for 1K+ impressions per variant minimum</p>
          </div>
          <div className="mistake-card">
            <h4>❌ Ignoring retention</h4>
            <p>Picking the CTR winner even when AVD dropped 20%</p>
            <p className="fix">✅ Always check retention — CTR+AVD together = real success</p>
          </div>
          <div className="mistake-card">
            <h4>❌ Testing low-traffic videos</h4>
            <p>Running A/B tests on videos that get 300 impressions total</p>
            <p className="fix">✅ Save testing for videos that will get 2K+ impressions (1K per variant)</p>
          </div>
          <div className="mistake-card">
            <h4>❌ Not documenting learnings</h4>
            <p>Running 10 tests but forgetting what worked</p>
            <p className="fix">✅ Keep a test log: what you tested, winner, and why you think it won</p>
          </div>
          <div className="mistake-card">
            <h4>❌ Testing fundamentally different content</h4>
            <p>"Beginner tutorial" title vs. "Advanced deep-dive" title on same video</p>
            <p className="fix">✅ Test variants of the SAME positioning, not different target audiences</p>
          </div>
        </div>
      </div>

      <div className="guide-section action-section">
        <h3>Quick Decision Tree</h3>
        <div className="decision-tree">
          <div className="decision-node">
            <p className="decision-question"><strong>Is this evergreen or high-value content?</strong></p>
            <div className="decision-branches">
              <div className="branch">
                <span className="branch-label">NO →</span>
                <span className="branch-outcome">Skip test, ship it, move on</span>
              </div>
              <div className="branch">
                <span className="branch-label">YES →</span>
                <span className="branch-outcome">Continue ↓</span>
              </div>
            </div>
          </div>
          <div className="decision-node">
            <p className="decision-question"><strong>Will this get 2K+ impressions in 48 hours?</strong></p>
            <div className="decision-branches">
              <div className="branch">
                <span className="branch-label">NO →</span>
                <span className="branch-outcome">Not enough traffic to test reliably</span>
              </div>
              <div className="branch">
                <span className="branch-label">YES →</span>
                <span className="branch-outcome">Continue ↓</span>
              </div>
            </div>
          </div>
          <div className="decision-node">
            <p className="decision-question"><strong>Do you have a clear hypothesis?</strong></p>
            <div className="decision-branches">
              <div className="branch">
                <span className="branch-label">NO →</span>
                <span className="branch-outcome">Don't test randomly, form a hypothesis first</span>
              </div>
              <div className="branch">
                <span className="branch-label">YES →</span>
                <span className="branch-outcome">Run the test! 🚀</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .guide-section {
          margin-bottom: 2rem;
        }

        .guide-section h3 {
          color: #B58AF6;
          font-size: 1.3rem;
          margin-bottom: 1rem;
          font-weight: 600;
        }

        .test-scenarios {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
          margin-top: 1rem;
        }

        .scenario-card {
          background: rgba(181, 138, 246, 0.05);
          border: 1px solid rgba(181, 138, 246, 0.2);
          border-radius: 8px;
          padding: 1rem;
        }

        .scenario-card strong {
          display: block;
          margin-bottom: 0.5rem;
          font-size: 1.05rem;
        }

        .scenario-card ul {
          margin: 0;
          padding-left: 1.2rem;
        }

        .scenario-card li {
          margin-bottom: 0.4rem;
          line-height: 1.5;
        }

        .test-variables {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 1rem;
          margin-top: 1rem;
        }

        .variable-card {
          background: #1B1B1F;
          border: 1px solid #2A2A2E;
          border-radius: 8px;
          padding: 1rem;
        }

        .variable-card h4 {
          color: #B58AF6;
          margin-bottom: 0.5rem;
          font-size: 1.1rem;
        }

        .test-premise {
          color: #888;
          font-size: 0.9rem;
          font-style: italic;
          margin-bottom: 0.75rem;
        }

        .variable-card ul {
          margin: 0;
          padding-left: 1.2rem;
        }

        .variable-card li {
          margin-bottom: 0.4rem;
          line-height: 1.5;
        }

        .variable-card strong {
          color: #B58AF6;
        }

        .setup-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.5rem;
          margin-top: 1rem;
        }

        .setup-card h4 {
          color: #B58AF6;
          margin-bottom: 1rem;
          font-size: 1.1rem;
        }

        .timing-table {
          width: 100%;
          border-collapse: collapse;
        }

        .timing-table th,
        .timing-table td {
          text-align: left;
          padding: 0.75rem;
          border-bottom: 1px solid #2A2A2E;
        }

        .timing-table th {
          color: #B58AF6;
          font-weight: 600;
          font-size: 0.9rem;
        }

        .timing-table td {
          font-size: 0.95rem;
        }

        .sample-guide p {
          margin-bottom: 0.75rem;
          line-height: 1.6;
        }

        .sample-guide strong {
          color: #B58AF6;
        }

        .warning-note {
          background: rgba(255, 152, 0, 0.1);
          border-left: 3px solid #FF9800;
          padding: 0.75rem;
          margin-top: 1rem;
          font-size: 0.95rem;
        }

        .results-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.5rem;
          margin-top: 1rem;
        }

        .metric-priority h4 {
          color: #B58AF6;
          margin-bottom: 0.75rem;
          font-size: 1.1rem;
        }

        .metric-priority > p {
          margin-bottom: 1rem;
          color: #aaa;
        }

        .significance-guide strong,
        .retention-check strong {
          display: block;
          margin-bottom: 0.5rem;
          color: #B58AF6;
        }

        .significance-guide ul,
        .retention-check ul {
          margin: 0.5rem 0;
          padding-left: 1.2rem;
        }

        .significance-guide li,
        .retention-check li {
          margin-bottom: 0.5rem;
          line-height: 1.5;
        }

        .insight {
          background: rgba(76, 175, 80, 0.1);
          border-left: 3px solid #4CAF50;
          padding: 0.75rem;
          margin-top: 1rem;
          font-size: 0.95rem;
        }

        .mistakes-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 1rem;
          margin-top: 1rem;
        }

        .mistake-card {
          background: rgba(244, 67, 54, 0.05);
          border: 1px solid rgba(244, 67, 54, 0.2);
          border-radius: 8px;
          padding: 1rem;
        }

        .mistake-card h4 {
          color: #F44336;
          margin-bottom: 0.5rem;
          font-size: 1.05rem;
        }

        .mistake-card p {
          margin-bottom: 0.5rem;
          line-height: 1.5;
        }

        .fix {
          color: #4CAF50;
          font-weight: 500;
        }

        .action-section {
          background: rgba(181, 138, 246, 0.05);
          border: 1px solid rgba(181, 138, 246, 0.2);
          border-radius: 8px;
          padding: 1.5rem;
        }

        .decision-tree {
          margin-top: 1rem;
        }

        .decision-node {
          margin-bottom: 1.5rem;
          padding-bottom: 1.5rem;
          border-bottom: 1px solid rgba(181, 138, 246, 0.2);
        }

        .decision-node:last-child {
          border-bottom: none;
          margin-bottom: 0;
          padding-bottom: 0;
        }

        .decision-question {
          font-size: 1.1rem;
          color: #B58AF6;
          margin-bottom: 1rem;
          font-weight: 500;
        }

        .decision-branches {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .branch {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.75rem;
          background: #1B1B1F;
          border-radius: 6px;
        }

        .branch-label {
          color: #B58AF6;
          font-weight: 600;
          min-width: 60px;
        }

        .branch-outcome {
          color: #ddd;
        }

        @media (max-width: 768px) {
          .test-scenarios,
          .setup-grid,
          .results-grid {
            grid-template-columns: 1fr;
          }

          .test-variables {
            grid-template-columns: 1fr;
          }

          .mistakes-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
