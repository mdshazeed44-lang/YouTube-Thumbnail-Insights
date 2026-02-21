const Database = require("better-sqlite3");
const db = new Database("data/outlier-scanner.db", { readonly: true });
const outliers = db.prepare(`
  SELECT o.title, o.multiplier, o.channel_id, n.label as niche
  FROM outliers o JOIN channels c ON o.channel_id = c.id
  LEFT JOIN niches n ON c.niche_id = n.id
  WHERE (o.lang = 'en' OR o.lang IS NULL) AND o.multiplier >= 3
  ORDER BY o.multiplier DESC
`).all();
db.close();

const subPatterns = [
  {id: "number_nobody_tells", name: "[Number] Things Nobody Tells You About [Thing]", re: /\d+\s+(?:\w+\s+)?(?:nobody|no one|no\s+one)\s+(?:tells?|talks?)/i},
  {id: "number_reasons_why", name: "[Number] Reasons Why [Thing]", re: /\d+\s+(?:\w+\s+)?reasons?\s+(?:why|you|to)\s/i},
  {id: "number_mistakes_that", name: "[Number] Mistakes That [Bad Result]", re: /\d+\s+(?:\w+\s+)?mistakes?\s+(?:that|you|everyone|people)/i},
  {id: "number_signs_youre", name: "[Number] Signs You're [Thing]", re: /\d+\s+signs?\s+(?:you|your|that)/i},
  {id: "how_to_verb_in_duration", name: "How to [Verb] in [Duration]", re: /how\s+to\s+\w+.+?\s+in\s+(?:just\s+)?\d+\s*(?:min|hour|day|week|month)/i},
  {id: "how_to_verb_without", name: "How to [Verb] Without [Thing]", re: /how\s+to\s+\w+.+?\s+without\s/i},
  {id: "how_to_verb_from_scratch", name: "How to [Build Thing] from Scratch/Zero", re: /how\s+to\s+(?:build|start|create|make|learn)\s+.+?\s+from\s+(?:scratch|zero|nothing)/i},
  {id: "why_thing_is_failing", name: "Why [Thing] is Failing/Dying/Dead", re: /why\s+.+?\s+(?:is|are)\s+(?:failing|dying|dead|doomed|finished|over|broken|ruined)/i},
  {id: "why_i_quit", name: "Why I [Quit/Left/Stopped] [Thing]", re: /why\s+I\s+(?:quit|left|stopped|sold|deleted|hate|switched|dropped)/i},
  {id: "i_spent_amount_on", name: "I Spent [Amount] on [Thing]", re: /I\s+(?:spent|paid|invested|wasted)\s+\$[\d,.]+/i},
  {id: "watch_before_you", name: "Watch This Before [You Do Thing]", re: /watch\s+this\s+before\s+(?:you|buying|starting|trying|going)/i},
  {id: "dont_verb_until", name: "Don't [Verb] Until You [Watch This]", re: /don.?t\s+\w+\s+(?:until|before|without)\s+(?:you|watching|reading)/i},
  {id: "thing_nobody_talks_about", name: "[Thing] Nobody Talks About", re: /\w+.+?\s+(?:nobody|no one)\s+(?:talks?|knows?|mentions?)\s+about/i},
  {id: "i_cook_every_day", name: "I [Make] This Every Day! No One Knows This!", re: /(?:cook|make)\s+this\s+every\s+(?:day|week)/i},
  {id: "beginner_to_pro_in", name: "Beginner to Pro in [Duration]", re: /(?:beginner|zero|nothing)\s+to\s+(?:pro|expert|master|advanced)\s+(?:in|within)/i},
  {id: "thing_is_a_scam", name: "[Thing] is a Scam/Lie", re: /(?:is|are)\s+(?:a\s+)?(?:scam|lie|fraud|hoax|fake|myth|waste)/i},
  {id: "changed_my_life", name: "[Thing] That Changed My Life", re: /(?:that|which)\s+(?:changed|transformed|saved|ruined|fixed)\s+my\s+(?:life|career|body)/i},
  {id: "i_built_with", name: "I Built [Thing] with [Tool]", re: /I\s+(?:built|made|created)\s+.+?\s+(?:with|using|in)\s+/i},
  {id: "do_this_every_morning", name: "Do This Every [Morning] for [Result]", re: /do\s+this\s+every\s+(?:morning|day|night|week)\s+/i},
  {id: "cheap_vs_expensive", name: "[Cheap] vs [Expensive] [Thing]", re: /(?:cheap|cheapest|budget|\$\d+)\s+vs\.?\s+(?:expensive|luxury|premium|\$[\d,]+)/i},
  {id: "i_lived_on_for", name: "I [Lived/Ate/Survived] on [Thing] for [Duration]", re: /I\s+(?:lived|ate|survived|trained)\s+(?:on|like|as)\s+.+?\s+for\s+\d+/i},
  {id: "thing_in_duration_results", name: "[Thing] for [Duration] — Results", re: /for\s+\d+\s*(?:days?|weeks?|months?|years?)\s*[—\-:].+?(?:results?|before\s+&?\s*after|transformation|what\s+happened)/i},
  {id: "the_only_thing_you_need", name: "The Only [Thing] You Need", re: /the\s+only\s+\w+\s+you\s+(?:need|should|will\s+ever)/i},
  {id: "stop_verb_start_verb", name: "Stop [Doing This], Start [Doing This]", re: /stop\s+\w+.+?\s+start\s+\w+/i},
  {id: "if_you_watch_one", name: "If You [Verb] One [Thing], Make It This", re: /if\s+you\s+(?:watch|read|buy|try|learn|eat|do)\s+(?:one|only\s+one)/i},
  {id: "x_years_of_verb_in_minutes", name: "[Number] Years of [Thing] in [Minutes]", re: /\d+\s+years?\s+of\s+.+?\s+in\s+\d+\s*(?:min|hour)/i},
  {id: "what_i_wish_i_knew", name: "What I Wish I Knew [Before/When]", re: /what\s+I\s+wish\s+I\s+(?:knew|had|learned|started)/i},
  {id: "my_honest_review_after", name: "My Honest [Review/Experience] After [Duration]", re: /(?:my\s+)?honest\s+(?:review|experience|opinion|thoughts?)\s+(?:after|of)/i},
  {id: "deleted_in_hours", name: "[Entity] Deleted This in [Time] (Censorship Hook)", re: /(?:deleted|removed|banned|censored|taken\s+down)\s+(?:this|in|within|after)/i},
];

const counts = {};
for (const o of outliers) {
  for (const p of subPatterns) {
    if (p.re.test(o.title)) {
      if (!counts[p.id]) counts[p.id] = {name: p.name, n: 0, ch: new Set(), ni: new Set(), mults: [], ex: []};
      counts[p.id].n++;
      counts[p.id].ch.add(o.channel_id);
      counts[p.id].ni.add(o.niche);
      counts[p.id].mults.push(o.multiplier);
      if (counts[p.id].ex.length < 3) counts[p.id].ex.push(`[${Math.round(o.multiplier)}x] ${o.title}`);
      break;
    }
  }
}

console.log("VIABLE SUB-PATTERNS (5+ vids, 3+ channels):\n");
for (const [id, data] of Object.entries(counts).sort((a,b) => b[1].n - a[1].n)) {
  if (data.n < 5 || data.ch.size < 3) continue;
  const avg = Math.round(data.mults.reduce((s,m) => s+m, 0) / data.n);
  console.log(`${id}: "${data.name}"`);
  console.log(`  ${data.n} vids, ${data.ch.size} ch, ${data.ni.size} niches, avg ${avg}x`);
  data.ex.forEach(e => console.log(`  ${e}`));
  console.log();
}

console.log("\nBELOW THRESHOLD (for reference):\n");
for (const [id, data] of Object.entries(counts).sort((a,b) => b[1].n - a[1].n)) {
  if (data.n >= 5 && data.ch.size >= 3) continue;
  console.log(`  ${id}: ${data.n} vids, ${data.ch.size} ch — "${data.name}"`);
}
