import RelatedTools from './RelatedTools'
import React, { useState } from 'react'

const accent = '#eab308'

const card = {
  background: '#1B1B1F',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '24px',
  marginBottom: 20,
}

const pill = {
  display: 'inline-block',
  background: 'rgba(234,179,8,0.12)',
  color: accent,
  fontSize: 12,
  fontWeight: 600,
  padding: '4px 10px',
  borderRadius: 999,
  marginRight: 8,
  marginBottom: 8,
}

const sectionTitle = {
  fontSize: 20,
  fontWeight: 700,
  color: '#EAEAF0',
  margin: '0 0 16px 0',
  display: 'flex',
  alignItems: 'center',
  gap: 10,
}

const quoteBox = {
  background: 'rgba(234,179,8,0.06)',
  borderLeft: `3px solid ${accent}`,
  padding: '12px 16px',
  margin: '12px 0',
  borderRadius: 2,
  color: '#EAEAF0',
  fontSize: 14,
  lineHeight: 1.6,
  fontStyle: 'italic',
}

const source = {
  color: '#5A5A64',
  fontSize: 12,
  fontStyle: 'italic',
}

const stepNumber = {
  width: 32,
  height: 32,
  borderRadius: '50%',
  background: accent,
  color: '#000',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontWeight: 700,
  fontSize: 14,
  flexShrink: 0,
}

const stepRow = {
  display: 'flex',
  gap: 14,
  alignItems: 'flex-start',
  marginBottom: 16,
}

const frameworks = [
  {
    id: '3cs',
    icon: '👁️',
    name: 'The 3 C\'s Framework',
    source: 'vidIQ — 2025 Thumbnail Masterclass',
    summary: 'Every thumbnail must achieve three things: Catch the eye, Convey the idea, and Create curiosity.',
    steps: [
      { label: 'Catch the Eye', desc: 'Stand out in the feed. Use contrast, color, negative space, or unexpected imagery to stop the scroll. In a sea of similar thumbnails, the one that looks different wins.' },
      { label: 'Convey the Idea', desc: 'Communicate what the video is about at a glance. A viewer should understand the topic in under 1 second without reading the title. If they can\'t, the thumbnail is too abstract.' },
      { label: 'Create Curiosity', desc: 'Make people want to click to find out more. Leave something unanswered — a visual question, an incomplete story, an impossible scenario. The gap between what they see and what they want to know drives the click.' },
    ],
    howToUse: 'Score your thumbnail 1-3 on each C. If any score is 1, that\'s your weakest link. A thumbnail that catches the eye but doesn\'t convey the idea just confuses people. One that conveys and creates curiosity but doesn\'t catch the eye gets scrolled past.',
    proTip: 'The 3 C\'s are sequential — they happen in order. First you catch attention (50ms), then convey meaning (500ms), then create curiosity (1-2s). If you fail at step 1, steps 2 and 3 never happen.',
  },
  {
    id: 'ccn',
    icon: '🎯',
    name: 'CCN Fit (Core-Casual-New)',
    source: 'Paddy Galloway — Creator Science Interview',
    summary: 'Great viral ideas hit all three audience types: Core fans, Casual viewers, and New viewers who\'ve never seen your channel.',
    steps: [
      { label: 'Core', desc: 'Your hardcore fans who watch everything. They know your niche deeply. The thumbnail should signal "this is the content you love" through familiar visual cues — your style, your topics, your face if established.' },
      { label: 'Casual', desc: 'People who dip in and out of your niche. They\'ll click if the topic is interesting enough. The thumbnail needs a universally understood element — a recognizable concept, a striking visual, or a clear emotional hook.' },
      { label: 'New', desc: 'Viewers who\'ve never seen your channel and may not know your niche. The thumbnail must be self-explanatory. No inside jokes, no assumed knowledge. Would someone with zero context understand and be intrigued?' },
    ],
    howToUse: 'Before finalizing a thumbnail, ask: "Would my biggest fan AND someone who\'s never heard of me both want to click this?" If the answer is no for either group, your idea might be too niche (alienates New) or too broad (bores Core).',
    proTip: 'The Sahara Desert case study proves this works in any niche. Andrew Millison (permaculture) got 12M views by connecting a niche topic to universally understood concepts: the UN, the Sahara, a before/after split image. Core fans loved the depth, casuals loved the environmental angle, new viewers were drawn by the dramatic visual.',
    quote: { text: 'Before making a video, ask: "Would this interest someone who knows nothing about my niche AND my biggest fan?"', by: 'Paddy Galloway' },
  },
  {
    id: '3element',
    icon: '🔺',
    name: 'The 3-Element Rule',
    source: 'Paddy Galloway — Colin & Samir Interview',
    summary: 'Keep visual focus points to 3 or fewer. More than 3 elements = cognitive overload = scroll past.',
    steps: [
      { label: 'Identify Elements', desc: 'Count every distinct visual focus point: text, faces, objects, graphics, backgrounds (if in focus). Each one demands viewer attention. A face + text + object = 3 elements. Add a logo and you\'re at 4 — already too many.' },
      { label: 'Apply the Cluster Rule', desc: 'Multiple items grouped together can count as ONE element if they form a single point of focus. A crowd of people = 1 element. A scattered arrangement of 5 objects = 5 elements. Grouping is your friend.' },
      { label: 'The Glance Test', desc: 'Put your thumbnail on a Google Slide with blank slides before and after. Flash through them quickly. Could you process everything in that split second? If not, remove elements until you can.' },
    ],
    howToUse: 'After designing, literally count your elements. If you\'re at 4+, ask "which element contributes least?" and remove it. The thumbnail that communicates the most with the fewest elements wins.',
    proTip: 'Negative space IS an element — but a powerful one. The thumbnail with the most empty space often catches the eye in a cluttered feed. A single peanut with tons of white space outperforms cluttered thumbnails with 6 elements.',
    quote: { text: 'Viewers look at thumbnails for milliseconds. More than 3 things creates cognitive overload.', by: 'Paddy Galloway' },
  },
  {
    id: 'promise',
    icon: '🤝',
    name: 'The Promise-Payoff Rule',
    source: 'All Experts (MrBeast, Paddy, Chucky, Todd)',
    summary: 'The thumbnail makes a promise. The first 30 seconds must deliver it. Break this rule and viewers leave.',
    steps: [
      { label: 'The Promise', desc: 'Your thumbnail creates an expectation — an outcome, a revelation, an experience. This isn\'t just about accuracy; it\'s about the emotional contract with the viewer. What story are they expecting when they click?' },
      { label: 'The Payoff', desc: 'The first 30 seconds of your video must confirm "yes, you clicked the right thing." Viewers hover over thumbnails and see autoplay — deliver immediately. Don\'t save the good stuff for minute 5.' },
      { label: 'The Trust Cycle', desc: 'Trust = Previous video quality × Consistency. Good thumbnail → click → good video → trust built → next thumbnail gets higher click rate. One broken promise damages the entire cycle.' },
    ],
    howToUse: 'Before publishing, watch your first 30 seconds with fresh eyes. Does it match what the thumbnail promises? If there\'s any disconnect — even subtle — either reshoot the intro or change the thumbnail.',
    proTip: 'YouTube now autoplays videos on hover. The first 5-6 seconds should visually match the thumbnail with no audio needed. This is your chance to convert undecided viewers before they even click.',
    quote: { text: 'Make your viewer feel like they made the right decision. Don\'t make them feel like an idiot.', by: 'Chucky Appleby & Paddy Galloway' },
  },
  {
    id: 'simplicity',
    icon: '✨',
    name: 'Simplicity + Exaggeration',
    source: 'Paddy Galloway — Colin & Samir Interview',
    summary: 'The winning formula: make it simple enough to understand instantly, then exaggerate it to the edge of believable.',
    steps: [
      { label: 'Simplify', desc: 'Strip everything down to one clear idea. Can a 12-year-old understand what this video is about from the thumbnail alone? If not, you\'re overcomplicating it. Remove anything that doesn\'t directly serve the core message.' },
      { label: 'Exaggerate', desc: 'Push the visual to "on the verge of believable/unbelievable." This isn\'t clickbait — it\'s enhancement. A video about an expensive saw? Add gold effects and shine. You\'re amplifying the truth, not lying about it.' },
      { label: 'Validate', desc: 'Check: does the exaggeration still match what happens in the video? If your thumbnail shows a golden saw and the video features a normal saw, you\'ve crossed from exaggeration into deception. The line matters.' },
    ],
    howToUse: 'After designing, ask two questions: (1) "Is this simple enough to get in 1 second?" and (2) "Is this exciting enough to make someone stop scrolling?" If either answer is no, adjust.',
    proTip: 'The "versus" format is a masterclass in this principle. Red Bull\'s "World\'s Fastest Camera Drone vs F1 Car" — it\'s not actually a race (the drone is following the car), but "vs" format is more exciting than "Drone tries to keep up." They simplified the concept and exaggerated the framing.',
  },
  {
    id: 'familiarity',
    icon: '🔀',
    name: 'Familiarity + Unexpectedness',
    source: 'Colin & Samir — The New Rules of YouTube (2025)',
    summary: 'Winning thumbnails feel familiar enough to fit the niche but have an unexpected element that creates intrigue.',
    steps: [
      { label: 'Familiar', desc: 'Your thumbnail should fit audience expectations for the niche. A tech review thumbnail should "feel" like a tech review. A cooking thumbnail should "feel" like cooking content. This signals relevance and builds trust.' },
      { label: 'Unexpected', desc: 'Add one element that breaks the pattern. Something viewers haven\'t seen before — an unusual angle, a surprising visual contrast, an impossible scenario, or an unconventional composition.' },
      { label: 'Balance', desc: 'Too familiar = boring, gets scrolled past. Too unexpected = confusing, doesn\'t register as relevant content. The sweet spot is "I know what this is, but wait — what\'s THAT about?"' },
    ],
    howToUse: 'Study the top 10 thumbnails in your niche. Note what\'s consistent (the familiar elements). Then look at which ones performed best — what\'s the unexpected element that made them stand out?',
    proTip: 'Example: A space photography channel doing time-lapse thumbnails is familiar. But dividing the thumbnail into thirds showing "10 min / 1 hour / 24 hours" progression is unexpected. Same niche, same topic, but a fresh visual approach.',
  },
]

const FrameworkCard = ({ fw }) => {
  const [expanded, setExpanded] = useState(false)

  return (
    <div style={card}>
      <div
        onClick={() => setExpanded(!expanded)}
        style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}
      >
        <div>
          <h3 style={{ ...sectionTitle, marginBottom: 8 }}>
            <span style={{ fontSize: 24 }}>{fw.icon}</span> {fw.name}
          </h3>
          <span style={pill}>{fw.source}</span>
          <p style={{ color: '#B0B0BA', fontSize: 14, lineHeight: 1.6, margin: '12px 0 0 0' }}>
            {fw.summary}
          </p>
        </div>
        <span style={{ color: '#5A5A64', fontSize: 20, marginLeft: 16, flexShrink: 0, transform: expanded ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 200ms ease' }}>
          ▾
        </span>
      </div>

      {expanded && (
        <div style={{ marginTop: 20 }}>
          <div style={{ marginBottom: 20 }}>
            {fw.steps.map((step, i) => (
              <div key={i} style={stepRow}>
                <div style={stepNumber}>{i + 1}</div>
                <div>
                  <div style={{ color: accent, fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{step.label}</div>
                  <div style={{ color: '#B0B0BA', fontSize: 14, lineHeight: 1.7 }}>{step.desc}</div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ background: '#141416', border: '1px solid #2A2A30', borderRadius: 2, padding: '16px', marginBottom: 12 }}>
            <div style={{ color: accent, fontWeight: 700, fontSize: 13, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 }}>How to Use This</div>
            <div style={{ color: '#EAEAF0', fontSize: 14, lineHeight: 1.7 }}>{fw.howToUse}</div>
          </div>

          {fw.quote && (
            <div style={quoteBox}>
              "{fw.quote.text}"
              <div style={{ ...source, marginTop: 6 }}>— {fw.quote.by}</div>
            </div>
          )}

          <div style={{ background: 'rgba(234,179,8,0.06)', borderRadius: 2, padding: '12px 16px', marginTop: 12 }}>
            <div style={{ color: accent, fontWeight: 700, fontSize: 13, marginBottom: 6 }}>💡 Pro Tip</div>
            <div style={{ color: '#B0B0BA', fontSize: 14, lineHeight: 1.7 }}>{fw.proTip}</div>
          </div>
        </div>
      )}
    </div>
  )
}

const searchInput = {
  width: '100%',
  background: '#141416',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '10px 14px 10px 36px',
  color: '#EAEAF0',
  fontSize: 14,
  fontFamily: 'var(--font-primary)',
  outline: 'none',
  boxSizing: 'border-box',
}

const filterFrameworks = (list, query) => {
  if (!query.trim()) return list
  const q = query.toLowerCase()
  return list.filter(fw => {
    const haystack = [fw.name, fw.summary, fw.source, fw.howToUse, fw.proTip, ...(fw.steps || []).map(s => s.label + ' ' + s.desc), fw.quote?.text || ''].join(' ').toLowerCase()
    return haystack.includes(q)
  })
}

const FrameworksHub = () => {
  const [expandAll, setExpandAll] = useState(false)
  const [search, setSearch] = useState('')
  const filtered = filterFrameworks(frameworks, search)

  return (
    <div>
      <div style={{ ...card, background: 'linear-gradient(135deg, #1B1B1F 0%, #1F1A10 100%)' }}>
        <h2 style={{ ...sectionTitle, fontSize: 22 }}>
          <span style={{ fontSize: 26 }}>📚</span> Expert Frameworks Hub
        </h2>
        <p style={{ color: '#B0B0BA', fontSize: 14, lineHeight: 1.7, margin: '0 0 12px 0' }}>
          The proven mental models used by the world's top YouTube creators and thumbnail designers.
          These frameworks come from Paddy Galloway (10B+ views/year for clients like MrBeast & Red Bull),
          Chucky Appleby (MrBeast's thumbnail designer), Todd Sherman (YouTube's Sr Director of Growth),
          and vidIQ's research team.
        </p>
        <div style={{ position: 'relative', margin: '12px 0' }}>
          <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#5A5A64', fontSize: 14, pointerEvents: 'none' }}>🔍</span>
          <input
            type="text"
            placeholder="Search frameworks — try 'curiosity', 'simplify', 'MrBeast'…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={searchInput}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <p style={{ color: '#5A5A64', fontSize: 13, margin: 0, flex: 1 }}>
            {search && filtered.length !== frameworks.length
              ? `${filtered.length} of ${frameworks.length} frameworks`
              : 'Click any framework to expand. Each includes step-by-step application and expert tips.'}
          </p>
          <button
            onClick={() => setExpandAll(!expandAll)}
            style={{
              background: 'transparent',
              border: `1px solid ${accent}`,
              color: accent,
              padding: '6px 14px',
              borderRadius: 999,
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'var(--font-primary)',
              flexShrink: 0,
            }}
          >
            {expandAll ? 'Collapse All' : 'Expand All'}
          </button>
        </div>
      </div>

      {filtered.length === 0 && (
        <div style={{ ...card, textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>🔍</div>
          <div style={{ color: '#5A5A64', fontSize: 14 }}>No frameworks match "{search}"</div>
        </div>
      )}

      {filtered.map(fw => (
        expandAll
          ? <ExpandedFrameworkCard key={fw.id} fw={fw} />
          : <FrameworkCard key={fw.id} fw={fw} />
      ))}

      <div style={{ ...card, borderColor: accent, borderStyle: 'dashed' }}>
        <h3 style={{ ...sectionTitle, fontSize: 16 }}>
          🔗 Framework Connections
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[
            { from: '3 C\'s', to: '3-Element Rule', why: 'Fewer elements = faster you Catch + Convey' },
            { from: 'CCN Fit', to: 'Simplicity + Exaggeration', why: 'Simple = New viewers get it. Exaggerated = Core fans are excited' },
            { from: 'Promise-Payoff', to: 'Familiarity + Unexpected', why: 'The unexpected element IS the promise. The payoff is the answer' },
            { from: '3-Element Rule', to: 'Simplicity + Exaggeration', why: '3 elements forces simplicity. Exaggeration makes those 3 count' },
          ].map((link, i) => (
            <div key={i} style={{ background: '#141416', border: '1px solid #2A2A30', borderRadius: 2, padding: '12px' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: accent, marginBottom: 4 }}>
                {link.from} ↔ {link.to}
              </div>
              <div style={{ fontSize: 13, color: '#B0B0BA', lineHeight: 1.5 }}>{link.why}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const ExpandedFrameworkCard = ({ fw }) => (
  <div style={card}>
    <h3 style={{ ...sectionTitle, marginBottom: 8 }}>
      <span style={{ fontSize: 24 }}>{fw.icon}</span> {fw.name}
    </h3>
    <span style={pill}>{fw.source}</span>
    <p style={{ color: '#B0B0BA', fontSize: 14, lineHeight: 1.6, margin: '12px 0 0 0' }}>
      {fw.summary}
    </p>
    <div style={{ marginTop: 20, marginBottom: 20 }}>
      {fw.steps.map((step, i) => (
        <div key={i} style={stepRow}>
          <div style={stepNumber}>{i + 1}</div>
          <div>
            <div style={{ color: accent, fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{step.label}</div>
            <div style={{ color: '#B0B0BA', fontSize: 14, lineHeight: 1.7 }}>{step.desc}</div>
          </div>
        </div>
      ))}
    </div>
    <div style={{ background: '#141416', border: '1px solid #2A2A30', borderRadius: 2, padding: '16px', marginBottom: 12 }}>
      <div style={{ color: accent, fontWeight: 700, fontSize: 13, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 }}>How to Use This</div>
      <div style={{ color: '#EAEAF0', fontSize: 14, lineHeight: 1.7 }}>{fw.howToUse}</div>
    </div>
    {fw.quote && (
      <div style={quoteBox}>
        "{fw.quote.text}"
        <div style={{ ...source, marginTop: 6 }}>— {fw.quote.by}</div>
      </div>
    )}
    <div style={{ background: 'rgba(234,179,8,0.06)', borderRadius: 2, padding: '12px 16px', marginTop: 12 }}>
      <div style={{ color: accent, fontWeight: 700, fontSize: 13, marginBottom: 6 }}>💡 Pro Tip</div>
      <div style={{ color: '#B0B0BA', fontSize: 14, lineHeight: 1.7 }}>{fw.proTip}</div>
    </div>

      <RelatedTools links={[
        { tab: 'psychology', label: 'Psychology Tab', icon: '🧠', reason: 'Why these frameworks work psychologically' },
        { tab: 'audit', label: 'Audit Tool', icon: '🔍', reason: 'Test your thumbnail against these frameworks' },
        { tab: 'process', label: 'MrBeast\'s Process', icon: '🏭', reason: 'How the best apply these frameworks' },
      ]} />
  </div>
)

export default FrameworksHub
