/**
 * Preset channel packs for quick outlier discovery
 * Single source of truth for all preset packs
 */

const PRESET_PACKS = {
  ai: { label: '🤖 AI', channels: [
    { id: 'UCawZsQWqfGSbCI5yjkdVkTA', title: 'Matthew Berman' },
    { id: 'UCsBjURrPoezykLs9EqgamOA', title: 'Fireship' },
    { id: 'UCbY9xX3_jW5c2fjlZVBI4cg', title: 'TheAIGRID' },
    { id: 'UChpleBmo18P08aKCIgti38g', title: 'Matt Wolfe' },
    { id: 'UCNJ1Ymd5yFuUPtn21xtRbbw', title: 'AI Explained' },
    { id: 'UCbfYPyITQ-7l4upoX8nvctg', title: 'Two Minute Papers' },
    { id: 'UCvKRFNawVcuz4b9ihUTApCg', title: 'David Shapiro' },
    { id: 'UCR9j1jqqB5Rse69wjUnbYwA', title: 'All About AI' },
    { id: 'UC2WmuBuFq6gL08QYG-JjXKw', title: 'WorldofAI' },
    { id: 'UC4QZ_LsYcvcq7qOsOhpAX4A', title: 'ColdFusion' },
  ]},
  tech: { label: '💻 Tech', channels: [
    { id: 'UCVYamHliCI9rw1tHR1xbkfw', title: 'Dave2D' },
    { id: 'UCey_c7U86mJGz1VJWH5CYPA', title: 'JerryRigEverything' },
    { id: 'UCBcRF18a7Qf58cCRy5xuWwQ', title: 'Austin Evans' },
    { id: 'UCsBjURrPoezykLs9EqgamOA', title: 'Fireship' },
    { id: 'UCXGgrKt94gR6lmN4aN3mYTg', title: 'iJustine' },
    { id: 'UCddiUEpeqJcYeBxX1IVBKvQ', title: 'The Verge' },
    { id: 'UC9RM-iSvTu1uPJb8X5yp3EQ', title: 'Wendover Productions' },
    { id: 'UClqhvGmHcvWL9w3R48t9QXQ', title: 'Engineering Explained' },
  ]},
  finance: { label: '💰 Finance', channels: [
    { id: 'UCnMn36GT_H0X-w5_ckLtlgQ', title: 'Minority Mindset' },
    { id: 'UCxgAuX3XZROujMmGphN_scA', title: 'Mark Tilbury' },
    { id: 'UCFBpVaKCC0ajGps1vf0AgBg', title: 'Humphrey Yang' },
    { id: 'UCASM0cgfkJxQ1ICmRilfHLw', title: 'Patrick Boyle' },
    { id: 'UCGy7SkBjcIAgTiwkXEtPnYg', title: 'Andrei Jikh' },
    { id: 'UCV6KDgJskWaEckne5aPA0aQ', title: 'Meet Kevin' },
    { id: 'UCIbslwukNCyVp-XMz_2-gmw', title: 'Rose Han' },
    { id: 'UCRvqjQPSeaWn-uEx-w0XOIg', title: 'Benjamin Cowen' },
  ]},
  business: { label: '📈 Business', channels: [
    { id: 'UCamLstJyCa-t5gfZegxsFMw', title: 'Colin and Samir' },
    { id: 'UCUyDOdBWhC1MCxEjC46d-zw', title: 'Alex Hormozi' },
    { id: 'UC5fI3kxC-ewZ6ZXEYgznM7g', title: 'Codie Sanchez' },
    { id: 'UCF2v8v8te3_u4xhIQ8tGy1g', title: 'Noah Kagan' },
    { id: 'UCoOae5nYA7VqaXzerajD0lg', title: 'Ali Abdaal' },
    { id: 'UCJ24N4O0bP7LGLBDvye7oCA', title: 'Matt D\'Avella' },
    { id: 'UCG-KntY7aVnIGXYEBQvmBAQ', title: 'Thomas Frank' },
  ]},
  science: { label: '🔬 Science', channels: [
    { id: 'UCYO_jab_esuFRV4b17AJtAw', title: '3Blue1Brown' },
    { id: 'UC1yNl2E66ZzKApQdRuTQ4tw', title: 'Sabine Hossenfelder' },
    { id: 'UC6107grRI4m0o2-emgoDnAA', title: 'SmarterEveryDay' },
    { id: 'UCUHW94eEFW7hkUMVaZz4eDg', title: 'MinutePhysics' },
    { id: 'UCZYTClx2T1of7BRZ86-8fow', title: 'SciShow' },
    { id: 'UCV5vCi3jPJdURZwAOO_FNfQ', title: 'The Thought Emporium' },
    { id: 'UCivA7_KLKWo43tFcCkFvydw', title: 'Applied Science' },
  ]},
  gaming: { label: '🎮 Gaming', channels: [
    { id: 'UCZ7AeeVbyslLM_8-nVy2B8Q', title: 'Skill Up' },
    { id: 'UCLkAepWjdylmXSltofFvsYQ', title: 'PENGUINZ0' },
    { id: 'UCPDXXXJj9nax0fr0Wfc048g', title: 'Casually Explained' },
    { id: 'UChI0q9a-ZcbZh7dAu_-J-hg', title: 'Typical Gamer' },
    { id: 'UC7_YxT-KID8kRbqZo7MyscQ', title: 'Markiplier' },
    { id: 'UCYzPXprvl5Y-Sf0g4vX-m6g', title: 'jacksepticeye' },
  ]},
  fitness: { label: '💪 Fitness', channels: [
    { id: 'UCERm5yFZ1SptUEU4wZ2vJvw', title: 'Jeff Nippard' },
    { id: 'UCadiU6WTKl65HUwEih1XLYg', title: 'Jeremy Ethier' },
    { id: 'UCfQgsKhHjSyRLOp9mnffqVg', title: 'Will Tennyson' },
    { id: 'UCvGEK5_U-kLgO6-AMDPeTUQ', title: 'Magnus Midtbø' },
    { id: 'UCe0TLA0EsQbE-MjuHXevj2A', title: 'ATHLEAN-X' },
  ]},
  cooking: { label: '🍳 Cooking', channels: [
    { id: 'UCRIZtPl9nb9RiXc9btSTQNw', title: 'Joshua Weissman' },
    { id: 'UCDq5v10l4wkV5-ZBIJJFbzQ', title: 'Ethan Chlebowski' },
    { id: 'UCqqJQ_cXSat0KIAVfIfKkVA', title: 'J. Kenji Lopez-Alt' },
    { id: 'UC2eYFnH2wkYPCjafZE3H_og', title: 'Babish Culinary Universe' },
    { id: 'UCvjlhC6bDGBOZIO-0GJfxjA', title: 'Nick DiGiovanni' },
    { id: 'UCkDbLiXbx6CIRZuyW9sZK1g', title: 'William Sonbuchner' },
  ]},
  travel: { label: '✈️ Travel', channels: [
    { id: 'UCXulruMI7BHj3kGyosNa0jA', title: 'Indigo Traveller' },
    { id: 'UC0Ize0RLIbGdP-avUXbDMSg', title: 'Gabriel Traveler' },
    { id: 'UCFr3sz2t3bDp6Cux08B93KQ', title: 'Lost LeBlanc' },
    { id: 'UCnTsUMBOA8E9Somc26gKIcg', title: 'Kara and Nate' },
    { id: 'UCt_NLJ4McJlCyYM-dSPRo7Q', title: 'Yes Theory' },
  ]},
  cars: { label: '🚗 Cars', channels: [
    { id: 'UCQMle4QI2zJuOI5W5TOyOcQ', title: 'Throttle House' },
    { id: 'UCgUvk6jVaf-1uKOqG8XNcaQ', title: 'savagegeese' },
    { id: 'UCDqj1ZQb8O4s4vD3Nl3pwKQ', title: 'Donut Media' },
    { id: 'UCszmTnN1WUsMoBreS0yvCAQ', title: 'Carwow' },
    { id: 'UCsAegdhiYLEoaFGuJFVrqFQ', title: 'Doug DeMuro' },
  ]},
  crypto: { label: '🪙 Crypto', channels: [
    { id: 'UCqK_GSMbpiV8spgD3ZGloSw', title: 'Coin Bureau' },
    { id: 'UCRvqjQPSeaWn-uEx-w0XOIg', title: 'Benjamin Cowen' },
    { id: 'UCqK_GSMbpiV8spgD3ZGloSw', title: 'Whiteboard Crypto' },
    { id: 'UC5sgoRfoSp3jeX4DEqKLwKg', title: '99Bitcoins' },
  ]},
  realestate: { label: '🏠 Real Estate', channels: [
    { id: 'UC0jJ-mLBU0Pbi_p3UjMcBkA', title: 'BiggerPockets' },
    { id: 'UCqImMbHj_7GM8TKpHgTrMNQ', title: 'Ryan Pineda' },
    { id: 'UC4KDnq5WNXP0FEDNaW4rLBg', title: 'Kris Krohn' },
    { id: 'UCwtkJjEghSfnK2sJKBM6JIQ', title: 'Ken McElroy' },
  ]},
  comedy: { label: '😂 Comedy', channels: [
    { id: 'UCPDXXXJj9nax0fr0Wfc048g', title: 'Casually Explained' },
    { id: 'UCGwu0nbY2wSkW8N-cghnLpA', title: 'Jaiden Animations' },
    { id: 'UCo8bcnLyZH8tBIH9V1mLgqQ', title: 'TheOdd1sOut' },
    { id: 'UCHwB5UAPkOdKBPJMsMBXyAg', title: 'Daniel Thrasher' },
  ]},
};

// Get all unique channel IDs across all preset packs
function getAllPresetChannelIds() {
  const channelIds = new Set();
  for (const pack of Object.values(PRESET_PACKS)) {
    for (const channel of pack.channels) {
      channelIds.add(channel.id);
    }
  }
  return Array.from(channelIds);
}

// Get all preset packs with metadata
function getPresetsWithMetadata() {
  const totalChannels = getAllPresetChannelIds().length;
  return {
    presets: PRESET_PACKS,
    totalPacks: Object.keys(PRESET_PACKS).length,
    totalUniqueChannels: totalChannels,
  };
}

module.exports = {
  PRESET_PACKS,
  getAllPresetChannelIds,
  getPresetsWithMetadata,
};
