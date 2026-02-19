// Data arrays for ABTestingGuide

export const stats = [
  { label: "MrBeast concepts per video", value: "50+" },
  { label: "Variations tested", value: "3" },
  { label: "Min impressions needed", value: "50K+" },
];

export const testSteps = [
  { step: '1', text: 'Upload your video with your best thumbnail' },
  { step: '2', text: 'Go to video details → "Test & Compare" section' },
  { step: '3', text: 'Upload 2 additional thumbnail variations' },
  { step: '4', text: 'YouTube splits traffic equally between all 3' },
  { step: '5', text: 'Wait for 50,000+ impressions before judging' },
  { step: '6', text: 'YouTube declares a winner based on watch time' },
];

export const testVariables = [
  { var: 'Text overlay', ex: '"$10K" vs "$10,000" vs no text' },
  { var: 'Background color', ex: 'Red vs blue vs yellow' },
  { var: 'Facial expression', ex: 'Shock vs smile vs serious' },
  { var: 'Composition', ex: 'Face left vs face right vs centered' },
  { var: 'Object emphasis', ex: 'Product large vs product small' },
  { var: 'Contrast style', ex: 'Bright vs dark vs split' },
];

export const audiencePhases = [
  { phase: 'Hour 1-24', audience: 'Subscribers & hardcore fans', note: "They'd click anything from you" },
  { phase: 'Day 2-7', audience: 'Browse & suggested traffic', note: 'Thumbnail matters most here' },
  { phase: 'Week 2+', audience: 'Search & external traffic', note: 'Different intent entirely' },
];

export const multiRoundSteps = [
  'Round 1: Test 3 variations',
  '→ Winner advances',
  'Round 2: Winner vs 2 new options',
  '→ Best overall wins',
];

export const dontTest = [
  { item: 'Logo placement', reason: "logos don't belong on thumbnails at all (vidIQ)" },
  { item: 'Minor font changes', reason: "viewers won't notice at feed size" },
  { item: 'Subtle color shifts', reason: "go bold or don't bother" },
  { item: 'Border styles', reason: 'outdated tactic, wastes space' },
];

export const expectedOutcomes = [
  { pred: 'Predicted 8, got 8', result: '✅ Success — packaging worked', color: '#4ade80' },
  { pred: 'Predicted 8, got 4', result: '🔄 Thumbnail needs work', color: '#f87171' },
  { pred: 'Predicted 5, got 5', result: '✅ Expected — it was an experiment', color: '#4ade80' },
  { pred: 'Predicted 5, got 8', result: '💡 Study why — learn from it', color: '#B58AF6' },
];

export const tabs = [
  { id: 'why', label: 'Why Test', icon: '🎯' },
  { id: 'how', label: 'How To Test', icon: '🔬' },
  { id: 'interpret', label: 'Reading Results', icon: '📊' },
  { id: 'strategy', label: 'Advanced Strategy', icon: '🧠' },
];

export const resultRows = [
  { metric: 'Metric', good: 'What it means (good)', bad: 'What it means (bad)' },
  { metric: 'Higher watch time', good: 'Viewers click AND stay', bad: '' },
  { metric: 'Higher CTR only', good: '', bad: 'May be clickbait — check retention' },
  { metric: 'Similar results', good: '', bad: 'Variations too similar — test bigger changes' },
  { metric: 'Clear winner fast', good: 'Strong signal — swap', bad: '' },
  { metric: 'No winner after 100K', good: '', bad: 'Difference is negligible — pick either' },
];
