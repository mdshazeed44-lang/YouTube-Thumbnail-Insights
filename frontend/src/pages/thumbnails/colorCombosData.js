export const combos = [
  {
    name: 'Black + White + Yellow',
    colors: ['#000000', '#FFFFFF', '#FFD700'],
    why: 'Maximum contrast with a warm attention-grabbing accent. The most reliable combo on YouTube.',
    use: 'Universal — works for any niche. Great for bold text overlays.',
    tier: 'S-Tier',
  },
  {
    name: 'Black + White + Red',
    colors: ['#000000', '#FFFFFF', '#E53935'],
    why: 'Red triggers urgency and importance. High emotional response.',
    use: 'Drama, news, warnings, reaction content, competitive topics.',
    tier: 'S-Tier',
  },
  {
    name: 'Black + White + Green',
    colors: ['#000000', '#FFFFFF', '#43A047'],
    why: 'Green signals money, growth, and positivity. Clean contrast.',
    use: 'Finance, investing, business, success stories, eco/health content.',
    tier: 'S-Tier',
  },
  {
    name: 'Blue + Orange',
    colors: ['#1565C0', '#FF8F00'],
    why: 'Complementary colors — maximum visual tension. Used in Hollywood movie posters for decades.',
    use: 'Tech, travel, adventure, anything that needs cinematic energy.',
    tier: 'A-Tier',
  },
  {
    name: 'Black + Orange',
    colors: ['#1A1A1A', '#FF6D00'],
    why: 'Dark background makes orange pop aggressively. High energy feel.',
    use: 'Gaming, sports, action content, product launches.',
    tier: 'A-Tier',
  },
  {
    name: 'Blue + Yellow',
    colors: ['#1565C0', '#FFD600'],
    why: 'Warm/cool contrast that feels inviting and trustworthy.',
    use: 'Education, tutorials, explainers, family content.',
    tier: 'A-Tier',
  },
  {
    name: 'Green + Purple',
    colors: ['#2E7D32', '#7B1FA2'],
    why: 'Emerging trend — stands out because few creators use it. Novel pairing.',
    use: 'Unique positioning, creative content, standing out in saturated niches.',
    tier: 'B-Tier (Emerging)',
  },
  {
    name: 'Green Grass + Blue Sky + Accent',
    colors: ['#4CAF50', '#42A5F5', '#FF5722'],
    why: 'Natural outdoor palette with a pop of color. Feels real and inviting.',
    use: 'Outdoor, travel, sports, lifestyle, vlog content.',
    tier: 'A-Tier',
  },
]

export const textStrategies = [
  {
    label: 'White text + Black stroke',
    preview: { bg: 'linear-gradient(135deg, #2196F3, #E91E63)', text: '#FFFFFF', stroke: true },
    note: 'Works on ANY background. The safest option.',
  },
  {
    label: 'Black text + Yellow box',
    preview: { bg: '#FFD600', text: '#000000', stroke: false },
    note: 'Currently performing well. High contrast, easy to read at small sizes.',
  },
  {
    label: 'White text + Black box',
    preview: { bg: '#1A1A1A', text: '#FFFFFF', stroke: false },
    note: 'Clean, professional. Works when you need text on busy backgrounds.',
  },
  {
    label: 'White text + Outer glow',
    preview: { bg: 'linear-gradient(135deg, #333, #555)', text: '#FFFFFF', glow: true },
    note: 'Fuzzy drop shadow all around. Softer than hard stroke.',
  },
]

export const contrastPrinciple = {
  title: 'The Contrast Principle',
  insight: 'Would your thumbnail stand out if the entire feed was filled with the opposite style? A bright thumbnail in a sea of dark ones wins. A dark, moody thumbnail among bright ones wins.',
  source: 'vidIQ',
}

export const colorQuickTips = [
  { tip: 'Limit your palette to 2-3 colors max', why: 'More colors = visual noise = scroll past' },
  { tip: 'Use one bold accent color for your focal point', why: 'Draws the eye to the most important element' },
  { tip: 'Check your thumbnail in dark mode AND light mode', why: 'YouTube users split between both' },
  { tip: 'Complementary colors (opposite on color wheel) create maximum tension', why: 'Blue+Orange, Red+Green, Purple+Yellow' },
  { tip: 'Desaturated backgrounds make saturated subjects pop', why: 'The eye goes to the most vivid element' },
  { tip: "Study your niche's feed — then do the opposite", why: "If everyone uses blue, you use orange" },
]
