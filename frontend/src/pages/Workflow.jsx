import { useState } from 'react'

const Section = ({ title, emoji, children, defaultOpen = false }) => {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div style={{
      background: '#1B1B1F',
      borderRadius: 8,
      marginBottom: 16,
      border: '1px solid #2a2a2e',
      overflow: 'hidden',
    }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: '100%',
          padding: '16px 20px',
          background: 'none',
          border: 'none',
          color: '#fff',
          fontSize: 16,
          fontWeight: 600,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          textAlign: 'left',
        }}
      >
        <span style={{ fontSize: 20 }}>{emoji}</span>
        <span style={{ flex: 1 }}>{title}</span>
        <span style={{ color: '#666', fontSize: 14, transition: 'transform 0.2s', transform: open ? 'rotate(180deg)' : 'rotate(0)' }}>▼</span>
      </button>
      {open && (
        <div style={{ padding: '0 20px 20px', color: '#ccc', fontSize: 14, lineHeight: 1.7 }}>
          {children}
        </div>
      )}
    </div>
  )
}

const Code = ({ children }) => (
  <code style={{
    background: '#141416',
    padding: '2px 6px',
    borderRadius: 4,
    fontSize: 13,
    color: '#B58AF6',
    fontFamily: 'monospace',
  }}>{children}</code>
)

const Step = ({ number, title, detail, model, time }) => (
  <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'flex-start' }}>
    <div style={{
      width: 28, height: 28, borderRadius: '50%',
      background: '#B58AF6', color: '#000',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 13, fontWeight: 700, flexShrink: 0, marginTop: 2,
    }}>{number}</div>
    <div>
      <div style={{ fontWeight: 600, color: '#fff', marginBottom: 4 }}>
        {title}
        {model && <span style={{ color: '#B58AF6', fontWeight: 400, fontSize: 12, marginLeft: 8 }}>{model}</span>}
        {time && <span style={{ color: '#666', fontWeight: 400, fontSize: 12, marginLeft: 8 }}>~{time}</span>}
      </div>
      <div style={{ color: '#999', fontSize: 13 }}>{detail}</div>
    </div>
  </div>
)

const Tag = ({ color, children }) => (
  <span style={{
    background: color + '22',
    color: color,
    padding: '2px 8px',
    borderRadius: 4,
    fontSize: 12,
    fontWeight: 600,
    marginRight: 6,
  }}>{children}</span>
)

const Workflow = () => {
  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 20px' }}>
      <h1 style={{
        fontFamily: "'Bebas Neue', sans-serif",
        fontSize: 36,
        color: '#fff',
        marginBottom: 4,
        letterSpacing: 1,
      }}>How We Make Titles</h1>
      <p style={{ color: '#666', fontSize: 14, marginBottom: 32 }}>
        Last updated: 15 Feb 2026 — Hook-first pipeline v3 (slimmed analysis)
      </p>

      {/* ── OVERVIEW ── */}
      <Section title="Pipeline Overview" emoji="🔄" defaultOpen={true}>
        <p style={{ marginBottom: 16 }}>
          The generator uses a <strong style={{ color: '#fff' }}>hook-first architecture</strong>. Instead of starting from title formulas and trying to fit them to a video, 
          we extract the most compelling <em>moments</em> from the transcript itself and package each one differently.
        </p>
        <div style={{ background: '#141416', borderRadius: 6, padding: 16, marginBottom: 16 }}>
          <Step number={1} title="Analyze Transcript" model="Opus 4.6" time="~15s"
            detail="Focused extraction: model thinks through opening vs deep internally, outputs only what generation needs — hooks, core angle, audience, entities." />
          <Step number={2} title="Select Top 4 Hooks" model="Algorithm" time="<1s"
            detail="Diversity-maximizing selection. Picks hooks that represent different DIMENSIONS of the video — not just the 4 strongest." />
          <Step number={3} title="Generate Titles (×4 parallel)" model="Opus 4.6" time="20s"
            detail="One LLM call per hook. Each generates 5 title variations using different packaging techniques. Self-scored on BEN." />
          <Step number={4} title="Display in 4 Columns" model="—" time="<1s"
            detail="Each column = one hook. Column headers show the actual hook text and type. 20 titles total across 4 angles." />
        </div>
        <p style={{ color: '#999', fontSize: 13 }}>
          <strong style={{ color: '#ccc' }}>Total time:</strong> ~37 seconds (15s analyze + 20s generate + 2s overhead). 
          5 Opus calls total (1 analyze + 4 generate in parallel).
        </p>
      </Section>

      {/* ── STEP 1: ANALYSIS ── */}
      <Section title="Step 1: Transcript Analysis" emoji="🔍">
        <p style={{ marginBottom: 12 }}>
          The model reads the transcript and <strong style={{ color: '#fff' }}>internally</strong> identifies the opening boundary and buried gems — 
          but only <strong style={{ color: '#fff' }}>outputs what generation actually uses</strong>. No wasted tokens on fields nobody reads.
        </p>
        
        <h4 style={{ color: '#B58AF6', marginBottom: 8 }}>Internal Thinking (not output)</h4>
        <p style={{ marginBottom: 16 }}>
          The model thinks through: where does the opening end? What did the creator lead with (primary hooks, 60% weight)? 
          What's buried deeper that's more compelling (secondary hooks, 40% weight)? What entities appear? 
          This happens inside the model's reasoning — we don't pay output tokens for scaffolding.
        </p>

        <h4 style={{ color: '#B58AF6', marginBottom: 8 }}>What Gets Output (5 fields only)</h4>
        <ul style={{ paddingLeft: 20, marginBottom: 12 }}>
          <li><strong style={{ color: '#fff' }}>video_type</strong> — prediction, explainer, opinion, story, etc.</li>
          <li><strong style={{ color: '#fff' }}>core_angle</strong> — the single most compelling thing about the video (1 sentence)</li>
          <li><strong style={{ color: '#fff' }}>audience</strong> — who needs to click this, by emotional state (1 sentence)</li>
          <li><strong style={{ color: '#fff' }}>entities</strong> — people/companies with fame level and title-friendly labels</li>
          <li><strong style={{ color: '#fff' }}>title_hooks</strong> — 8-10 hooks with type, source, raw transcript quote, and strength score</li>
        </ul>
        <p style={{ color: '#999', fontSize: 13 }}>
          Previously the analysis returned 30+ fields (opening_analysis, deep_analysis, emotional_triggers, stakes, etc.) — 
          most were never used by generation. Slimming to 5 fields means the model spends all its attention on hook quality.
        </p>
      </Section>

      {/* ── STEP 2: HOOK SELECTION ── */}
      <Section title="Step 2: Hook Selection (Diversity Algorithm)" emoji="💎">
        <p style={{ marginBottom: 12 }}>
          The analysis produces 8-10 hooks. We need 4 (one per column). Simply picking the top 4 by strength leads to 
          <strong style={{ color: '#fff' }}> thematic overlap</strong> — all hooks end up being the same idea said 4 ways.
        </p>

        <h4 style={{ color: '#B58AF6', marginBottom: 8 }}>How Selection Works</h4>
        <ol style={{ paddingLeft: 20, marginBottom: 16 }}>
          <li style={{ marginBottom: 8 }}>Start with the <strong style={{ color: '#fff' }}>strongest hook</strong> (highest strength score)</li>
          <li style={{ marginBottom: 8 }}>For each remaining slot, score every candidate on <strong style={{ color: '#fff' }}>diversity from already-selected hooks</strong>:
            <ul style={{ marginTop: 4 }}>
              <li>Different <Code>type</Code> (stat vs quote vs analogy etc.) → <Tag color="#4CAF50">+3</Tag></li>
              <li>Different <Code>source</Code> (opening vs deep) → <Tag color="#2196F3">+2</Tag></li>
              <li>Low word overlap (≤2 shared words of 5+ chars) → <Tag color="#FF9800">+2</Tag></li>
              <li>Strength score as tiebreaker → <Tag color="#9C27B0">+0 to +1</Tag></li>
            </ul>
          </li>
          <li>Pick the candidate with the highest diversity score</li>
        </ol>

        <h4 style={{ color: '#B58AF6', marginBottom: 8 }}>The Diamond Principle</h4>
        <p style={{ marginBottom: 12 }}>
          Each hook should show a <em>different facet</em> of the video. The LLM is instructed to find hooks across these dimensions:
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 0 }}>
          <Tag color="#E91E63">📊 A specific number/stat</Tag>
          <Tag color="#9C27B0">🪞 A vivid analogy</Tag>
          <Tag color="#3F51B5">🔮 A prediction + timeline</Tag>
          <Tag color="#009688">💡 A surprising revelation</Tag>
          <Tag color="#FF5722">🗣️ A punchy creator quote</Tag>
          <Tag color="#795548">⚡ A contrast/tension</Tag>
          <Tag color="#607D8B">❤️ An emotional stakes moment</Tag>
          <Tag color="#F44336">🏢 A named entity doing something unexpected</Tag>
        </div>
      </Section>

      {/* ── STEP 3: GENERATION ── */}
      <Section title="Step 3: Title Generation (4 Parallel Calls)" emoji="✍️">
        <p style={{ marginBottom: 12 }}>
          Each of the 4 selected hooks gets its own Opus call. Each generates <strong style={{ color: '#fff' }}>5 title variations</strong> drawing from 
          three layers of packaging intelligence:
        </p>

        <h4 style={{ color: '#B58AF6', marginBottom: 8 }}>Three Data Sources Per Hook</h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }}>
          <div style={{ background: '#141416', borderRadius: 6, padding: 16 }}>
            <div style={{ color: '#10B981', fontWeight: 700, fontSize: 14, marginBottom: 6 }}>🧪 A/B-Tested Formulas</div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 8 }}>108 Creator Hooks formulas with real CTR lift data, winners vs losers from split tests.</div>
            <div style={{ color: '#ccc', fontSize: 12 }}>Matched to each hook by type — a stat hook gets number/proof formulas, a prediction hook gets timeline/extreme formulas.</div>
          </div>
          <div style={{ background: '#141416', borderRadius: 6, padding: 16 }}>
            <div style={{ color: '#F59E0B', fontWeight: 700, fontSize: 14, marginBottom: 6 }}>📊 Outlier Database</div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 8 }}>1,900+ viral titles from our scanner — real titles that massively outperformed their channel average.</div>
            <div style={{ color: '#ccc', fontSize: 12 }}>Topic-matched where possible, otherwise top performers across all niches for structural inspiration.</div>
          </div>
          <div style={{ background: '#141416', borderRadius: 6, padding: 16 }}>
            <div style={{ color: '#a855f7', fontWeight: 700, fontSize: 14, marginBottom: 6 }}>🎨 General Techniques</div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 8 }}>7 core packaging techniques: bold claim, curiosity gap, reframe, quote, specific+timeline, contrast, emotional trigger.</div>
            <div style={{ color: '#ccc', fontSize: 12 }}>Fallback toolkit when no A/B-tested formula is a natural fit for the hook.</div>
          </div>
        </div>

        <h4 style={{ color: '#B58AF6', marginBottom: 8 }}>How Formulas Are Matched to Hooks</h4>
        <div style={{ background: '#141416', borderRadius: 6, padding: 16, marginBottom: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 16px', fontSize: 13 }}>
            <Tag color="#E91E63">stat hook</Tag><span style={{ color: '#ccc' }}>→ Extreme, Lists, Curiosity formulas</span>
            <Tag color="#9C27B0">quote hook</Tag><span style={{ color: '#ccc' }}>→ Broad vs Narrow, Simplify, Statements formulas</span>
            <Tag color="#3F51B5">claim hook</Tag><span style={{ color: '#ccc' }}>→ Negativity, Statements, Extreme, Curiosity formulas</span>
            <Tag color="#009688">analogy hook</Tag><span style={{ color: '#ccc' }}>→ Simplify, Broad vs Narrow, Curiosity formulas</span>
            <Tag color="#FF5722">revelation hook</Tag><span style={{ color: '#ccc' }}>→ Curiosity, Negativity, Extreme formulas</span>
            <Tag color="#795548">contrast hook</Tag><span style={{ color: '#ccc' }}>→ Negativity, Broad vs Narrow, Statements formulas</span>
            <Tag color="#607D8B">prediction hook</Tag><span style={{ color: '#ccc' }}>→ Extreme, Curiosity, Negativity formulas</span>
          </div>
          <p style={{ color: '#999', fontSize: 12, marginTop: 10, marginBottom: 0 }}>
            Top 6 formulas by relevance + CTR lift are passed to each hook. 
            The LLM uses them as <strong style={{ color: '#ccc' }}>inspiration, not templates</strong> — it can adapt, blend, or ignore them.
          </p>
        </div>

        <h4 style={{ color: '#B58AF6', marginBottom: 8 }}>Generation Rules</h4>
        <ul style={{ paddingLeft: 20, marginBottom: 16 }}>
          <li>Each title must be <strong style={{ color: '#fff' }}>grounded in the specific hook</strong> — not a generic take on the topic</li>
          <li>If an A/B-tested formula is a natural fit, <strong style={{ color: '#fff' }}>use it</strong> — it has real data behind it</li>
          <li>If no formula fits, use general techniques or invent something original</li>
          <li>If the hook contains a number/stat, at least 2 titles must use it</li>
          <li>If the hook is a quote, at least 1 title should use it directly</li>
          <li>40-70 characters, front-load the hook</li>
          <li>No fabrication beyond what the transcript states</li>
          <li>Each title notes which formula inspired it (shown in green on cards)</li>
        </ul>

        <h4 style={{ color: '#B58AF6', marginBottom: 8 }}>Full Context Per Call</h4>
        <ul style={{ paddingLeft: 20, marginBottom: 0 }}>
          <li>The specific hook + raw transcript source</li>
          <li>Video type, core angle, audience, entity info from analysis</li>
          <li>6 matched A/B-tested formulas with CTR data + winner/loser examples</li>
          <li>Up to 10 relevant viral titles from our outlier database</li>
          <li>7 general packaging techniques</li>
          <li>Proven signals (parentheticals +38%, "Stop" opener 120×, etc.)</li>
          <li>BEN scoring framework with calibration anchors</li>
        </ul>
      </Section>

      {/* ── BEN FRAMEWORK ── */}
      <Section title="BEN Scoring Framework" emoji="📊">
        <p style={{ marginBottom: 16 }}>
          Every title is self-scored on 3 dimensions, each to <strong style={{ color: '#fff' }}>1 decimal place</strong>. 
          "Safe" was removed — it's a creator-level attribute, not a title-level one.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }}>
          {[
            { letter: 'B', name: 'BIG', color: '#4CAF50', desc: 'Striking, exciting, important. The title should feel like it matters.' },
            { letter: 'E', name: 'EASY', color: '#2196F3', desc: 'Easy to digest. A 12-year-old should understand it instantly.' },
            { letter: 'N', name: 'NEW', color: '#FF9800', desc: 'Fresh information or a fresh take. "I haven\'t seen this before."' },
          ].map(b => (
            <div key={b.letter} style={{ background: '#141416', borderRadius: 6, padding: 16, textAlign: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: b.color, fontFamily: "'Bebas Neue', sans-serif" }}>{b.letter}</div>
              <div style={{ color: '#fff', fontWeight: 600, fontSize: 13, marginBottom: 6 }}>{b.name}</div>
              <div style={{ color: '#999', fontSize: 12 }}>{b.desc}</div>
            </div>
          ))}
        </div>

        <h4 style={{ color: '#B58AF6', marginBottom: 8 }}>Score Calibration</h4>
        <div style={{ background: '#141416', borderRadius: 6, padding: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 16px', fontSize: 13 }}>
            <Tag color="#F44336">9.0+</Tag><span>Would go viral with zero promotion. Extremely rare.</span>
            <Tag color="#FF9800">8.0–8.9</Tag><span>Would make someone with NO interest in this topic stop scrolling.</span>
            <Tag color="#4CAF50">7.0–7.9</Tag><span>Strong title, would perform well with the target audience.</span>
            <Tag color="#2196F3">6.0–6.9</Tag><span>Decent but missing something. Needs work.</span>
            <Tag color="#666">Below 6.0</Tag><span>Weak. Gets cut.</span>
          </div>
        </div>
        <p style={{ color: '#999', fontSize: 13, marginTop: 12 }}>
          Most genuinely good titles land at 7.0–8.0. An 8.5+ is exceptional. Score inflation helps nobody.
        </p>
      </Section>

      {/* ── PROVEN SIGNALS ── */}
      <Section title="Proven Signals (From Our Data)" emoji="📡">
        <p style={{ marginBottom: 12 }}>
          These signals come from analyzing our outlier database of {'>'}1,900 viral titles:
        </p>
        <div style={{ background: '#141416', borderRadius: 6, padding: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '8px 16px', fontSize: 13, alignItems: 'center' }}>
            <Tag color="#4CAF50">120.8×</Tag><span>"Stop" as opener — massively outperforms</span>
            <Tag color="#4CAF50">+38%</Tag><span>Parentheticals boost CTR — e.g. "(And You Don't See It Yet)"</span>
            <Tag color="#4CAF50">+37%</Tag><span>"You/your" direct address</span>
            <Tag color="#4CAF50">+9.7%</Tag><span>Ellipsis ("...")</span>
            <Tag color="#2196F3">Better</Tag><span>Negative framing outperforms positive</span>
            <Tag color="#2196F3">Better</Tag><span>Statements beat questions</span>
            <Tag color="#FF9800">40-70</Tag><span>Optimal character count, front-load the hook</span>
          </div>
        </div>
      </Section>

      {/* ── KEY DECISIONS ── */}
      <Section title="Key Decisions & Why" emoji="🧠">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[
            {
              decision: 'Hook-first, not formula-first',
              why: 'Formulas produce generic titles. Extracting specific moments from the transcript and packaging them differently produces grounded, diverse titles that the creator can actually deliver on.',
            },
            {
              decision: 'Opus for everything (no cheaper models)',
              why: 'Title quality is the entire product. Sonnet produces noticeably worse titles — more generic, less creative packaging, weaker scoring calibration. The ~47s and cost is worth it.',
            },
            {
              decision: '4 columns = 4 hooks (not formula sources)',
              why: 'Previously columns were "Outlier Data / Creator Hooks / Research / Best Of" — but parallel calls with the same context converged on identical titles. Different hooks = different raw material = no duplication.',
            },
            {
              decision: 'Diversity-maximizing hook selection',
              why: "Top-4-by-strength gave us the same idea 4 ways (all 'apps are dying' variants). The diversity algorithm ensures each column shows a genuinely different angle.",
            },
            {
              decision: 'Self-scoring (no separate critique pass)',
              why: 'A separate scoring call added ~18s latency and the scores were barely different. Self-scoring with good calibration anchors works just as well.',
            },
            {
              decision: 'BEN not BENS (dropped Safe)',
              why: '"Safe" (credible, not clickbait) is a creator attribute, not a title attribute. A title can\'t be "safe" or "unsafe" — only the creator behind it can.',
            },
            {
              decision: 'Formulas as toolkit, not templates',
              why: 'Hooks drive the columns (what to say). Formulas inform the packaging (how to say it). 108 A/B-tested formulas are matched to each hook by type, plus outlier titles for structural inspiration. The LLM adapts/blends/ignores them — force-fitting produces awkward titles.',
            },
          ].map((d, i) => (
            <div key={i} style={{ background: '#141416', borderRadius: 6, padding: 16 }}>
              <div style={{ color: '#fff', fontWeight: 600, fontSize: 14, marginBottom: 6 }}>{d.decision}</div>
              <div style={{ color: '#999', fontSize: 13 }}>{d.why}</div>
            </div>
          ))}
        </div>
      </Section>

      {/* ── CHANGELOG ── */}
      <Section title="Changelog" emoji="📝">
        <div style={{ borderLeft: '2px solid #B58AF6', paddingLeft: 16 }}>
          {[
            {
              date: '15 Feb 2026 (evening)',
              title: 'Formula-powered generation v4',
              changes: [
                'Wired 108 A/B-tested Creator Hooks formulas into generation (were completely unused since hook-first switch)',
                'Formulas matched to hooks by type: stat→Extreme/Lists, prediction→Extreme/Curiosity, etc.',
                'Top 6 formulas by relevance + CTR lift passed to each hook\'s generation call',
                'Outlier database titles still included as structural inspiration',
                '7 general packaging techniques as fallback when no formula fits',
                'Titles now show formula attribution in green when an A/B-tested pattern was used',
                'Detail view shows "Formula: [name] (A/B tested)" for data-backed titles',
              ],
            },
            {
              date: '15 Feb 2026 (evening)',
              title: 'Slimmed analysis v3',
              changes: [
                'Cut analysis output from 30+ fields to 5 (video_type, core_angle, audience, entities, title_hooks)',
                'Opening/deep analysis now happens in model\'s internal reasoning, not as output fields',
                'Removed: opening_analysis, deep_analysis, emotional_triggers, hook (curiosity gap), stakes',
                'Reduced maxTokens from 4000 to 2500',
                'Expected speedup: ~25s → ~15s (fewer output tokens)',
                'Banner now shows top 4 hook types instead of opening% and emotional triggers',
                'Hook strength derived from average of top 4 hook scores',
              ],
            },
            {
              date: '15 Feb 2026 (evening)',
              title: 'Hook diversity v2',
              changes: [
                'Added diversity-maximizing hook selection algorithm (type +3, source +2, word overlap +2)',
                'Added "diamond facets" instruction to hook extraction — each hook must represent a different dimension',
                'LLM now self-reviews hooks: "could any two produce the same title? Replace one."',
                'Added named entity hooks as a dimension',
              ],
            },
            {
              date: '15 Feb 2026 (morning)',
              title: 'Hook-first pipeline v1',
              changes: [
                'Replaced formula-source columns with hook-based columns',
                'Two-pass transcript analysis (opening + deep)',
                '4 parallel Opus calls (one per hook, 5 titles each)',
                'Dynamic column headers showing actual hook text + type badge',
                'Self-scored BEN (dropped separate critique pass)',
                'BENS → BEN (dropped Safe)',
                'All scores to 1 decimal place',
                'Removed "Your Titles" workspace sidebar',
                'Added skeleton shimmer loading + progress bar',
                'Cut titles merged into columns at 50% opacity',
              ],
            },
          ].map((entry, i) => (
            <div key={i} style={{ marginBottom: 20 }}>
              <div style={{ color: '#B58AF6', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>{entry.date}</div>
              <div style={{ color: '#fff', fontWeight: 600, fontSize: 14, marginBottom: 8 }}>{entry.title}</div>
              <ul style={{ paddingLeft: 20, margin: 0 }}>
                {entry.changes.map((c, j) => (
                  <li key={j} style={{ color: '#999', fontSize: 13, marginBottom: 4 }}>{c}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>
    </div>
  )
}

export default Workflow
