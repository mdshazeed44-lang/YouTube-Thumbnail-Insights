import React, { useState } from 'react'

// ── Helper Functions ─────────────────────────────────────────────────────────

const renderTemplate = (template, fontSize = 16) => {
  const parts = template.split(/(\[.*?\])/)
  return (
    <span style={{ fontSize, lineHeight: 1.4, fontFamily: 'Roboto, sans-serif' }}>
      {parts.map((part, i) =>
        part.startsWith('[') ? (
          <span key={i} style={{ color: '#F0B060', fontWeight: 600 }}>{part}</span>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </span>
  )
}

const Stars = ({ count, max = 5 }) => (
  <span style={{ fontSize: 14, letterSpacing: 1, color: '#eab308' }}>
    {'★'.repeat(count)}{'☆'.repeat(max - count)}
  </span>
)

const getCtrStars = (ctrLift) => {
  const numericLift = parseInt(ctrLift.replace(/[^0-9-]/g, ''))
  if (numericLift >= 50) return 5
  if (numericLift >= 25) return 4
  if (numericLift >= 10) return 3
  if (numericLift >= 1) return 2
  return 1
}

// ── Data ─────────────────────────────────────────────────────────────────────

// 103 YouTube Title A/B Tests by Jake Thomas (CreatorHooks)
// Extracted from real A/B test data across 15 channels, 15 niches
const CREATORHOOKS_FORMULAS = [
  // ─── BEGINNERS (6 tests, avg +20-26% CTR) ─────────────────────────────
  {
    name: 'Call Out Beginners',
    template: 'The Best [Thing] for Beginners in [Year]',
    technique: 'Beginners are the largest, most eager-to-learn subset of every audience. Using "beginner" or "first" in the title widens the audience and targets the hungriest learners.',
    category: 'Beginners',
    avgCtrLift: '+20%',
    winner: 'The Best Camera For Beginners In 2022',
    loser: 'Canon EOS M50 - MORE Than Enough In 2022!',
  },
  {
    name: 'Your First [Thing]',
    template: 'How to [Action] Your First [Thing]',
    technique: '"Your first" signals beginner-friendly content and creates personal investment. Outperformed niche-specific audience callouts like "for Content Creators" by 26%.',
    category: 'Beginners',
    avgCtrLift: '+22%',
    winner: 'How To Make & Sell Your First NFT Collection',
    loser: 'How to Make NFTs That Sell',
  },
  {
    name: 'Beginners Beat Niche Audience',
    template: 'The Best [Thing] For Beginners',
    technique: 'Calling out beginners often works better than calling out a niche-specific audience like "Content Creators". Beginners are a big, hungry subset of the audience.',
    category: 'Beginners',
    avgCtrLift: '+26%',
    winner: 'The Best Camera For Beginners In 2022',
    loser: 'The Best Camera For Content Creators In 2022',
  },
  {
    name: 'My First [Thing]',
    template: 'My [Biggest Mistake/Regret] Raising My First [Thing]',
    technique: 'In creator-focused titles, "My First" still calls out beginners by proxy — the viewer sees themselves in the creator\'s beginner experience.',
    category: 'Beginners',
    avgCtrLift: '+11%',
    winner: 'My Biggest Regret Raising My First Golden Retriever Puppy',
    loser: 'My Biggest Regret Raising My Golden Retriever Puppy',
  },
  {
    name: '[Number] [Things] Beginners Need to Know',
    template: '[Number] [Topic] Terms Beginners Need To Know',
    technique: 'Combining a number + "beginners" + "need to know" creates urgency and FOMO. Biggest CTR lift in the beginners category at +82%.',
    category: 'Beginners',
    avgCtrLift: '+82%',
    winner: '45 NFT Terms Beginners Need To Know',
    loser: 'NFT Terms You NEED To Know',
  },
  {
    name: 'When Beginners Loses',
    template: 'How To [Action] to [Benefit]',
    technique: 'Calling out beginners doesn\'t always win. When you remove the main benefit (buying and selling NFTs) in favor of just "for beginners", it can backfire.',
    category: 'Beginners',
    avgCtrLift: '-25%',
    winner: 'How to Set Up a Crypto Wallet to Buy and Sell NFTs',
    loser: 'How To Set Up A Crypto Wallet For Beginners In 2022',
  },

  // ─── BROAD vs NARROW (14 tests, context-dependent) ───────────────────
  {
    name: 'Remove the Name, Keep the Label',
    template: 'The [Superlative] [Label] in [Category] History',
    technique: 'Replace specific names most people don\'t know with broader labels. "The Biggest Bust in NBA History" beats naming the actual player. Only works when the name isn\'t famous.',
    category: 'Broad vs Narrow',
    avgCtrLift: '+25%',
    winner: 'Is He The Biggest Bust In NBA History?',
    loser: 'How BAD Was Hasheem Thabeet Actually?',
  },
  {
    name: 'Underdog Story Frame',
    template: 'The "[Label]" That\'s Making A [Positive Outcome]',
    technique: 'Turn a specific unknown person into an underdog archetype. Everyone loves an underdog story, even if they don\'t know the person.',
    category: 'Broad vs Narrow',
    avgCtrLift: '+27%',
    winner: 'The "NBA Bust" That\'s Making A Big Comeback',
    loser: 'How to save an NBA Bust: The Markelle Fultz Story',
  },
  {
    name: 'The Most [Superlative] [Thing]',
    template: 'The Most [Overhyped/Underrated] [Thing]',
    technique: 'Not everybody knows who Shabazz Muhammad is, but everyone understands what "The Most Overhyped NBA Prospect" means. Broad labels beat specific names.',
    category: 'Broad vs Narrow',
    avgCtrLift: '+26%',
    winner: 'The Most Overhyped NBA Prospect',
    loser: 'What Happened to Shabazz Muhammad?',
  },
  {
    name: 'When Narrow Wins (Niche Familiarity)',
    template: '[Specific Name] + [Benefit/Lesson]',
    technique: 'When the audience is more familiar with a specific name (like Robert Mapplethorpe in a photography channel), keeping the name can outperform a broader label.',
    category: 'Broad vs Narrow',
    avgCtrLift: '-1%',
    winner: 'Amazing Lessons In The Photos Of Robert Mapplethorpe',
    loser: 'Amazing Lessons from a Controversial Photographer',
  },
  {
    name: 'The [Thing] That Changed [My Thing] Forever',
    template: 'The [Advice/Thing] That Changed My [Thing] Forever',
    technique: 'Taking out a specific name (Ernst Haas) attracts a larger audience. "Forever" adds drama and makes the change feel permanent and significant.',
    category: 'Broad vs Narrow',
    avgCtrLift: '+11%',
    winner: 'The Advice That Changed My Photography Forever',
    loser: 'Following Ernst Haas\' Advice Changed My Photography',
  },
  {
    name: 'When Specific Wins (Keywords)',
    template: '[Specific Location] + [Unique Characteristic]',
    technique: 'Sometimes specific beats broad. "BEN NEVIS is WEIRD" likely performs better due to keyword search traffic. Don\'t always go broader.',
    category: 'Broad vs Narrow',
    avgCtrLift: '-10%',
    winner: 'BEN NEVIS is WEIRD! // Running Highest Mountain in The UK',
    loser: 'Running Up The Highest Mountain in the UK In Under 3 Hours',
  },
  {
    name: 'THIS Habit / THIS Mistake',
    template: 'THIS [Habit/Mistake] Is [Destroying/Killing] Your [Thing]',
    technique: '"THIS" creates curiosity (what habit?). "Killing/Destroying" adds negativity and urgency. Broader than naming the specific habit in the title.',
    category: 'Broad vs Narrow',
    avgCtrLift: '+23%',
    winner: 'THIS Habit Is Killing Your Golf Swing',
    loser: 'Flipping at Impact is Killing Your Golf Swing',
  },
  {
    name: 'When Specific Wins (Epic Framing)',
    template: '[Superlative] [Things] Of All Time',
    technique: 'Broader isn\'t always better. "Richest Drug Lords Of All Time" is broader, more extreme, and feels more epic than a single person\'s story.',
    category: 'Broad vs Narrow',
    avgCtrLift: '-27%',
    winner: 'Richest Drug Lords Of All Time',
    loser: 'How Much Money El Chapo Really Made',
  },
  {
    name: 'When Specific Wins (Keywords Matter)',
    template: '[Specific Term] EXPLAINED + (how to avoid it)',
    technique: 'If your video is ranking for a specific term like "SIM Swapping", removing it can hurt CTR even if the broader title seems better.',
    category: 'Broad vs Narrow',
    avgCtrLift: '-16%',
    winner: 'SIM Swapping EXPLAINED (+ how YOU can easily avoid it)',
    loser: 'Stop Using Text Message Verification To Log In To Your Accounts',
  },
  {
    name: 'Broad + Curiosity (Minimal Lift)',
    template: 'This New [Broad Description] Changes Everything',
    technique: 'Making the title broader and adding "Changes Everything" curiosity hook. In this case, minimal difference — broad doesn\'t always win.',
    category: 'Broad vs Narrow',
    avgCtrLift: '+2%',
    winner: 'This New Virtual Drumset Changes Everything',
    loser: 'Superior Drummer 3 killer?',
  },
  {
    name: 'Broader + Simpler',
    template: 'Exploring [Broad Description] in [Location]',
    technique: 'Removing specific proper nouns and replacing with broader descriptions. "Abandoned Village in Ireland" beat the specific village name. +76% CTR lift.',
    category: 'Broad vs Narrow',
    avgCtrLift: '+76%',
    winner: 'Exploring an Abandoned Village in Ireland',
    loser: 'Louise is Unimpressed by Abandoned Irish Village // VLOG',
  },
  {
    name: 'When Broad Loses (Extreme Wins)',
    template: '[Superlative] [Things] Around the World',
    technique: 'Broader isn\'t always better. Taking things to an extreme and being more specific can outperform a broad, general title.',
    category: 'Broad vs Narrow',
    avgCtrLift: '-20%',
    winner: 'Weirdest Superstitions Around the World',
    loser: 'Why You Should Never Give A High Five In Asia',
  },
  {
    name: 'When Narrow Wins (Hot-Button Words)',
    template: '[Number] Tips to Get a [Specific Desired State]',
    technique: 'Biggest surprise: "Tension-Free Golf Swing" beat "Biggest Golf Swing Mistake". "Tension" is a hot-button word in golf with fewer videos about it.',
    category: 'Broad vs Narrow',
    avgCtrLift: '-43%',
    winner: '3 Simple Tips to Get a Tension-Free Golf Swing',
    loser: '3 Tips To Fix The Biggest Golf Swing Mistake',
  },
  {
    name: 'Specific Audience Callout',
    template: 'The Best [Thing] For [Specific Audience]',
    technique: 'Calling out a specific audience like "Seniors" is simpler and clearer than clever terms like "Experienced Golfers". Be direct, not clever.',
    category: 'Broad vs Narrow',
    avgCtrLift: '+21%',
    winner: 'The Best Golf Swing For Seniors',
    loser: 'This Makes the Golf Swing So Much Easier for Experienced Golfers',
  },

  // ─── CURIOSITY (13 tests, avg +15-20% CTR) ────────────────────────────
  {
    name: 'When "The Truth About" Loses',
    template: '[Topic] Is Weird / [Topic] Is [Surprising Adjective]',
    technique: '"The Truth About..." is a proven framework, but doesn\'t always work. Simply stating that something is "weird" can build more curiosity.',
    category: 'Curiosity',
    avgCtrLift: '+37%',
    winner: 'Facebook\'s New Protection Program Is Weird',
    loser: 'The Truth About Facebook\'s New Protection Program',
  },
  {
    name: 'Most [People] Miss / Don\'t Know',
    template: '[Number] [Location/Topic] Secrets Most [People] Miss',
    technique: 'FOMO trigger — if most people miss it, you don\'t want to be one of them. Creates insider knowledge feeling.',
    category: 'Curiosity',
    avgCtrLift: '+11%',
    winner: '10 New York City Secrets Most Tourists Miss',
    loser: '10 Curious NYC Secrets Hidden in Plain Sight!',
  },
  {
    name: 'Nobody Talks About',
    template: 'The Most Important [Thing] Nobody Talks About',
    technique: 'Implies hidden knowledge + importance. Viewer feels they\'re getting exclusive information everyone else is missing.',
    category: 'Curiosity',
    avgCtrLift: '+8%',
    winner: 'The Most Important Part of the Golf Swing Nobody Talks About',
    loser: 'This is the Most Important Part of the Golf Swing',
  },
  {
    name: 'Do THIS Your First [Time Period]',
    template: 'Do THIS Your First [Time Period] With [Thing]',
    technique: 'Swapping beginner callout for curiosity (open loop). "Do THIS" makes the viewer wonder what specific action to take. Also shorter and simpler.',
    category: 'Curiosity',
    avgCtrLift: '+9%',
    winner: 'Do THIS Your First 30 Days With A Notes App',
    loser: 'Beginner\'s Guide: The First 30 Days Using a Notes App',
  },
  {
    name: 'Open Loop: "Once I [Did This]"',
    template: 'I Stopped [Bad Thing] Once I [Learned/Did This]',
    technique: 'Opens a loop the viewer must close. Combines a pain point with a curiosity gap. The viewer needs to know WHAT you learned.',
    category: 'Curiosity',
    avgCtrLift: '+29%',
    winner: 'I Stopped Taking Boring Photos Once I Learned This',
    loser: '6 Ways To Create Remarkable Photos',
  },
  {
    name: 'Warning + Open Loop',
    template: 'Don\'t [Action] Until You [Watch/See/Know] This',
    technique: 'Warning creates urgency + open loop creates curiosity. Also makes it about the audience, not the creator.',
    category: 'Curiosity',
    avgCtrLift: '+22%',
    winner: 'Don\'t Buy A New Fishing Rod Until You Watch This',
    loser: 'Bought more rods.... I may have a tackle problem....',
  },
  {
    name: 'Stop + Do THIS Instead',
    template: 'Stop [Bad Action] — Do THIS Instead',
    technique: '"Stop" is a pattern interrupt. "Do THIS Instead" opens a curiosity loop. Makes it about the viewer\'s behavior, not the creator.',
    category: 'Curiosity',
    avgCtrLift: '+17%',
    winner: 'Stop Playing Fetch With Your Golden Retriever — Do THIS Instead',
    loser: 'I Stopped Playing Fetch With My Golden Retriever — Here\'s Why',
  },
  {
    name: 'The Real Reason',
    template: 'The Real Reason [Surprising Thing Happens]',
    technique: '"The Real Reason" implies secret knowledge being revealed. Creates a curiosity gap around WHY something happens.',
    category: 'Curiosity',
    avgCtrLift: '+17%',
    winner: 'The Real Reason You\'re Not Achieving Your Goals',
    loser: 'Why you don\'t achieve your goals',
  },
  {
    name: 'The Best [People] All Do THIS',
    template: 'The Best [People] All Do THIS',
    technique: 'Combines authority (the best) with an open loop (THIS). Viewer wants to know the secret behavior of top performers.',
    category: 'Curiosity',
    avgCtrLift: '+12%',
    winner: 'The Best Portrait Photographers All Do THIS',
    loser: 'Focus On The Right Thing In Your Portrait Photography',
  },
  {
    name: '"The Secret To" Getting Played Out',
    template: 'The Best [People] All Do THIS',
    technique: 'Revealing a secret and opening a loop are both great for curiosity, but "The Secret To..." might be getting overused. Open loops may perform better.',
    category: 'Curiosity',
    avgCtrLift: '+9%',
    winner: 'The Best Portrait Photographers All Do THIS',
    loser: 'The Secret To Great Portrait Photography',
  },
  {
    name: 'Why I Stopped + Switched to THIS',
    template: 'Why I Stopped Using [Thing] And Switched To THIS',
    technique: '"Stopped" + "Switched To THIS" double open loop. Viewer needs to know both WHY you stopped and WHAT you switched to.',
    category: 'Curiosity',
    avgCtrLift: '+13%',
    winner: 'Why I Stopped Using Google Drive And Switched To THIS',
    loser: 'I\'m DITCHING Google Drive (and using encrypted alternative Sync.com)',
  },
  {
    name: 'When Secret Beats Loop',
    template: '[Skills/Lessons] You Won\'t Learn In [School/Course]',
    technique: 'Sometimes "getting in on a secret" and feeling rebellious is more powerful than a curiosity loop about cost/worth.',
    category: 'Curiosity',
    avgCtrLift: '-11%',
    winner: 'Skills You Won\'t Learn In Photo School',
    loser: 'I Spent $6000 On A Photography Degree - Was it worth it?',
  },
  {
    name: 'Has 1 Problem / Have 1 Problem',
    template: '[Location/Thing]\'s [Beautiful/Amazing] [Thing] Have 1 Problem',
    technique: 'Juxtaposition of positive (beautiful) with negative (1 problem) creates curiosity. What could be wrong? Open loop drives clicks.',
    category: 'Curiosity',
    avgCtrLift: '+31%',
    winner: 'Kuala Lumpur\'s Beautiful Caves Have 1 Problem',
    loser: 'Not Learning My Lesson in Kuala Lumpur Malaysia',
  },

  // ─── EXTREME (6 tests, avg +20-40% CTR) ───────────────────────────────
  {
    name: 'Lead with Benefit + Extreme',
    template: 'The [Safest/Best/Fastest] [Thing]: [Options]',
    technique: 'Lead with the benefit (safest). Take it to an extreme. Also simpler and easier to scan than "Which Offers Better SECURITY and PRIVACY?"',
    category: 'Extreme',
    avgCtrLift: '+13%',
    winner: 'The Safest Mobile Device: iOS vs. Android',
    loser: 'iOS vs Android | Which Offers Better SECURITY and PRIVACY?',
  },
  {
    name: 'Superlative Extreme + Curiosity',
    template: 'The [Ugliest/Hardest/Craziest] [Thing] That [Outcome]',
    technique: 'Extreme adjectives (ugliest, hardest, craziest) make the story feel dramatic and unmissable. Combined with curiosity (+23% avg).',
    category: 'Extreme',
    avgCtrLift: '+23%',
    winner: 'The Ugliest Crime Mystery That Was Never Solved',
    loser: 'Dumb Criminals Steal From the Wrong Man',
  },
  {
    name: 'When Extreme Loses (Keywords)',
    template: 'BEST [Place] near [City] | [Specific Location]',
    technique: 'Sometimes extreme doesn\'t win. Taking out "BEST" and the specific city name (potential keyword) can decrease CTR by 20%.',
    category: 'Extreme',
    avgCtrLift: '-20%',
    winner: 'BEST Mountain Escape near NYC | The Poconos, PA',
    loser: 'Beautiful Mountain Town Just 2 Hours From NYC',
  },
  {
    name: 'Hardest/Easiest + Open End',
    template: '[Hardest/Easiest] [Thing] [People] Go Through',
    technique: 'Extremes (hardest OR easiest) + open-ended statement. "Hardest thing owners go through" beats plain "how to" title. +21% lift.',
    category: 'Extreme',
    avgCtrLift: '+21%',
    winner: 'Hardest Thing Golden Retriever Puppy Owners Go Through',
    loser: 'How To Survive The Golden Retriever Puppy Teething Phase',
  },
  {
    name: 'Easiest + Benefit',
    template: 'The Easiest [Thing] To [Benefit]',
    technique: 'Extreme superlative (easiest) + clear benefit (enhance your mix). Massive 66% CTR lift over a feature-focused title.',
    category: 'Extreme',
    avgCtrLift: '+66%',
    winner: 'The Easiest Exciter Plugin To Enhance Your Mix',
    loser: 'Easily get rid of your dull mixes! Techivation - T-Exciter',
  },
  {
    name: 'Creepiest/Weirdest + Location',
    template: '[Activity] On [Location]\'s [Creepiest/Weirdest] [Place]',
    technique: 'Extreme descriptor on a location creates morbid curiosity and adventure vibes. +52% CTR lift by adding extreme + simplifying.',
    category: 'Extreme',
    avgCtrLift: '+52%',
    winner: 'Wild Camping On Ireland\'s Creepiest Island',
    loser: 'Wild Camping on Creepy Ram\'s Island, Northern Ireland',
  },

  // ─── LISTS > HOW-TO (4 tests, lists win ~75% of the time) ─────────────
  {
    name: 'List Beats How-To',
    template: '[Number] [Tips/Ways/Drills] to [Benefit]',
    technique: 'List titles consistently outperform "How To" titles. Lists feel faster to consume and promise concrete, countable value. Also uses benefit over feature.',
    category: 'Lists > How-To',
    avgCtrLift: '+10%',
    winner: '2 Drills To Hit The Golf Ball Farther',
    loser: 'How to Increase Golf Swing Rotation',
  },
  {
    name: 'ACTUALLY Good',
    template: '[Number] Tips to Make an ACTUALLY Good [Thing]',
    technique: '"ACTUALLY" implies everything else is bad and THIS will be different. Contrarian positioning + list format beats how-to.',
    category: 'Lists > How-To',
    avgCtrLift: '+31%',
    winner: '5 Tips to Make an ACTUALLY Good NFT Community',
    loser: 'How to Make an ACTUALLY Good NFT Community',
  },
  {
    name: 'How-To Beats List',
    template: 'How To Make YOUR [Things] Look [Desired Outcome]',
    technique: 'Lists usually win, but not always. This is one of the rare cases where "How To" outperformed a list title by 24%.',
    category: 'Lists > How-To',
    avgCtrLift: '-24%',
    winner: 'How To Make YOUR Videos Look CINEMATIC',
    loser: '5 Tips To Make YOUR Videos Look CINEMATIC',
  },
  {
    name: 'List Wins Again',
    template: '[Number] [Tips] to [Benefit]',
    technique: 'Another example of list titles outperforming "How To". 3 out of 4 tests showed lists winning. Make it countable.',
    category: 'Lists > How-To',
    avgCtrLift: '+24%',
    winner: '5 Tips To Make YOUR Videos Look CINEMATIC',
    loser: 'How To Make YOUR Videos Look CINEMATIC',
  },

  // ─── NEGATIVITY (10 tests, avg +15-25% CTR) ───────────────────────────
  {
    name: 'Weird Reason + Forced Outcome',
    template: 'Weird Reason [Person/Thing] Will Be Forced To [Outcome]',
    technique: '"Weird" + unexpected forced outcome creates double curiosity. Also changed subject to a more famous person (LeBron vs Bronny).',
    category: 'Negativity',
    avgCtrLift: '+26%',
    winner: 'Weird Reason LeBron Will Be Forced To Leave LA',
    loser: 'Inside Bronny\'s Future in the NBA',
  },
  {
    name: 'Mistake Will Ruin',
    template: 'This [Mistake/Thing] Will Ruin Your [Thing]',
    technique: 'Negative framing beats positive. "This mistake will ruin" beats "this is the best way". Pain > aspiration. +5% lift.',
    category: 'Negativity',
    avgCtrLift: '+5%',
    winner: 'This Grip Mistake Will Ruin Your Swing',
    loser: 'This is the Best Way to Hold a Golf Club',
  },
  {
    name: 'What NOT To [Do]',
    template: 'What NOT To [Action] When [Context]',
    technique: 'Negative framing ("NOT") + avoidance motivation. People are more motivated to avoid mistakes than learn best practices. +13% lift.',
    category: 'Negativity',
    avgCtrLift: '+13%',
    winner: 'What NOT To Pack When Traveling',
    loser: 'The Longer we Travel, the Worse we Pack Our Packing List',
  },
  {
    name: 'When Positive Beats Negative',
    template: '[Action] is So Much Easier When You Do This',
    technique: 'Positive title won. Possibly because "Chipping" is simpler and more popular than "Chunking". Not all negative titles win.',
    category: 'Negativity',
    avgCtrLift: '-12%',
    winner: 'Chipping is So Much Easier When You Do This',
    loser: 'Stop Chunking Your Chip Shots With These 2 Tricks',
  },
  {
    name: 'When Number Beats Negativity',
    template: '[Number] Foods [Animals] Should Never Eat',
    technique: 'Doubling down on negativity ("dangerous" + "never eat") can be redundant or too aggressive. Numbers often win. -13% when going too negative.',
    category: 'Negativity',
    avgCtrLift: '-13%',
    winner: '12 Foods Golden Retrievers Should Never Eat',
    loser: 'Dangerous Human Food Golden Retrievers Should Never Eat',
  },
  {
    name: 'Dumb Things [Person] Wastes',
    template: 'Dumb Things [Person] Wastes [Their Money/Time] On',
    technique: 'Perfect example of making a title more negative to get more clicks. "Dumb" and "Wastes" are both negative triggers. +36% lift.',
    category: 'Negativity',
    avgCtrLift: '+36%',
    winner: 'Dumb Things Jeff Bezos Wastes His Billions On',
    loser: 'How Billionaire Jeff Bezos Spends All His Money',
  },
  {
    name: 'When Negativity Wins (Drama)',
    template: 'Will I ruin [person]\'s first [experience]?',
    technique: 'Negativity ("ruin") outperforms positive ("Planning A Trip"). Being negative and dramatic beats being helpful and positive.',
    category: 'Negativity',
    avgCtrLift: '-10%',
    winner: 'Will I ruin my parents first trip to Asia? Australia to Singapore',
    loser: 'Planning A Trip To Asia For First-Timers',
  },
  {
    name: 'I Regret Not Doing This Sooner',
    template: 'I Regret Not Doing This Sooner in [Place/Context]',
    technique: '"Regret" is powerful negative emotion. "Not doing this sooner" implies high value — what did they miss out on? +20% lift.',
    category: 'Negativity',
    avgCtrLift: '+20%',
    winner: 'I Regret Not Doing This Sooner in Seoul',
    loser: 'We Climbed Seoul\'s Once Forbidden Fortress Wall',
  },
  {
    name: 'How [Person] Wrecked/Ruined',
    template: 'How [Person] [Wrecked/Ruined] [Their Own Thing]',
    technique: 'Self-destruction narrative is irresistible. Schadenfreude + curiosity about how someone powerful failed. Statement beat question.',
    category: 'Negativity',
    avgCtrLift: '+5%',
    winner: 'How Kevin Durant Wrecked His Own Career',
    loser: 'Why Did Kevin Durant Wreck His Own Career?',
  },
  {
    name: 'The Event That Ruined',
    template: 'The Event That Ruined [Person]\'s Life',
    technique: 'Simpler and more negative. "The Event That Ruined" creates a dramatic, singular turning point narrative. +29% lift.',
    category: 'Negativity',
    avgCtrLift: '+29%',
    winner: 'The Event That Ruined Kyrie\'s Life',
    loser: '"I\'m just misunderstood" - is Kyrie Actually Right?',
  },

  // ─── STATEMENTS > QUESTIONS (5 tests) ─────────────────────────────────
  {
    name: 'Statement Beats Question',
    template: '[Location]\'s Best [Thing] (no question mark)',
    technique: 'Statements generally outperform questions. Declarative titles feel more authoritative and confident than questions.',
    category: 'Statements > Questions',
    avgCtrLift: '+9%',
    winner: 'Brooklyn\'s Best KEPT FOOD SECRET',
    loser: 'Is This Brooklyn\'s Best KEPT FOOD SECRET?',
  },
  {
    name: 'When Question Wins',
    template: 'Why Are [People] [Action]?',
    technique: 'Not all statements win. Sometimes a question format works better. This question had a solid 15% win over the statement version.',
    category: 'Statements > Questions',
    avgCtrLift: '-15%',
    winner: 'Why Are People Leaving NYC?',
    loser: 'The Real Reason People Are Leaving NYC',
  },
  {
    name: 'How Beats Why',
    template: 'How [Person] [Did Negative Thing]',
    technique: 'Statement (How) barely beat question (Why) by 5%. Both work, but statements tend to be slightly more authoritative.',
    category: 'Statements > Questions',
    avgCtrLift: '+5%',
    winner: 'How Kevin Durant Wrecked His Own Career',
    loser: 'Why Did Kevin Durant Wreck His Own Career?',
  },
  {
    name: 'Watch This Before',
    template: 'Watch This Before You [Action]',
    technique: 'Warning + urgency + authority. Implies must-know information. Statement format with built-in call to action beats question.',
    category: 'Statements > Questions',
    avgCtrLift: '+6%',
    winner: 'Watch This Before You Visit South Korea',
    loser: 'Should You Travel to South Korea Right Now?',
  },
  {
    name: 'Statement Beats Question (Big Win)',
    template: '[Thing] Is Weird / [Statement About Thing]',
    technique: 'Another example of statement vs question. The statement "is weird" won by a large margin (35%). More definitive = more clicks.',
    category: 'Statements > Questions',
    avgCtrLift: '+35%',
    winner: 'Facebook\'s New Protection Program Is Weird',
    loser: 'What is FACEBOOK PROTECT? (& why weren\'t you invited?)',
  },

  // ─── SIMPLIFY (24 tests, avg +10-20% CTR) ─────────────────────────────
  {
    name: 'This Is Why',
    template: 'This Is Why Your [Thing] Isn\'t [Working/Good Enough]',
    technique: 'Simplified version + "This Is Why" builds curiosity by opening a loop. Clearer and more direct than ellipsis-based titles.',
    category: 'Simplify',
    avgCtrLift: '+17%',
    winner: 'This Is Why Your Photos Aren\'t Good Enough',
    loser: 'Photos Aren\'t Good Enough? You\'re Not Close Enough...',
  },
  {
    name: 'Simplify + Negative',
    template: 'The Hardest Part Of [Action]',
    technique: 'Simplified title + negative framing. Removed the excitement ("FINALLY! The excavator\'s here!") and focused on the core challenge.',
    category: 'Simplify',
    avgCtrLift: '+13%',
    winner: 'The Hardest Part Of Building An Aviary',
    loser: 'FINALLY! The excavator\'s here! | building an aviary part 7',
  },
  {
    name: 'When Simplify Removes Benefit',
    template: 'The Most [Underrated/Overrated] [Thing]',
    technique: 'Simplifying removed the benefit ("Incredibly Useful" and "Hardly Anyone Uses"). Without the benefit, CTR dropped 9%.',
    category: 'Simplify',
    avgCtrLift: '-9%',
    winner: 'Incredibly Useful Outdoors Kit That Hardly Anyone Uses',
    loser: 'The Most Underrated Outdoors Kit',
  },
  {
    name: 'Vintage Beats Numbers',
    template: 'Vintage [Thing] vs. New [Thing]',
    technique: 'Although numbers work well, "Vintage" is simpler and more emotional than "40+ Year Old". Emotion > precision sometimes.',
    category: 'Simplify',
    avgCtrLift: '+11%',
    winner: 'Vintage Lens vs. New Lens | Canon EF 50mm vs FD 50mm',
    loser: '40+ YEAR OLD LENS vs NEW LENS | Canon EF 50mm vs FD 50mm',
  },
  {
    name: 'We Went To (Simplified)',
    template: 'We Went To [Location]\'s [Superlative] [Event]',
    technique: 'Simplified version focused on the extreme part. Removed the "bizarre way" story angle and just focused on the festival itself.',
    category: 'Simplify',
    avgCtrLift: '+9%',
    winner: 'We Went To Korea\'s Biggest K-Pop Festival',
    loser: 'The Bizarre Way We Got Into Korea\'s Biggest K-Pop Festival',
  },
  {
    name: 'When Simplify Doesn\'t Matter',
    template: 'Exploring [Place] in [Time]!',
    technique: 'Simplified by removing "TOP 10 Things To See: BEST of". But it made no difference. Sometimes simplifying has zero impact.',
    category: 'Simplify',
    avgCtrLift: '0%',
    winner: 'TOP 10 Things To See: BEST of the MET Museum NYC in 2 Hours!',
    loser: 'Exploring the MET Museum NYC in 2 Hours!',
  },
  {
    name: 'When FOMO Beats Simple',
    template: 'Top [Number] [Things] NOT To Skip',
    technique: 'Simplifying removed FOMO ("NOT To Skip") and the number. FOMO + numbers beat simplicity here. -8% CTR.',
    category: 'Simplify',
    avgCtrLift: '-8%',
    winner: 'Top 5 NYC Hidden Gems NOT To Skip...',
    loser: 'NYC\'s Best Hidden Gems',
  },
  {
    name: 'When Story Beats Simple',
    template: 'The [Place] So Good That I [Extreme Action]',
    technique: 'Simplified + extreme lost. The story of "quitting my job to travel the world" speaks to audience\'s deepest desire more than superlatives.',
    category: 'Simplify',
    avgCtrLift: '-23%',
    winner: 'The Beach So Good That I Quit My Job To Travel The World',
    loser: 'The Most Beautiful Beach In The World',
  },
  {
    name: 'Simplify + Focus',
    template: '[Number] [Topic] Tips For [Audience]',
    technique: 'Simplified by leading with number, removing parentheticals, and focusing on ONE audience. Theory: don\'t say "and" in titles — one focus only.',
    category: 'Simplify',
    avgCtrLift: '+22%',
    winner: '7 Cybersecurity Tips For Freelancers',
    loser: 'Cybersecurity for FREELANCERS and SMBs (7 Tips they DON\'T Teach You)',
  },
  {
    name: 'Change These Settings',
    template: 'Change These [Product] Settings For [Benefit]',
    technique: 'Simpler + "change" is open-ended (which settings?). Beat the long "Ultimate Setup Guide" title. +20% CTR lift.',
    category: 'Simplify',
    avgCtrLift: '+20%',
    winner: 'Change These Canon M50 Settings For Better Photos & Videos',
    loser: 'Canon M50 Ultimate Photo/Video Setup Guide',
  },
  {
    name: 'Shorter Wins',
    template: '[Number] Best [Location] Side Hustles to Earn [Amount]',
    technique: 'Shorter and simpler. Cut out "BROKE AF in NYC?" pain point — it was too long. Brevity won. +9% lift.',
    category: 'Simplify',
    avgCtrLift: '+9%',
    winner: '7 Best NYC Side Hustles to Earn Over $1000/Month!',
    loser: 'BROKE AF in NYC? The 7 BEST Side Hustles to Earn Over $1000 a Month!',
  },
  {
    name: 'The Best + For Beginners',
    template: 'The Best [Thing] For Beginners | [Product Name]',
    technique: 'Making it broader, extreme ("The Best"), and for beginners. All three simplifications combined for +4% lift.',
    category: 'Simplify',
    avgCtrLift: '+4%',
    winner: 'The Best Telephoto Lens For Beginners | Sony E 55-210mm',
    loser: 'Sony E 55-210mm OSS Zoom Lens Review - The PERFECT First Telephoto Lens',
  },
  {
    name: 'Every [Person]\'s Worst Nightmare',
    template: 'Every [Person]\'s Worst Nightmare',
    technique: 'Simplified and made more dramatic/negative. Removed the specific problem and made it universally relatable. +10% lift.',
    category: 'Simplify',
    avgCtrLift: '+10%',
    winner: 'Every Beekeeper\'s Worst Nightmare',
    loser: 'The BEES have arrived! but there\'s a problem…',
  },
  {
    name: 'When Year + Number Win',
    template: '[Number] [Things], Only [Number] for You - [Details] [Year]',
    technique: 'Simplifying removed numbers and the year. Those elements were more powerful than the benefit. -8% CTR.',
    category: 'Simplify',
    avgCtrLift: '-8%',
    winner: '68 Notes Apps, Only 1 for You - Features Breakdown 2022',
    loser: 'Breaking Down The Top Notes Apps To Help You Pick The Right One',
  },
  {
    name: 'This Plugin Will Change Forever',
    template: 'This Plugin Will Change The Way You [Action] Forever',
    technique: 'Simpler + "change" is open-ended (curiosity). "Forever" adds permanence. Beat the vague "HUGE impact" title. +40% lift.',
    category: 'Simplify',
    avgCtrLift: '+40%',
    winner: 'This Plugin Will Change The Way You Mix Forever',
    loser: 'This will have a HUGE impact on your mix! Excite Audio LifeLine Console',
  },
  {
    name: 'We Combined (Clear)',
    template: 'We Combined The [Superlative] [Things]',
    technique: 'Not everybody knows what "the Sizzle" is, so the title was unclear. Being more clear and simple won. +8% lift.',
    category: 'Simplify',
    avgCtrLift: '+8%',
    winner: 'We Combined The Fuzziest Chicken Breeds',
    loser: 'Meet the Sizzle. Combining the Fuzziest Chicken Breeds.',
  },
  {
    name: 'When Same Hook = No Difference',
    template: 'I Reviewed [Number] [Things] - Here Are The Best',
    technique: 'Tried to simplify but kept the same initial hook ("I Reviewed 600"). Result: no difference. The hook is what matters.',
    category: 'Simplify',
    avgCtrLift: '0%',
    winner: 'I Reviewed 600 Productivity Apps - And Picked These 9',
    loser: 'I Reviewed 600 Productivity Apps - Here Are The Best',
  },
  {
    name: 'Seniors (Clear) Beats Experienced',
    template: 'The Best [Thing] For [Clear Audience]',
    technique: 'Simpler and calls out a specific audience. "Seniors" is clearer than the clever "Experienced Golfers". Clarity > cleverness.',
    category: 'Simplify',
    avgCtrLift: '+21%',
    winner: 'The Best Golf Swing For Seniors',
    loser: 'This Makes the Golf Swing So Much Easier for Experienced Golfers',
  },
  {
    name: 'Constraint Makes Better Story',
    template: '[Action] [Extreme Situation] With Just [Number] [Thing]',
    technique: 'Simpler + constraint ("Just 1 Water Bottle") makes for a better story. Constraints create intrigue. +29% lift.',
    category: 'Simplify',
    avgCtrLift: '+29%',
    winner: 'Surviving The Hottest Day With Just 1 Water Bottle',
    loser: 'HOTTEST DAY ON RECORD // Surviving the Mountains in The Heat',
  },
  {
    name: 'When Keywords Beat Simple',
    template: 'Bullet Train to [City] for [Specific Food]',
    technique: 'Title B was simpler, but missing keywords that make the audience more interested ("Busan", "Korean Fried Chicken"). Keywords matter.',
    category: 'Simplify',
    avgCtrLift: '-6%',
    winner: 'Bullet Train to Busan for Korean Fried Chicken',
    loser: '2 Hours Crossing Korea On A Bullet Train',
  },
  {
    name: 'When Broader Doesn\'t Work',
    template: 'This Was My Worst [Thing] Ever',
    technique: 'Broader and simpler, but doesn\'t always work. Lost 24% CTR. Sometimes the specifics ARE the appeal ("MIDGE", "Millions of Biting Insects").',
    category: 'Simplify',
    avgCtrLift: '-24%',
    winner: 'A MIDGE TOO FAR! - My Worst Wild Camping Trip Ever, Millions of Biting Insects',
    loser: 'This Was My Worst Camping Trip Ever',
  },
  {
    name: 'Shorter + Punchier',
    template: '[City]\'s Best [Adjective] [Thing]',
    technique: 'Shorter titles often win. Remove filler words, unnecessary descriptors, and redundant info. Every word must earn its place.',
    category: 'Simplify',
    avgCtrLift: '+9%',
    winner: 'Brooklyn\'s Best KEPT FOOD SECRET',
    loser: 'The Best Restaurant In Brooklyn NYC Food Tour',
  },
  {
    name: 'Tangible Beats Abstract',
    template: '[Person]\'s [Embarrassing/Tangible Thing] Led To [Outcome]',
    technique: '"Embarrassing Pottery" is more tangible than "Failed Pottery Career". You can actually envision it. Make titles tangible, not abstract.',
    category: 'Simplify',
    avgCtrLift: '+17%',
    winner: 'Napoleon\'s Embarrassing Pottery Led To His Rise To Power',
    loser: 'Napoleon\'s Failed Pottery Career Led to His Rise to Power',
  },
  {
    name: 'Simple Plugin Creates',
    template: 'Simple Plugin Creates [Benefit] In Seconds',
    technique: 'Time frame can help, but made the title more complicated. The simpler "monster of a EFFECTS plugin!" won despite being less clear. -20%.',
    category: 'Simplify',
    avgCtrLift: '-20%',
    winner: 'Simply a monster of a EFFECTS plugin!',
    loser: 'Simple Plugin Creates Amazing Sound Effects In Seconds',
  },

  // ─── OTHER (27 tests, variety of techniques) ──────────────────────────
  {
    name: 'With ANY [Thing]',
    template: '[Benefit] With ANY [Thing]',
    technique: 'Refutes objection: "I can\'t do this with MY camera." Saying "ANY camera" removes the barrier. Inclusive language wins. +9% lift.',
    category: 'Other',
    avgCtrLift: '+9%',
    winner: 'Make Your Videos Look Cinematic With ANY Camera',
    loser: '5 Tips To Make YOUR Videos Look CINEMATIC',
  },
  {
    name: 'When Feature Beats Benefit',
    template: 'How to [Specific Feature Action]',
    technique: 'Tried to talk about benefit instead of feature. But "turning the hips in the golf swing" is a bigger desire than generic "longer shots".',
    category: 'Other',
    avgCtrLift: '-9%',
    winner: 'How to Turn the Hips More in the Golf Swing',
    loser: 'Simple Drill For Senior Golfers To Hit Longer Shots',
  },
  {
    name: 'Audience Focus Beats Authority',
    template: '[Number] [Thing] Skills To Practice Every Day',
    technique: 'Using authority figures ("Pro Photographers") leverages credibility. But focusing on what the audience can do performed +19% better.',
    category: 'Other',
    avgCtrLift: '+19%',
    winner: '3 Photography Skills To Practice Every Day',
    loser: '3 Skills Pro Photographers Practice Every Day',
  },
  {
    name: 'Price Tag Power',
    template: 'I Spent $[Amount] On [Thing] - Was it worth it?',
    technique: 'Throwing a big price tag with lots of numbers worked well. +33% over the generic question version. Numbers = clicks.',
    category: 'Other',
    avgCtrLift: '+33%',
    winner: 'I Spent $6000 On A Photography Degree - Was it worth it?',
    loser: 'Is Getting A Photography Degree Worth It?',
  },
  {
    name: 'More Numbers Win',
    template: 'INSIDE a $[Amount with commas] [Thing]',
    technique: 'Simple test: do people prefer more numbers? In this test, yes. "$1,500,000" beat "$1.5 Million" by 18%. More digits = more impact.',
    category: 'Other',
    avgCtrLift: '+18%',
    winner: 'INSIDE a $1,500,000 NYC Celebrity Apartment',
    loser: 'INSIDE a $1.5 Million NYC Celebrity Apartment... Would You Live Here?',
  },
  {
    name: 'When Epic Keyword Wins',
    template: 'Return to Land of the GIANTS ([Specific Location])',
    technique: '"Land of the GIANTS" sounds epic. Plus "Big Stone Lake" might be a keyword. Removing it dropped CTR 43%. Epic framing + keywords matter.',
    category: 'Other',
    avgCtrLift: '-43%',
    winner: 'Return to Land of the GIANTS (Big Stone Lake)',
    loser: 'We Caught Our Biggest Bass On THIS Lure',
  },
  {
    name: 'Clarity Beats Cleverness',
    template: '[Number] Mistakes That Keep You From [Goal]',
    technique: 'Nobody wants to learn "how to self-sabotage" (sarcasm). They want to know mistakes that keep them from goals. Clarity > cleverness.',
    category: 'Other',
    avgCtrLift: '+34%',
    winner: '8 Mistakes That Keep You From Being Productive',
    loser: 'How to Self Sabotage in 8 easy steps',
  },
  {
    name: 'When THIS Wins',
    template: 'THIS Turns Almost ANY [Thing] Into [Benefit]',
    technique: 'Adding benefit ("For Streaming") removed the curiosity driver ("THIS"). The open loop was more powerful than the benefit. -5%.',
    category: 'Other',
    avgCtrLift: '-5%',
    winner: 'THIS Turns Almost ANY Camera Into a 4K Webcam',
    loser: 'Turn Almost Any Camera Into A Webcam For Streaming',
  },
  {
    name: 'Change [Thing] Forever',
    template: 'This Will Change The Way You [Action] [Thing] Forever',
    technique: '"Change ___ forever" has been effective recently. In this test, it helped increase CTR by 20% over "It\'s The KEY To".',
    category: 'Other',
    avgCtrLift: '+20%',
    winner: 'This Will Change The Way You Take Photos Forever',
    loser: 'It\'s The KEY To Awesome Photos',
  },
  {
    name: 'Lead With Keyword',
    template: '[Keyword] Quiz 90% of People Fail',
    technique: 'Title B just switched word order. Leading with the keyword ("Golden Retriever Quiz") did slightly better at grabbing attention. -5% for switching.',
    category: 'Other',
    avgCtrLift: '-5%',
    winner: 'Golden Retriever Quiz 90% of People Fail',
    loser: '90% of People Fail This Golden Retriever Quiz',
  },
  {
    name: 'Change Your Life (Tips)',
    template: '[Number] [Thing] Tips That Will Change Your Life',
    technique: '"Change Your Life" worked well in this test. +6% lift over "how to simplify it" parenthetical.',
    category: 'Other',
    avgCtrLift: '+6%',
    winner: '3 Golf Swing Tips That Will Change Your Life',
    loser: 'Why Most Golfers Struggle with the Golf Swing (and how to simplify it)',
  },
  {
    name: 'When Change Your Life Loses',
    template: '[Advice] For Making [Your Thing] More Than Just [Bad Version]',
    technique: '"Change Your Life" didn\'t work here. Audience cares more about THEIR own photographs than "legendary photographs". Audience > authority.',
    category: 'Other',
    avgCtrLift: '-23%',
    winner: 'Advice For Making Photos More Than Just Snaps',
    loser: 'These Legendary Photographs Can Change Your Life',
  },
  {
    name: 'Habit Is A Hot Word',
    template: 'THIS Habit Is [Destroying/Killing] Your [Thing]',
    technique: 'Clear example: "habit" is a hot word. Only word different in these two titles, and it performed 10% better.',
    category: 'Other',
    avgCtrLift: '+10%',
    winner: 'THIS Habit Is Killing Your Golf Swing',
    loser: 'THIS Is Killing Your Golf Swing',
  },
  {
    name: 'When Ugly Truth Wins',
    template: 'The Ugly Truth About Your [Problem]',
    technique: '"The Ugly Truth" is a proven framework. In this case, the list + promise to stop pain couldn\'t overcome it. -16% for the list.',
    category: 'Other',
    avgCtrLift: '-16%',
    winner: 'The Ugly Truth About Your Driver Slice',
    loser: '3 Drills To Stop Your Slice Forever',
  },
  {
    name: 'Forever Beats Specific Time',
    template: '[Number] [Tips] To [Fix Problem] Forever',
    technique: 'Surprising: vague "Forever" performed better than specific "In 5 Minutes". Sometimes permanent > fast. +33% lift.',
    category: 'Other',
    avgCtrLift: '+33%',
    winner: '3 Drills To Stop Your Slice Forever',
    loser: '3 Drills To Stop Your Slice In 5 Minutes',
  },
  {
    name: 'Change Your Life Beats Game',
    template: '[Number] [Thing] Tips That Will Change Your Life',
    technique: '"Change Your Life" is broad. Tested against niche-specific "Change Your Game". Broad won by 23%. Go big.',
    category: 'Other',
    avgCtrLift: '+23%',
    winner: '3 Golf Swing Tips That Will Change Your Life',
    loser: '3 Golf Swing Tips That Will Change Your Game',
  },
  {
    name: 'I Tested [Number] For [Time]',
    template: 'I Tested [Number] [Things] For [Time Period] - Here Are The Best',
    technique: 'Added time frame + positioned as fun test. This style is working really well on YouTube right now. +20% lift.',
    category: 'Other',
    avgCtrLift: '+20%',
    winner: 'I Tested 11 VPNs For 30 Days - Here Are The Best',
    loser: 'Best VPN 30 Day Test Reveals THIS! (pricing, data collection & REFUNDS)',
  },
  {
    name: 'When Curiosity Beats Broad',
    template: 'The [Place] we\'ve been waiting for | [Specific Location]',
    technique: 'Not sure what caused the difference. Possibly "We\'ve Been Waiting For" builds more curiosity, plus the specific keywords helped.',
    category: 'Other',
    avgCtrLift: '-13%',
    winner: 'The Australia we\'ve been waiting for | Noosa Queensland',
    loser: 'The Truth About Traveling In Australia',
  },
  {
    name: 'When Simpler Loses',
    template: 'This New $[Amount] [Thing] Is [Superlative]',
    technique: 'People often like prices/numbers, but when the price is high ($369) and not a bargain, it can turn them off. -19% CTR.',
    category: 'Other',
    avgCtrLift: '-19%',
    winner: 'This New Light From SmallRig Is INSANELY Bright!',
    loser: 'This New $369 Video Light Is Insanely Bright',
  },
  {
    name: 'This [Type] Book Changed My Life',
    template: 'This [Category] Book Changed My Life',
    technique: 'Audience doesn\'t care about Michelin-Star Chefs, but they love books. "Changed My Life" is a power phrase + "this book" opens a loop.',
    category: 'Other',
    avgCtrLift: '+40%',
    winner: 'This Productivity Book Changed My Life',
    loser: 'The Productivity Secret of Michelin-Star Chefs',
  },
  {
    name: 'Time Frame: [Number] Hours In',
    template: '[Number] Hours In [Location]',
    technique: 'People often love time frames. Adding "24 Hours In" worked in this test. +7% lift.',
    category: 'Other',
    avgCtrLift: '+7%',
    winner: '24 Hours In Melbourne Australia',
    loser: 'Stop comparing Melbourne to Sydney',
  },
  {
    name: 'Asking [People]',
    template: 'Asking [People] The Most [Superlative] Part Of [Action]',
    technique: '"Asking __" is a proven framework on YouTube. Tried it and it worked just as hoped. +19% lift.',
    category: 'Other',
    avgCtrLift: '+19%',
    winner: 'Asking New Yorkers The Most Shocking Part Of Moving To NYC',
    loser: 'New Yorker\'s Confess The MOST SHOCKING Thing About Living in NYC',
  },
  {
    name: 'Easiest Plugin To [Action] Fast',
    template: 'The Easiest Plugin to [Action] Fast',
    technique: 'People love speed. Adding "Mix Music Fast" caters to that desire. +10% lift over vague "makes your mixing easier".',
    category: 'Other',
    avgCtrLift: '+10%',
    winner: 'The Easiest Plugin to Mix Music Fast',
    loser: 'This actually makes your mixing easier!',
  },
  {
    name: 'Every Day Works',
    template: '[Number] [Thing] Skills To Practice Every Day',
    technique: '"Every Day" is a proven power phrase. Adds repetition, habit-building, and daily commitment. Worked well here. +34% lift.',
    category: 'Other',
    avgCtrLift: '+34%',
    winner: '3 Photography Skills To Practice Every Day',
    loser: 'Learn These Essential Photography Skills',
  },
  {
    name: 'Benefit Over Feature',
    template: '[Number] [Tips] to [Benefit] (not [Feature])',
    technique: 'Lead with the benefit the viewer gets, not the technical feature. "Hit the ball farther" beats "increase swing rotation".',
    category: 'Other',
    avgCtrLift: '+10%',
    winner: '2 Drills To Hit The Golf Ball Farther',
    loser: 'How To Increase Golf Swing Rotation',
  },
  {
    name: 'Kept Secret',
    template: '[Location]\'s Best Kept [Secret/Gem]',
    technique: 'Implying something is a "secret" or "hidden gem" triggers exclusivity and FOMO. Simple, punchy format.',
    category: 'Other',
    avgCtrLift: '+9%',
    winner: 'Brooklyn\'s Best KEPT FOOD SECRET',
    loser: 'The Best Restaurant In Brooklyn NYC Food Tour',
  },
]

const CATEGORY_COLORS = {
  'Beginners': '#10B981',
  'Broad vs Narrow': '#6366F1',
  'Curiosity': '#F59E0B',
  'Extreme': '#EF4444',
  'Lists > How-To': '#8B5CF6',
  'Negativity': '#F43F5E',
  'Statements > Questions': '#06B6D4',
  'Simplify': '#14B8A6',
  'Other': '#A855F7',
}

// ── Components ───────────────────────────────────────────────────────────────

const TechniquePill = ({ text, color }) => (
  <span style={{
    display: 'inline-block',
    padding: '2px 8px',
    fontSize: 11,
    fontWeight: 500,
    borderRadius: 2,
    background: color ? `${color}22` : 'rgba(234,179,8,0.12)',
    color: color || '#eab308',
    marginRight: 4,
    marginBottom: 4,
    whiteSpace: 'nowrap',
  }}>
    {text}
  </span>
)

const FormulaCard = ({ formula, onClick }) => {
  const [hovered, setHovered] = useState(false)
  const categoryColor = CATEGORY_COLORS[formula.category] || '#888'
  const numericLift = parseInt(formula.avgCtrLift.replace(/[^0-9-]/g, ''))
  const isPositive = numericLift > 0

  return (
    <div
      onClick={() => onClick(formula)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered ? '#222228' : '#1B1B1F',
        border: `1px solid ${hovered ? '#eab308' : '#2A2A30'}`,
        borderRadius: 2,
        padding: 16,
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        transition: 'border-color 0.15s, background 0.15s',
        minHeight: 180,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <span style={{ fontWeight: 700, fontSize: 14, color: '#EAEAF0' }}>{formula.name}</span>
        <span style={{
          padding: '2px 8px', fontSize: 11, fontWeight: 700, borderRadius: 2,
          background: isPositive ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
          color: isPositive ? '#22c55e' : '#ef4444',
        }}>{formula.avgCtrLift}</span>
      </div>
      <div style={{ flex: 1 }}>{renderTemplate(formula.template, 13)}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap' }}>
        <TechniquePill text={formula.category} color={categoryColor} />
        <TechniquePill 
          text={formula.avgCtrLift + ' CTR'} 
          color={isPositive ? '#22c55e' : '#ef4444'} 
        />
      </div>
      <div style={{ fontSize: 11, color: '#5A5A64', lineHeight: 1.3 }}>
        {formula.category} · CTR lift: {formula.avgCtrLift}
      </div>
    </div>
  )
}

const FormulaDetail = ({ formula, onBack }) => {
  const categoryColor = CATEGORY_COLORS[formula.category] || '#888'
  const numericLift = parseInt(formula.avgCtrLift.replace(/[^0-9-]/g, ''))
  const isPositive = numericLift > 0

  return (
    <div>
      <button
        onClick={onBack}
        style={{
          background: 'none', border: 'none', color: '#eab308', cursor: 'pointer',
          fontSize: 14, padding: 0, marginBottom: 20, fontFamily: 'Roboto, sans-serif',
        }}
      >
        ← Back to formulas
      </button>

      <div style={{
        background: '#1B1B1F', border: '1px solid #2A2A30', borderRadius: 2, padding: 28,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#EAEAF0' }}>{formula.name}</h2>
          <span style={{
            padding: '4px 12px', fontSize: 14, fontWeight: 700, borderRadius: 2,
            background: isPositive ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
            color: isPositive ? '#22c55e' : '#ef4444',
          }}>{formula.avgCtrLift} CTR</span>
        </div>

        <div style={{
          background: '#0f0f0f', borderRadius: 2, padding: 20, marginBottom: 24,
          border: '1px solid #2A2A30',
        }}>
          {renderTemplate(formula.template, 20)}
        </div>

        <h3 style={{ fontSize: 15, fontWeight: 600, color: '#EAEAF0', marginBottom: 10 }}>Category & Performance</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', marginBottom: 20 }}>
          <TechniquePill text={formula.category} color={categoryColor} />
          <TechniquePill 
            text={formula.avgCtrLift + ' CTR lift'} 
            color={isPositive ? '#22c55e' : '#ef4444'} 
          />
        </div>

        <h3 style={{ fontSize: 15, fontWeight: 600, color: '#EAEAF0', marginBottom: 10 }}>Why It Works</h3>
        <p style={{ fontSize: 14, color: '#EAEAF0', lineHeight: 1.6, margin: '0 0 20px' }}>
          {formula.technique}
        </p>

        <h3 style={{ fontSize: 15, fontWeight: 600, color: '#EAEAF0', marginBottom: 10 }}>Winner / Loser Comparison</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 24 }}>
          <div style={{
            background: '#0f0f0f', borderRadius: 2, padding: '10px 14px',
            border: '1px solid #2A2A30',
          }}>
            <div style={{ fontSize: 11, color: '#22c55e', fontWeight: 700, marginBottom: 4 }}>✅ WINNER</div>
            <div style={{ fontSize: 13, color: '#EAEAF0' }}>{formula.winner}</div>
          </div>
          <div style={{
            background: '#0f0f0f', borderRadius: 2, padding: '10px 14px',
            border: '1px solid #2A2A30',
          }}>
            <div style={{ fontSize: 11, color: '#ef4444', fontWeight: 700, marginBottom: 4 }}>❌ LOSER</div>
            <div style={{ fontSize: 13, color: '#888' }}>{formula.loser}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Main ─────────────────────────────────────────────────────────────────────

const CreatorHooksFormulas = () => {
  const [filterCat, setFilterCat] = useState(null)
  const [selected, setSelected] = useState(null)
  const categories = [...new Set(CREATORHOOKS_FORMULAS.map(f => f.category))]
  const filtered = filterCat
    ? CREATORHOOKS_FORMULAS.filter(f => f.category === filterCat)
    : CREATORHOOKS_FORMULAS

  if (selected) {
    return <FormulaDetail formula={selected} onBack={() => setSelected(null)} />
  }

  return (
    <div style={{ padding: '24px 0' }}>
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff', marginBottom: 6 }}>
          🎯 103 YouTube Title A/B Tests
        </div>
        <div style={{ fontSize: '0.82rem', color: '#888', lineHeight: 1.5 }}>
          Real A/B test data from Jake Thomas (CreatorHooks) across 15 channels and 15 niches.
          Every formula below won its test — with measured CTR lifts.
        </div>
      </div>

      {/* Category filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 20 }}>
        <button
          onClick={() => setFilterCat(null)}
          style={{
            padding: '4px 12px', fontSize: '0.72rem', fontWeight: 600,
            background: !filterCat ? '#fff2' : '#0f0f0f',
            color: !filterCat ? '#fff' : '#555',
            border: `1px solid ${!filterCat ? '#eab308' : '#2A2A30'}`,
            borderRadius: 2, cursor: 'pointer', fontFamily: 'Roboto, sans-serif',
          }}
        >
          All ({CREATORHOOKS_FORMULAS.length})
        </button>
        {categories.map(cat => {
          const color = CATEGORY_COLORS[cat] || '#888'
          const count = CREATORHOOKS_FORMULAS.filter(f => f.category === cat).length
          return (
            <button
              key={cat}
              onClick={() => setFilterCat(cat)}
              style={{
                padding: '4px 12px', fontSize: '0.72rem', fontWeight: 600,
                background: filterCat === cat ? color + '33' : '#0f0f0f',
                color: filterCat === cat ? color : '#888',
                border: `1px solid ${filterCat === cat ? color : '#2A2A30'}`,
                borderRadius: 2, cursor: 'pointer', fontFamily: 'Roboto, sans-serif',
              }}
            >
              {cat} ({count})
            </button>
          )
        })}
      </div>

      {/* Formula Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: 12,
      }}>
        {filtered.map((f, i) => (
          <FormulaCard key={i} formula={f} onClick={setSelected} />
        ))}
      </div>
    </div>
  )
}

export { CREATORHOOKS_FORMULAS }
export default CreatorHooksFormulas
