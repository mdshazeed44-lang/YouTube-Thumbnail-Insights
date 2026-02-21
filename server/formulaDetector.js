/**
 * Formula Detector - Three-Tier Pattern Detection System
 * 
 * Tier 1: Discovery-based patterns (hierarchical archetype clustering)
 * Tier 2: Per-channel similarity clustering for unmatched titles
 * Tier 3: Cross-channel formula merging
 * 
 * Quality bar: 2+ videos, at least one 3x+ outlier, 2+ structural elements
 */

const { discoverPatterns, getMediumFingerprint, getArchetype } = require('./patternDiscovery');

// ═══════════════════════════════════════════════════════════════════════════════
// TITLE FORMULAS - Regex-based pattern matching for hybrid detection
// ═══════════════════════════════════════════════════════════════════════════════
const TITLE_FORMULAS = [
  // ═══════════════════════════════════════════════════════════════════
  // GRANULAR FORMULAS — Specific rhetorical strategies (match FIRST)
  // These capture WHY a title works, not just surface structure
  // ═══════════════════════════════════════════════════════════════════

  // --- Personal Experiment (with outcome) ---
  { id: 'i_tried_for_duration_result', name: "I [Tried Thing] for [Duration]... Here's What Happened", pattern: /(?:I|we)\s+(?:tried|tested|spent|did|ate|used|lived|quit)\s+.+?\s+for\s+\d+\s*(?:days?|weeks?|months?|years?|hours?).+?(?:here|result|happened|learned|changed|worth|honest)/i, category: 'Challenge/Experiment' },
  { id: 'i_tried_for_duration', name: 'I [Tried Thing] for [Duration]', pattern: /(?:I|we)\s+(?:tried|tested|spent|did|ate|used|lived|quit)\s+.+?\s+for\s+\d+\s*(?:days?|weeks?|months?|years?|hours?)/i, category: 'Challenge/Experiment' },
  { id: 'i_tried_thing_so_you_dont', name: "I [Did Thing] So You Don't Have To", pattern: /(?:I|we)\s+(?:tried|tested|did|watched|read|bought)\s+.+?\s+so\s+you\s+don'?t\s+have\s+to/i, category: 'Challenge/Experiment' },

  // --- Reframe / Hidden Truth ---
  { id: 'thing_is_actually_adj', name: '[Thing] is Actually [Surprising Truth]', pattern: /(?:is|are|was|were)\s+(?:actually|secretly|really|literally)\s+/i, category: 'Reframe' },
  { id: 'the_real_reason_why', name: 'The Real Reason [Why Thing]', pattern: /(?:the\s+)?(?:real|actual|true|ugly)\s+(?:reason|story|cost|problem|truth)\s+(?:why|behind|about|is|that|nobody)/i, category: 'Hidden Truth' },
  { id: 'nobody_tells_you_about', name: "Nobody Tells You About [Thing]", pattern: /(?:nobody|no one|they)\s+(?:don'?t|won'?t|never)\s+(?:tell|want|show|talk)\s+(?:you|about)/i, category: 'Hidden Knowledge' },
  { id: 'what_they_dont_want', name: "What [They] Don't Want You to Know", pattern: /what\s+(?:they|banks|doctors|schools|companies|brands)\s+don'?t\s+(?:want|tell)/i, category: 'Hidden Knowledge' },

  // --- Outcome Reveal ---
  { id: 'what_happens_when', name: 'What Happens When [You Do Thing]', pattern: /(?:what|here'?s?\s+what)\s+(?:happens?|happened)\s+(?:when|if|after)\s+/i, category: 'Outcome Reveal' },
  { id: 'noun_just_changed_everything', name: '[Thing] Just Changed Everything', pattern: /(?:just|finally)\s+(?:changed|broke|fixed|solved|cracked|revealed)\s+(?:everything|the game|the internet|the industry)/i, category: 'Outcome Reveal' },
  { id: 'until_now_revelation', name: "I Never Understood [Thing]... Until Now", pattern: /(?:never\s+(?:understood|knew|realized|thought).+?)?(?:until\s+now|\.\.\.until|till\s+now)/i, category: 'Revelation' },

  // --- Urgency / Scarcity ---
  { id: 'before_too_late', name: "[Do This] Before It's Too Late", pattern: /(?:before|until)\s+(?:it'?s?\s+)?too\s+late/i, category: 'Urgency' },
  { id: 'while_you_still_can', name: '[Do This] While You Still Can', pattern: /while\s+you\s+(?:still\s+)?can/i, category: 'Urgency' },

  // --- Superlative Extreme ---
  { id: 'i_tested_worlds', name: "I Tested the World's [Most/Best] [Thing]", pattern: /I\s+(?:tested|tried|visited|found|bought|reviewed)\s+(?:the\s+)?(?:world'?s|most|best|worst|cheapest|most\s+expensive)/i, category: 'Superlative Challenge' },
  { id: 'worlds_most_thing', name: "The World's [Most Extreme] [Thing]", pattern: /(?:world'?s|earth'?s|history'?s)\s+(?:most|biggest|smallest|fastest|first|largest|oldest|youngest|richest|poorest|deadliest|dangerous)/i, category: 'Superlative Extreme' },

  // --- Authority / React ---
  // --- [Expert] Reacts sub-patterns (before broad catch-all) ---
  { id: 'expert_reacts_first_time', name: '[Person] Reacts for the First Time', pattern: /(?:reacts?|responds?).+(?:for the )?first time/i, category: 'Authority React' },
  { id: 'expert_reacts_to', name: '[Expert] Reacts to [Thing]', pattern: /(?:reacts?\s+to|responds?\s+to|breaks?\s+down|reviews?)\s+/i, category: 'Authority React', broad: true },

  // --- Money Proof ---
  { id: 'i_made_amount_doing', name: 'I Made [Amount] [Doing Thing]', pattern: /(?:I|we)\s+(?:made|earned|built|grew|generated)\s+\$[\d,.]+/i, category: 'Money Proof' },
  { id: 'from_amount_to_amount', name: 'From [Small Amount] to [Big Amount]', pattern: /from\s+\$[\d,.]+[KkMmBb]?\s+to\s+\$[\d,.]+/i, category: 'Money Proof' },

  // --- Transformation with Duration ---
  { id: 'from_x_to_y_in_duration', name: 'From [X] to [Y] in [Duration]', pattern: /from\s+.+?\s+to\s+.+?\s+in\s+(?:just\s+)?\d+\s*(?:days?|weeks?|months?|years?|hours?)/i, category: 'Transformation' },

  // --- Contrarian with Alternative ---
  { id: 'stop_doing_do_this', name: 'Stop [Doing This], Do [This] Instead', pattern: /(?:stop|quit|never)\s+(?:doing|using|buying|watching|eating|making)\s+.+?(?:do\s+this|try\s+this|instead|use\s+this)/i, category: 'Contrarian' },
  { id: 'youre_doing_wrong', name: "You're [Doing Thing] Wrong", pattern: /you'?r?e?\s+(?:doing|making|using|eating|cooking|learning)\s+.+?\s+(?:wrong|incorrectly|backwards|all wrong)/i, category: 'Contrarian' },

  // --- Number + Result in Time ---
  { id: 'number_thing_in_minutes', name: '[Number] [Things] in [Minutes]', pattern: /\d+\s+\w+\s+in\s+(?:just\s+)?\d+\s+(?:minutes?|hours?|seconds?)/i, category: 'Speed/Efficiency' },

  // --- Conditional Targeting ---
  { id: 'if_you_verb_watch', name: 'If You [Verb], Watch This', pattern: /if\s+you\s+(?:want|like|love|own|drive|use|have|are|struggle|think|hate)\s+.+?(?:watch|see|try|read|listen|need)\s+this/i, category: 'Conditional Targeting' },
  { id: 'every_noun_needs_this', name: 'Every [Person] Needs This', pattern: /every\s+\w+\s+(?:needs?|should\s+(?:know|have|try|watch|see))\s+this/i, category: 'Universal Imperative' },

  // --- Breaking News ---
  { id: 'entity_just_announced', name: '[Entity] Just Announced [Thing]', pattern: /(?:just|finally|officially)\s+(?:announced|revealed|confirmed|released|dropped|launched|shipped)\s+/i, category: 'Breaking News' },

  // --- Curiosity Escalation ---
  { id: 'i_asked_person_question', name: 'I Asked [Person/Expert] [Question]', pattern: /I\s+(?:asked|interviewed|called|texted|DM'?d?|emailed)\s+.+?\s+(?:to|about|what|why|how|if|and|their)/i, category: 'Social Experiment' },
  { id: 'put_thing_in_thing', name: 'Put [Thing] in [Thing]! [Shocking Result]', pattern: /(?:put|pour|add|mix|drop)\s+.+?\s+(?:in|on|into|over)\s+.+?!/i, category: 'Curiosity Bait' },

  // --- Parenthetical Strategies ---
  { id: 'title_not_clickbait', name: '[Bold Claim] (Not Clickbait)', pattern: /\((?:not?\s+clickbait|no\s+clickbait|seriously|I'?m\s+not\s+joking|trust me|real|proof)\)/i, category: 'Trust Signal' },
  { id: 'title_warning', name: '[Thing] (Warning/Watch Before)', pattern: /\((?:warning|must\s+(?:see|watch)|watch\s+before|don'?t\s+skip)\)/i, category: 'Urgency' },

  // --- Verb Like Expert ---
  { id: 'verb_like_expert', name: '[Verb] Like a [Expert/Pro]', pattern: /(?:eat|train|think|work|live|code|invest|cook|drive|shoot|edit|write|speak|negotiate|dress)\s+like\s+(?:a|an|the)\s+(?:pro|expert|master|chef|millionaire|genius|athlete|CEO)/i, category: 'Aspiration' },

  // --- Sub-Pattern Combos (specific formula variants) ---
  { id: 'i_built_thing_with', name: 'I Built [Thing] with [Tool/Method]', pattern: /I\s+(?:built|made|created)\s+.+?\s+(?:with|using|in)\s+/i, category: 'Personal Build' },
  { id: 'how_to_verb_in_time', name: 'How to [Verb Thing] in [Duration]', pattern: /how\s+to\s+\w+.+?\s+in\s+(?:just\s+)?\d+\s*(?:min|hour|day|week|month)/i, category: 'How-To Speed' },
  { id: 'how_to_verb_without', name: 'How to [Verb] Without [Thing]', pattern: /how\s+to\s+\w+.+?\s+without\s/i, category: 'How-To Shortcut' },
  { id: 'why_i_quit', name: 'Why I [Quit/Left/Stopped] [Thing]', pattern: /why\s+I\s+(?:quit|left|stopped|sold|deleted|hate|switched|dropped|gave up)/i, category: 'Personal Story' },
  { id: 'i_spent_amount_on', name: 'I Spent [Amount] on [Thing]', pattern: /I\s+(?:spent|paid|invested|wasted)\s+\$[\d,.]+/i, category: 'Money Experiment' },
  { id: 'thing_changed_my_life', name: '[Thing] That Changed My Life', pattern: /(?:that|which)\s+(?:changed|transformed|saved|ruined|fixed)\s+my\s+(?:life|career|body|health|business|finances)/i, category: 'Transformation' },
  { id: 'number_reasons_why', name: '[Number] Reasons Why [Thing]', pattern: /\d+\s+(?:\w+\s+)?reasons?\s+(?:why|you|to)\s/i, category: 'Listicle Explanation' },
  { id: 'cheap_vs_expensive', name: '[Cheap/Budget] vs [Expensive/Premium] [Thing]', pattern: /(?:cheap|cheapest|budget|\$\d+)\s+vs\.?\s+(?:expensive|luxury|premium|\$[\d,]+)/i, category: 'Value Comparison' },
  { id: 'what_i_wish_i_knew', name: 'What I Wish I Knew [Before/When Starting]', pattern: /what\s+I\s+wish\s+I\s+(?:knew|had|learned|started)/i, category: 'Hindsight Wisdom' },
  { id: 'number_nobody_tells', name: '[Number] Things Nobody Tells You About [Thing]', pattern: /\d+\s+(?:\w+\s+)?(?:nobody|no one|no\s+one)\s+(?:tells?|talks?)/i, category: 'Hidden Knowledge List' },
  { id: 'thing_is_a_scam', name: '[Thing] is a Scam/Lie/Myth', pattern: /(?:is|are)\s+(?:a\s+)?(?:scam|lie|fraud|hoax|fake|myth|waste\s+of)/i, category: 'Exposé' },

  // ═══════════════════════════════════════════════════════════════════
  // STRUCTURAL FORMULAS — Surface patterns (catch-all, match SECOND)
  // ═══════════════════════════════════════════════════════════════════

  // === HOW-TO VARIANTS (most specific first) ===
  { id: 'how_to_make_in', name: 'How to Make [Thing] in [Time]', pattern: /^how\s+to\s+make\s+.+?\s+in\s+\d+/i, category: 'How-To' },
  { id: 'how_to_verb_without', name: 'How to [Verb] Without [Thing]', pattern: /^how\s+to\s+\w+.+?\s+without\s/i, category: 'How-To' },
  { id: 'how_to_get_from', name: 'How to Get From [X] to [Y]', pattern: /^how\s+to\s+get\s+from\s/i, category: 'How-To' },
  { id: 'how_to_get', name: 'How to Get [Result]', pattern: /^how\s+to\s+(?:get|go)\s+from\s/i, category: 'How-To' },
  { id: 'how_to_use', name: 'How to Use [Thing]', pattern: /^how\s+to\s+use\s/i, category: 'How-To' },
  { id: 'how_to_fix', name: 'How to Fix [Problem]', pattern: /^how\s+to\s+fix\s/i, category: 'How-To' },
  { id: 'how_to_start', name: 'How to Start [Thing]', pattern: /^how\s+to\s+(?:start|begin|launch)\s/i, category: 'How-To' },
  { id: 'how_to_build', name: 'How to Build [Thing]', pattern: /^how\s+to\s+(?:build|create|set\s+up)\s/i, category: 'How-To' },
  { id: 'how_to_make', name: 'How to Make [Thing]', pattern: /^how\s+to\s+make\s/i, category: 'How-To' },
  // --- How-To sub-patterns (before broad catch-all) ---
  { id: 'how_to_on_platform', name: 'How to [Verb] [Thing] on [Platform]', pattern: /^how\s+to\s+.+\s+on\s+(?:iphone|android|windows|mac|pc|linux|youtube|instagram|tiktok|shopify|notion|vs\s*code|excel|canva)/i, category: 'How-To' },
  { id: 'how_to_with_tool', name: 'How to [Verb] [Thing] with [Tool/Method]', pattern: /^how\s+to\s+.+\s+(?:with|using)\s+/i, category: 'How-To' },
  { id: 'how_to_in_year', name: 'How to [Verb] [Thing] in [Year]', pattern: /^how\s+to\s+.+\s+(?:in|for)\s+20[2-3]\d/i, category: 'How-To' },
  { id: 'how_to_without', name: 'How to [Verb] [Thing] Without [Limitation]', pattern: /^how\s+to\s+.+\s+without\s+/i, category: 'How-To' },
  { id: 'how_to_easy', name: 'How to [Verb] [Thing] (Easy/Simple/Fast)', pattern: /^how\s+to\s+.+(?:easy|simple|fast|quick|instantly|effortless)/i, category: 'Easy/Quick' },
  { id: 'how_to_for_free', name: 'How to [Verb] [Thing] for Free', pattern: /^how\s+to\s+.+\s+for\s+free/i, category: 'How-To' },
  { id: 'how_to_at_home', name: 'How to [Verb] [Thing] at Home', pattern: /^how\s+to\s+.+\s+at\s+home/i, category: 'How-To' },
  { id: 'how_to_step_by_step', name: 'How to [Verb] [Thing] (Step-by-Step)', pattern: /^how\s+to\s+.+(?:step[- ]by[- ]step|step \d)/i, category: 'How-To' },
  { id: 'how_to_verb', name: 'How to [Verb] [Thing]', pattern: /^how\s+to\s+\w/i, category: 'How-To', broad: true },

  // === EDUCATIONAL (most specific first) ===
  { id: 'learn_in_time', name: 'Learn [Topic] in [Time]', pattern: /learn\s+.+?\s+in\s+\d+/i, category: 'Educational' },
  { id: 'beginner_to_pro', name: 'Beginner to Pro', pattern: /beginner\s+to\s+(?:pro|advanced|expert)/i, category: 'Educational' },
  { id: 'full_course', name: '[Topic] Full Course', pattern: /full\s+course/i, category: 'Educational' },
  { id: 'crash_course', name: '[Topic] Crash Course', pattern: /crash\s+course/i, category: 'Educational' },
  { id: 'complete_guide', name: 'Complete Guide to [Thing]', pattern: /(?:complete|ultimate|definitive)\s+guide/i, category: 'Educational' },
  { id: 'explained_simple', name: '[Topic] Explained Simply/in [Duration]', pattern: /explained\s+(?:simply|in\s+\d+|in\s+under)/i, category: 'Educational' },
  { id: 'explained', name: '[Topic] Explained', pattern: /(?:clearly\s+)?explained/i, category: 'Educational', broad: true },
  { id: 'for_beginners', name: '[Topic] for Beginners', pattern: /for\s+beginners/i, category: 'Educational' },
  { id: 'as_a_beginner', name: 'As a Beginner [Thing]', pattern: /as\s+a\s+(?:beginner|newbie|noob|starter)/i, category: 'Educational' },
  // --- Tutorial sub-patterns ---
  { id: 'full_tutorial', name: 'Full/Complete [Topic] Tutorial', pattern: /(?:full|complete|ultimate|entire|comprehensive)\s+.+tutorial/i, category: 'Educational' },
  { id: 'tutorial_for_beginners', name: '[Topic] Tutorial for Beginners', pattern: /tutorial.+(?:for beginners?|from scratch|from zero)/i, category: 'Educational' },
  { id: 'duration_tutorial', name: '[Duration] [Topic] Tutorial', pattern: /\d+\s*(?:min|hour|hr).+tutorial|tutorial.+\d+\s*(?:min|hour|hr)/i, category: 'Educational' },
  { id: 'tutorial', name: '[Topic] Tutorial', pattern: /tutorial/i, category: 'Educational', broad: true },
  { id: 'step_by_step', name: '[Thing] Step by Step', pattern: /step[\s-]+by[\s-]+step/i, category: 'Educational' },

  // === LISTICLE (most specific first) ===
  { id: 'number_exercises', name: '[Number] Exercises [for Goal]', pattern: /^\d+\s+(?:\w+\s+)?exercises?\s/i, category: 'Listicle' },
  { id: 'number_business_ideas', name: '[Number] Business Ideas', pattern: /^\d+\s+(?:\w+\s+)?(?:business|side\s+hustle|startup)\s+ideas?/i, category: 'Listicle' },
  { id: 'number_mistakes', name: '[Number] Mistakes [People Make]', pattern: /^\d+\s+(?:\w+\s+)?mistakes?\s/i, category: 'Listicle' },
  { id: 'number_signs', name: '[Number] Signs [That]', pattern: /^\d+\s+signs?\s+(?:you|that|your)/i, category: 'Listicle' },
  { id: 'number_projects', name: '[Number] Projects That [Result]', pattern: /^\d+\s+(?:\w+\s+)?projects?\s+(?:that|to|for)/i, category: 'Listicle' },
  { id: 'number_best', name: '[Number] Best [Things]', pattern: /^\d+\s+best\s/i, category: 'Listicle' },
  { id: 'number_ways', name: '[Number] [Things] to [Goal]', pattern: /^\d+\s+\w+\s+(?:to|for|you|that|ways?|tips?|tricks?|hacks?|reasons?|ideas?|mistakes?|signs?|secrets?|steps?|rules?|lessons?)\s/i, category: 'Listicle' },
  { id: 'top_number', name: 'Top [Number] [Things]', pattern: /^top\s+\d+\s/i, category: 'Listicle' },

  // === PERSONAL / CHALLENGE ===
  { id: 'i_tried_duration', name: 'I [Did Thing] for [Duration]', pattern: /^i\s+(?:tried|tested|did|ate|used|wore|lived|survived|spent)\s+.+?\s+for\s+\d+/i, category: 'Challenge' },
  { id: 'i_make_amount', name: 'I Make [Amount] [Doing Thing]', pattern: /i\s+make\s+\$[\d,.]+/i, category: 'Personal' },
  { id: 'amount_per_time', name: '[Amount]/Month Doing [Thing]', pattern: /\$[\d,.]+[kmb]?\s*\/\s*(?:month|day|year|week|hr|hour)/i, category: 'Personal' },
  { id: 'this_is_how_he', name: 'This Is How [Person] Makes [Amount]', pattern: /this\s+is\s+how\s+(?:he|she|they|i)\s+(?:make|earn|built|got)/i, category: 'Personal' },
  { id: 'day_in_life', name: 'Day in the Life of [Person]', pattern: /day\s+in\s+(?:the\s+)?(?:life|my)/i, category: 'Personal' },
  { id: 'it_took_me', name: 'It Took Me [Time] to Realize [Thing]', pattern: /it\s+took\s+me\s/i, category: 'Personal' },
  { id: 'how_id_learn', name: "How I'd Learn [Thing] (If I Started Over)", pattern: /how\s+i'?d?\s+(?:learn|start|study)/i, category: 'Personal' },
  { id: 'i_verb', name: 'I [Did Thing]', pattern: /^i\s+(?:tried|tested|built|made|created|quit|spent|asked|found|discovered|learned)\s/i, category: 'Personal' },
  { id: 'my_first', name: 'My First [Thing]', pattern: /^my\s+first\s/i, category: 'Personal' },
  { id: 'how_i', name: "How I'd [Do Thing]", pattern: /^how\s+i(?:'d|'ll|\s+would)?\s/i, category: 'Personal' },

  // === CURIOSITY GAP ===
  { id: 'no_one_knows_recipe', name: 'No One Knows This [Recipe/Secret]', pattern: /no\s+(?:one|body)\s+knows\s+this/i, category: 'Curiosity Gap' },
  { id: 'no_one_knows', name: 'No One Knows [This]', pattern: /(?:no\s+one|nobody)\s+(?:knows?|tells?|talks?\s+about)/i, category: 'Curiosity Gap' },
  { id: 'you_wont_believe', name: "You Won't Believe [What]", pattern: /you\s+won'?t\s+believe/i, category: 'Curiosity Gap' },
  { id: 'amazed_results', name: 'You Will Be Amazed', pattern: /(?:be\s+)?amazed\s+(?:at|by)?\s*(?:the\s+)?result/i, category: 'Curiosity Gap' },
  { id: 'once_you_learn', name: 'Once You Learn This [Secret]', pattern: /once\s+you\s+(?:learn|try|see|know)/i, category: 'Curiosity Gap' },
  { id: 'dont_throw_away', name: "Don't Throw Away [Thing]!", pattern: /don'?t\s+throw\s+away/i, category: 'Curiosity Gap' },
  { id: 'every_x_should_know', name: 'Every [Person] Should Know', pattern: /every\s+\w+\s+should\s+know/i, category: 'Curiosity Gap' },
  { id: 'secrets_they_dont', name: "Secrets They Don't Tell You", pattern: /secrets?\s+(?:they|nobody|no\s+one)\s+(?:don'?t|won'?t|never)/i, category: 'Curiosity Gap' },
  { id: 'you_must_know', name: 'What You MUST Know', pattern: /(?:you\s+)?must\s+know/i, category: 'Curiosity Gap' },
  { id: 'secret', name: 'The Secret to [Thing]', pattern: /(?:the\s+)?secret\s+(?:to|of|behind|that)/i, category: 'Curiosity Gap' },
  { id: 'truth_about', name: 'The Truth About [Thing]', pattern: /(?:the\s+)?(?:real\s+)?truth\s+(?:about|behind)/i, category: 'Curiosity Gap' },
  { id: 'what_was', name: 'What [Was/Is] [Thing]', pattern: /^what\s+(?:was|is|are|does|would|if)\s/i, category: 'Curiosity Gap' },

  // === RECIPE / FOOD SPECIFIC ===
  { id: 'ready_in_minutes', name: 'Ready in [Number] Minutes', pattern: /ready\s+in\s+(?:just\s+)?\d+\s+minutes/i, category: 'Recipe' },
  { id: 'tastier_than', name: 'Tastier/Better Than [Food]', pattern: /(?:tastier|better|easier)\s+than\s+(?:pizza|bread|cake|meat)/i, category: 'Recipe' },
  { id: 'just_pour', name: 'Just Pour [Ingredient] Over [Thing]', pattern: /^just\s+(?:pour|add|mix|put)/i, category: 'Recipe' },
  { id: 'no_oven', name: 'No Oven [Needed]', pattern: /no\s+(?:oven|knead|yeast|oil|sugar|flour)/i, category: 'Recipe' },
  { id: 'i_make_every', name: 'I Make This Every [Day/Weekend]', pattern: /(?:i\s+)?make\s+(?:this|it|them)\s+every/i, category: 'Recipe' },
  { id: 'delicious_and', name: '[Easy/Simple] and Delicious', pattern: /(?:easy|simple|quick)\s+(?:and|&)\s+(?:delicious|tasty)/i, category: 'Recipe' },
  { id: 'gone_viral', name: 'This [Recipe] Has Gone Viral', pattern: /(?:has\s+)?gone\s+viral/i, category: 'Recipe' },

  // === CONTRARIAN / IMPERATIVE ===
  { id: 'stop_doing_this', name: 'Stop [Doing This]', pattern: /^stop\s+(?:doing|using|buying|watching|eating|making)/i, category: 'Contrarian' },
  { id: 'you_need_to_stop', name: 'You Need to Stop [Thing]', pattern: /you\s+(?:need|have)\s+to\s+stop/i, category: 'Contrarian' },
  { id: 'why_you_should_never', name: 'Why You Should Never [Do Thing]', pattern: /why\s+you\s+should\s+never/i, category: 'Contrarian' },
  { id: 'force_yourself', name: 'Force Yourself to [Goal]', pattern: /force\s+(?:yourself|your\s+brain)/i, category: 'Contrarian' },
  { id: 'stop', name: 'Stop [Doing Thing]', pattern: /^stop\s+\w/i, category: 'Contrarian' },
  { id: 'never_do', name: 'Never [Do Thing]', pattern: /^(?:never|don'?t(?:\s+ever)?)\s/i, category: 'Contrarian' },
  { id: 'we_dont', name: "We Don't [Do Thing] Anymore", pattern: /we\s+don'?t\s+\w+.+?anymore/i, category: 'Contrarian' },

  // === COMPARISON ===
  // --- Comparison sub-patterns ---
  { id: 'brand_vs_brand', name: '[Brand] vs [Brand]', pattern: /(?:apple|samsung|google|nvidia|amd|intel|tesla|bmw|toyota|sony|xbox|playstation|ps\d|iphone|galaxy|pixel|ford|chevy|honda|mazda|subaru|meta|openai|microsoft|aws|azure).+\bvs\.?\b/i, category: 'Comparison' },
  { id: 'price_vs_price', name: '$[Amount] vs $[Amount] [Thing]', pattern: /\$\s*[\d,.]+.*\bvs\.?\b.*\$\s*[\d,.]+/i, category: 'Value Comparison' },
  { id: 'vs', name: '[Thing] vs [Thing]', pattern: /\svs\.?\s/i, category: 'Comparison', broad: true },
  { id: 'better_than', name: 'Better Than [Thing]', pattern: /better\s+than\s/i, category: 'Comparison' },

  // === RESULT / TRANSFORMATION ===
  { id: 'in_just_minutes', name: '[Thing] in Just [Number] Minutes', pattern: /in\s+just\s+\d+\s+minutes/i, category: 'Result' },
  { id: 'like_crazy', name: '[Burn/Grow] Like Crazy', pattern: /like\s+(?:crazy|a\s+boss|a\s+pro|magic)/i, category: 'Result' },
  // --- [Result] in [Duration] sub-patterns ---
  { id: 'lose_in_duration', name: 'Lose [Amount] in [Duration]', pattern: /(?:lose|lost|burn|shed|melt|reduce).+(?:fat|weight|lbs?|kg|pounds?|inches?|belly).+in\s+(?:just\s+)?\d+\s*(?:days?|weeks?|months?)/i, category: 'Transformation' },
  { id: 'learn_in_duration', name: 'Learn/Master [Thing] in [Duration]', pattern: /(?:learn|master|understand|speak)\s+.+\s+in\s+(?:just\s+)?\d+\s*(?:days?|weeks?|months?|hours?|minutes?)/i, category: 'Educational' },
  { id: 'make_money_in_duration', name: 'Make $[Amount] in [Duration]', pattern: /(?:make|earn|made|earned|generate).+(?:\$|money|income|revenue|profit).+in\s+(?:just\s+)?\d+/i, category: 'Money Proof' },
  { id: 'build_in_duration', name: 'I [Built/Made Thing] in [Duration]', pattern: /(?:I|we)\s+(?:built|made|created|coded|designed|cooked|wrote|launched).+in\s+(?:just\s+)?\d+\s*(?:days?|weeks?|months?|hours?|minutes?)/i, category: 'Challenge/Experiment' },
  { id: 'in_duration', name: '[Result] in [Duration]', pattern: /in\s+(?:just\s+)?\d+\s+(?:days?|weeks?|months?|years?|hours?|minutes?)/i, category: 'Result', broad: true },
  { id: 'from_to', name: 'From [X] to [Y]', pattern: /from\s+.+?\s+to\s+/i, category: 'Transformation' },
  { id: 'if_i_started', name: 'If I Started [Thing] in [Year]', pattern: /if\s+i\s+(?:started|had|were|could)/i, category: 'Hypothetical' },

  // === EASY / ACCESSIBLE ===
  { id: 'the_lazy_way', name: '[Do Thing] the Lazy Way', pattern: /the\s+lazy\s+way/i, category: 'Easy/Quick' },
  { id: 'without_experience', name: '[Do Thing] Without [Experience/Degree]', pattern: /without\s+(?:experience|a?\s*degree|any\s+knowledge|coding|money)/i, category: 'Easy/Quick' },
  { id: 'no_experience_needed', name: 'No [Experience] Needed', pattern: /no\s+(?:experience|coding|equipment|gym|degree)\s+(?:needed|required|necessary)/i, category: 'Easy/Quick' },
  { id: 'easy', name: 'Easy [Thing]', pattern: /^(?:easy|simple|quick)\s/i, category: 'Easy/Quick' },
  { id: 'no_x_needed', name: 'No [Thing] Needed', pattern: /no\s+\w+\s+(?:needed|required|necessary)/i, category: 'Easy/Quick' },
  { id: 'at_home', name: '[Thing] at Home', pattern: /at\s+home/i, category: 'Easy/Quick' },

  // === QUESTION PATTERNS ===
  { id: 'what_if', name: 'What If [Thing]?', pattern: /^what\s+if\s/i, category: 'Question' },
  { id: 'is_it_worth', name: 'Is [Thing] Worth It?', pattern: /is\s+(?:it|this|that)\s+worth/i, category: 'Question' },
  { id: 'why_is', name: 'Why Is [Thing] So [Adjective]?', pattern: /^why\s+(?:is|are|does|do)\s/i, category: 'Question' },
  { id: 'can_you', name: 'Can You [Do Thing]?', pattern: /^can\s+you\s/i, category: 'Question' },

  // === AUTHORITY / SOCIAL PROOF ===
  { id: 'x_years_experience', name: '[Number] Years of Experience in [Time]', pattern: /\d+\s*(?:yrs?|years?)\s+(?:of\s+)?(?:experience|business|coding|trading)/i, category: 'Authority' },

  // === URGENCY / TIMELINESS ===
  { id: 'before_its_too_late', name: "Before It's Too Late", pattern: /before\s+(?:it'?s?\s+)?too\s+late/i, category: 'Urgency' },
  { id: 'right_now', name: '[Do This] Right Now', pattern: /right\s+now/i, category: 'Urgency' },
  { id: 'avoid_this', name: 'Avoid [This Mistake]', pattern: /avoid\s+(?:this|these|that)/i, category: 'Urgency' },

  // === SUPERLATIVE ===
  // --- Superlative sub-patterns ---
  { id: 'most_in_world', name: 'The Most [Adjective] [Thing] in the World', pattern: /most\s+\w+.+in\s+the\s+(?:world|universe|country|history|planet|us|uk|america|europe|asia)/i, category: 'Superlative' },
  { id: 'most_ever', name: "The Most [Adjective] [Thing] Ever", pattern: /most\s+\w+.+\bever\b/i, category: 'Superlative' },
  { id: 'most_ive_verb', name: "The Most [Adjective] [Thing] I've Ever [Verb]", pattern: /most\s+\w+.+(?:I'?ve|I|we)\s+(?:ever\s+)?(?:seen|made|tried|eaten|built|used|tested|had|found|done|tasted|visited)/i, category: 'Superlative' },
  { id: 'the_most', name: 'The Most [Adjective] [Thing]', pattern: /(?:the\s+)?most\s+(?:\w+)\s/i, category: 'Superlative', broad: true },
  { id: 'the_easiest', name: 'The Easiest [Thing]', pattern: /(?:the\s+)?(?:easiest|simplest)\s/i, category: 'Superlative' },
  { id: 'the_fastest', name: 'The Fastest [Thing]', pattern: /(?:the\s+)?fastest\s/i, category: 'Superlative' },
  { id: 'the_cheapest', name: 'The Cheapest [Thing]', pattern: /(?:the\s+)?cheapest\s/i, category: 'Superlative' },
  { id: 'the_biggest', name: 'The Biggest [Thing]', pattern: /(?:the\s+)?(?:biggest|smallest)\s/i, category: 'Superlative' },

  // === YEAR/TIMELINESS ===
  // --- [Year] sub-patterns ---
  { id: 'best_in_year', name: 'Best [Thing] in [Year]', pattern: /best\s+.+(?:in|for)\s+20[2-3]\d/i, category: 'Timely' },
  { id: 'still_worth_in_year', name: '[Thing] in [Year] — Still Worth It?', pattern: /20[2-3]\d.+(?:worth|still|dead|alive|over|relevant)|(?:worth|still|dead|alive|over|relevant).+20[2-3]\d/i, category: 'Timely' },
  { id: 'in_year', name: '[Thing] in [Year]', pattern: /(?:in|for)\s+20[2-3]\d/i, category: 'Timely', broad: true },

  // === REVIEW / PRODUCT ===
  // --- Review sub-patterns ---
  { id: 'honest_review', name: 'Honest/Real Review of [Thing]', pattern: /(?:honest|real|brutally\s+honest|unbiased|unsponsored|no\s+bs)\s+.*\breview\b/i, category: 'Review' },
  { id: 'after_duration_review', name: '[Thing] Review After [Duration]', pattern: /(?:after\s+\d+|(?:\d+\s+(?:month|year|week|day)s?\s+(?:later|review|update))|long\s+term\s+review)/i, category: 'Review' },
  { id: 'year_review', name: '[Thing] [Year] Review', pattern: /20[2-3]\d.+\breview\b|\breview\b.+20[2-3]\d/i, category: 'Review' },
  { id: 'review', name: '[Thing] Review', pattern: /\breview\b/i, category: 'Review', broad: true },
  { id: 'hands_on', name: '[Thing] Hands-On', pattern: /hands[\s-]on/i, category: 'Review' },
  { id: 'unboxing', name: '[Thing] Unboxing', pattern: /\bunboxing\b/i, category: 'Review', broad: true },

  // === NARRATIVE / STORY ===
  { id: 'heres_what', name: "Here's What/Why/How [Result]", pattern: /here'?s?\s+(?:what|why|how)\b/i, category: 'Narrative' },
  { id: 'why_person_verbed', name: 'Why [Person/Company] [Did Thing]', pattern: /^why\s+(?!you\b|is\b|are\b|does\b|do\b|i\b|it\b|we\b|this\b|that\b|every\b|most\b|the\b|my\b|some\b|all\b)\w/i, category: 'Narrative' },
  // --- How [Entity] sub-patterns ---
  { id: 'how_entity_makes_money', name: 'How [Person/Company] Makes $[Amount]', pattern: /^how\s+(?!to\b|i\b|much\b|many\b).+(?:makes?|earns?|built|grew|generates?).+(?:\$|million|billion|money|income|revenue)/i, category: 'Money Proof' },
  { id: 'how_entity_became', name: 'How [Person/Company] Became [Result]', pattern: /^how\s+(?!to\b|i\b|much\b|many\b).+(?:became|become|went\s+from|turned\s+into|transformed)/i, category: 'Narrative' },
  { id: 'how_entity', name: 'How [Person/Company] [Result]', pattern: /^how\s+(?!to\b|i\b|much\b|many\b|long\b|can\b|do\b|does\b|are\b|is\b|we\b|you\b)\w/i, category: 'Narrative', broad: true },
  { id: 'when_thing', name: 'When [Event Happens]', pattern: /^when\s+\w/i, category: 'Narrative' },

  // === JUDGMENT / OPINION ===
  { id: 'thing_is_adj', name: '[Thing] is [Judgment]', pattern: /\bis\s+(?:genius|insane|incredible|amazing|broken|dead|back|overrated|underrated|over|here|coming|wrong|outdated|terrible|perfect|beautiful|awful|absurd|ridiculous|inevitable|imminent)\b/i, category: 'Opinion' },
  { id: 'just_happened', name: '[Entity] Just [Verbed/News]', pattern: /just\s+(?:changed|released|dropped|announced|launched|revealed|broke|crashed|happened|caused|killed|destroyed|shocked|confirmed|leaked|fixed|banned|bought|sold|created|made|did|became)\b/i, category: 'News' },

  // === IMPERATIVE / CTA ===
  { id: 'verb_this', name: '[Verb] This [Thing]', pattern: /(?:say|do|try|watch|eat|read|use|buy|copy|hear|see)\s+this\b/i, category: 'Imperative' },
  { id: 'do_this_routine', name: 'Do This [Routine/Thing]', pattern: /^do\s+this\b/i, category: 'Imperative' },

  // === SOCIAL / INTERVIEW ===
  { id: 'asking_people', name: 'Asking [People] [Question]', pattern: /^asking\s+/i, category: 'Social' },

  // === QUESTION EXTENDED ===
  { id: 'is_thing_adj', name: 'Is [Thing] [Adjective]?', pattern: /^is\s+(?!it\b|this\b|that\b)\w/i, category: 'Question' },
  { id: 'does_thing', name: 'Does [Thing] Actually [Verb]?', pattern: /^does\s+\w/i, category: 'Question' },
  { id: 'where_did', name: 'Where Did [Thing] Come From?', pattern: /^where\s+(?:did|does|do|is|are)\s/i, category: 'Question' },
  { id: 'will_thing', name: 'Will [Thing] [Result]?', pattern: /^will\s+(?!smith\b)\w/i, category: 'Question' },

  // === KNOWLEDGE / EXPLAINER ===
  { id: 'everything_you_need', name: 'Everything You Need to Know', pattern: /everything\s+you\s+(?:need|should)\s+(?:to\s+)?know/i, category: 'Educational' },
  { id: 'what_is_topic', name: 'What is [Topic]?', pattern: /^what\s+is\s+(?:a\s+|an\s+|the\s+)?\w/i, category: 'Educational' },

  // === AFTER / RESULT ===
  { id: 'after_i_verbed', name: 'After I [Did Thing], [Result]', pattern: /^after\s+(?:i|we)\s+/i, category: 'Personal' },
  { id: 'results_were', name: 'The Results Were [Adjective]', pattern: /(?:the\s+)?results?\s+(?:were|was|are|is)\s/i, category: 'Result' },
];

// Cache for discovered patterns (lazy-loaded)
let DISCOVERED_PATTERNS = null;
let DISCOVERED_PATTERNS_MAP = null; // Map of fingerprint -> pattern object for fast lookup

// ═══════════════════════════════════════════════════════════════════════════════
// TIER 1: DISCOVERY-BASED PATTERNS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Initialize Tier 1 patterns from discovery system
 * @param {Array<Object>} outliers - All outliers for pattern discovery
 * @returns {Array<Object>} - Discovered patterns
 */
function initializeTier1Patterns(outliers) {
  if (DISCOVERED_PATTERNS) {
    // Already initialized
    return DISCOVERED_PATTERNS;
  }
  
  console.log('[formula-detector] Initializing Tier 1 patterns via discovery...');
  
  const discovered = discoverPatterns(outliers);
  console.log(`[formula-detector] Discovered ${discovered.length} patterns`);
  
  // Build lookup map for fast matching
  DISCOVERED_PATTERNS_MAP = new Map();
  for (const pattern of discovered) {
    DISCOVERED_PATTERNS_MAP.set(pattern.fingerprint, pattern);
  }
  
  DISCOVERED_PATTERNS = discovered;
  return discovered;
}

/**
 * Match a title against Tier 1 discovery-based patterns
 * @param {string} title
 * @returns {string|null} - Matched template or null
 */
function matchTier1Pattern(title) {
  if (!DISCOVERED_PATTERNS || !DISCOVERED_PATTERNS_MAP) {
    console.warn('[formula-detector] Tier 1 patterns not initialized. Call initializeTier1Patterns() first.');
    return null;
  }
  
  // Try exact fingerprint match first (fastest)
  const fp = getMediumFingerprint(title);
  if (DISCOVERED_PATTERNS_MAP.has(fp)) {
    return DISCOVERED_PATTERNS_MAP.get(fp).fingerprint;
  }
  
  // Try archetype-level match
  const archetype = getArchetype(title);
  const archetypeKey = `[${archetype}]`;
  if (DISCOVERED_PATTERNS_MAP.has(archetypeKey)) {
    return archetypeKey;
  }
  
  return null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// TIER 2: SIMILARITY CLUSTERING
// ═══════════════════════════════════════════════════════════════════════════════

// Structural phrases to preserve
const STRUCTURAL_PHRASES = new Set([
  'i tried', 'i tested', 'i asked', 'i quit', 'i spent', 'i built', 'i made',
  'we tried', 'we tested', 'we asked',
  'here\'s why', 'here\'s what', 'here\'s how',
  'this is why', 'this is what', 'this is how',
  'you need to', 'you should', 'you can',
  'stop doing', 'never do', 'don\'t do',
  'what happened', 'it changed', 'turned into',
  'the truth', 'the secret', 'the real reason',
  'vs', 'versus', 'compared to'
]);

const ACTION_VERBS = new Set([
  'tried', 'tested', 'built', 'made', 'spent', 'quit', 'survived',
  'bought', 'reviewed', 'asked', 'created', 'learned', 'lived',
  'turned', 'transformed', 'became', 'achieved', 'earned'
]);

const RESULT_PHRASES = new Set([
  'here\'s what happened', 'it changed everything', 'this happened',
  'the results', 'what i learned', 'here\'s the result'
]);

/**
 * Normalize a title for similarity comparison with semantic slot types
 * - Preserves structural phrases (the formula IS the structure)
 * - Uses typed slots instead of generic [X]
 * - Keeps verb phrases, connectors, hook words intact
 */
function normalizeTitle(title) {
  let normalized = title.toLowerCase();
  
  // Expanded structural word set - words that should NEVER become placeholders
  const EXPANDED_STRUCTURAL = new Set([
    // Pronouns
    'i', 'you', 'we', 'he', 'she', 'they', 'my', 'your', 'our', 'me', 'us', 'him', 'her', 'them',
    // Articles/determiners
    'the', 'a', 'an', 'this', 'that', 'these', 'those',
    // Prepositions
    'for', 'with', 'in', 'on', 'at', 'to', 'from', 'by', 'about', 'into', 'without',
    'before', 'after', 'between', 'through', 'during', 'against', 'among', 'under', 'over',
    // Conjunctions
    'and', 'but', 'or', 'so', 'yet', 'because', 'when', 'while', 'if', 'then', 'than', 'as',
    // Common verbs
    'is', 'are', 'was', 'were', 'be', 'am', 'been', 'being',
    'do', 'does', 'did', 'don\'t', 'doesn\'t', 'didn\'t', 'done', 'doing',
    'have', 'has', 'had', 'haven\'t', 'hasn\'t', 'hadn\'t', 'having',
    'will', 'would', 'can', 'could', 'should', 'must', 'might', 'may',
    'get', 'got', 'gets', 'getting', 'gotten',
    'make', 'made', 'makes', 'making',
    'need', 'needs', 'needed', 'needing',
    'want', 'wants', 'wanted', 'wanting',
    'try', 'tried', 'tries', 'trying',
    'use', 'used', 'uses', 'using',
    'stop', 'stopped', 'stops', 'stopping',
    'start', 'started', 'starts', 'starting',
    'never', 'always', 'ever', 'still', 'just', 'even', 'only', 'already', 'finally',
    // Hook words
    'why', 'how', 'what', 'who', 'which', 'where', 'when',
    'here', 'here\'s', 'heres', 'there', 'there\'s',
    'actually', 'really', 'literally', 'secretly', 'honestly',
    // Result/outcome phrases
    'happened', 'learned', 'changed', 'works', 'worked', 'working',
    'wrong', 'right', 'better', 'worse', 'best', 'worst',
    'instead', 'rather',
    // Common structural words
    'it', 'it\'s', 'its', 'that\'s', 'thats', 'what\'s', 'whats',
    'you\'re', 'youre', 'we\'re', 'were', 'they\'re', 'theyre',
    'here\'s', 'heres', 'there\'s', 'theres',
    'every', 'all', 'some', 'any', 'no', 'not', 'none',
    'vs', 'versus',
    // Single letters that are part of contractions
    's', 're', 've', 'll', 'd', 't', 'm',
    // Keep key action verbs that define structure
    'tested', 'asked', 'built', 'spent', 'quit', 'survived',
    'bought', 'reviewed', 'created', 'lived', 'turned', 'became',
    // Common action verbs (these define the formula)
    'build', 'building', 'create', 'creating', 'grow', 'grew', 'growing',
    'learn', 'learned', 'learning', 'sell', 'sold', 'selling',
    'eat', 'ate', 'eating', 'watch', 'watched', 'watching',
    'play', 'played', 'playing', 'read', 'run', 'running',
    'write', 'wrote', 'writing', 'live', 'living',
    'work', 'worked', 'working', 'give', 'gave',
    'take', 'took', 'go', 'went', 'going', 'come', 'came',
    'find', 'found', 'keep', 'tell', 'told', 'say', 'said',
    'think', 'thought', 'know', 'knew', 'see', 'saw',
    'show', 'showed', 'turn', 'change', 'lose', 'lost', 'win', 'won',
    'buy', 'buying',
    // Common adjectives/descriptors
    'biggest', 'smallest', 'fastest', 'slowest', 'cheapest',
    'most', 'least', 'first', 'last', 'new', 'old',
    'easy', 'hard', 'simple', 'free', 'full', 'real', 'secret',
    'true', 'bad', 'good', 'great', 'amazing', 'insane', 'crazy',
    'impossible', 'perfect', 'complete', 'ultimate', 'entire',
    'single',
    // Result/outcome words
    'happens', 'result', 'results', 'ruined', 'destroyed',
    'saved', 'fixed', 'broke', 'failed',
  ]);
  
  // Step 1: Replace time periods/duration FIRST (before tokenization)
  normalized = normalized.replace(/\d+\s*(?:days?|weeks?|months?|years?|hours?|minutes?|seconds?)/gi, '[DURATION]');
  
  // Step 2: Replace currency amounts ($100, 10k, $5M)
  normalized = normalized.replace(/\$[\d,.]+[kmb]?/gi, '[AMOUNT]');
  
  // Step 3: Replace standalone numbers
  normalized = normalized.replace(/\b\d+\b/g, '[NUMBER]');
  
  // Step 4: Detect and replace parenthetical content (asides)
  normalized = normalized.replace(/\([^)]{3,}\)/g, '[ASIDE]');
  
  // Step 5: Now split the normalized string and process remaining content words
  const words = normalized.split(/\s+/);
  const processedWords = words.map((word, idx) => {
    // If already a placeholder, keep it
    if (word.startsWith('[')) return word;
    
    // If it's a structural word, keep it
    if (EXPANDED_STRUCTURAL.has(word)) return word;
    
    // Otherwise it's a content word - replace with [THING]
    if (word.length > 0 && /^[a-z]/.test(word)) {
      return '[THING]';
    }
    
    return word;
  });
  
  normalized = processedWords.join(' ');
  
  // Clean up punctuation
  normalized = normalized.replace(/[^\w\s\[\]]/g, ' ');
  normalized = normalized.replace(/\s+/g, ' ').trim();
  
  return normalized;
}

/**
 * Calculate word overlap between two normalized titles
 * @param {string} norm1
 * @param {string} norm2
 * @returns {number} - Percentage overlap (0-100)
 */
function calculateOverlap(norm1, norm2) {
  const words1 = new Set(norm1.split(/\s+/));
  const words2 = new Set(norm2.split(/\s+/));
  
  const intersection = new Set([...words1].filter(w => words2.has(w)));
  const union = new Set([...words1, ...words2]);
  
  if (union.size === 0) return 0;
  
  return (intersection.size / union.size) * 100;
}

/**
 * Extract template from a group of similar titles
 * @param {Array<Object>} titles - Array of {original, normalized}
 * @returns {string} - Template string with semantic slots
 */
function extractTemplate(titles) {
  if (titles.length === 0) return '';
  if (titles.length === 1) return titles[0].normalized;
  
  // Split all normalized titles into words
  const allWords = titles.map(t => t.normalized.split(/\s+/));
  
  // Find max length
  const maxLen = Math.max(...allWords.map(w => w.length));
  
  // Build template word by word, preserving structure
  const template = [];
  
  for (let i = 0; i < maxLen; i++) {
    // Get word at position i from all titles
    const wordsAtPos = allWords.map(words => words[i]).filter(w => w !== undefined);
    
    if (wordsAtPos.length === 0) break;
    
    // Count occurrences of each word at this position
    const wordCounts = new Map();
    for (const word of wordsAtPos) {
      wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
    }
    
    // If >70% of titles have the same word at this position, it's structural
    // (lowered from 80% to preserve more structure)
    const mostCommonWord = Array.from(wordCounts.entries())
      .sort((a, b) => b[1] - a[1])[0];
    
    const threshold = wordsAtPos.length * 0.7;
    
    if (mostCommonWord[1] >= threshold) {
      // This word appears in most titles - keep it
      template.push(mostCommonWord[0]);
    } else {
      // Variable word - check if it's a placeholder already
      const placeholders = wordsAtPos.filter(w => w.startsWith('['));
      
      if (placeholders.length >= wordsAtPos.length * 0.5) {
        // Most are placeholders - use the most common placeholder type
        const placeholderCounts = new Map();
        for (const ph of placeholders) {
          placeholderCounts.set(ph, (placeholderCounts.get(ph) || 0) + 1);
        }
        const mostCommonPlaceholder = Array.from(placeholderCounts.entries())
          .sort((a, b) => b[1] - a[1])[0][0];
        template.push(mostCommonPlaceholder);
      } else {
        // Variable content word - use [THING] as generic placeholder
        template.push('[THING]');
      }
    }
  }
  
  // Second pass: collapse consecutive identical placeholders
  const collapsed = [];
  let lastToken = null;
  
  for (const token of template) {
    // If it's a different token, or not a placeholder, add it
    if (token !== lastToken || !token.startsWith('[')) {
      collapsed.push(token);
      lastToken = token;
    }
    // Skip if same placeholder repeated
  }
  
  // Fix 2: Additional cleanup pass
  // Add spaces between different adjacent placeholder types
  let cleaned = [];
  for (let i = 0; i < collapsed.length; i++) {
    cleaned.push(collapsed[i]);
  }
  
  // Join and fix adjacent placeholders missing spaces (from normalization artifacts)
  let templateStr = cleaned.join(' ');
  // Collapse consecutive same-type placeholders: [THING] [THING] -> [THING]
  templateStr = templateStr.replace(/(\[\w+\])(\s+\1)+/g, '$1');
  // Ensure space between different placeholder types
  templateStr = templateStr.replace(/\](\[)/g, '] $1');
  // Limit consecutive placeholders to max 2
  const tokens = templateStr.split(/\s+/);
  const limited = [];
  let consecutivePlaceholders = 0;
  for (const tok of tokens) {
    if (tok.startsWith('[')) {
      consecutivePlaceholders++;
      if (consecutivePlaceholders <= 2) {
        limited.push(tok);
      }
    } else {
      consecutivePlaceholders = 0;
      limited.push(tok);
    }
  }
  
  // Convert back to title case for structural words
  const formatted = limited
    .map((word, idx) => {
      // Normalize placeholder names
      if (word === '[person]') return '[PERSON]';
      if (word === '[thing]') return '[THING]';
      if (word === '[number]') return '[NUMBER]';
      if (word === '[duration]') return '[DURATION]';
      if (word === '[amount]') return '[AMOUNT]';
      if (word === '[action]') return '[ACTION]';
      if (word === '[result]') return '[RESULT]';
      if (word === '[aside]') return '[ASIDE]';
      
      // Capitalize first word if it's structural
      if (idx === 0 && !word.startsWith('[')) {
        return word.charAt(0).toUpperCase() + word.slice(1);
      }
      return word;
    })
    .join(' ');
  
  return formatted;
}

/**
 * Cluster similar titles within a channel
 * @param {Array<Object>} titles - Array of {title, video_id, multiplier, etc.}
 * @returns {Array<Object>} - Array of formula clusters
 */
function clusterSimilarTitles(titles) {
  if (titles.length < 2) return [];
  
  // Normalize all titles
  const normalized = titles.map(t => ({
    ...t,
    normalized: normalizeTitle(t.title)
  }));
  
  // Group by similarity (greedy clustering)
  const clusters = [];
  const used = new Set();
  
  for (let i = 0; i < normalized.length; i++) {
    if (used.has(i)) continue;
    
    const cluster = [normalized[i]];
    used.add(i);
    
    for (let j = i + 1; j < normalized.length; j++) {
      if (used.has(j)) continue;
      
      const overlap = calculateOverlap(normalized[i].normalized, normalized[j].normalized);
      if (overlap >= 60) {
        cluster.push(normalized[j]);
        used.add(j);
      }
    }
    
    // Only keep clusters with 2+ titles
    if (cluster.length >= 2) {
      const template = extractTemplate(cluster);
      
      // Filter out single-word prefixes (not specific enough)
      const templateWords = template.split(/\s+/);
      const structuralWords = templateWords.filter(w => w !== '[X]' && w !== '[Person/Thing]');
      
      if (structuralWords.length >= 2) {
        clusters.push({
          template,
          videos: cluster,
          count: cluster.length
        });
      }
    }
  }
  
  return clusters;
}

// ═══════════════════════════════════════════════════════════════════════════════
// TIER 3: CROSS-CHANNEL MERGING
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Extract structural words from a template (ignore placeholders)
 * @param {string} template
 * @returns {Array<string>}
 */
function getStructuralWords(template) {
  return template
    .toLowerCase()
    .replace(/\[.*?\]/g, '') // Remove placeholders
    .replace(/[^\w\s]/g, ' ') // Remove punctuation
    .split(/\s+/)
    .filter(w => w.length > 0);
}

/**
 * Check if template has a consecutive sequence of structural words
 * @param {string} template
 * @param {number} minLength - Minimum consecutive structural words needed
 * @returns {boolean}
 */
function hasConsecutiveStructuralWords(template, minLength) {
  const tokens = template.split(/\s+/);
  let consecutiveCount = 0;
  let maxConsecutive = 0;
  
  for (const token of tokens) {
    if (!token.startsWith('[')) {
      consecutiveCount++;
      maxConsecutive = Math.max(maxConsecutive, consecutiveCount);
    } else {
      consecutiveCount = 0;
    }
  }
  
  return maxConsecutive >= minLength;
}

/**
 * Check if two templates share the same structural words
 * @param {string} t1
 * @param {string} t2
 * @returns {boolean}
 */
function hasSameStructure(t1, t2) {
  const words1 = getStructuralWords(t1);
  const words2 = getStructuralWords(t2);
  
  if (words1.length !== words2.length) return false;
  if (words1.length === 0) return false;
  
  // Check if structural words match in order
  return words1.every((word, idx) => word === words2[idx]);
}

/**
 * Normalize template by replacing specific slots with generic ones
 * @param {string} template
 * @returns {string}
 */
function normalizeTemplate(template) {
  return template
    .replace(/\[Time Period\]/gi, '[Time]')
    .replace(/\[Timeframe\]/gi, '[Time]')
    .replace(/\[Person\/Thing\]/gi, '[X]')
    .replace(/\[Authority\]/gi, '[Person]')
    .replace(/\[Achievement\]/gi, '[Result]');
}

/**
 * Merge formulas with the same structural pattern across channels
 * @param {Array<Object>} formulas - Array of formula objects with templates
 * @returns {Array<Object>} - Merged formulas
 */

/**
 * Hierarchical deduplication: merge child formulas into parent patterns.
 * If formula A's structural words are a prefix of formula B's, merge B into A.
 * Also merges formulas with >= 80% structural word overlap (Jaccard similarity).
 */
function deduplicateFormulas(formulas) {
  // Sort by structural word count (shortest/most general first)
  const sorted = [...formulas].sort((a, b) => {
    const aWords = getStructuralWords(a.template);
    const bWords = getStructuralWords(b.template);
    return aWords.length - bWords.length;
  });

  const merged = [];
  const absorbed = new Set();

  for (let i = 0; i < sorted.length; i++) {
    if (absorbed.has(i)) continue;

    const parent = sorted[i];
    const parentStructural = getStructuralWords(parent.template);

    // Skip if parent has no structural words
    if (parentStructural.length === 0) {
      merged.push(parent);
      continue;
    }

    // Find all children whose structural words START WITH parent's structural words
    for (let j = i + 1; j < sorted.length; j++) {
      if (absorbed.has(j)) continue;

      const child = sorted[j];
      const childStructural = getStructuralWords(child.template);

      let shouldMerge = false;

      // Prefix check: parent's structural words are a prefix of child's
      if (childStructural.length > parentStructural.length) {
        const isPrefix = parentStructural.every((word, idx) => childStructural[idx] === word);
        if (isPrefix) shouldMerge = true;
      }

      // Jaccard similarity check for non-prefix overlaps (>= 80%)
      if (!shouldMerge && parentStructural.length >= 2 && childStructural.length >= 2) {
        const parentSet = new Set(parentStructural);
        const childSet = new Set(childStructural);
        let intersection = 0;
        for (const w of parentSet) {
          if (childSet.has(w)) intersection++;
        }
        const union = new Set([...parentStructural, ...childStructural]).size;
        if (union > 0 && intersection / union >= 0.8) {
          shouldMerge = true;
        }
      }

      if (shouldMerge) {
        // Merge child's videos into parent
        parent.videos = [...(parent.videos || []), ...(child.videos || [])];

        // Deduplicate videos by video_id
        const seen = new Set();
        parent.videos = parent.videos.filter(v => {
          if (seen.has(v.video_id)) return false;
          seen.add(v.video_id);
          return true;
        });

        // Merge channels and niches
        if (child.channels) {
          for (const ch of child.channels) parent.channels.add(ch);
        }
        if (child.niches) {
          for (const n of child.niches) parent.niches.add(n);
        }

        absorbed.add(j);
      }
    }

    merged.push(parent);
  }

  return merged;
}

function mergeCrossChannel(formulas) {
  const merged = [];
  const used = new Set();
  
  for (let i = 0; i < formulas.length; i++) {
    if (used.has(i)) continue;
    
    const base = formulas[i];
    const group = [base];
    used.add(i);
    
    for (let j = i + 1; j < formulas.length; j++) {
      if (used.has(j)) continue;
      
      if (hasSameStructure(base.template, formulas[j].template)) {
        group.push(formulas[j]);
        used.add(j);
      }
    }
    
    // Merge the group
    if (group.length > 1) {
      // Use normalized template
      const normalizedTemplate = normalizeTemplate(base.template);
      
      // Combine all videos
      const allVideos = group.flatMap(f => f.videos);
      const allChannels = new Set(group.flatMap(f => Array.from(f.channels)));
      const allNiches = new Set(group.flatMap(f => Array.from(f.niches)));
      
      // Preserve source if any in the group is from tier1_discovery
      const source = group.some(f => f.source === 'tier1_discovery') ? 'tier1_discovery' : base.source;
      
      merged.push({
        template: normalizedTemplate,
        videos: allVideos,
        channels: allChannels,
        niches: allNiches,
        merged_from: group.length,
        source
      });
    } else {
      merged.push({
        template: base.template,
        videos: base.videos,
        channels: base.channels,
        niches: base.niches,
        merged_from: 1,
        source: base.source
      });
    }
  }
  
  return merged;
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN DETECTION PIPELINE
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Bucket a subscriber count into size tiers
 * @param {number} subCount - Subscriber count
 * @returns {string} - Size tier label
 */
function getChannelSizeTier(subCount) {
  if (subCount >= 1000000) return '1M+';
  if (subCount >= 500000) return '500K-1M';
  if (subCount >= 100000) return '100K-500K';
  if (subCount >= 10000) return '10K-100K';
  return 'Under 10K';
}

/**
 * Categorize a formula based on its template structure using pattern discovery archetypes
 * @param {string} template - Formula template
 * @param {Array<Object>} videos - Videos matching this formula (for archetype voting)
 * @returns {string} - Category label
 */
function categorizeFormula(template, videos = []) {
  const { detectOpener, detectCore } = require('./patternDiscovery');
  
  // If we have video titles, use archetype voting for more accuracy
  if (videos && videos.length > 0) {
    const archetypes = new Map();
    
    for (const video of videos) {
      const opener = detectOpener(video.title);
      const core = detectCore(video.title);
      const key = `${opener}_${core}`;
      archetypes.set(key, (archetypes.get(key) || 0) + 1);
    }
    
    // Get most common archetype combination
    const mostCommon = Array.from(archetypes.entries())
      .sort((a, b) => b[1] - a[1])[0];
    
    if (mostCommon) {
      const [opener, core] = mostCommon[0].split('_');
      
      // Map opener + core combinations to categories
      if (opener === 'personal' && (core === 'action_timeframe' || core === 'challenge')) {
        return 'Challenge/Experiment';
      }
      if (opener === 'howto' || core === 'tutorial') {
        return 'How-To';
      }
      if (opener === 'list') {
        return 'Listicle';
      }
      if (opener === 'declaration' && core === 'revelation') {
        return 'Curiosity Gap';
      }
      if (opener === 'imperative') {
        return 'Contrarian';
      }
      if (core === 'comparison') {
        return 'Comparison';
      }
      if (opener === 'authority') {
        return 'Authority';
      }
      if (opener === 'question') {
        return 'Question';
      }
      if (core === 'achievement') {
        return 'Achievement';
      }
    }
  }
  
  // Fallback: analyze template structure directly
  const lower = template.toLowerCase();
  
  // Challenge/Experiment: "I tried", "I tested", etc. with duration
  if (/^i (?:tried|tested|spent|quit|lived|survived).*\[duration\]/i.test(template)) {
    return 'Challenge/Experiment';
  }
  
  // Listicle: Starts with [NUMBER]
  if (/^\[number\]/i.test(template)) {
    return 'Listicle';
  }
  
  // How-To: "how to"
  if (/^how to/i.test(template)) {
    return 'How-To';
  }
  
  // Curiosity Gap: revelation keywords
  if (/(?:real reason|truth|secret|revelation)/i.test(template)) {
    return 'Curiosity Gap';
  }
  
  // Contrarian: "stop", "never", "don't"
  if (/^(?:stop|never|don't)/i.test(template)) {
    return 'Contrarian';
  }
  
  // Comparison: "vs", "versus"
  if (/\svs\s|versus/i.test(template)) {
    return 'Comparison';
  }
  
  // Authority: [PERSON] + authority verbs
  if (/\[person\].*(?:says?|reveals?|claims?|predicts?|warns?)/i.test(template)) {
    return 'Authority';
  }
  
  // Question: ends with "?"
  if (template.endsWith('?')) {
    return 'Question';
  }
  
  // Achievement: money, built, made, earned
  if (/(?:\[amount\]|made|built|earned|achieved)/i.test(template)) {
    return 'Achievement';
  }
  
  return 'General';
}

/**
 * Extract slot types used in a template
 * @param {string} template - Formula template
 * @returns {Array<string>} - Array of unique slot types used
 */
function extractSlotTypes(template) {
  const slots = new Set();
  const placeholderRegex = /\[([A-Z]+)\]/g;
  let match;
  
  while ((match = placeholderRegex.exec(template)) !== null) {
    slots.add(match[1]);
  }
  
  return Array.from(slots);
}

/**
 * Run full formula detection pipeline
 * @param {Array<Object>} outliers - Array of outlier objects from DB
 * @param {Map<string, Object>} channelData - Optional map of channel_id -> { subscriber_count, ... }
 * @returns {Array<Object>} - Final formula catalog
 */
function detectFormulas(outliers, channelData = null) {
  const englishOutliers = outliers.filter(o => !o.lang || o.lang === 'en');
  console.log(`[formula-detector] Starting hybrid detection on ${englishOutliers.length} English outliers`);

  // Use array order directly — granular patterns are listed first in TITLE_FORMULAS,
  // structural catch-alls come after. No sorting needed (it was reordering specifics after catch-alls).
  const sortedFormulas = TITLE_FORMULAS;

  const formulaMatches = new Map(); // formula_id -> { formula, videos: [] }
  const unmatchedOutliers = [];

  // Build set of broad formula IDs (these have sub-patterns above them)
  const broadIds = new Set(sortedFormulas.filter(f => f.broad).map(f => f.id));

  // Pass 1: Regex-based matching (TITLE_FORMULAS)
  // Multi-match enabled EXCEPT: if a title matches a specific sub-pattern,
  // skip the broad parent catch-all to prevent double-counting
  for (const outlier of englishOutliers) {
    let matchCount = 0;
    const matchedSpecific = new Set(); // categories where we matched a specific pattern
    
    for (const formula of sortedFormulas) {
      if (formula.pattern.test(outlier.title)) {
        // If this is a broad catch-all AND we already matched a specific pattern
        // in the same general family, skip it
        if (formula.broad && matchCount > 0) {
          continue;
        }
        
        if (!formulaMatches.has(formula.id)) {
          formulaMatches.set(formula.id, { formula, videos: [] });
        }
        formulaMatches.get(formula.id).videos.push(outlier);
        matchCount++;
        if (!formula.broad) matchedSpecific.add(formula.category);
      }
    }
    if (matchCount === 0) unmatchedOutliers.push(outlier);
  }

  console.log(`[formula-detector] Regex pass: ${englishOutliers.length - unmatchedOutliers.length} matched, ${unmatchedOutliers.length} unmatched`);

  // Pass 2: Tier 1 discovery patterns for unmatched titles
  if (DISCOVERED_PATTERNS && DISCOVERED_PATTERNS.length > 0 && unmatchedOutliers.length > 0) {
    let tier1Matched = 0;
    for (const outlier of unmatchedOutliers) {
      const fp = getMediumFingerprint(outlier.title);
      
      // Try exact fingerprint match
      let matchedPattern = null;
      if (DISCOVERED_PATTERNS_MAP && DISCOVERED_PATTERNS_MAP.has(fp)) {
        matchedPattern = DISCOVERED_PATTERNS_MAP.get(fp);
      } else {
        // Try fuzzy match against top discovered patterns
        const { calculateSimilarity } = require('./patternDiscovery');
        for (const pattern of DISCOVERED_PATTERNS.slice(0, 100)) {
          const sim = calculateSimilarity(fp, pattern.fingerprint);
          if (sim >= 0.75) {
            matchedPattern = pattern;
            break;
          }
        }
      }
      
      if (matchedPattern) {
        // Quality gate: reject over-abstracted [THING] soup patterns
        const fp = matchedPattern.fingerprint || '';
        const tokens = fp.split(' ');
        const thingCount = tokens.filter(t => t === '[THING]').length;
        const structuralCount = tokens.filter(t => !t.startsWith('[')).length;
        const thingRatio = thingCount / Math.max(tokens.length, 1);
        
        // Skip if >40% [THING] placeholders or fewer than 4 structural words
        // Also skip very short patterns (< 5 tokens) — too generic
        if (thingRatio > 0.4 || structuralCount < 4 || tokens.length < 5) continue;
        
        const patternKey = `discovery_${fp}`;
        // Normalize casing: [THING] → [Thing], [NUMBER] → [Number], etc.
        const displayName = fp
          .replace(/\[THING\]/g, '[Thing]')
          .replace(/\[NUMBER\]/g, '[Number]')
          .replace(/\[DURATION\]/g, '[Duration]')
          .replace(/\[AMOUNT\]/g, '[Amount]')
          .replace(/\[ASIDE\]/g, '[Aside]')
          .replace(/\[RESULT\]/g, '[Result]')
          .replace(/^(.)/, m => m.toUpperCase()); // Capitalize first letter
        
        if (!formulaMatches.has(patternKey)) {
          formulaMatches.set(patternKey, {
            formula: {
              id: patternKey,
              name: displayName,
              category: 'Discovered',
              source: 'tier1_discovery'
            },
            videos: []
          });
        }
        formulaMatches.get(patternKey).videos.push(outlier);
        tier1Matched++;
      }
    }
    console.log(`[formula-detector] Tier 1 pass: ${tier1Matched} additional matches from ${DISCOVERED_PATTERNS.length} discovered patterns`);
  }

  const results = [];
  for (const [id, data] of formulaMatches) {
    // Minimum thresholds: need enough data to be a real formula
    if (data.videos.length < 5) continue;
    
    const channels = new Set(data.videos.map(v => v.channel_id));
    if (channels.size < 3) continue; // Must appear across 3+ channels
    
    const niches = new Set(data.videos.map(v => v.niche).filter(Boolean));
    const avgMultiplier = data.videos.reduce((sum, v) => sum + v.multiplier, 0) / data.videos.length;

    // Score: emphasize cross-channel proof
    const multNorm = Math.min(avgMultiplier / 50, 1) * 100;
    const videoNorm = Math.min(data.videos.length / 20, 1) * 100;
    const channelNorm = Math.min(channels.size / 10, 1) * 100;
    const nicheNorm = Math.min(niches.size / 5, 1) * 100;
    const bestScore = (multNorm * 0.15) + (videoNorm * 0.2) + (channelNorm * 0.35) + (nicheNorm * 0.3);

    // Single-channel penalty
    const channelCounts = {};
    data.videos.forEach(v => { channelCounts[v.channel_id] = (channelCounts[v.channel_id] || 0) + 1; });
    const maxChannelShare = Math.max(...Object.values(channelCounts)) / data.videos.length;
    const singleChannelPenalty = channels.size === 1 ? 0.6 : (maxChannelShare >= 0.8 ? 0.75 : 1.0);

    // Dominant-creator penalty: penalize when one creator dominates >40% of matches
    const maxChannelVideos = Math.max(...Object.values(channelCounts));
    const dominanceRatio = maxChannelVideos / data.videos.length;
    const dominancePenalty = dominanceRatio > 0.4 ? (1 - (dominanceRatio - 0.4)) : 1.0;

    let finalBestScore = Math.round(bestScore * singleChannelPenalty * dominancePenalty * 10) / 10;

    // Broad pattern demotion: generic single-keyword patterns get 0.5× score
    if (data.formula.broad) finalBestScore *= 0.5;

    // Top video by views
    const topByViews = [...data.videos].sort((a, b) => b.views - a.views)[0];
    const topVideo = topByViews ? {
      title: topByViews.title,
      video_id: topByViews.video_id,
      channel_name: topByViews.channel_name,
      views: topByViews.views,
      multiplier: Math.round(topByViews.multiplier * 10) / 10,
      thumbnail_url: topByViews.thumbnail_url || `https://i.ytimg.com/vi/${topByViews.video_id}/hqdefault.jpg`
    } : null;

    // Confidence
    const confidence = calculateConfidenceScore(niches.size, channels.size, data.videos.length, data.videos.map(v => v.multiplier));

    const category = data.formula.category;

    // Size breakdown
    let sizeBreakdown = null;
    if (channelData) {
      const tierStats = new Map();
      for (const video of data.videos) {
        const channelInfo = channelData.get(video.channel_id);
        if (!channelInfo || typeof channelInfo.subscriber_count !== 'number') continue;
        const tier = getChannelSizeTier(channelInfo.subscriber_count);
        if (!tierStats.has(tier)) tierStats.set(tier, { videos: [], totalMultiplier: 0 });
        const stats = tierStats.get(tier);
        stats.videos.push(video);
        stats.totalMultiplier += video.multiplier;
      }
      const tierOrder = ['Under 10K', '10K-100K', '100K-500K', '500K-1M', '1M+'];
      sizeBreakdown = tierOrder
        .filter(tier => tierStats.has(tier))
        .map(tier => {
          const stats = tierStats.get(tier);
          return { tier, video_count: stats.videos.length, avg_multiplier: Math.round((stats.totalMultiplier / stats.videos.length) * 100) / 100 };
        });
    }

    // Examples sorted by multiplier
    const examples = data.videos
      .sort((a, b) => b.multiplier - a.multiplier)
      .map(v => ({
        title: v.title,
        video_id: v.video_id,
        channel_name: v.channel_name,
        channel_id: v.channel_id,
        multiplier: Math.round(v.multiplier * 10) / 10,
        views: v.views,
        published_at: v.published_at,
        subscriber_count: v.subscriber_count || null,
        punch_score: v.punch_score != null ? Math.round(v.punch_score * 10) / 10 : null
      }));

    let rankingScore = avgMultiplier;
    if (channels.size === 1) rankingScore *= 0.5;

    results.push({
      formula_template: data.formula.name,
      category,
      top_video: topVideo,
      slot_types: [],
      channel_count: channels.size,
      video_count: data.videos.length,
      avg_multiplier: Math.round(avgMultiplier * 100) / 100,
      ranking_score: Math.round(rankingScore * 100) / 100,
      best_score: finalBestScore,
      fluke_flag: null,
      avg_punch_score: null,
      niches: Array.from(niches),
      example_titles: examples,
      confidence_score: confidence.score,
      confidence_label: confidence.label,
      size_breakdown: sizeBreakdown,
    });
  }

  // Sort by best_score desc
  results.sort((a, b) => b.best_score - a.best_score);

  console.log(`[formula-detector] Matched ${results.length} formulas from ${englishOutliers.length} English outliers`);
  return results;
}

/**
 * Calculate confidence score for a formula based on:
 * - Cross-niche reach (niches.length): 1 = low, 2-3 = moderate, 4+ = high
 * - Channel count: 1-2 = low, 3-5 = moderate, 6+ = high
 * - Video count: 2-3 = low, 4-8 = moderate, 9+ = high
 * - Multiplier consistency: low std deviation = more reliable
 * 
 * @param {number} nicheCount - Number of niches this formula appears in
 * @param {number} channelCount - Number of channels using this formula
 * @param {number} videoCount - Number of videos matching this formula
 * @param {Array<number>} multipliers - Array of multiplier values
 * @returns {Object} - { score: number, label: string }
 */
function calculateConfidenceScore(nicheCount, channelCount, videoCount, multipliers) {
  // Component scores (0-3 scale each)
  let nicheScore = 0;
  if (nicheCount >= 4) nicheScore = 3;
  else if (nicheCount >= 2) nicheScore = 2;
  else nicheScore = 1;
  
  let channelScore = 0;
  if (channelCount >= 6) channelScore = 3;
  else if (channelCount >= 3) channelScore = 2;
  else channelScore = 1;
  
  let videoScore = 0;
  if (videoCount >= 9) videoScore = 3;
  else if (videoCount >= 4) videoScore = 2;
  else videoScore = 1;
  
  // Consistency score (0-3 scale based on coefficient of variation)
  let consistencyScore = 0;
  if (multipliers.length >= 2) {
    const mean = multipliers.reduce((sum, val) => sum + val, 0) / multipliers.length;
    const variance = multipliers.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / multipliers.length;
    const stdDev = Math.sqrt(variance);
    const coefficientOfVariation = mean > 0 ? stdDev / mean : 1;
    
    // Lower CV = more consistent = higher score
    if (coefficientOfVariation < 0.3) consistencyScore = 3;      // Very consistent
    else if (coefficientOfVariation < 0.5) consistencyScore = 2; // Moderate consistency
    else if (coefficientOfVariation < 0.7) consistencyScore = 1; // Some consistency
    else consistencyScore = 0;                                    // High variance
  } else {
    consistencyScore = 1; // Default for single video
  }
  
  // Weighted average: niches and channels matter most, then videos, then consistency
  const weights = {
    niche: 0.35,
    channel: 0.35,
    video: 0.20,
    consistency: 0.10
  };
  
  const weightedScore = 
    (nicheScore * weights.niche) +
    (channelScore * weights.channel) +
    (videoScore * weights.video) +
    (consistencyScore * weights.consistency);
  
  // Scale to 0-10
  const finalScore = Math.round((weightedScore / 3) * 10 * 10) / 10;
  
  // Map to label
  let label = '🧪 Emerging';
  let emoji = '🧪';
  if (finalScore >= 7) {
    label = 'High Confidence';
    emoji = '⭐';
  } else if (finalScore >= 4) {
    label = 'Moderate';
    emoji = '📊';
  } else {
    label = 'Emerging';
    emoji = '🧪';
  }
  
  return {
    score: finalScore,
    label: `${emoji} ${label}`
  };
}

/**
 * Save formula snapshot data for trend tracking
 * @param {Array} formulas - Array of formula objects from detectFormulas
 */
function saveFormulaSnapshot(formulas) {
  const { getScannerDb } = require('./outlierEngine');
  const db = getScannerDb();
  
  if (!db) {
    console.error('[formulaDetector] Cannot save snapshot: outlier-scanner.db not available');
    return;
  }
  
  const stmt = db.prepare(`
    INSERT INTO formula_snapshots (
      formula_template, 
      video_count, 
      channel_count, 
      avg_multiplier, 
      avg_punch_score
    ) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(formula_template, snapshot_date) DO NOTHING
  `);
  
  const saveMany = db.transaction((items) => {
    for (const formula of items) {
      try {
        stmt.run(
          formula.formula_template || formula.template,
          formula.video_count || 0,
          formula.channel_count || 0,
          formula.avg_multiplier || 0,
          formula.avg_punch_score || 0
        );
      } catch (err) {
        // Ignore duplicate entries (same formula on same day)
        if (!err.message.includes('UNIQUE constraint')) {
          console.error(`[formulaDetector] Error saving snapshot for ${formula.template}:`, err.message);
        }
      }
    }
  });
  
  try {
    saveMany(formulas);
    console.log(`[formulaDetector] Saved ${formulas.length} formula snapshots`);
  } catch (err) {
    console.error('[formulaDetector] Error saving formula snapshots:', err.message);
  }
}

/**
 * Persist formula results to patterns + cross_niche_patterns tables.
 * Call after detectFormulas() to keep the DB in sync.
 * @param {Array} formulas - Array of formula objects from detectFormulas
 */
function persistFormulasToDb(formulas) {
  const Database = require('better-sqlite3');
  const path = require('path');
  const dbPath = path.join(__dirname, '..', 'data', 'outlier-scanner.db');
  
  let db;
  try {
    db = new Database(dbPath);
  } catch (err) {
    console.error('[formulaDetector] Cannot open DB for persist:', err.message);
    return { patterns: 0, crossNiche: 0 };
  }
  
  let patternsCount = 0;
  let crossNicheCount = 0;
  
  const upsertPattern = db.prepare(`
    INSERT INTO patterns (pattern_type, pattern_value, total_occurrences, avg_multiplier, niches_seen_in, is_cross_niche, velocity_30d, status)
    VALUES (@type, @value, @occurrences, @avg_mult, @niches_json, @is_cross, @velocity, 'active')
    ON CONFLICT(pattern_type, pattern_value) DO UPDATE SET
      total_occurrences = @occurrences,
      avg_multiplier = @avg_mult,
      niches_seen_in = @niches_json,
      is_cross_niche = @is_cross,
      velocity_30d = @velocity,
      last_seen_at = datetime('now')
  `);
  
  const insertCrossNiche = db.prepare(`
    INSERT INTO cross_niche_patterns (pattern_id, outlier_ids, niches, niche_count, avg_multiplier)
    VALUES (@pattern_id, @outlier_ids, @niches, @niche_count, @avg_mult)
  `);
  
  const persist = db.transaction((items) => {
    // Clear old cross_niche entries (we rebuild each time)
    db.prepare('DELETE FROM cross_niche_patterns').run();
    
    for (const formula of items) {
      const niches = formula.niches || [];
      const isCrossNiche = niches.length >= 2 ? 1 : 0;
      const category = formula.category || 'General';
      
      const info = upsertPattern.run({
        type: category,
        value: formula.formula_template || formula.template || '',
        occurrences: formula.video_count || 0,
        avg_mult: formula.avg_multiplier || 0,
        niches_json: JSON.stringify(niches),
        is_cross: isCrossNiche,
        velocity: formula.video_count || 0, // approximate
      });
      patternsCount++;
      
      // If cross-niche, also write to cross_niche_patterns
      if (isCrossNiche) {
        const patternId = db.prepare('SELECT id FROM patterns WHERE pattern_type = ? AND pattern_value = ?')
          .get(category, formula.formula_template || formula.template || '');
        
        if (patternId) {
          const outlierIds = (formula.example_titles || []).slice(0, 50).map(e => e.video_id).filter(Boolean);
          insertCrossNiche.run({
            pattern_id: patternId.id,
            outlier_ids: JSON.stringify(outlierIds),
            niches: JSON.stringify(niches),
            niche_count: niches.length,
            avg_mult: formula.avg_multiplier || 0,
          });
          crossNicheCount++;
        }
      }
    }
  });
  
  try {
    persist(formulas);
    console.log(`[formulaDetector] Persisted ${patternsCount} patterns, ${crossNicheCount} cross-niche to DB`);
  } catch (err) {
    console.error('[formulaDetector] Persist error:', err.message);
  }
  
  try { db.close(); } catch {}
  return { patterns: patternsCount, crossNiche: crossNicheCount };
}

module.exports = {
  detectFormulas,
  initializeTier1Patterns,
  matchTier1Pattern,
  normalizeTitle,
  clusterSimilarTitles,
  mergeCrossChannel,
  deduplicateFormulas,
  calculateConfidenceScore,
  getChannelSizeTier,
  categorizeFormula,
  extractSlotTypes,
  getStructuralWords,
  saveFormulaSnapshot,
  persistFormulasToDb,
  TITLE_FORMULAS,
};
