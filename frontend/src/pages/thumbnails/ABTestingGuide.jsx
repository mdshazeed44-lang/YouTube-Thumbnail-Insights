import RelatedTools from './RelatedTools'
import React, { useState } from 'react';

const Section = ({ title, icon, children, defaultOpen = false }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border-subtle)',
      borderRadius: '8px',
      marginBottom: '12px',
      overflow: 'hidden'
    }}>
      <div
        onClick={() => setOpen(!open)}
        style={{
          padding: '16px 20px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          userSelect: 'none'
        }}
      >
        <span style={{ fontSize: '20px' }}>{icon}</span>
        <span style={{ flex: 1, fontWeight: 600, fontSize: '15px', color: '#fff' }}>{title}</span>
        <span style={{ color: 'var(--text-muted)', fontSize: '18px', transition: 'transform 0.2s', transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}>▾</span>
      </div>
      {open && (
        <div style={{ padding: '0 20px 20px', lineHeight: 1.7, color: 'var(--text-secondary, #aaa)' }}>
          {children}
        </div>
      )}
    </div>
  );
};

const Stat = ({ label, value, color = '#B58AF6' }) => (
  <div style={{
    background: 'rgba(181,138,246,0.08)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    padding: '12px 16px',
    textAlign: 'center',
    flex: '1 1 140px'
  }}>
    <div style={{ fontSize: '22px', fontWeight: 700, color }}>{value}</div>
    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>{label}</div>
  </div>
);

const Tip = ({ children, source }) => (
  <div style={{
    background: 'rgba(181,138,246,0.06)',
    borderLeft: '3px solid #B58AF6',
    padding: '12px 16px',
    borderRadius: '0 6px 6px 0',
    margin: '12px 0',
    fontSize: '13px'
  }}>
    {children}
    {source && <div style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '6px', fontStyle: 'italic' }}>— {source}</div>}
  </div>
);

const CompareRow = ({ metric, good, bad }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
    <div style={{ fontWeight: 600, fontSize: '13px', color: '#fff' }}>{metric}</div>
    <div style={{ fontSize: '13px', color: '#4ade80' }}>✓ {good}</div>
    <div style={{ fontSize: '13px', color: '#f87171' }}>✗ {bad}</div>
  </div>
);

const ABTestingGuide = () => {
  const [activeTab, setActiveTab] = useState('why');
  const tabs = [
    { id: 'why', label: 'Why Test', icon: '🎯' },
    { id: 'how', label: 'How To Test', icon: '🔬' },
    { id: 'interpret', label: 'Reading Results', icon: '📊' },
    { id: 'strategy', label: 'Advanced Strategy', icon: '🧠' },
  ];

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div style={{ marginBottom: '24px' }}>
        <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#fff', margin: '0 0 6px' }}>
          A/B Testing Guide
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: 0 }}>
          Test smarter, not more. Watch time beats CTR every time.
        </p>
      </div>

      {/* Tab navigation */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', flexWrap: 'wrap' }}>
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            style={{
              padding: '8px 16px',
              borderRadius: '6px',
              border: activeTab === t.id ? '1px solid #B58AF6' : '1px solid var(--border-subtle)',
              background: activeTab === t.id ? 'rgba(181,138,246,0.15)' : 'var(--bg-card)',
              color: activeTab === t.id ? '#B58AF6' : 'var(--text-muted)',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <span>{t.icon}</span> {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'why' && <WhyTestSection />}
      {activeTab === 'how' && <HowToSection />}
      {activeTab === 'interpret' && <InterpretSection />}
      {activeTab === 'strategy' && <StrategySection />}
    </div>
  );
};

const WhyTestSection = () => (
  <div>
    <Tip source="Todd Sherman, YouTube Sr Director of Growth & Discovery">
      "Small improvements in packaging create massive differences in outcomes." YouTube is not linear — a 10% better thumbnail can mean 2-5× more views.
    </Tip>

    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', margin: '16px 0' }}>
      <Stat label="MrBeast concepts per video" value="50+" />
      <Stat label="Variations tested" value="3" />
      <Stat label="Min impressions needed" value="50K+" />
    </div>

    <Section title="Watch Time > Click-Through Rate" icon="⏱️" defaultOpen>
      <p style={{ margin: '0 0 10px' }}>
        YouTube's built-in A/B test shows <strong style={{ color: '#fff' }}>watch time results, not just CTR</strong>. This is intentional.
      </p>
      <CompareRow metric="High CTR, low retention" good="" bad="Clickbait — viewers leave fast" />
      <CompareRow metric="Lower CTR, high retention" good="Viewers stay & watch" bad="" />
      <CompareRow metric="High CTR + high retention" good="The goal — test for this" bad="" />
      <Tip source="MrBeast/Chucky Appleby">
        A thumbnail that gets clicks but loses viewers isn't successful. A thumbnail that gets fewer clicks but retains viewers longer = better overall performance.
      </Tip>
    </Section>

    <Section title="Why Changing Thumbnails Works" icon="🔄">
      <p style={{ margin: '0 0 10px' }}>A common myth: "changing your thumbnail triggers an algorithm boost." <strong style={{ color: '#fff' }}>This is false.</strong></p>
      <ul style={{ margin: 0, paddingLeft: '20px' }}>
        <li>YouTube does <strong style={{ color: '#fff' }}>not</strong> re-index when you change metadata</li>
        <li>But if the new thumbnail performs better, you'll see results <strong style={{ color: '#fff' }}>within seconds</strong></li>
        <li>All lift comes from <strong style={{ color: '#fff' }}>audience reaction</strong>, not algorithm favoritism</li>
      </ul>
      <Tip source="Todd Sherman, YouTube">
        The algorithm responds to viewer behavior. A better thumbnail → more clicks → more watch time → algorithm serves it more. No special re-indexing needed.
      </Tip>
    </Section>
  </div>
);

const HowToSection = () => (
  <div>
    <Section title="YouTube's Built-In A/B Test" icon="🧪" defaultOpen>
      <p style={{ margin: '0 0 12px' }}>YouTube lets you test up to <strong style={{ color: '#fff' }}>3 thumbnail variations</strong> simultaneously.</p>

      <div style={{ display: 'grid', gap: '8px', marginBottom: '12px' }}>
        {[
          { step: '1', text: 'Upload your video with your best thumbnail' },
          { step: '2', text: 'Go to video details → "Test & Compare" section' },
          { step: '3', text: 'Upload 2 additional thumbnail variations' },
          { step: '4', text: 'YouTube splits traffic equally between all 3' },
          { step: '5', text: 'Wait for 50,000+ impressions before judging' },
          { step: '6', text: 'YouTube declares a winner based on watch time' },
        ].map(s => (
          <div key={s.step} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
            <div style={{
              width: '24px', height: '24px', borderRadius: '50%',
              background: 'rgba(181,138,246,0.2)', color: '#B58AF6',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '12px', fontWeight: 700, flexShrink: 0
            }}>{s.step}</div>
            <span style={{ fontSize: '13px', color: '#ccc' }}>{s.text}</span>
          </div>
        ))}
      </div>

      <Tip source="Chucky Appleby, MrBeast's thumbnail designer">
        MrBeast's team creates 3 variations for every video and always runs the A/B test. Sometimes they run multiple rounds — testing the winner against 2 new options.
      </Tip>
    </Section>

    <Section title="What to Test (One Variable at a Time)" icon="🎛️">
      <p style={{ margin: '0 0 12px' }}>Change <strong style={{ color: '#fff' }}>one element</strong> per variation so you know what caused the difference:</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '8px' }}>
        {[
          { var: 'Text overlay', ex: '"$10K" vs "$10,000" vs no text' },
          { var: 'Background color', ex: 'Red vs blue vs yellow' },
          { var: 'Facial expression', ex: 'Shock vs smile vs serious' },
          { var: 'Composition', ex: 'Face left vs face right vs centered' },
          { var: 'Object emphasis', ex: 'Product large vs product small' },
          { var: 'Contrast style', ex: 'Bright vs dark vs split' },
        ].map(v => (
          <div key={v.var} style={{
            background: 'rgba(181,138,246,0.06)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '6px', padding: '10px 12px'
          }}>
            <div style={{ fontWeight: 600, fontSize: '13px', color: '#fff', marginBottom: '4px' }}>{v.var}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{v.ex}</div>
          </div>
        ))}
      </div>
    </Section>

    <Section title="The 50,000 Impression Rule" icon="📏">
      <p style={{ margin: '0 0 10px' }}>
        Don't judge results too early. Statistical significance requires volume.
      </p>
      <div style={{
        background: 'rgba(248,113,113,0.08)',
        border: '1px solid rgba(248,113,113,0.2)',
        borderRadius: '6px', padding: '12px 16px', margin: '8px 0'
      }}>
        <div style={{ fontSize: '13px', color: '#f87171', fontWeight: 600, marginBottom: '4px' }}>⚠️ Common mistake</div>
        <div style={{ fontSize: '13px', color: '#ccc' }}>
          Judging a test after 5,000 impressions. Results can flip dramatically as the sample grows. Wait for at least 50,000 impressions per variation.
        </div>
      </div>
      <Tip source="MrBeast Team">
        Audience composition changes over a video's lifetime. Week 1 audience ≠ Month 1 audience. Early results may not hold as the video reaches broader audiences.
      </Tip>
    </Section>
  </div>
);

const InterpretSection = () => (
  <div>
    <Section title="Reading YouTube's Test Results" icon="📈" defaultOpen>
      <p style={{ margin: '0 0 12px' }}>YouTube shows you which thumbnail generated more <strong style={{ color: '#fff' }}>watch time</strong>. Here's how to think about it:</p>

      <CompareRow metric="Metric" good="What it means (good)" bad="What it means (bad)" />
      <CompareRow metric="Higher watch time" good="Viewers click AND stay" bad="" />
      <CompareRow metric="Higher CTR only" good="" bad="May be clickbait — check retention" />
      <CompareRow metric="Similar results" good="" bad="Variations too similar — test bigger changes" />
      <CompareRow metric="Clear winner fast" good="Strong signal — swap" bad="" />
      <CompareRow metric="No winner after 100K" good="" bad="Difference is negligible — pick either" />
    </Section>

    <Section title="The Audience Shift Problem" icon="🔀">
      <p style={{ margin: '0 0 10px' }}>
        Your video reaches different audiences over time:
      </p>
      <div style={{ display: 'grid', gap: '6px', marginBottom: '12px' }}>
        {[
          { phase: 'Hour 1-24', audience: 'Subscribers & hardcore fans', note: 'They\'d click anything from you' },
          { phase: 'Day 2-7', audience: 'Browse & suggested traffic', note: 'Thumbnail matters most here' },
          { phase: 'Week 2+', audience: 'Search & external traffic', note: 'Different intent entirely' },
        ].map(p => (
          <div key={p.phase} style={{
            display: 'grid', gridTemplateColumns: '100px 1fr 1fr', gap: '8px',
            padding: '8px 12px', background: 'rgba(181,138,246,0.04)', borderRadius: '4px'
          }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: '#B58AF6' }}>{p.phase}</div>
            <div style={{ fontSize: '12px', color: '#ccc' }}>{p.audience}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{p.note}</div>
          </div>
        ))}
      </div>
      <Tip>
        This is why early A/B test results can flip. A thumbnail that wins with subscribers may lose with browse traffic. Let the test run long enough to capture all audience segments.
      </Tip>
    </Section>

    <Section title="When to Swap a Thumbnail (Post-Publish)" icon="🔁">
      <p style={{ margin: '0 0 10px' }}>You can change thumbnails on published videos anytime. Consider swapping when:</p>
      <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '13px' }}>
        <li><strong style={{ color: '#fff' }}>CTR drops below 4-5%</strong> — your thumbnail isn't compelling enough</li>
        <li><strong style={{ color: '#fff' }}>Video underperforms expectations</strong> — try the Expected Outcome Framework (Paddy Galloway)</li>
        <li><strong style={{ color: '#fff' }}>You learn something new</strong> — apply insights from successful videos</li>
        <li><strong style={{ color: '#fff' }}>Seasonal relevance</strong> — update imagery to match current events/trends</li>
      </ul>
      <Tip source="Paddy Galloway">
        Use the Expected Outcome Framework: before uploading, predict performance (1-10). If it underperforms your prediction, the thumbnail is the first thing to revisit.
      </Tip>
    </Section>
  </div>
);

const StrategySection = () => (
  <div>
    <Section title="MrBeast's Multi-Round Testing" icon="🏆" defaultOpen>
      <p style={{ margin: '0 0 10px' }}>
        MrBeast doesn't stop at one round. Their process:
      </p>
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', margin: '12px 0' }}>
        {['Round 1: Test 3 variations', '→ Winner advances', 'Round 2: Winner vs 2 new options', '→ Best overall wins'].map((s, i) => (
          <div key={i} style={{
            padding: '8px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: 500,
            background: i % 2 === 0 ? 'rgba(181,138,246,0.12)' : 'transparent',
            color: i % 2 === 0 ? '#B58AF6' : 'var(--text-muted)',
            border: i % 2 === 0 ? '1px solid rgba(181,138,246,0.3)' : 'none'
          }}>{s}</div>
        ))}
      </div>
      <p style={{ margin: '10px 0 0', fontSize: '13px', color: '#ccc' }}>
        This ensures you're not just picking the best of a bad batch — you're iterating toward the strongest possible thumbnail.
      </p>
    </Section>

    <Section title="What NOT to Test" icon="🚫">
      <p style={{ margin: '0 0 10px' }}>Not everything is worth testing. Skip these:</p>
      <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '13px' }}>
        <li><strong style={{ color: '#f87171' }}>Logo placement</strong> — logos don't belong on thumbnails at all (vidIQ)</li>
        <li><strong style={{ color: '#f87171' }}>Minor font changes</strong> — viewers won't notice at feed size</li>
        <li><strong style={{ color: '#f87171' }}>Subtle color shifts</strong> — go bold or don't bother</li>
        <li><strong style={{ color: '#f87171' }}>Border styles</strong> — outdated tactic, wastes space</li>
      </ul>
      <Tip>
        Test things that change the <strong style={{ color: '#fff' }}>story</strong> your thumbnail tells, not the cosmetic details. Different emotion, different object, different composition — not different shade of blue.
      </Tip>
    </Section>

    <Section title="Autoplay: The New Testing Frontier" icon="▶️">
      <p style={{ margin: '0 0 10px' }}>
        YouTube now autoplays videos on hover. This changes the game:
      </p>
      <ul style={{ margin: '0 0 12px', paddingLeft: '20px', fontSize: '13px' }}>
        <li>First <strong style={{ color: '#fff' }}>5-6 seconds</strong> should visually match your thumbnail</li>
        <li>No audio needed — most viewers don't enable sound on hover</li>
        <li>Confirms the thumbnail's promise visually</li>
        <li>Can convert undecided viewers into full clicks</li>
      </ul>
      <Tip source="Chucky Appleby, MrBeast">
        Think of the autoplay preview as a "second thumbnail" — it's another chance to sell the click. If your first 5 seconds contradict or bore, you lose the viewer you almost had.
      </Tip>
    </Section>

    <Section title="The Expected Outcome Framework" icon="🎯">
      <p style={{ margin: '0 0 10px' }}>
        Before uploading, predict your video's performance on a 1-10 scale. This reframes how you interpret results:
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', margin: '10px 0' }}>
        {[
          { pred: 'Predicted 8, got 8', result: '✅ Success — packaging worked', color: '#4ade80' },
          { pred: 'Predicted 8, got 4', result: '🔄 Thumbnail needs work', color: '#f87171' },
          { pred: 'Predicted 5, got 5', result: '✅ Expected — it was an experiment', color: '#4ade80' },
          { pred: 'Predicted 5, got 8', result: '💡 Study why — learn from it', color: '#B58AF6' },
        ].map(e => (
          <div key={e.pred} style={{
            background: 'rgba(181,138,246,0.04)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '6px', padding: '10px 12px'
          }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>{e.pred}</div>
            <div style={{ fontSize: '12px', color: e.color }}>{e.result}</div>
          </div>
        ))}
      </div>
      <Tip source="Paddy Galloway">
        This prevents emotional overreaction. If you expected a video to be a 5/10 experiment and it performs at 5/10, that's not failure — it's data.
      </Tip>
    </Section>

      <RelatedTools links={[
        { tab: 'beforeafter', label: 'Before/After Tool', icon: '↔️', reason: 'Compare your A/B variants side by side' },
        { tab: 'audit', label: 'Audit Tool', icon: '🔍', reason: 'Score variants before testing' },
        { tab: 'trends', label: 'Thumbnail Trends', icon: '📈', reason: 'Know what to test next' },
      ]} />
  </div>
);

export default ABTestingGuide;
