// Bulk channel ID lookup via our own API
const NICHES = {
  ai: {
    label: '🤖 AI',
    names: [
      'Matthew Berman', 'Fireship', 'TheAIGRID', 'Matt Wolfe', 'AI Explained',
      'Two Minute Papers', 'David Shapiro', 'All About AI', 'WorldofAI', 'ColdFusion',
      'Yannic Kilcher', 'NetworkChuck', 'Sentdex', 'Tech With Tim', 'Nicholas Renotte',
      'James Briggs AI', 'Sam Witteveen', 'The AI Advantage', 'Wes Roth', 'AI Jason',
      'Corbin Brown AI', 'Dave\'s Garage', 'ThePrimeagen', 'Code Bullet', 'Computerphile',
      'bycloud', 'Abhishek Thakur', 'Jeremy Howard', 'Andrej Karpathy', 'DeepLearningAI',
      'AssemblyAI', 'Weights and Biases', 'HuggingFace', 'Corey Schafer', 'TechLinked',
      'Digital Engine', 'AI Uncovered', 'Prompt Muse', 'Riley Brown AI', 'Jeff Su',
      'Tina Huang', 'Patrick Loeber', 'freeCodeCamp', 'Traversy Media', 'The Coding Train',
      'Lex Fridman', 'Machine Learning Street Talk', 'Connor Leahy', 'Rob Miles AI Safety',
      'Simons Institute'
    ]
  },
  tech: {
    label: '💻 Tech',
    names: [
      'Dave2D', 'JerryRigEverything', 'Austin Evans', 'The Verge', 'ShortCircuit',
      'Hardware Canucks', 'Lon Seidman', 'TechTablets', 'Max Tech', 'Karl Conrad',
      'Snazzy Labs', 'Jonathan Morrison', 'UrAvgConsumer', 'TechAltar', 'Tailosive Tech',
      'Brandon Butch', 'Created Labs', 'Matt Talks Tech', 'Rene Ritchie', 'Sara Dietschy',
      'iJustine', 'Wendover Productions', 'Real Engineering', 'Technology Connections',
      'Linus Tech Tips', 'Marques Brownlee', 'MrWhoseTheBoss', 'Unbox Therapy',
      'Arun Maini', 'The Tech Chap', 'Gary Explains', 'Android Authority',
      'Tom Scott', 'Mike Shake', 'Brian Tong', 'Michael Fisher', 'Techquickie',
      'Pocketnow', 'PhoneBuff', 'EverythingApplePro', 'Mrkevin2go', 'Tech Spurt',
      'Beebom', 'Geekyranjit', 'SuperSaf', 'Danny Winget', 'Undecided with Matt Ferrell',
      'Jeff Geerling', 'Level1Techs', 'Gamers Nexus'
    ]
  },
  finance: {
    label: '💰 Finance',
    names: [
      'Minority Mindset', 'Mark Tilbury', 'Humphrey Yang', 'Patrick Boyle', 'Andrei Jikh',
      'Meet Kevin', 'Benjamin Cowen', 'Rose Han', 'The Plain Bagel', 'Nischa',
      'The Swedish Investor', 'Aswath Damodaran', 'The Money Guy Show', 'Two Cents',
      'Nate O\'Brien', 'Ryan Scribner', 'Toby Newbatt finance', 'Financial Education',
      'Erin Talks Money', 'Damien Talks Money', 'Graham Stephan', 'Joseph Carlson',
      'The Financial Diet', 'Our Rich Journey', 'Broke Millennial', 'Kyla Scanlon',
      'Eurodollar University', 'Ben Felix', 'The Motley Fool', 'Yahoo Finance',
      'CNBC Make It', 'Minority Mindset', 'Money Guy Show', 'Wealthsimple',
      'I Will Teach You To Be Rich', 'Ramit Sethi', 'Dave Ramsey', 'The Compound',
      'Bankrate', 'Wall Street Millennial', 'New Money', 'WhiteBoard Finance',
      'Financial Advisor', 'Tickeron', 'Heresy Financial', 'Everything Money',
      'Sasha Yanshin', 'Michael Jay', 'Chris Invests', 'Dividend Bull'
    ]
  },
  business: {
    label: '📈 Business',
    names: [
      'Colin and Samir', 'Alex Hormozi', 'Codie Sanchez', 'Noah Kagan', 'Ali Abdaal',
      'Matt D\'Avella', 'Thomas Frank', 'Pat Flynn', 'Simon Squibb', 'Think Media',
      'Vanessa Lau', 'Roberto Blake', 'GaryVee', 'Dan Martell', 'Russell Brunson',
      'Foundr', 'Valuetainment', 'My First Million', 'The Futur', 'Chris Do',
      'Marie Forleo', 'Amy Porterfield', 'Sunny Lenarduzzi', 'Graham Cochrane',
      'Mike Vestil', 'Iman Gadzhi', 'Charlie Chang', 'Hayden Bowles', 'Sara Blakely',
      'Naval Ravikant', 'Y Combinator', 'a]16z', 'First Round Capital', 'Slidebean',
      'Company Man', 'Business Casual', 'How Money Works', 'Logically Answered',
      'STARTUP', 'Andrew Huberman', 'Deep Dive with Ali Abdaal', 'Lewis Howes',
      'Ed Mylett', 'Tom Bilyeu', 'Jay Shetty', 'Diary of a CEO', 'Patrick Bet-David',
      'Brandon Carter', 'Invest Like The Best', 'Lenny\'s Podcast'
    ]
  },
  science: {
    label: '🔬 Science',
    names: [
      '3Blue1Brown', 'Sabine Hossenfelder', 'SmarterEveryDay', 'MinutePhysics', 'SciShow',
      'The Thought Emporium', 'Applied Science', 'Dr Becky', 'Up and Atom', 'Steve Mould',
      'Tibees', 'Domain of Science', 'Arvin Ash', 'PBS Space Time', 'Practical Engineering',
      'Real Engineering', 'NileRed', 'Stuff Made Here', 'Mark Rober', 'Tom Scott',
      'CGP Grey', 'Numberphile', 'Stand-up Maths', 'The Science Asylum', 'Sixty Symbols',
      'Physics Explained', 'Looking Glass Universe', 'minuteearth', 'Kurzgesagt',
      'Veritasium', 'ElectroBOOM', 'Ben Eater', 'Sebastian Lague', 'Primer',
      'Answers with Joe', 'History of the Universe', 'Cool Worlds', 'Astrum',
      'Anton Petrov', 'Dr. Ben Miles', 'Undecided with Matt Ferrell', 'Just Have a Think',
      'Periodic Videos', 'Brady Haran', 'Objectivity', 'Deep Sky Videos',
      'Vsauce', 'Vsauce2', 'Vsauce3', 'AsapSCIENCE'
    ]
  },
  gaming: {
    label: '🎮 Gaming',
    names: [
      'Skill Up', 'PENGUINZ0', 'Markiplier', 'jacksepticeye', 'Gameranx',
      'The Act Man', 'Luke Stephens', 'Razbuten', 'NakeyJakey', 'videogamedunkey',
      'Upper Echelon Gamers', 'SomeOrdinaryGamers', 'GManLives', 'Mandalore Gaming',
      'Joseph Anderson', 'hbomberguy', 'Noah Caldwell-Gervais', 'Whitelight',
      'Girlfriend Reviews', 'KingK', 'Writing on Games', 'Liam Triforce',
      'TheRadBrad', 'Asmongold', 'Angry Joe Show', 'Jim Sterling', 'YongYea',
      'Cleanprincegaming', 'Noclip', 'Super Bunnyhop', 'Matthewmatosis',
      'Game Maker\'s Toolkit', 'AI and Games', 'Design Doc', 'Extra Credits',
      'Summoning Salt', 'Karl Jobst', 'Nick Robinson', 'People Make Games',
      'Jacob Geller', 'Errant Signal', 'Ahoy', 'B is for Build', 'RetroAhoy',
      'LGR', 'Digital Foundry', 'Modern Vintage Gamer', 'My Life in Gaming',
      'Gaming Historian', 'Frost'
    ]
  },
  fitness: {
    label: '💪 Fitness',
    names: [
      'Jeff Nippard', 'Jeremy Ethier', 'Will Tennyson', 'Magnus Midtbø', 'ATHLEAN-X',
      'Renaissance Periodization', 'Sean Nalewanyj', 'Eugene Teo', 'Mind Pump TV',
      'Natacha Oceane', 'Hybrid Calisthenics', 'FitnessFAQs', 'Calisthenicmovement',
      'Greg Doucette', 'More Plates More Dates', 'Bioneer', 'Tom Merrick',
      'Alan Thrall', 'Brian Alsruhe', 'Sydney Cummings', 'Juice and Toya',
      'MegSquats', 'Buff Dudes', 'Scott Herman Fitness', 'ObesetoBeast',
      'Blogilates', 'Yoga With Adriene', 'Chloe Ting', 'Caroline Girvan',
      'Pamela Reif', 'Chris Heria', 'Thenx', 'Gravity Transformation',
      'V Shred', 'Ryan Humiston', 'John Meadows', 'MPMD', 'Biolayne',
      'StrongerByScience', 'Barbell Medicine', 'Squat University', 'Knees Over Toes Guy',
      'Zac Perna', 'Jesse James West', 'Sam Sulek', 'Alex Eubank', 'Bryce Hall fitness',
      'Joe Delaney', 'Paul Revelia', 'VitruvianPhysique'
    ]
  },
  cooking: {
    label: '🍳 Cooking',
    names: [
      'Joshua Weissman', 'Ethan Chlebowski', 'J. Kenji Lopez-Alt', 'Babish Culinary Universe',
      'Nick DiGiovanni', 'William Sonbuchner', 'Internet Shaquille', 'Brian Lagerstrom',
      'Adam Ragusea', 'Sauce Stache', 'Middle Eats', 'Pro Home Cooks',
      'Chinese Cooking Demystified', 'Sip and Feast', 'Chef John', 'Townsends',
      'Sorted Food', 'Glen And Friends Cooking', 'Beryl Shereshewsky', 'Guga Foods',
      'Sam the Cooking Guy', 'America\'s Test Kitchen', 'Bon Appetit', 'Epicurious',
      'Food Wishes', 'Maangchi', 'Marion\'s Kitchen', 'Wok of Life', 'Yeung Man Cooking',
      'Pick Up Limes', 'Cowboy Kent Rollins', 'Matty Matheson', 'Brad Leone',
      'Claire Saffitz', 'Preppy Kitchen', 'Tasty', 'Binging with Babish',
      'Tasting History with Max Miller', 'How To Cook That', 'Simply Mama Cooks',
      'Not Another Cooking Show', 'Rainbow Plant Life', 'The Korean Vegan',
      'Made With Lau', 'Mythical Kitchen', 'Kenji cooking', 'You Suck at Cooking',
      'Brothers Green Eats', 'Alex French Guy Cooking', 'Peaceful Cuisine'
    ]
  },
  travel: {
    label: '✈️ Travel',
    names: [
      'Indigo Traveller', 'Gabriel Traveler', 'Lost LeBlanc', 'Kara and Nate', 'Yes Theory',
      'Drew Binsky', 'Fearless and Far', 'Bald and Bankrupt', 'Karl Watson',
      'Abroad in Japan', 'Harald Baldr', 'Wolters World', 'Rick Steves',
      'Mark Wiens', 'The Tim Traveller', 'Geography Now', 'Rare Earth',
      'Sailing La Vagabonde', 'Ben Brown', 'Kinging It', 'DW Travel',
      'Sorelle Amore', 'Hey Nadine', 'The Budgeteers', 'Samuel and Audrey',
      'Vagabrothers', 'FunForLouis', 'Jack Whitehall Travels', 'Touropia',
      'Gone with the Wynns', 'Sailing SV Delos', 'Project Atticus',
      'Peter Santenello', 'Robert Marc Lehmann', 'Seonkyoung Longest',
      'Davidsbeenhere', 'The Endless Adventure', 'Flying the Nest',
      'Backpacking Bananas', 'Migrationology', 'Way Away', 'The Nomadic Movement',
      'Expedition Unknown', 'Adventurous Kate', 'Simon Wilson', 'Ice Poseidon',
      'PPPeter', 'Itchy Boots', 'Eva zu Beck', 'Real Life Lore'
    ]
  },
  cars: {
    label: '🚗 Cars',
    names: [
      'Throttle House', 'savagegeese', 'Donut Media', 'Carwow', 'Doug DeMuro',
      'Engineering Explained', 'The Straight Pipes', 'Jason Cammisa', 'Hagerty',
      'South Main Auto Repair', 'Matt\'s Off Road Recovery', 'Jay Leno\'s Garage',
      'Regular Car Reviews', 'ChrisFix', 'Scotty Kilmer', 'The Smoking Tire',
      'Tavarish', 'Hoovies Garage', 'VinWiki', 'Car Throttle', 'AutoTrapper',
      'Hoonigan', 'Speed Academy', 'TheStraightPipes', 'Redline Reviews',
      'Alex on Autos', 'Raiti\'s Rides', 'Edmunds', 'MotorTrend Channel',
      'TFLcar', 'TFLtruck', 'Out of Spec Reviews', 'Fully Charged Show',
      'Bjorn Nyland', 'Tesla Daily', 'Now You Know', 'Rich Rebuilds',
      'Electric Viking', 'Munro Live', 'Weber Auto', 'FortNine',
      'RevZilla', 'Yammie Noob', 'DanDanTheFireman', 'RoyalJordanian',
      'CycleCruza', 'Do It With Dan', 'Petrolicious', 'Harry\'s Garage',
      'Mighty Car Mods'
    ]
  },
  crypto: {
    label: '🪙 Crypto',
    names: [
      'Coin Bureau', 'Benjamin Cowen', 'Whiteboard Crypto', '99Bitcoins',
      'DataDash', 'Altcoin Daily', 'InvestAnswers', 'The Modern Investor',
      'Crypto Banter', 'Ivan on Tech', 'Sheldon Evans crypto', 'Digital Asset News',
      'Finematics', 'Simply Explained', 'Bankless', 'Hashoshi',
      'EllioTrades Crypto', 'BitBoy Crypto', 'Crypto Casey', 'Anthony Pompliano',
      'Raoul Pal', 'Lark Davis', 'Crypto Jebb', 'CryptosRUs', 'Crypto Tips',
      'Nuggets News', 'JRNY Crypto', 'Alex Becker', 'Davincij15',
      'Crypto Zombie', 'Token Metrics', 'Crypto Daily', 'The Defiant',
      'Unchained Podcast', 'Laura Shin', 'Coinage Media', 'Decrypt',
      'Cointelegraph', 'Crypto Kirby', 'Moon', 'Brian Jung crypto',
      'TechLead crypto', 'Max Maher crypto', 'Mark Moss', 'Kitco NEWS crypto',
      'Real Vision', 'Tascha Labs', 'The Crypto Lark', 'Coin Telegraph', 'aantonop'
    ]
  },
  realestate: {
    label: '🏠 Real Estate',
    names: [
      'BiggerPockets', 'Ryan Pineda', 'Kris Krohn', 'Ken McElroy',
      'Chandler David Smith', 'Pace Morby', 'Phil Pustejovsky', 'Reventure Consulting',
      'Ben Mallah', 'Max Maxwell', 'Graham Stephan real estate', 'Brandon Turner',
      'Flipping Mastery TV', 'Jerry Norton', 'Kevin Paffrath real estate',
      'Robuilt', 'Paula Pant Afford Anything', 'Coach Chad Carson',
      'Morris Invest', 'Clayton Morris', 'Real Estate Rookie', 'BiggerPockets Money',
      'The Real Estate Guys', 'Tom Ferry', 'Loida Velasquez', 'Noelle Randall',
      'Thach Nguyen', 'Mike Zuber', 'One Rental At A Time', 'DeRosa Group',
      'Grant Cardone', 'Cardone Capital', 'Commercial Property Advisors',
      'Tyler Cauble', 'Break Into CRE', 'A.Z. Araujo', 'Sell Your Home',
      'Living in Dallas Texas', 'Living in Las Vegas', 'Peter Lorimer',
      'Kevin Ward', 'Bryan Casella', 'Ricky Carruth', 'Javier Vidana',
      'Enes Yilmazer', 'Michael Bordenaro', 'Meet Kevin', 'Minority Mindset RE',
      'Wholesale Hackers', 'Wholesale Real Estate'
    ]
  },
  comedy: {
    label: '😂 Comedy',
    names: [
      'Casually Explained', 'Jaiden Animations', 'TheOdd1sOut', 'Daniel Thrasher',
      'Ice Cream Sandwich', 'Let Me Explain Studios', 'Sam O\'Nella Academy',
      'Oversimplified', 'Bill Wurtz', 'ExplosmEntertainment', 'Gus Johnson',
      'Trevor Wallace', 'Brandon Rogers', 'CalebCity', 'Joel Haver',
      'Lenarr Young', 'Ryan George', 'Drew Gooden', 'Danny Gonzalez',
      'Kurtis Conner', 'Jarvis Johnson', 'Eddy Burback', 'Chad Chad',
      'Cody Ko', 'Noel Miller', 'TMG', 'penguinz0', 'Internet Historian',
      'SummoningSalt', 'Domics', 'Swoozie', 'GradeAUnderA', 'TierZoo',
      'Kurzgesagt', 'exurb1a', 'Casually Explained', 'Internet Comment Etiquette',
      'Brian David Gilbert', 'Polygon', 'Nick Robinson', 'Emplemon',
      'LEMMiNO', 'Captain Disillusion', 'Jay Foreman', 'Map Men',
      'Tom Cardy', 'Bo Burnham', 'Berd', 'Sive', 'wilbur soot'
    ]
  },
};

async function lookupChannel(name) {
  try {
    const res = await fetch(`http://localhost:3847/api/channels/search?q=${encodeURIComponent(name)}`);
    const data = await res.json();
    if (data.channels && data.channels.length > 0) {
      return { id: data.channels[0].id, title: data.channels[0].title, query: name };
    }
    return null;
  } catch (e) {
    return null;
  }
}

async function main() {
  const results = {};
  let totalFound = 0;
  let totalSearches = 0;

  for (const [niche, config] of Object.entries(NICHES)) {
    console.log(`\n=== ${config.label} ${niche} ===`);
    const channels = [];
    const seenIds = new Set();

    for (const name of config.names) {
      if (channels.length >= 50) break;
      totalSearches++;
      
      const result = await lookupChannel(name);
      if (result && !seenIds.has(result.id)) {
        seenIds.add(result.id);
        channels.push({ id: result.id, title: result.title });
        console.log(`  ✅ ${result.title} (${result.id})`);
      } else if (result) {
        console.log(`  ⏭️  ${name} → duplicate of ${result.title}`);
      } else {
        console.log(`  ❌ ${name} — not found`);
      }
      
      // Small delay to avoid hammering
      await new Promise(r => setTimeout(r, 200));
    }

    results[niche] = { label: config.label, channels };
    totalFound += channels.length;
    console.log(`  → ${channels.length} channels found`);
  }

  console.log(`\n=== SUMMARY ===`);
  console.log(`Total searches: ${totalSearches}`);
  console.log(`Total channels found: ${totalFound}`);
  
  // Write results
  const fs = require('fs');
  fs.writeFileSync('data/niche-channels-lookup.json', JSON.stringify(results, null, 2));
  console.log('\nSaved to data/niche-channels-lookup.json');
  
  // Also output as PRESET_PACKS format
  let code = 'const PRESET_PACKS = {\n';
  for (const [niche, data] of Object.entries(results)) {
    code += `  ${niche}: { label: '${data.label}', channels: [\n`;
    for (const ch of data.channels) {
      code += `    { id: '${ch.id}', title: '${ch.title.replace(/'/g, "\\'")}' },\n`;
    }
    code += `  ]},\n`;
  }
  code += '};\n';
  fs.writeFileSync('data/preset-packs-code.js', code);
  console.log('Saved preset code to data/preset-packs-code.js');
}

main().catch(console.error);
