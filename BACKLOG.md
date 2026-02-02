# YouTube Title Analyzer - Backlog

## ✅ Dev: Add noreferrer to external _blank links (COMPLETED 2026-02-02)
**Feature:** Add rel="noreferrer" alongside rel="noopener" on external target="_blank" links to prevent leaking referrer info and improve privacy.

**Implementation:** Updated public/app.js instances of YouTube watch links to include rel="noopener noreferrer". Committed locally (no push).


## 🛠️ Quick Win: Accessibility — Theme Toggle aria-label (ADDED 2026-02-02)
**Feature:** Add aria-label to theme toggle button to improve screen reader accessibility.

**Why:** Theme toggle had a title but lacked an aria-label, which helps assistive tech announce the button purpose clearly.

**Implementation:**
- Added aria-label="Toggle theme (light or dark)" to the theme-toggle button in public/index.html
- Committed locally. No remote push.

**Status:** ✅ Completed


## ✅ Scorer: Panel Search Filter 🔍 (COMPLETED 2026-02-01)
**Feature:** Quick search/filter to find analysis panels by name — navigate 30+ panels instantly

**Problem:** The Scorer tab now has 30+ collapsible analysis panels. After scoring a title, users must scroll through all panels to find the specific analysis they need. While Panel Favorites Quick Bar helps with frequently-used panels, and Command Palette allows navigation, users need a visual, inline way to filter and find panels without leaving the Scorer context.

**What makes this different:**
- Panel Favorites Quick Bar: Shows PINNED panels only (user must configure)
- Command Palette: Requires keyboard shortcut and typing command (⌘K → "Go to...")
- Quick Insights Bar: Shows FINDINGS from panels (not navigation-focused)
- This: Inline search input that FILTERS visible panels in real-time

**Implementation:**
- ✅ New search input below Panel Favorites Bar (always visible when panels exist)
- ✅ As user types, filter panels by name match (case-insensitive)
- ✅ Hide non-matching panels with smooth animation
- ✅ Show count: "X of Y panels" with matching highlighted
- ✅ Enter key to expand and scroll to first matching panel
- ✅ Clear button (✕) to reset filter and show all panels
- ✅ Keyboard support: Escape to clear, Enter to expand first match
- ✅ Auto-focus on keyboard shortcut (⌘⇧P)
- ✅ Command Palette integration (⌘K → "Panel Search", "Clear Panel Filter")
- ✅ Mobile responsive design (full-width on small screens)
- ✅ Dark mode support
- ✅ Blue gradient theme styling matching search context

**Why this matters:**
- 30+ panels is overwhelming — users need fast navigation
- Visual filtering is more intuitive than remembering panel names
- Stays in context (no modal or palette to open)
- Helps users discover panels they might not know exist
- Complements existing navigation tools (Favorites, Command Palette)
- Power users can quickly jump to specific analysis sections

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Recent Titles Quick Picker 📜 (COMPLETED 2026-02-01)
**Feature:** Quickly load recently scored titles with one click — faster iteration workflow!

**Problem:** Users iterate on titles frequently but have no quick way to reload recent titles. They must either:
- Open Score History panel and scroll/search
- Use Déjà Vu detection (which shows similarity, not quick load)
- Check Clipboard History (only works if they copied titles)

Users need instant access to their last 5 scored titles without navigating away from the main scoring area.

**What makes this different:**
- Score History: Full panel with search/filter (requires opening, scrolling)
- Déjà Vu Detector: Shows SIMILAR titles (not recent ones)
- Clipboard History: Only shows COPIED titles
- This: One-click access to last 5 SCORED titles directly from input area

**Implementation:**
- ✅ New "📜" button in title input controls area (next to voice input)
- ✅ Badge showing count of recent titles (up to 5)
- ✅ Dropdown panel with recent titles list:
  - ✅ Score badge with grade-based coloring (gold A+, green A, blue B, etc.)
  - ✅ Title text (truncated to 2 lines)
  - ✅ Time ago indicator (just now, 2m ago, 1h ago, etc.)
  - ✅ Character count
- ✅ Click any item to instantly load it into scorer
- ✅ Auto-closes dropdown after selection
- ✅ Shows toast confirmation on load
- ✅ Deduplicates titles (shows unique recent, not repeated scores)
- ✅ Empty state when no titles scored yet
- ✅ Purple gradient button styling matching app theme
- ✅ Dropdown uses popup-enter animation
- ✅ Click outside to close
- ✅ Close button (✕) in dropdown header
- ✅ Command Palette integration (⌘K → "Recent Titles Picker")
- ✅ Badge auto-updates when new titles are scored
- ✅ Mobile responsive design (full-width dropdown on small screens)
- ✅ Dark mode support via CSS variables

**Why this matters:**
- Faster iteration workflow — reload previous titles in one click
- No need to search or scroll through history
- Perfect for A/B testing and title refinement
- Reduces friction in the creative process
- Small but high-impact UX improvement for power users

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Similar Trending Titles 🔎 (COMPLETED 2026-02-01)
**Feature:** Find trending titles similar to yours — instant competitive intelligence without API calls!

**Problem:** Users score titles but don't know if similar titles are already in trending. While Market Scout searches ALL of YouTube (API heavy) and Competitor Overlap checks tracked channels only, there's no way to quickly see similar titles from currently loaded trending data. Users need to know:
- Are there similar topics already trending?
- What's the competition look like for my topic?
- Can I learn from how others titled similar content?

**What makes this different:**
- Market Scout: Searches ALL YouTube (uses API quota, broad competition)
- Competitor Overlap Detector: Checks only TRACKED channels (narrow scope)
- Topic Clusters: Groups by topic (not similarity to YOUR specific title)
- This: Finds titles similar to YOURS from already loaded trending data (no API calls!)

**Implementation:**
- ✅ Backend API: POST `/api/similar-trending` — calculates similarity against trending titles
- ✅ Jaccard similarity with keyword extraction (removes 60+ stop words)
- ✅ Bigram phrase matching for better context (weighted 40%)
- ✅ Combined similarity scoring (keywords 60% + bigrams 40%)
- ✅ Minimum 10% similarity threshold to filter noise
- ✅ Returns top 5 similar titles with:
  - ✅ Title text and channel name
  - ✅ View count (formatted)
  - ✅ Thumbnail preview
  - ✅ Similarity percentage
  - ✅ Matching keywords highlighted
- ✅ Auto-generated insights:
  - ✅ "Unique" message if no matches (you're exploring fresh territory)
  - ✅ Warning if high overlap (60%+) — consider differentiating
  - ✅ Market validation message for some matches
  - ✅ Average views of similar titles
  - ✅ Top performer highlight for standout videos
- ✅ New collapsible "🔎 Similar Trending Titles" panel in Scorer tab (after Trending Rank Preview)
- ✅ Stats row: Matches found, Top similarity %, Total searched
- ✅ Insights section with contextual tips
- ✅ Similar titles cards with:
  - ✅ Thumbnail preview
  - ✅ Title (click to use in Scorer)
  - ✅ Channel name and view count
  - ✅ Similarity badge (color-coded for high similarity)
  - ✅ Matching keywords chips
  - ✅ Quick actions: Use in Scorer (✨), Save to Swipe File (💾), Watch on YouTube (▶️)
- ✅ Badge in header updates: "— " (no data), "X found", "Unique!" (no matches)
- ✅ Auto-triggers when title is scored
- ✅ Works with already loaded trending data (NO additional API calls!)
- ✅ Command Palette integration (⌘K → "Similar Trending Titles", "Find Similar in Trending")
- ✅ Green/blue gradient theme styling
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Zero API cost — uses already loaded trending data
- Instant competitive intelligence for your specific topic
- Helps identify if you're entering crowded or fresh territory
- Shows what's working for similar topics (view counts)
- Learn from how successful creators titled similar content
- Complements Market Scout (which is API-heavy) with a lightweight alternative

Priority: MEDIUM — **DONE**

---

## ✅ Trending: Live Template Extraction 📋 (COMPLETED 2026-02-01)
**Feature:** Extract reusable templates from top trending titles in real-time

**Problem:** Users have access to Niche Template Packs (static, pre-written) and Personal Winning Templates (from their own history), but they don't have easy access to TEMPLATES extracted from what's CURRENTLY TRENDING. The Formula Leaderboard shows which formulas work but doesn't provide ready-to-use templates with placeholders.

**What makes this different:**
- Niche Template Packs: Pre-written, static templates per niche
- Personal Winning Templates: Extracted from USER'S score history
- Title DNA Extractor: Extracts from ONE title at a time on-demand
- Formula Leaderboard: Shows patterns but not usable templates
- This: Auto-extracts templates from TOP trending titles RIGHT NOW

**Implementation:**
- ✅ Backend API: POST `/api/trending-templates` — analyzes top trending videos and extracts reusable templates
- ✅ Smart template extraction with placeholder detection:
  - ✅ Numbers → [NUMBER]
  - ✅ Money amounts → [MONEY]
  - ✅ Time references → [TIME]
  - ✅ Year references → [YEAR]
  - ✅ Topic nouns/brand names → [TOPIC]
  - ✅ Emojis → [EMOJI]
  - ✅ Power words → [POWER_WORD]
- ✅ Structure detection: how-to, question, challenge, comparison, listicle, general
- ✅ Pattern detection: number, timeframe, emoji, brackets, power-word
- ✅ Template quality scoring (high/medium/low) based on placeholder count and usability
- ✅ Relevance score (0-100) combining quality, patterns, and view count
- ✅ New "📋 Live Templates" button in Trending filter bar (cyan/teal gradient)
- ✅ Collapsible panel with:
  - ✅ Extract Templates button
  - ✅ Copy All button (exports all templates as markdown)
  - ✅ Summary stats: videos analyzed, templates found, high quality count, dominant structure
  - ✅ Auto-generated insights (trend, tip, info types)
  - ✅ Scrollable template grid
- ✅ Template card design:
  - ✅ Structure badge and pattern badges
  - ✅ Relevance score indicator
  - ✅ Template text with highlighted [PLACEHOLDER] markers
  - ✅ Source info (channel name, view count)
  - ✅ Actionable tips based on structure type
  - ✅ Quick actions: Use (loads into Scorer), Copy, Save to My Templates
- ✅ "Use" action auto-selects first placeholder for easy replacement
- ✅ "Save" action adds template to My Templates collection
- ✅ Command Palette integration (⌘K → "Live Templates", "Extract Live Templates")
- ✅ CSS styling with cyan/teal gradient theme
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Provides REAL-TIME templates from what's working RIGHT NOW
- Updates every time trending data is loaded
- Bridges the gap between seeing trending patterns and using them
- Ready-to-use templates with clear placeholders reduce friction
- Complements existing template features with live, dynamic content

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Title Creativity Sparks ✨ (COMPLETED 2026-02-01)
**Feature:** Random creative prompts and constraints to spark title ideas when you're stuck

**Problem:** Writer's block is real. Sometimes you know your topic but can't think of a compelling angle. The Title Brainstormer generates full titles automatically, but sometimes you want PROMPTS to spark YOUR OWN creativity, not AI-generated titles. Brain Dump Mode is for freeform writing. This fills the gap with creative CONSTRAINTS.

**What makes this different:**
- Title Brainstormer: Generates FULL titles automatically
- Brain Dump Mode: Freeform writing space (no structure)
- Title Templates: Provides specific STRUCTURES to fill in
- This: Provides creative CONSTRAINTS and PROMPTS to spark your own thinking

**Implementation:**
- ✅ Backend API: GET `/api/creativity-sparks` — returns random creative prompts
- ✅ 6 prompt categories with 62 total prompts:
  - ✅ Format (12): "Try a 'Why I Stopped' format", "Use a numbered listicle with odd number"
  - ✅ Constraint (10): "Include a specific number under 10", "Use exactly 40-50 characters"
  - ✅ Angle (10): "Approach from a beginner's view", "Take the contrarian position"
  - ✅ Emotion (10): "Evoke curiosity about a secret", "Create urgency with a deadline"
  - ✅ Hook (10): "Start with 'I was wrong about...'", "Use 'Here's why...' opener"
  - ✅ Challenge (10): "Combine two unrelated things", "Add stakes or consequences"
- ✅ Three difficulty levels:
  - ✅ Easy: Single constraint
  - ✅ Medium: 2 constraints to combine
  - ✅ Hard: 3 constraints for maximum creative challenge
- ✅ Each prompt includes: category emoji, prompt text, example title, practical tip
- ✅ Combined challenges at medium/hard show merged constraint text
- ✅ "✨ Sparks" button in Scorer tab actions section
- ✅ Modal interface with:
  - ✅ Difficulty selector (Easy/Medium/Hard buttons)
  - ✅ Category filter dropdown
  - ✅ Refresh button for new sparks
  - ✅ Shuffle button for complete randomization
  - ✅ 3 spark cards per load
- ✅ Spark card actions:
  - ✅ "Use Example" loads example into Scorer with placeholder selection
  - ✅ "Copy Prompt" exports full prompt to clipboard
- ✅ Keyboard shortcut: ⌘⇧K to toggle modal
- ✅ Command Palette integration (⌘K → "Creativity Sparks", "Spark Ideas", "Creative Prompts", "Shuffle Sparks")
- ✅ Purple/pink gradient theme with sparkle animations
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Limitations spark creativity (research-backed)
- Different from existing tools that generate FOR you
- Helps overcome writer's block with structured prompts
- Nearly infinite combinations from 62 prompts × 3 difficulties
- Teaches creative title-writing approaches through constraints

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Title Confidence & Variance Analyzer 🎲 (COMPLETED 2026-02-01)
**Feature:** Understand how reliable your title score is — distinguish between trustworthy predictions and uncertain ones

**Problem:** Users see a score like "78" but don't know how reliable that prediction is. A score of 78 for a title that closely matches proven viral patterns is much more trustworthy than a 78 for an experimental, never-seen-before title structure. Users need to understand:
- Is this score based on familiar, proven patterns?
- How much variance should I expect in real performance?
- Is this a "safe bet" or a "risky experiment"?

**What makes this different:**
- Score Calculator Transparency: Shows HOW the score is calculated (mechanics)
- Title Test Audience: Shows HOW different personas would react (psychology)
- Psychology Deep Dive: Explains cognitive biases (WHY clicks happen)
- This: Shows HOW RELIABLE the score prediction is (confidence & variance)

**Implementation:**
- ✅ Backend API: POST `/api/confidence-variance` — analyzes prediction reliability
- ✅ Pattern Familiarity Score (0-100): How similar to known successful patterns?
  - ✅ Detects common viral patterns (How-To, Listicle, Question, Story, Challenge, etc.)
  - ✅ Matches against trending title structures
  - ✅ Checks for proven opening patterns
  - ✅ Identifies familiar word combinations
- ✅ Confidence Level classification:
  - ✅ High (70+% familiarity): "This title uses proven patterns. Score is very reliable."
  - ✅ Medium (40-69%): "Mix of familiar and novel elements. Score is moderately reliable."
  - ✅ Low (<40%): "Experimental title. Score is less predictable."
- ✅ Variance Range calculation:
  - ✅ High confidence = narrow range (+/- 5 points)
  - ✅ Medium confidence = moderate range (+/- 10 points)
  - ✅ Low confidence = wide range (+/- 15 points)
  - ✅ Display: "Expected range: 73-83" with visual bar
- ✅ Risk Category:
  - ✅ Conservative: Uses only proven, safe patterns
  - ✅ Moderate: Balanced mix of familiar and unique
  - ✅ Experimental: Novel approach, higher variance
  - ✅ Wildcard: Highly unconventional, unpredictable
- ✅ Familiar Patterns section showing which proven patterns were detected
- ✅ Novel Elements section showing what makes this title unique/risky
- ✅ Success probability estimation based on familiarity + trending alignment
- ✅ Recommendations:
  - ✅ For low confidence: "Add proven patterns to increase reliability"
  - ✅ For high confidence/low score: "Title is conventional but weak - try adding hooks"
  - ✅ For high confidence/high score: "Solid choice - this title should perform well"
- ✅ Visual components:
  - ✅ Confidence badge next to toggle (★★★ / ★★☆ / ★☆☆)
  - ✅ Variance range bar showing expected performance range
  - ✅ Risk spectrum slider (Conservative ← → Wildcard)
  - ✅ Familiar patterns badges with checkmarks
  - ✅ Novel elements with question marks
- ✅ Collapsible section in Scorer tab (after Complexity Analyzer)
- ✅ Real-time analysis (debounced 500ms on input, triggers on titleScored event)
- ✅ Command Palette integration (⌘K → "Confidence & Variance Analyzer", "Check Score Reliability")
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Helps creators make informed decisions about risk vs safety
- Experimental titles aren't BAD — but creators should know they're taking a risk
- Explains WHY some high-scoring titles might underperform (low confidence)
- Explains WHY some unconventional titles might overperform (high variance upside)
- Bridges the gap between "score" and "expected real-world performance"
- Educational: teaches which patterns are proven vs experimental

Priority: HIGH — **DONE**

---

## ✅ Scorer: Title Sentiment Analyzer 😊 (COMPLETED 2026-02-01)
**Feature:** Analyze the emotional sentiment and emotional arc of your title to understand how it will make viewers FEEL before they click

**Problem:** Users can analyze title patterns, psychology, and cognitive triggers, but they don't have a clear view of the overall EMOTIONAL SENTIMENT of their title. Different content types benefit from different sentiments:
- Drama/controversy works better with negative sentiment
- Tutorials work better with positive, encouraging sentiment
- Stories work with emotional arcs (negative → positive resolution)

**What makes this different:**
- Psychology Deep Dive: Explains cognitive biases (WHY clicks happen)
- Voice & Tone Analyzer: Measures formality/energy/warmth dimensions
- Title Energy Meter: Measures intensity level (1-10)
- This: Measures SENTIMENT polarity (negative ↔ positive) and EMOTIONAL ARC

**Implementation:**
- ✅ Backend API: POST `/api/sentiment-analyzer` — analyzes title sentiment
- ✅ Overall sentiment score (-100 to +100) displayed as visual meter
- ✅ Sentiment classification: Very Negative, Negative, Neutral, Positive, Very Positive
- ✅ Emotional arc detection:
  - Rising (negative → positive): "Problem → Solution" narrative
  - Falling (positive → negative): "Warning" narrative
  - Stable positive: Encouraging, tutorial-style
  - Stable negative: Drama, controversy
  - Mixed/neutral: Informational
- ✅ Word-by-word sentiment highlighting:
  - Green for positive words (amazing, best, perfect, success, win, love)
  - Red for negative words (problem, mistake, fail, wrong, terrible, never)
  - Gray for neutral words
- ✅ Sentiment lexicon with 200+ emotional words and scores
- ✅ Content type sentiment alignment recommendations:
  - Tutorial/How-To: Positive sentiment optimal
  - Drama/Story: Negative → Positive arc optimal
  - Review: Balanced/honest sentiment optimal
  - News: Neutral optimal
  - Challenge: Mixed emotions optimal
- ✅ Suggestions to adjust sentiment if misaligned with detected content type
- ✅ Alignment score indicator for content type (0-100%)
- ✅ Hover tooltips showing individual word sentiment scores
- ✅ Real-time analysis when title is scored
- ✅ Collapsible section in Scorer tab (between Burnout Detector and Content Safety)
- ✅ Command Palette integration (⌘K → "Sentiment Analyzer")
- ✅ Golden/amber gradient theme styling
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Emotional resonance drives clicks more than logic
- Different content benefits from different emotional tones
- Helps creators craft emotionally appropriate titles
- Complements existing psychology tools with sentiment-specific analysis
- Teaches creators about emotional impact of word choices

Priority: HIGH — **DONE**

---

## ✅ Scorer: Quick Insights Bar — Summary of all panels at a glance 📊 (COMPLETED 2026-02-01)
**Feature:** A compact insight bar showing key findings from all Scorer panels at a glance, helping users prioritize which panels to explore

**Problem:** The Scorer tab now has 30+ collapsible analysis panels. After scoring, users must open each panel individually to find actionable insights. This creates:
- Analysis paralysis — too many options
- Missed important insights — users skip panels with critical findings
- Slow workflow — expanding/collapsing panels to find what matters
- Cognitive overload — especially for new users

**What makes this different:**
- What's Next Guide: Recommends which FEATURES to use (meta-level)
- Score Story: Narrative about the SCORE itself (single paragraph)
- This: Shows FINDINGS from across ALL panels in one compact bar

**Implementation:**
- ✅ New "📊 Quick Insights" bar appears after scoring (between Score Story and detailed panels)
- ✅ Compact horizontal row of insight chips/badges
- ✅ Each chip shows: icon + key finding + panel name
- ✅ Click any chip to expand/scroll to that panel
- ✅ Dynamic updates as each analysis completes (Content Safety, Translation, Goals, etc.)
- ✅ Priority-based display — shows most critical insights first
- ✅ Color-coded by type: ⚠️ warnings (red), 💡 opportunities (amber), ✅ strengths (green), ℹ️ info (blue)
- ✅ Insights collected from:
  - Content Safety Scanner → "⚠️ 2 safety concerns"
  - Translation Quality Check → "🌍 3 translation issues"
  - Goal Optimizer → "🎯 92% Watch Time fit"
  - Auto-Improve → "⚡ +12 pts possible"
  - Burnout Detector → "🔥 Pattern overuse warning"
  - Complexity Analyzer → "🧩 Too complex (82)"
  - Context Optimizer → "📱 Mobile truncation risk"
  - Word Position Map → "📍 2 buried power words"
- ✅ Max 6 insights shown (most important), "Show all" button for rest
- ✅ Dismissible per session (remembers in sessionStorage)
- ✅ Collapsible with smooth animation
- ✅ Command Palette integration (⌘K → "Quick Insights Bar")
- ✅ Mobile responsive design (vertical stack on small screens)
- ✅ Dark mode support

**Why this matters:**
- Reduces decision fatigue — see what needs attention immediately
- Saves time — no need to open every panel to find issues
- Guides users to relevant panels — especially helpful for beginners
- Creates a "dashboard view" of title health at a glance
- Increases feature adoption — surfaces insights from panels users might skip

Priority: HIGH — **DONE**

---

## ✅ Trending: Emerging Topics Radar 🔭 (COMPLETED 2026-02-01)
**Feature:** Surface NEW topics appearing in trending for the first time — early mover opportunities!

**Problem:** Creators want to know when a NEW topic/trend is emerging before the market gets saturated. Existing features track patterns (How-To, Listicle), categories (Gaming, Tech), and individual videos, but don't detect when an entirely NEW SUBJECT appears in trending for the first time. Being early to a trending topic is a major competitive advantage.

**What makes this different:**
- Pattern Trends: tracks FORMAT patterns (emoji%, questions%) over time
- Keyword Spotlight: tracks USER-DEFINED keywords (you have to know what to search)
- Archive Compare: shows new/dropped individual VIDEOS between two dates
- Topic Clusters: groups by topic at a single point in time
- This: Automatically detects NEW TOPICS that weren't in previous trending archives

**Implementation:**
- ✅ Backend API: POST `/api/emerging-topics` — compares current trending against 7 days of archived data
- ✅ Topic extraction: pulls keywords and bigrams from titles (filters stop words, common terms)
- ✅ Historical tracking: builds frequency map of topics across all archived days
- ✅ Three detection categories:
  - **🆕 Brand New** — topics appearing for the FIRST TIME ever (highest opportunity)
  - **🔄 Returning** — topics that disappeared but are back (renewed interest)
  - **📈 Surging** — topics with 2x+ frequency vs historical average (momentum building)
- ✅ Opportunity Score (0-100) based on: newness, video count, velocity, surge ratio
- ✅ New "🔭 Emerging" button in Trending filter bar (purple gradient)
- ✅ Collapsible Emerging Topics panel with:
  - Summary stats: archive days, brand new count, returning count, surging count
  - Insights section: opportunity alerts, trend notifications, data quality tips
  - Three topic sections (New/Returning/Surging) each showing:
    - Topic name with type badge
    - Stats: video count, avg views, velocity
    - Opportunity bar with percentage
    - Insight explaining why this is an opportunity
    - Example videos (click to load in Scorer)
- ✅ For returning topics: shows days since last seen
- ✅ For surging topics: shows surge ratio (e.g., "3.2x vs usual")
- ✅ Command Palette integration (⌘K → "Emerging Topics Radar", "Find New Topics", "Scan Emerging Topics")
- ✅ Achievement tracking integration
- ✅ Purple gradient theme styling
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- First-mover advantage is HUGE on YouTube — being early to a topic means less competition
- Automated detection finds opportunities you might miss
- "Returning" topics indicate renewed interest — ride the wave early
- "Surging" topics show momentum building — get in before saturation
- Uses existing archive data to provide historical context
- Different from all existing features — fills a genuine gap

Priority: HIGH — **DONE**

---

## ✅ Analysis: Category Trend Timeline 📊 (COMPLETED 2026-02-01)
**Feature:** Track which YouTube categories dominate trending over time to identify macro algorithm shifts

**Problem:** Creators want to know if their category is rising or falling in YouTube's trending algorithm. Existing features compare patterns WITHIN categories or across regions at a point in time, but don't show how CATEGORY POPULARITY itself changes over time. "Is Gaming taking over trending?" "Is Education on the rise?" — these questions can't be answered with current tools.

**What makes this different:**
- Category Pattern Comparison: compares patterns BETWEEN categories at a point in time
- Pattern History Tracker: tracks patterns (emoji%, questions%) over time
- This: tracks CATEGORY REPRESENTATION in trending over time

**Implementation:**
- ✅ Backend API: POST `/api/category-timeline` — aggregates archive data by category
- ✅ Requires archive data (minimum 3 days, recommended 7+ days)
- ✅ Extract category from each archived video (updated archive save to include categoryId)
- ✅ Calculate category representation % for each archived day
- ✅ New panel in Analysis tab: "📊 Category Trend Timeline"
- ✅ Time range selector: 7 days, 14 days, 30 days (based on available archives)
- ✅ Summary stats: archives analyzed, dominant category, rising/falling counts
- ✅ SVG multi-line chart visualization:
  - X-axis: dates
  - Y-axis: % of trending (0-100%)
  - Multi-line chart with area fills showing top 6 categories
  - Color-coded categories with legend
- ✅ Category cards showing:
  - Current % of trending
  - Change from start of period (e.g., "+8%", "-5%")
  - Trend direction badge (📈 Rising, 📉 Falling, ➡️ Stable)
  - Mini sparkline for quick visualization
  - Average percentage and volatility tracking
- ✅ Rising/Falling categories sections:
  - "📈 Rising Categories" — categories with 5%+ increase
  - "📉 Falling Categories" — categories with 5%+ decrease
- ✅ Insights section with auto-generated observations:
  - Dominant category insight
  - Rising category alerts
  - Falling category warnings
  - Volatility detection
  - Data quality tips
- ✅ Command Palette integration (⌘K → "Category Trend Timeline")
- ✅ Mobile responsive design
- ✅ Dark mode support
- ✅ Green gradient theme matching other Analysis features

**Why this matters:**
- Helps creators understand macro algorithm shifts
- Timing strategy: know when YOUR category is getting more/less trending exposure
- Cross-category opportunities: notice rising categories early
- Different signal than pattern tracking — this is about what CONTENT TYPES YouTube is promoting

Priority: HIGH — **DONE**

---

## ✅ Trending: Archive Search 🔍 (COMPLETED 2026-02-01)
**Feature:** Full-text search across ALL archived trending snapshots to find titles you remember seeing

**Problem:** The Archive feature saves daily trending snapshots, but there's no way to search across them. Users who archive daily end up with lots of valuable historical data but no way to find specific titles. "I remember seeing a great title about X a few weeks ago" becomes an impossible task without manually checking each archive date.

**What makes this different:**
- Archive Panel: Browse by DATE (single day at a time)
- Archive Compare: Compare TWO dates side-by-side
- Archive Search: Search across ALL archives at once by keyword/title

**Implementation:**
- ✅ Backend API: POST `/api/archive/search` — full-text search across all archive JSON files
- ✅ Multi-term search (all terms must match in title or channel)
- ✅ Deduplication across archives (same title from multiple dates shows once, newest)
- ✅ Search highlights matching terms in results (bold/colored)
- ✅ Result data includes: title, channel, views, thumbnail, archive date found
- ✅ Date range info showing oldest and newest archive searched
- ✅ New search input in Archive panel controls section
- ✅ Search results panel with:
  - Query display with result count
  - Archives searched count and date range info
  - Scrollable results list (max 50)
  - Thumbnail preview per result
  - Channel name and view count
  - Archive date badge showing when title was found
  - Quick actions: Analyze in Scorer (✨), Copy (📋), Save to Swipe File (💾), Watch on YouTube (▶️)
- ✅ Click any title to load in Scorer for full analysis
- ✅ Empty state with guidance
- ✅ Loading state with spinner
- ✅ Enter key to search
- ✅ Close button to dismiss results
- ✅ Command Palette integration (⌘K → "Search Archives")
- ✅ Purple gradient styling matching Archive panel theme
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Unlocks the value of archived data — no more "I know I saw that title somewhere"
- Find inspiration from past trending titles quickly
- Research how specific topics/keywords have trended over time
- Rediscover great titles worth studying
- Makes the Archive feature significantly more useful

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Word Impact Analyzer 🎯 (COMPLETED 2026-02-01)
**Feature:** See the specific point contribution of each word in your title — understand exactly which words are helping or hurting your score

**Problem:** Users see an overall score and general suggestions, but don't know which specific WORDS are driving the score up or down. Title Anatomy categorizes words by type (hook, subject, etc.) and Word Swap offers alternatives, but neither shows the actual POINT VALUE each word contributes. Users need granular, word-level feedback to understand exactly what to change.

**What makes this different:**
- Title Anatomy: Categorizes words by TYPE (hook, subject, emotion, etc.)
- Word Swap: Offers ALTERNATIVES for words
- Word Impact Analyzer: Shows the POINT VALUE of each word

**Implementation:**
- ✅ Backend API: POST `/api/word-impact` — analyzes each word's contribution to the score
- ✅ Word-by-word scoring breakdown:
  - Power words: +2-5 pts each (depending on word strength: secret, revealed, truth = +5; ultimate, amazing = +3)
  - Numbers: +2-4 pts (small specific numbers like 7 = +4, large numbers = +2)
  - Years: +3 pts (temporal relevance)
  - Question words (how, what, why): +2-3 pts
  - Hook words (secret, revealed, truth): +4-5 pts
  - Personal pronouns (I, my, you, your): +2 pts
  - Generic/filler words (the, a, an): 0 pts
  - Weak verbs (is, was, be): -1 pt
  - Vague words (stuff, things, something): -1 to -2 pts
  - Weak intensifiers (very, really, just): -1 pt
- ✅ New collapsible panel in Scorer tab: "🎯 Word Impact"
- ✅ Visual word display with color-coded impact indicators:
  - Green glow for high-impact words (+3 or more)
  - Light green for moderate positive (+1 to +2)
  - Gray for neutral (0)
  - Red for negative
- ✅ Point value badge on each word showing exact contribution
- ✅ Hover tooltip on each word showing:
  - Category (power word, hook, filler, etc.)
  - Detailed reason why it has this impact
  - Better alternatives with click-to-apply (for weak words)
- ✅ Summary stats: total positive points, total negative points, net contribution
- ✅ "💪 High Impact Words" section highlighting your strongest words
- ✅ "⚠️ Weak Spots" section identifying words that could be improved
- ✅ Click weak spots to see alternatives popup with one-click replacement
- ✅ Auto-generated insights based on analysis (success, warning, tip types)
- ✅ Legend showing impact tier colors
- ✅ Real-time analysis updates as you type (debounced 500ms)
- ✅ Command Palette integration (⌘K → "Word Impact Analyzer")
- ✅ Orange gradient styling theme
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Provides granular, word-level feedback instead of general suggestions
- Helps users understand EXACTLY which words to keep and which to change
- Educational: teaches word-level scoring psychology
- Faster iteration: click weak words → see alternatives → apply changes
- Builds title-writing intuition at the word level

Priority: HIGH — **DONE**

---

## ✅ Analysis: Niche Publishing Times 🎯 (COMPLETED 2026-02-01)
**Feature:** Compare publish times across YouTube categories to find optimal posting time for YOUR niche

**Problem:** Peak Publishing Times shows when trending videos are published overall, but different niches have different optimal posting times. Gaming uploads might peak in evenings while Education peaks midday. Creators need niche-specific timing guidance.

**Implementation:**
- ✅ New section in Analysis tab: "🎯 Niche Publishing Times"
- ✅ Category selector with 10 key YouTube categories (Gaming, Tech, Education, Entertainment, Cooking, Sports, Music, People, News, Comedy)
- ✅ Select 1-5 categories to compare side-by-side
- ✅ Backend API: POST `/api/niche-publish-times` — fetches trending for each selected category
- ✅ Summary stats: total videos analyzed, most active category, golden slot, weekend percentage
- ✅ Category comparison cards showing:
  - Top 3 best time slots per category with percentages
  - Day distribution visualization (Mon-Sun bar chart)
  - Video count per category
- ✅ Strategic insights generated based on comparison:
  - Which category is most active
  - Weekend vs weekday differences between categories
  - Morning vs evening peak differences
  - General timing tips
- ✅ Best slot summary showing optimal time for each category
- ✅ Demo mode with sample data when no API key
- ✅ Command Palette integration (⌘K → "Niche Publishing Times")
- ✅ CSS styling with purple/pink gradient theme
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Different niches have different viewer behavior and upload patterns
- Helps creators time uploads for THEIR specific category
- Extends Peak Publishing Times with category-level granularity
- Strategic insights show cross-category timing differences
- Answers "When should I post for MY type of content?"

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Success Pattern Learning 🧠 (COMPLETED 2026-02-01)
**Feature:** Learn from YOUR successful published titles and apply those patterns to future scoring

**Problem:** The Published Titles Tracker shows performance stats, but doesn't extract actionable insights. Pattern Coach compares to trending (what works for EVERYONE), but not what works for YOU specifically. Creators need personalized pattern recommendations based on their own track record.

**What makes this different:**
- Pattern Coach: compares YOUR patterns to TRENDING patterns (what's popular now)
- Success Pattern Learning: compares YOUR current title to YOUR SUCCESSFUL titles (what works for YOU)

**Implementation:**
- ✅ Backend API: POST `/api/success-patterns` — analyzes published titles with Viral/Excellent performance tiers
- ✅ Extract patterns from successful titles: question %, numbers %, emojis %, how-to %, brackets %, CAPS %, average length, power word usage, opening patterns
- ✅ Calculate "Success Profile" showing patterns correlated with your best performers
- ✅ Minimum 3 successful published titles (Viral or Excellent tier) required for analysis
- ✅ New collapsible panel in Scorer tab: "🧠 Your Success Patterns"
- ✅ Success Profile visualization showing:
  - Your winning patterns (what successful titles had in common)
  - Pattern strength bars (how consistently each pattern appears in winners)
  - Sample successful titles for reference
- ✅ "Personal Match Score" (0-100) comparing current title to your success profile
- ✅ Visual match indicator on scoring: "82% match to your winning formula"
- ✅ Specific recommendations: "Your Viral titles used numbers 90% of the time — add a specific number!"
- ✅ "Apply Success Pattern" suggestions with one-click apply
- ✅ Empty state guiding users to track more published titles
- ✅ Command Palette integration (⌘K → "Success Patterns", "My Winning Formula")
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Creates a true learning feedback loop between publishing and future title creation
- Personalized insights based on YOUR audience and niche (not generic trending data)
- Helps creators replicate their own successes
- Builds on existing Published Titles Tracker feature
- Answers "What patterns work for ME specifically?"

Priority: HIGH — **DONE**

---

## ✅ Scorer: Niche Score Benchmarks 📊 (COMPLETED 2026-01-31)
**Feature:** Show what scores are typical/excellent for different YouTube niches — adds crucial context to your score

**Problem:** Currently, a score of 72 has no context. Is that good? Bad? It depends on the niche! Educational content has different title conventions than Gaming. Users need to know how their score compares to others in their specific niche.

**Implementation:**
- ✅ Backend API: POST `/api/niche-benchmarks` analyzes trending by category
- ✅ Fetch and score trending titles for each YouTube category (6 key categories sampled)
- ✅ Calculate score percentiles per niche (25th, 50th, 75th, 90th)
- ✅ 15 YouTube categories supported with their benchmark data
- ✅ New collapsible section in Scorer tab after scoring: "📊 Niche Benchmarks"
- ✅ Niche selector dropdown to pick your content category
- ✅ Visual percentile gauge showing where your score lands (color-coded by tier)
- ✅ Contextual message: "Your 72 is in the top 30% for Education titles!"
- ✅ Benchmark comparison table showing your score vs category median, top 25%, top 10%
- ✅ Niche-specific tips for improvement based on what works in that category (top patterns shown)
- ✅ "How does this compare across niches?" table view with position badges
- ✅ Cache benchmarks for 24 hours to reduce API calls
- ✅ Persist selected niche preference in localStorage
- ✅ Achievement: "Benchmark Beater" (score above 75th percentile in any niche, 25 points)
- ✅ Command Palette integration (⌘K → "Niche Benchmarks", "Set My Niche")
- ✅ Demo mode fallback when API key unavailable
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Adds crucial context to raw scores — a 70 might be great for Education but below average for Gaming
- Helps creators set realistic expectations for their niche
- Educational: teaches that different categories have different conventions
- Motivational: an "average" score might actually be excellent for your niche
- Personalized: remembers your niche for future sessions

Priority: HIGH — **DONE**

---

## ✅ Analysis: Category Pattern Comparison 📊 (COMPLETED 2026-01-31)
**Feature:** Compare title patterns across different YouTube categories (Gaming vs Education vs Tech vs Entertainment)

While Regional Pattern Comparison shows how patterns differ by country, Category Pattern Comparison shows how patterns differ by content type. This helps creators:
- Understand what works in specific niches
- Cross-pollinate strategies from other categories
- Identify which patterns are category-specific vs universal

**Implementation:**
- ✅ Backend API: GET `/api/category-comparison?categories=20,27,28,24`
- ✅ Fetches trending for each selected category (max 5 at once)
- ✅ 15 YouTube categories supported: Gaming, Education, Science & Tech, Entertainment, Music, People & Blogs, Sports, Howto & Style, Comedy, News & Politics, Film & Animation, Travel & Events, Pets & Animals, Autos & Vehicles, Nonprofits
- ✅ Pattern analysis for 12 patterns: questions, numbers, emojis, how-to, listicles, ALL CAPS, brackets, colons, stories, challenges, urgency, secrets, avg length
- ✅ Key insights showing biggest category differences with % spreads
- ✅ Strategic recommendations based on analysis (which patterns to borrow, underutilized patterns)
- ✅ Visual comparison chart table with highest values highlighted
- ✅ Category profile cards showing top patterns and #1 trending title per category
- ✅ Unique category characteristics (what each category does more/less than average)
- ✅ Click any title to use in Scorer
- ✅ Checkbox selector for categories with visual selected state (green theme)
- ✅ Loading state with spinner, empty state with use cases
- ✅ Caching (15 min) to reduce API calls
- ✅ Command Palette integration (⌘K → "Category Pattern Comparison", "Compare Gaming vs Education Patterns")
- ✅ Achievement tracking for feature usage
- ✅ Green gradient theme (distinct from regional purple theme)
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Different categories have very different title conventions (Gaming uses 58% CAPS vs Tech's 18%)
- Cross-category learning reveals patterns that transfer between niches
- Helps creators entering new categories understand niche expectations
- Complements Regional Comparison — together they answer "what works WHERE and for WHAT"

Priority: MEDIUM — **DONE**

---

## ✅ Trending: Research View Presets 🔬 (COMPLETED 2026-01-31)
**Feature:** Save complete filter configurations as named presets for quick research workflow switching

Current region/category presets only save those two values. Power users often work with complex filter combinations (e.g., "Gaming + Last 24h + Outliers 3x+ + How-To pattern"). This feature lets users save the ENTIRE filter state as a preset.

**Implementation:**
- ✅ New "🔬 Views" dropdown next to existing preset controls
- ✅ "📑" button to save current filter state as research view
- ✅ Saves all filter state: region, category, text filter, pattern, age, outlier, velocity, tracked, longevity, niche, diversity mode
- ✅ Named presets with filter count indicator
- ✅ Load any saved view with one click - applies all filters instantly
- ✅ Manage views modal: view all, load, delete, export
- ✅ Export research views as JSON for sharing
- ✅ Included in full backup/restore system (merge + replace modes)
- ✅ Reload trending if region/category changed, just re-render otherwise
- ✅ Command Palette integration (⌘K → "Save Research View", "Manage Research Views", "Export Research Views")
- ✅ Purple gradient styling matching app theme
- ✅ Mobile responsive design
- ✅ Dark mode support
- ✅ Backup modal shows research views count

**Why this matters:**
- Power users have specific research workflows with multiple filters configured
- Manually re-applying 5+ filters every session is tedious
- Different research goals need different filter combinations (competitor analysis, hot takes, educational content, etc.)
- Saves significant time for users who regularly research trending patterns

Priority: MEDIUM — **DONE**

---

## ✅ Trending: Channel Size Analysis 📊 (COMPLETED 2026-01-31)
**Feature:** Analyze title patterns by channel subscriber size brackets to understand what works at different stages

- ✅ Backend API: POST `/api/trending/channel-size-analysis` — fetches subscriber counts and groups videos
- ✅ Four size brackets: Small (<100K), Medium (100K-1M), Large (1M-10M), Mega (10M+)
- ✅ Pattern analysis per bracket: questions %, numbers %, emojis %, how-to %, personal %, brackets %, CAPS %, urgency %, secret/reveal %
- ✅ Average views and average title length per bracket
- ✅ Top 5 performing titles per bracket with click-to-load in Scorer
- ✅ Insights generator: compares patterns across brackets, identifies what small vs large channels do differently
- ✅ Strategy insights: "Small channels lean on personal stories more" / "Mega channels use fewer emojis"
- ✅ Summary stats: total videos analyzed, unique channels, brackets with data
- ✅ 📊 "Channel Size" button in Trending filter bar with purple gradient
- ✅ Collapsible panel with bracket cards showing pattern bars and top titles
- ✅ Demo mode support when no API key configured
- ✅ Command Palette integration (⌘K → "Channel Size Analysis", "Analyze Channel Sizes Now")
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Different channel sizes need different title strategies
- Small channels need stronger hooks to compete; large channels rely on brand recognition
- Understanding size-based patterns helps creators choose the right approach for their growth stage
- Reveals which patterns correlate with success at each subscriber level

Priority: MEDIUM — **DONE**

---

## ✅ UX: Session Summary Modal 📋 (COMPLETED 2026-01-31)
**Feature:** Session wrap-up showing what you accomplished in the current browser session

- ✅ Backend API: POST `/api/session-summary` - generates session stats and insights
- ✅ Session tracking: titles scored, best score, patterns used, features explored, time spent
- ✅ Session stats grid: titles scored, average score, best score
- ✅ Best title highlight with trophy badge and score
- ✅ Comparison to historical average (above/below/matching)
- ✅ Patterns used tags showing which patterns you explored
- ✅ Features used chips (Wizard, Tournament, Rapid Fire, etc.)
- ✅ Personalized insights based on performance (celebrate, tips, encouragement)
- ✅ Motivational encouragement message based on score level
- ✅ Productivity indicator (power session/good pace/warming up)
- ✅ Empty state with quick action to score first title
- ✅ 📋 Session button in status bar for quick access
- ✅ Command Palette integration (⌘K → "Session Summary")
- ✅ Purple gradient theme matching app design
- ✅ Modal with close button and "Keep Going" action
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Gives closure and sense of accomplishment after a work session
- Helps users track their productivity and learning
- Reinforces learning and accomplishments
- Provides encouragement and motivation to continue

Priority: MEDIUM — **DONE**

---

## ✅ Trending: Smart Niche Tags 🏷️ (COMPLETED 2026-01-31)
**Feature:** Auto-detect granular sub-niches in trending videos beyond YouTube's broad categories

YouTube categories are too broad (Gaming, Tech, Entertainment). Creators need to know specific sub-niches: Mobile Gaming, Budget Tech, Meal Prep, Home Workouts, etc.

**Implementation:**
- ✅ Backend API: POST `/api/niche-detect` - analyzes titles for 80+ sub-niche patterns
- ✅ Backend API: GET `/api/niches` - returns all available niches and categories
- ✅ 80+ sub-niches across 15 categories (Gaming, Tech, Finance, Food, Fitness, Education, Entertainment, Lifestyle, Beauty, DIY, Auto, Sports, News, etc.)
- ✅ Keyword-based detection with confidence scoring (multiple keyword matches = higher confidence)
- ✅ "🏷️ Niches" scan button in Trending filter bar
- ✅ Niche Distribution Panel showing:
  - Summary stats (videos tagged, hottest niche, total niches, top category)
  - Category breakdown bars (click to filter)
  - Niche cards grid (click to filter by specific sub-niche)
- ✅ Visual niche tags on video cards (up to 3 per video, primary tag highlighted)
- ✅ Niche filter dropdown (populated dynamically after scan)
- ✅ Full integration with getFilteredVideos() - niche filter works with all other filters
- ✅ Command Palette integration (⌘K → "Scan Sub-Niches", "Niche Distribution Panel", "Clear Niche Filter")
- ✅ CSS styling: teal/cyan theme, dark mode support, mobile responsive
- ✅ Achievement tracking for feature usage

**Why this matters:**
- YouTube categories like "Gaming" cover everything from Minecraft to Esports to Mobile Gaming — sub-niches are more actionable
- Helps identify which specific niches are dominating trending right now
- Enables filtering to find relevant titles in YOUR specific niche
- Different from Cross-Niche (which scans across categories) — this drills DOWN into sub-niches

Priority: MEDIUM — **DONE**

---

## ✅ Trending: Enhanced Export to CSV/JSON 📊 (COMPLETED 2026-01-31)
**Feature:** Export trending data for spreadsheet analysis, archiving, or team sharing

Enhanced the existing export buttons to provide comprehensive data export with all calculated metrics.

**Implementation:**
- ✅ Export respects all active filters via getFilteredVideos() (text, pattern, age, outlier, velocity, tracked, diversity)
- ✅ CSV includes 25 columns with full video metadata and calculated performance metrics
- ✅ JSON provides structured nested data with export metadata, filter state, and comprehensive video objects
- ✅ Descriptive filenames: `trending-{region}-{category}-{date}.csv/.json`
- ✅ Toast notification shows exported count
- ✅ Achievement: "Data Analyst" (export trending 3 times, 20 pts, uncommon)
- ✅ Achievement progress tracking in modal

**Why this matters:**
- Power users can do deeper analysis in spreadsheets (Excel/Google Sheets)
- Teams can share trending insights with all metadata included
- Export captures all calculated data (scores, velocity, outliers, heat scores, longevity)

Priority: MEDIUM — **DONE**

---

## ✅ Trending: Title Formula Leaderboard 🏅 (COMPLETED 2026-01-31)
**Feature:** Ranked view of which title formulas are performing best RIGHT NOW in trending

Instead of seeing pattern badges scattered across individual titles, show an aggregated leaderboard that answers: "Which title formula should I use TODAY?"

**Implementation:**
- ✅ New collapsible panel in Trending tab: "🏅 Formula Leaderboard"
- ✅ Analyze all trending titles and group by detected formula patterns
- ✅ For each formula, show:
  - Rank position (1-15)
  - Formula name (e.g., "Number Listicle", "How-To Tutorial", "Personal Challenge")
  - Number of trending titles using it
  - Average views of titles using this formula
  - Average engagement rate
  - Performance indicator (🔥 Hot, 📈 Rising, 📉 Fading, ⚖️ Stable)
- ✅ Formula cards show:
  - Top 2 example titles using it
  - Quick template with [PLACEHOLDER] syntax
  - "Use →" button loads template into Scorer
- ✅ Detection of 15+ formula types:
  - Number Listicle: "7 Ways to X", "Top 10 X"
  - How-To: "How to X", "How I X"
  - Personal Challenge: "I Tried X for Y Days"
  - Versus/Comparison: "X vs Y", "X or Y"
  - Question Hook: "Why X?", "What Happens If?"
  - Reveal/Secret: "The Secret to X", "X Revealed"
  - Story/Experience: "I X and Y Happened"
  - Warning/Alert: "Stop Doing X", "Don't X Until"
  - Transformation: "X Changed My Y", "From X to Y"
  - Reaction: "Reacting to X", "X Responds to Y"
  - Review: "X Review", "Is X Worth It?"
  - News/Update: "X Just Happened", "Breaking: X"
  - Tutorial: "X Tutorial", "Complete Guide to X"
  - Challenge: "X Challenge", "Can I X?"
  - Ranking/Best Of: "Best X", "Worst X", "Top X"
- ✅ Summary stats bar: "Formulas detected: X | Top performer: [Formula] | Most used: [Formula] | Avg Views"
- ✅ Copy all formulas as templates button
- ✅ Command Palette integration (⌘K → "Formula Leaderboard", "Top Trending Formulas")
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Aggregates pattern intelligence into actionable recommendations
- Answers "what's working right now?" at a formula level, not just title level
- Helps users quickly pick a proven approach instead of guessing
- Different from existing features:
  - Viral Pattern Badges: labels individual titles
  - Pattern Trends: shows changes over time
  - Cross-Niche: focuses on categories, not formulas

Priority: HIGH — **DONE**

---

## ✅ Trending: Longevity Indicator 📈 (COMPLETED 2026-01-31)
**Feature:** Show how long each trending video has maintained its trending position

When viewing trending, cross-reference against archived data to show:
- "🔥 Day X on trending" badge on videos that appeared in previous archives
- Highlight "sticky" titles that have stayed trending for 3+ days (golden glow)
- New filter option: "Long-Running Only" (3+ days)
- Stats in filter bar: "X videos trending 3+ days"
- Tooltip showing first/last seen dates

**Why this matters:**
- Titles that stay trending for multiple days = proven, sustainable title craft
- Flash-virals are often news-dependent (can't replicate the topic)
- Long-running titles teach replicable patterns vs one-time lucky breaks
- The Archive feature already saves daily snapshots — this leverages that data

**Implementation:**
- ✅ Backend API: POST /api/trending/longevity - analyzes current trending against archives
- ✅ Calculate "trending streak" for each video (consecutive days appearing)
- ✅ Calculate "first seen" and "total days seen" for deeper analysis
- ✅ Three tier classification: rising (2 days), sticky (3-6 days), evergreen (7+ days)
- ✅ Visual badges on video cards with gradient styling (green for evergreen, orange for sticky, indigo for rising)
- ✅ Filter dropdown option: Long-Running (3+), Sticky (3-6), Evergreen (7+)
- ✅ Stats badge showing long-running video count in filter bar
- ✅ Hover tooltip with detailed trending history (first seen date, total days)
- ✅ Auto-updates badges when trending data loads
- ✅ Video card highlighting with colored left borders and gradient backgrounds
- ✅ Command Palette integration (⌘K → "Show Long-Running Titles", "Show Sticky Titles", "Show Evergreen Titles", "Clear Longevity Filter")
- ✅ Mobile responsive design
- ✅ Dark mode support

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Controlled Title Lab 🧪 (COMPLETED 2026-01-31)
**Feature:** Systematic A/B testing - generate variations where ONLY ONE element changes at a time

- ✅ Backend API: POST `/api/title-lab` analyzes title and generates controlled experiments
- ✅ 6 experiment categories:
  - **Numbers**: Test different numbers (3 vs 7 vs 10), test removing numbers entirely
  - **Format**: Test How-to vs Question vs Statement vs Why formats
  - **Emotion**: Swap power words (SECRET vs HIDDEN vs REVEALED), test adding/removing
  - **Structure**: Test brackets, colons, year tags, method tags, curiosity brackets
  - **Length**: Test shorter vs longer versions, truncation-safe versions
  - **Emoji**: Test adding/removing emojis, different emoji types, position (start vs end)
- ✅ Each variation shows:
  - The changed title
  - What specifically changed (e.g., "Changed number from 10 to 7")
  - Hypothesis explaining WHY this might work (e.g., "Smaller numbers feel more achievable")
  - Score and grade for the variation
  - Score delta showing improvement/decrease from original
- ✅ Impact analysis per category (point spread showing which element matters most)
- ✅ Priority recommendation (which experiment to run first)
- ✅ Smart insights:
  - Focus priority based on highest impact category
  - Best single change recommendation with point gain
  - Warning about variations that could hurt score
  - Score-specific advice (different for 80+ vs <60)
  - Summary of how many variations could improve score
- ✅ Collapsible experiment accordions (click to expand/collapse each category)
- ✅ High-impact experiments highlighted with golden border
- ✅ Quick actions per variation: Use (loads into scorer), Copy, Save to Swipe File
- ✅ Summary stats: total variations generated, max potential gain, recommended tests count
- ✅ Command Palette integration (⌘K → "Controlled Title Lab")
- ✅ Full CSS styling with purple gradient theme, responsive design, dark mode support
- ✅ Integrates with existing scoring system for accurate variation scores
Priority: HIGH — **DONE** — Teaches users WHICH elements matter through proper controlled experimentation, unlike random template generators

---

## ✅ Trending: Rising Creator Spotlight 🌟 (COMPLETED 2026-01-31)
**Feature:** Discover small channels (<100K subs) that made it to trending — the true title craft wins

- ✅ Backend API: POST `/api/trending/rising-creators` filters to small channels
- ✅ Batch fetches channel subscriber counts (50 per request)
- ✅ Calculates channel age from creation date
- ✅ Calculates views-per-subscriber ratio for breakout detection
- ✅ Auto-detects title patterns (How-To, Listicle, Question, Challenge, Story, Reveal, etc.)
- ✅ Generates personalized insights explaining why each title succeeded
- ✅ 🌟 "Rising" button in Trending filter bar with golden gradient
- ✅ Collapsible Rising Creators panel with:
  - 🔍 Scan button to trigger analysis
  - Stats grid (total videos, small channels count, avg subs, breakouts count)
  - Creator cards with channel thumbnail, name, subscriber count, channel age
  - 🚀 BREAKOUT badge for 10x+ views/subscriber performers
  - Clickable title that loads in Scorer
  - Views and views-per-subscriber ratio display
  - Pattern badges for detected patterns
  - Insight paragraph with success explanation
  - Quick actions: Score, Save to Swipe File, Copy, Watch
- ✅ Demo mode returns sample data when no API key
- ✅ Command Palette integration (⌘K → "Rising Creator Spotlight", "Show Rising Creators Panel")
- ✅ Achievement tracking for feature usage
- ✅ Golden/amber gradient styling throughout
- ✅ Mobile responsive design
- ✅ Dark mode support
Priority: HIGH — **DONE** — The most valuable signal: small channels succeeding proves the TITLE did the work, not audience size

---

## ✅ Scorer: Quick Title Cleanup 🧹 (COMPLETED 2026-01-31)
**Feature:** Auto-detect and fix common title formatting issues with one-click fixes

- ✅ Backend API: `/api/title-cleanup` analyzes title for common issues
- ✅ Detects 10 issue types:
  - Extra whitespace (leading/trailing)
  - Multiple consecutive spaces
  - Smart quotes (""'') → standard quotes
  - Unbalanced parentheses
  - Unbalanced brackets
  - Multiple consecutive punctuation (!!, ??)
  - Missing question mark on questions (smart detection - excludes "How I" story format, "How to" instructional)
  - Excessive ALL CAPS (>40%)
  - Lowercase start
  - Punctuation before brackets
  - Invisible/non-standard space characters
- ✅ Green 🧹 button appears in title input area when issues detected
- ✅ Badge shows issue count (pulsing animation)
- ✅ Popup panel shows all issues with:
  - Icon per issue type
  - Severity indicator (low/medium/high)
  - Description of the problem
  - Suggested fix with preview
  - One-click "Fix" button per issue
- ✅ "Fix All Issues" button applies all fixes at once
- ✅ Clean state message when no issues found
- ✅ Real-time detection (debounced 600ms) as user types
- ✅ Auto-closes popup when all issues fixed
- ✅ Command Palette integration (⌘K → "Quick Title Cleanup")
- ✅ Mobile responsive design (full-width popup on small screens)
- ✅ Dark mode support
- ✅ Integrates with undo/redo history
Priority: MEDIUM — **DONE** — Helps users quickly fix common formatting issues when pasting titles from various sources or typing quickly

---

## ✅ UX: Title Ideas Scratchpad 📝 (COMPLETED 2026-01-31)
**Feature:** Persistent floating notepad for capturing raw title ideas while browsing

- ✅ Floating 📝 button (bottom-left, near other widgets) with purple gradient styling
- ✅ Count badge showing number of saved ideas
- ✅ Click to expand full scratchpad panel
- ✅ Keyboard shortcut: ⌘+Shift+N (Ctrl+Shift+N) to toggle
- ✅ Input field to jot down rough title ideas quickly
- ✅ Search/filter within scratchpad ideas
- ✅ Persistent storage in localStorage (max 100 ideas)
- ✅ Each idea shows: text, time ago (relative timestamp)
- ✅ Quick actions per idea:
  - ✨ Score: Load in Scorer for full analysis
  - 📚 Keep: Move to Swipe File (promotes idea to permanent collection)
  - 📋 Copy: Copy to clipboard
  - 🗑️ Delete: Remove from scratchpad
- ✅ Export all ideas as markdown (copies to clipboard or downloads file)
- ✅ Clear all with confirmation
- ✅ Click outside to collapse
- ✅ Escape key to close
- ✅ Duplicate detection (warns if same idea exists)
- ✅ Integration with backup/restore system (included in full exports/imports)
- ✅ Backup modal shows scratchpad idea count
- ✅ Import preview shows scratchpad ideas
- ✅ Merge mode: combines ideas by ID to avoid duplicates
- ✅ Command Palette integration:
  - ⌘K → "Ideas Scratchpad" (toggle widget)
  - ⌘K → "Add to Scratchpad" (focus input)
  - ⌘K → "Export Scratchpad" (export as markdown)
  - ⌘K → "Clear Scratchpad" (clear all)
- ✅ Global `window.addToScratchpad(text)` function for adding from anywhere
- ✅ Mobile responsive design (full width on small screens)
- ✅ Dark mode support
- ✅ Distinct from Swipe File — scratchpad is for rough drafts, Swipe File is for polished keepers
Priority: MEDIUM — **DONE** — Fills the workflow gap between "spotting inspiration while browsing" and "polished titles in Swipe File". Quick capture for half-formed ideas, word combinations, and rough drafts without leaving context.

---

## ✅ Tracker: A/B Test Significance Calculator 🧮 (COMPLETED 2026-01-31)
**Feature:** Calculate if your title A/B test results are statistically significant

- ✅ New collapsible section in Tracker tab (after A/B Test Tracker)
- ✅ Input fields for Version A (Control) and Version B (Test):
  - Impressions count
  - Clicks count
  - Auto-calculated CTR display (updates as you type)
- ✅ Visual version cards with colored badges (Control/Test)
- ✅ Calculate button triggers full statistical analysis
- ✅ Reset button clears all inputs
- ✅ Load Example button populates realistic sample data
- ✅ Results panel showing:
  - Verdict banner (Significant/Not Significant/Needs More Data/Inconclusive)
  - Confidence level percentage
  - CTR lift percentage (colored green/red based on direction)
  - P-value (scientific notation for very small values)
  - Z-score
- ✅ Statistical calculations:
  - Pooled CTR calculation
  - Standard error using two-proportion z-test formula
  - Z-score calculation
  - Two-tailed p-value using normal CDF approximation
  - Minimum sample size estimation for 5% difference at 95% confidence
- ✅ Interpretation section explaining results in plain English
- ✅ Recommendation section with actionable advice based on result type
- ✅ Sample size advice showing if more data is needed
- ✅ Help accordion with instructions on:
  - Where to get impressions/clicks from YouTube Studio
  - How to interpret confidence levels
  - Tips for running effective A/B tests
- ✅ Command Palette integration (⌘K → "A/B Significance Calculator", "Calculate A/B Test Significance")
- ✅ Mobile responsive design (stacked layout on small screens)
- ✅ Dark mode support
- Priority: MEDIUM — **DONE** — Essential tool for creators who run title A/B tests. Removes guesswork by providing statistical rigor to determine if changes are actually working.

---

## ✅ UX: Notifications Center (COMPLETED 2026-01-31)
**Feature:** Centralized hub for alerts, insights, and activity updates

- ✅ 🔔 Bell icon button in header (next to achievements) with unread count badge (pulsing animation)
- ✅ Dropdown/modal panel showing all notifications
- ✅ Notification types:
  - **Competitor Activity:** "MrBeast posted a new video 2h ago" (from tracked channels)
  - **Pattern Trends:** "📈 Emoji usage rising +15% this week" (from pattern history)
  - **Performance Alerts:** "Your published title 'X' is underperforming predictions"
  - **Personal Milestones:** "🎉 You've scored 100 titles!" / "New personal best!"
  - **Daily Insights:** Tips based on your usage patterns
  - **Challenge Reminders:** "Don't forget today's Daily Challenge!"
  - **Achievement Unlocks:** Integration with achievement system
- ✅ Visual styling: unread (bold/highlighted) vs read notifications
- ✅ Click notification to navigate to relevant section (e.g., click competitor alert → Tracker tab)
- ✅ "Mark all as read" button
- ✅ "Clear all" button (with confirmation)
- ✅ Notification timestamps (relative: "2h ago", "yesterday")
- ✅ Max 50 notifications stored (auto-prune oldest)
- ✅ Generate notifications from:
  - Competitor activity API (on Tracker load) — max 3 + summary
  - Pattern history comparison (on Trending load) — daily for significant changes
  - Scoring milestones (1, 10, 25, 50, 100, etc. titles)
  - Personal best celebrations
  - Achievement unlocks
- ✅ LocalStorage persistence for notifications + read state
- ✅ Included in full backup/restore system (merge + replace modes)
- ✅ Command Palette integration (⌘K → "Notifications", "Clear Notifications")
- ✅ Mobile responsive design
- ✅ Dark mode support
- ✅ Welcome notification on first load
- ✅ Type-specific icon colors (amber/green/red/purple/blue/yellow)
- ✅ Escape to close, click outside to dismiss
Priority: HIGH — **DONE** — Centralizes all important events so users never miss insights

---

## ✅ Dashboard: Title Cheat Sheet Generator 📋 (COMPLETED 2026-01-31)
**Feature:** Personalized quick-reference card for YouTube title creation

- ✅ New card on Home dashboard with cheat sheet preview
- ✅ "Generate Cheat Sheet" button opens comprehensive reference card modal
- ✅ Six sections: Your Best Patterns, Hot Right Now, Patterns to Try, Power Words, Quick Templates, Quick Tips
- ✅ Your Best Patterns: analyzes score history to find which patterns yield your highest scores
- ✅ Hot Right Now: shows trending patterns with percentages from current trending data
- ✅ Patterns to Try (Blind Spots): patterns working in trending that you rarely use
- ✅ Power Words: 20 proven CTR-boosting words (FREE, NEW, SECRET, etc.)
- ✅ Quick Templates: 6 battle-tested formulas with [PLACEHOLDER] syntax
- ✅ Quick Tips: personalized tips based on your history + universal best practices
- ✅ Export: Copy to clipboard as text
- ✅ Export: Download as Markdown (.md file)
- ✅ Export: Save as PNG image (html2canvas for high-quality screenshot)
- ✅ Export: Print directly (print-optimized CSS)
- ✅ API endpoint POST /api/cheat-sheet
- ✅ Personalized tips based on your patterns (e.g., "Your listicle titles average 82 — keep using them!")
- ✅ Date-stamped header and footer
- ✅ Golden flashcard design optimized for printing
- ✅ Print-specific CSS hides modal chrome
- ✅ Command Palette integration (⌘K → "Title Cheat Sheet")
- ✅ Escape to close, click backdrop to dismiss
- ✅ Mobile responsive design
- ✅ Dark mode support (white background preserved for print/export)
Priority: MEDIUM — **DONE** — Perfect for creators who want a physical reference card at their desk while brainstorming titles!

---

## ✅ Trending: Heat Score 🔥 (COMPLETED 2026-01-31)
**Feature:** Unified metric combining velocity, outlier status, and title quality to surface the best titles to study

- ✅ New "🔥 Heat Score" sort option in Trending tab dropdown
- ✅ Heat Score formula: (velocityScore × 0.35) + (outlierScore × 0.35) + (titleScore × 0.30)
- ✅ Adaptive weighting when outlier data unavailable: (velocity × 0.45) + (title × 0.45) + base 10%
- ✅ Velocity scoring: 100K+/hr = 100 pts, 50K/hr = 75 pts, 10K/hr = 50 pts, scaled linearly
- ✅ Outlier scoring: 10x+ = 100 pts, 5x+ = 80 pts, 3x+ = 60 pts, 2x+ = 40 pts, no data = 30 pts
- ✅ Title scoring: Uses existing 0-100 score algorithm with batched API calls
- ✅ Heat tiers with visual badges: Blazing 🔥🔥 (85+), Hot 🔥 (70+), Warm 🌡️ (55+), Mild 〰️ (40+), Cool ❄️ (<40)
- ✅ Animated badge styling (blazing glow, hot pulse effects)
- ✅ Video card highlighting: colored left borders + gradient backgrounds by tier
- ✅ Progress indicator while calculating ("🔥 Calculating Heat Scores..." with animated bar)
- ✅ Summary toast showing blazing + hot title counts
- ✅ Hover tooltips showing score breakdown (velocity, outlier, title components)
- ✅ Achievement: "Heat Seeker" — first use of Heat Score sorting (20 pts, uncommon)
- ✅ Command Palette integration (⌘K → "Sort by Heat Score")
- ✅ Mobile responsive badge sizing
- ✅ Dark mode support
Priority: HIGH — **DONE** — Surfaces the absolute best-of-the-best titles to study: videos that are growing fast, outperforming their channel, AND have great title craft

---

## ✅ Tracker: Competitor Score Timeline 📈 (COMPLETED 2026-01-31)
**Feature:** Visual chart showing tracked channel's title scores over their recent videos to understand their strategy evolution

- ✅ Select any tracked channel from dropdown
- ✅ Fetch last 25 videos with titles
- ✅ Score each title and display as bar chart
- ✅ Visual timeline with:
  - X-axis: video publish date (chronological order)
  - Y-axis: title score (0-100)
  - Color-coded bars by grade (green for A+, blue for A/B, yellow for C, red for D/F)
- ✅ Hover tooltips showing score, grade, title preview, and publish date
- ✅ Click any bar to load title in Scorer
- ✅ Statistics panel: avg score, best score, worst score, trend direction
- ✅ Trend analysis: comparing first half vs second half averages (improving/declining/stable)
- ✅ Highlight high performers (80+) with count stat
- ✅ Pattern insights: what patterns correlate with their highest scores (pattern name, avg score, frequency)
- ✅ Top 3 best-scoring titles displayed with rank badges (🥇🥈🥉)
- ✅ Quick actions: Use in Scorer, Save to Swipe File, Copy, Watch on YouTube
- ✅ #1 title has golden highlight
- ✅ Section in Tracker tab with loading state
- ✅ API endpoint: GET /api/channels/:channelId/score-timeline
- ✅ Command Palette integration (⌘K → "Competitor Score Timeline")
- ✅ Mobile responsive chart
- ✅ Dark mode support
Priority: HIGH — **DONE** — Understanding competitor title evolution over time reveals strategic patterns

---

## ✅ Dashboard: Quick Wins Home Tab 🏠 (COMPLETED 2026-01-31)
**Feature:** A new "Home" tab that gives users immediate, personalized action items every time they open the app

- ✅ New "🏠 Home" tab as first/default tab
- ✅ **Quick Actions** card — personalized suggestions:
  - Continue your draft (if draft exists)
  - Complete today's challenge
  - Score more titles (for streak)
  - Check competitor activity
  - Browse trending (fallback)
- ✅ **Performance Snapshot** card:
  - Titles scored today / this week
  - Average score this week
  - Current streak with visual badge
  - Achievement rank + points progress bar
- ✅ **Daily Goals** card:
  - Visual progress for 3 daily goals
  - Completion checkmarks
  - Badge shows X/3 complete
- ✅ **Blind Spots Alert** (from Pattern Coach):
  - Top 3 trending patterns you underuse vs benchmarks
  - One-click "Try it" loads template in Scorer
  - Requires 5+ scored titles to unlock
- ✅ **Competitor Activity** card:
  - Count of tracked channels
  - Quick preview of recent channels
  - Link to Tracker tab
- ✅ **Low-Hanging Fruit** card:
  - Lowest-scoring published titles
  - Potential improvement points shown
  - One-click to optimize in Scorer
- ✅ **Title of the Day** card:
  - Best trending title based on educational value
  - Why it works explanation
  - Score/Save/Copy actions
- ✅ **Daily Challenge** card:
  - Today's topic preview
  - Difficulty stars
  - Start/Continue button
- ✅ Refresh button with spinning animation
- ✅ Smooth loading states for all cards
- ✅ Random rotating tips in footer
- ✅ Command Palette integration (⌘K → "Go Home", "Quick Wins", "Refresh Dashboard")
- ✅ Mobile responsive grid layout (2-col → 1-col)
- ✅ Mobile nav updated with Home as first tab
- ✅ Dark mode support
- ✅ Tab persistence + deep-link support
Priority: HIGH — **DONE** — Makes the app immediately actionable instead of overwhelming

---

## ✅ Dashboard: Trending Now Snapshot 🔥 (COMPLETED 2026-01-31)
**Feature:** Quick view of what patterns are currently hot in trending without leaving the Home tab

- ✅ New card on Home dashboard showing trending pattern stats
- ✅ 5 key metrics: Emoji %, Numbers %, Questions %, CAPS %, Brackets %
- ✅ Trend indicators (📈 rising / 📉 falling) based on 7-day pattern history
- ✅ Hot Formats section showing most common content types (How-To, Listicle, etc.)
- ✅ Click patterns to navigate to Trending with that filter applied
- ✅ Top Trending Word banner with usage count
- ✅ Click top word to use in Scorer
- ✅ Action buttons: Explore Trending, Deep Analysis
- ✅ Pattern trend calculation vs 7-day moving average (20% threshold)
- ✅ Empty state with "Load Trending" prompt when no data
- ✅ Dynamic video count badge
- ✅ Command Palette integration (⌘K → "Trending Snapshot")
- ✅ Spans 2 columns on desktop grid
- ✅ Red/orange gradient theme matching trending feature
- ✅ Mobile responsive (single column, 3 stats per row)
- ✅ Dark mode support
Priority: MEDIUM — **DONE** — Get quick insights on what's working RIGHT NOW without tab switching

---

## ✅ Scorer: Activity Heatmap 🗓️ (COMPLETED 2026-01-31)
**Feature:** GitHub-style contribution graph showing title-scoring activity over time

- ✅ New visualization panel inside Score History Stats section
- ✅ Shows 12 weeks (84 days) of activity in a grid layout
- ✅ Day cells colored by intensity (0-4 levels based on titles scored)
- ✅ Stats panel showing: days active, longest streak, most productive day
- ✅ Hover tooltips with exact date, day name, and title count
- ✅ Click cells to filter score history to that specific day
- ✅ Today's cell highlighted with special border
- ✅ Future cells blank and non-interactive
- ✅ Week day labels (Mon/Wed/Fri) for orientation
- ✅ Legend showing intensity scale from Less to More
- ✅ Purple gradient color scheme matching app theme
- ✅ Streak calculations: current streak + longest streak ever
- ✅ Most productive day tracking (highest single-day count)
- ✅ Auto-updates when Stats panel is shown
- ✅ Command Palette integration (⌘K → "Activity Heatmap")
- ✅ Achievement tracking integration
- ✅ Mobile responsive with adjusted cell sizes
- ✅ Dark mode support
- Priority: MEDIUM — **DONE** — Visual motivation like GitHub streaks, helps identify patterns in productivity

---

## ✅ Swipe File: Random Inspiration Mode 🎲 (COMPLETED 2026-01-31)
**Feature:** Interactive flashcard-style review of saved titles for learning and inspiration

- ✅ New "🎲 Inspire Me" button in Swipe File controls (orange gradient, animated pulse)
- ✅ Inspiration card modal showing random title from collection (golden flashcard design)
- ✅ Pattern badges on inspiration card (auto-detected: How-To, Listicle, Question, Numbers, Emoji)
- ✅ Live score display (calculates and shows score + grade A+ to F for each title)
- ✅ Card actions: Use in Scorer (loads title + switches tab), Copy, Add/Edit Note
- ✅ Filter inspiration by: folder dropdown, pattern type dropdown, "unreviewed only" checkbox
- ✅ Track reviewed titles in localStorage (mark as seen with ✓ badge)
- ✅ Review progress indicator (X of Y reviewed) with visual progress bar
- ✅ "🔄 Reset" button to reset review progress (with confirmation)
- ✅ Keyboard navigation: → for next random, ← for previous, Enter to use in Scorer, Space to mark reviewed, Escape to close
- ✅ Previous/Next navigation buttons with proper state handling
- ✅ Source tracking shows where title was saved from (Trending, Cross-Niche, etc.)
- ✅ Notes section displays saved notes for each title
- ✅ Achievement: "Inspiration Seeker" (review 25 titles, 25 points, uncommon)
- ✅ Command Palette integration (⌘K → "Random Inspiration", "Review Swipe File", "Reset Review Progress")
- ✅ Included in full backup/restore system
- ✅ Mobile responsive design
- ✅ Dark mode support with appropriate color adjustments
- Priority: MEDIUM — **DONE** — Helps users learn from their saved collection and find daily inspiration

---

## ✅ UX: Clipboard History Widget (COMPLETED 2026-01-31)
- ✅ New floating widget (bottom-left corner) tracks all titles copied during session
- ✅ Toggle button shows 📋 icon with count badge
- ✅ Keyboard shortcut ⌘+Shift+V (Ctrl+Shift+V) to toggle
- ✅ Session-persistent storage (sessionStorage) — clears on browser close
- ✅ Smart title detection (filters out URLs, JSON, code) — only tracks 10-150 char single-line content
- ✅ Shows each item with: title preview, timestamp (time ago), source tab (Trending, Scorer, etc.)
- ✅ Click item to copy, or use action buttons: ✨ Use in Scorer, 📋 Copy again, ✕ Remove
- ✅ "Use in Scorer" loads title and switches tab automatically
- ✅ Automatic duplicate handling — re-copied titles move to top instead of duplicating
- ✅ Clear all button to reset history
- ✅ Max 20 items with oldest auto-removed
- ✅ Escape key closes widget
- ✅ Command Palette integration (⌘K → "Clipboard History")
- ✅ Purple gradient styling (distinct from Quick Score widget)
- ✅ Hooks into navigator.clipboard.writeText without affecting normal copy behavior
- ✅ Mobile responsive (positions above mobile nav)
- ✅ Dark mode support
- Priority: MEDIUM — **DONE** — Useful for research workflows when browsing many titles and copying favorites. Never lose track of what you copied.

## ✅ Scorer: Copy with Analysis (COMPLETED 2026-01-31)
- ✅ New "📋+ Copy with Analysis" button in Scorer score-actions section
- ✅ Copies title with full analysis to clipboard (not just the title text)
- ✅ Three output formats via dropdown selector:
  - ✅ Detailed: ASCII-art bordered format with sections for score, patterns, strengths, improvements
  - ✅ Compact: Single-line summary perfect for spreadsheets and quick notes
  - ✅ Markdown: Formatted with headers and bullet lists for docs/notes
- ✅ API endpoint /api/copy-analysis analyzes title server-side
- ✅ Detects patterns: How-To, Listicle, Question, Comparison, Reveal, Reaction, Story, Tutorial, Warning, News
- ✅ Identifies strengths: numbers, questions, emojis, brackets, power words, strong openers, personal angle
- ✅ Suggests improvements based on score (add numbers, try question format, shorten for truncation, etc.)
- ✅ Custom toast notification shows format used, score, and grade on copy
- ✅ Command Palette integration (⌘K → "Copy with Analysis", "Copy Analysis (Compact)", "Copy Analysis (Markdown)")
- ✅ Purple gradient button styling with hover animation and transform
- ✅ Integrates with clipboard history widget
- ✅ Mobile responsive (stacked layout on small screens)
- ✅ Dark mode support
- Priority: MEDIUM — **DONE** — Perfect for sharing title analyses with team members, pasting into content calendars, documenting research, and learning by having analysis alongside titles.

## ✅ Tracker: Competitor Comparison Matrix (COMPLETED 2026-01-31)
- ✅ New section in Tracker tab: "📊 Competitor Comparison Matrix"
- ✅ Select 2-5 tracked channels via checkboxes for side-by-side comparison
- ✅ Multi-select UI with channel thumbnails, names, selection count
- ✅ Backend API: POST /api/channels/compare (fetches 15 videos per channel, analyzes patterns, returns metrics)
- ✅ Comparison matrix table with metrics: Avg Title Score, Avg Length, Emoji %, Numbers %, Questions %, How-To %, Brackets %, CAPS %, Listicles %, Posts/Week, Avg Views
- ✅ Crown emoji (👑) highlights the leader in each metric row
- ✅ Color-coded values (green=high, yellow=medium, gray=low) for quick visual scanning
- ✅ Quick Insights panel with AI-generated observations (who scores highest, who posts most, patterns no one is using)
- ✅ Best Performing Titles section showing top videos across all compared channels with one-click actions (Score, Save, Watch)
- ✅ Pattern detection for named patterns (How-To, Listicle, Question, Vs, Challenge, Review, Tutorial, Secret, etc.)
- ✅ Posting frequency calculation (videos per week based on date range)
- ✅ Updates dynamically when tracked channels change
- ✅ Command Palette integration (⌘K → "Compare Competitors")
- ✅ Mobile responsive design with horizontal scroll for matrix
- ✅ Dark mode support
- Priority: MEDIUM — **DONE** — Answers questions like "Which competitor uses emojis most?" and "Who has the best-scoring titles?" at a glance

## ✅ Trending: Quick Track Channel Button (COMPLETED 2026-01-31)
- ✅ New "👀+" button on video cards for channels NOT already tracked
- ✅ One-click tracking directly from Trending view (no tab switching needed)
- ✅ Button shows loading state (⏳) during API call
- ✅ On success: button transforms into "👀 Tracked" badge
- ✅ Video card gets golden highlight border (tracked-channel-video class)
- ✅ Toast notification confirms tracking with channel name
- ✅ Integrates with existing /api/channels/track endpoint
- ✅ Achievement tracking supported (trackChannelTrack)
- ✅ Purple gradient button styling with hover effects
- ✅ Disabled state prevents double-clicks
- ✅ Works with "New Channels Only" filter for discovery workflow
- ✅ Command Palette integration (⌘K → "Quick Track Channels" shows hint)
- ✅ Mobile responsive button sizing
- ✅ Dark mode support with adjusted colors
- Priority: MEDIUM — **DONE** — Streamlines channel discovery: when you spot an interesting creator in trending, track them instantly without context switching to Tracker tab.

## ✅ Scorer: Audience Poll Generator (COMPLETED 2026-01-31)
- ✅ New collapsible panel in Scorer tab: "📊 Audience Poll Generator"
- ✅ Generate ready-to-post polls for getting audience feedback on title options
- ✅ Three source modes: Manual Entry, From History, From Swipe File
- ✅ Manual entry: 4 input fields (A/B/C/D) with "Add Current Title" button
- ✅ History/Swipe File: Clickable list with checkbox selection (max 4 titles)
- ✅ Customizable poll question with default "Which title would make you click? 🤔"
- ✅ Four platform-specific poll formats:
  - ✅ Twitter/X: Tweet text + poll options (truncated for 25-char limit) + thread format for full titles
  - ✅ YouTube Community: Full-length community post format with hashtags
  - ✅ Discord: Both /poll command format AND emoji reaction alternative
  - ✅ Generic: Simple format for any platform
- ✅ Platform tabs to switch between generated poll formats
- ✅ One-click copy to clipboard per platform
- ✅ Selection counter (X/4 titles selected)
- ✅ Clear all selection button
- ✅ Generate button enables when 2+ titles selected
- ✅ Pro tip linking to Peak Publishing Times feature
- ✅ Achievement: "Crowd Sourcer" (generate first poll, 15 points)
- ✅ Command Palette integration (⌘K → "Audience Poll Generator")
- ✅ Mobile responsive design with flex-wrap on tabs
- ✅ Dark mode support
- ✅ Blue/purple gradient theme matching other Scorer panels
- Priority: MEDIUM — **DONE** — Helps creators get real audience feedback on title options before publishing. Many YouTubers poll their community on Twitter/Discord, this automates the formatting.

## ✅ Trending: Save All to Swipe File (COMPLETED 2026-01-31)
- ✅ New "💾 Save All" button in Trending filter bar (next to Copy All)
- ✅ Opens modal showing count of titles to be saved
- ✅ Respects all active filters (text, pattern, freshness, outlier, velocity, tracked)
- ✅ Folder selection dropdown populated with existing Swipe File folders
- ✅ Create new folder inline with "+" button
- ✅ Source tracking: saved titles tagged as "Trending"
- ✅ Duplicate detection: skips titles already in Swipe File
- ✅ Success toast shows: saved count, folder name, skipped duplicates count
- ✅ getFilteredVideos() method reuses all filter logic for consistency
- ✅ Modal design: count preview, folder dropdown, new folder input, source indicator
- ✅ Keyboard accessible (Escape to close, click outside to dismiss)
- ✅ Command Palette integration (⌘K → "Save All to Swipe File")
- ✅ Mobile responsive design
- ✅ Dark mode support
- Priority: MEDIUM — **DONE** — Streamlines research workflow: when you find a good filter combo (e.g., "Last 24h" + "How-To" + "Gaming"), save all results at once instead of clicking individually.

## ✅ Tracker: Competitor Activity Monitor (COMPLETED 2026-01-31)
- ✅ Collapsible alert panel at top of Tracker tab showing new videos from tracked channels
- ✅ Checks for videos published in last 48 hours across all tracked channels (up to 10)
- ✅ Shows notification badge with count of unseen new videos
- ✅ Visual highlighting for new/unseen videos (amber/gold pulse animation when new)
- ✅ Activity item cards with: thumbnail, channel name, title, publish time (relative), views, likes
- ✅ "New" badge for videos published in last 24 hours
- ✅ Quick actions per video: Score title (✨), Save to Swipe File (💾), Watch on YouTube (▶️)
- ✅ Click anywhere on item to mark as seen and open video
- ✅ "Mark All Seen" button to clear all unseen notifications
- ✅ Seen videos persisted in localStorage (max 200, for returning users)
- ✅ Auto-loads when Tracker tab is first opened or panel expanded
- ✅ Refresh button with loading animation to manually check for new activity
- ✅ Footer showing "Checked X of Y channels" for transparency
- ✅ Empty states for: no new videos, no tracked channels
- ✅ Included in full app backup/restore system
- ✅ API endpoint GET /api/channels/recent-activity with configurable hours param
- ✅ Command Palette integration (⌘K → "Check Competitor Activity", "Mark All Activity Seen")
- ✅ Mobile responsive design with stacked layout
- ✅ Dark mode support with appropriate color adjustments
- Priority: MEDIUM — **DONE** — Know when competitors post new videos without manually checking each channel. Get alerts for new uploads and quickly score/save/watch them.

## ✅ Trending: Why Trending? Explainer (COMPLETED 2026-01-31)
- ✅ Click 💡 button on any trending video card to analyze why it's trending
- ✅ Title quality analysis with score (0-100) and grade (A+ to F)
- ✅ Title strength detection (numbers, questions, power words, patterns, hooks)
- ✅ Freshness/recency factor analysis (algorithmic boost for new content)
- ✅ Velocity calculation (views per hour with tier badges: Rocket/Fast/Growing/Steady)
- ✅ Engagement rate analysis (like-to-view ratio)
- ✅ Proven title pattern detection (How-To, Listicle, Challenge, Story, etc.)
- ✅ Timing/seasonality relevance detection (current year, seasonal keywords)
- ✅ Newsworthiness detection (breaking, new, latest, etc.)
- ✅ Impact level classification (high/medium/low) for each factor
- ✅ Visual color coding for impact levels (green/yellow/gray)
- ✅ Summary paragraph synthesizing key drivers
- ✅ Actionable takeaways with learning points
- ✅ Quick actions: Score Title, Save to Swipe File, Copy, Watch on YouTube
- ✅ API endpoint POST /api/why-trending
- ✅ Command Palette integration (⌘K → "Why Trending? Explainer")
- ✅ Educational modal design with golden header gradient
- ✅ Dark mode support
- ✅ Mobile responsive design
- Priority: MEDIUM — **DONE** — Transforms browsing trending into an active learning experience. Don't just see what's trending, understand WHY.

## ✅ Trending: Tracked Channel Badges (COMPLETED 2026-01-31)
- ✅ "👀 Tracked" badge appears on trending video cards from tracked channels
- ✅ Visual highlighting for tracked channel videos (amber/gold left border + gradient background)
- ✅ isChannelTracked() helper method checks if video's channel is in Tracker
- ✅ New filter dropdown: "Tracked Only" shows only your competitors, "New Channels" shows channels not tracked
- ✅ setTrackedFilter() method for programmatic access
- ✅ Filter integrates with existing text/pattern/age/outlier/velocity filters
- ✅ Command Palette integration (⌘K → "Show Tracked Channels Only", "Show New Channels Only", "Clear Channel Filter")
- ✅ Pulse animation on badge for subtle attention
- ✅ CSS styling with amber/gold theme matching app design
- ✅ Mobile responsive design
- ✅ Dark mode support
- Priority: MEDIUM — **DONE** — Connects Tracker and Trending features: instantly see which trending videos are from your tracked competitors without switching tabs. Also helps discover new channels worth following by filtering to "New Channels".

## ✅ Swipe File: Bulk Selection & Operations (COMPLETED 2026-01-31)
- ✅ Checkbox on each swipe file item for multi-select
- ✅ "Select All" checkbox in bulk toolbar
- ✅ Selected count indicator with visual badge
- ✅ Bulk actions: Delete Selected, Move to Folder, Export Selected (Markdown), Copy All Selected
- ✅ Visual highlight for selected items (purple gradient, left border)
- ✅ Click row to toggle selection when in bulk mode
- ✅ Confirmation modal for bulk delete
- ✅ Works with existing folder and pattern filters (select within filtered view)
- ✅ Command Palette integration (⌘K → "Select Multiple Titles", "Select All in Swipe File", "Delete Selected Titles", "Copy Selected Titles", "Export Selected Titles")
- ✅ Toggle button to enter/exit bulk mode (☑️ Select button)
- ✅ Cancel button to exit bulk mode and clear selection
- ✅ Move to folder modal with folder dropdown
- ✅ Mobile responsive (touch-friendly checkboxes and toolbar)
- ✅ Dark mode support
- Priority: MEDIUM — **DONE** — When you have 50+ saved titles, managing them one-by-one is tedious. Bulk operations make swipe file management efficient.

## ✅ Scorer: Niche Template Packs (COMPLETED 2026-01-31)
- ✅ 10 niche categories: Gaming, Tech, Finance, Cooking, Fitness, Education, Vlogs, Music, Beauty, DIY/Crafts
- ✅ 10-12 curated templates per niche (120+ total templates)
- ✅ Pattern labels on each template (How-To, Listicle, Story, Challenge, Comparison, Reveal, Reaction, Review, Tutorial, Question)
- ✅ Niche-specific tips section with best practices for each category
- ✅ Click template to load with placeholder auto-selection
- ✅ Random template button for quick inspiration
- ✅ Collapsible section with state persistence
- ✅ Highlighted [PLACEHOLDER] syntax in templates
- ✅ "Optimal Length" badge for templates in 40-60 char range
- ✅ Command Palette integration (⌘K → "Niche Template Packs", "Gaming Templates", "Tech Templates", "Finance Templates", "Cooking Templates", "Fitness Templates", "Random Niche Template")
- ✅ Achievement tracking: "Niche Explorer" (3 niches), "Niche Master" (all 10 niches)
- ✅ Mobile responsive design
- ✅ Dark mode support
- Priority: MEDIUM — **DONE** — Pre-curated templates specifically designed for each YouTube category, saving creators time finding proven formats for their niche

## ✅ Trending: Sort by Title Score (COMPLETED 2026-01-31)
- ✅ New "✨ Title Score" option in Trending sort dropdown
- ✅ Batch scores all trending titles using full scoring algorithm
- ✅ Progress bar while scoring (processes chunks of 5 for performance)
- ✅ Cache scores in titleScoreCache to avoid re-scoring
- ✅ Score badges on video cards (🏆 A+ 90+, 🌟 A 80+, ✨ B 70+, 📝 C 60+, 📋 D <60)
- ✅ Medal badges for top 3 scored titles (🥇 🥈 🥉)
- ✅ Visual highlighting: gold border for excellent, blue for great, green for good
- ✅ Dark mode support with appropriate badge colors
- ✅ Command Palette integration (⌘K → "Sort by Title Score")
- ✅ Mobile responsive design
- Priority: MEDIUM — **DONE** — Helps identify well-crafted titles regardless of channel size or view count

## ✅ Scorer: Trending Rank Preview (COMPLETED 2026-01-31)
- ✅ After scoring your title, shows where it would rank among trending titles
- ✅ Displays rank position (e.g., "#7 of 50 trending titles")
- ✅ Percentile badges (Top 5%, Top 10%, Top 25%, Above Avg, Below Avg)
- ✅ Special badges for top 3 (🥇 #1!, 🥈 #2, 🥉 #3)
- ✅ Context text showing how many titles you beat/lose to
- ✅ Helpful hint when trending hasn't been scored yet with clickable link to sort
- ✅ Animated entrance with purple gradient styling
- ✅ Dark mode support
- ✅ Mobile responsive design
- Priority: MEDIUM — **DONE** — Gives immediate context to your score by comparing to real trending titles

## ✅ Quick Compare Stack (COMPLETED 2026-01-31)
- ✅ Collect titles while browsing for side-by-side comparison
- ✅ Floating widget shows count (bottom-right, appears when items added)
- ✅ Click ➕ button on any Trending or Cross-Niche title to add to stack
- ✅ Stack supports up to 8 titles
- ✅ Toggle button switches between ➕ (add) and 📊 (in stack)
- ✅ Click widget to open comparison modal
- ✅ "Score All" button scores all titles in batch
- ✅ Visual score bars with grades (A+ to F)
- ✅ Pattern badges detected for each title (Numbers, Questions, Emojis, How-To, etc.)
- ✅ Winner identification with trophy badge (🏆) when all scored
- ✅ Summary stats: total titles, average score, best score
- ✅ Individual title actions: Use in Scorer, Save to Swipe File, Copy, Remove
- ✅ "Use Best Title" button loads winner into Scorer
- ✅ "Save All" button adds all titles to Swipe File
- ✅ Persists in localStorage across sessions
- ✅ Command Palette integration (⌘K → "Compare Stack", "Clear Compare Stack")
- ✅ 3 new achievements: Title Collector, Comparison Pro (5+ titles), Stack Scorer
- ✅ Dark/light mode support
- ✅ Mobile responsive design
- Priority: MEDIUM — **DONE** — Streamlines the workflow of collecting and comparing multiple titles while browsing

## ✅ Scorer: Focus Mode (COMPLETED 2026-01-31)
- ✅ Full-screen overlay with minimal UI for distraction-free title crafting
- ✅ Real-time scoring as you type (debounced 400ms)
- ✅ Visual score ring with animated fill and grade badge (A+ to F)
- ✅ Character count bar with truncation markers (📱 Mobile 40, 🔍 Search 48, ✓ Optimal 60)
- ✅ Mini breakdown bars for Length, Hooks, Clarity, Power metrics
- ✅ Session timer tracking writing duration
- ✅ Smart contextual tips based on score and suggestions
- ✅ Quick actions: Save to Swipe File, Copy to clipboard, Full Analysis (exits to Scorer)
- ✅ Keyboard shortcuts: ⌘⇧F to toggle (global), Escape to close, Ctrl+Enter to save, Ctrl+Shift+C to copy
- ✅ Purple gradient 🧘 Focus button in Scorer actions bar
- ✅ Transfers title from main Scorer input when opening
- ✅ Command Palette integration (⌘K → "Focus Mode")
- ✅ Dark/light mode support
- ✅ Mobile responsive design
- Priority: MEDIUM — **DONE** — Perfect for when you want to craft the perfect title without distractions

## ✅ Scorer: Title Anatomy Visualizer (COMPLETED 2026-01-31)
- ✅ Collapsible panel in Scorer tab showing visual breakdown of title structure
- ✅ Color-coded word classification: Hook (purple), Subject (green), Specificity (pink), Emotion (orange/yellow), Format (blue), Context (teal), Neutral (gray)
- ✅ Real-time analysis updates as you type (debounced 300ms)
- ✅ Component detection: opening patterns (How to, Why, I tried, etc.), power/emotion words (amazing, secret, easy, etc.), specificity (numbers, times), format markers (brackets, colons), context (years, type markers like tutorial/guide)
- ✅ Interactive legend explaining each component type with descriptions
- ✅ Stats panel showing: Hook count, Power word count, Specific detail count, Structure score (Basic/Good/Strong)
- ✅ Contextual tips based on analysis: missing hooks, missing power words, missing specifics, structure improvements, warnings about too many power words
- ✅ Hover tooltips on each word explaining its classification
- ✅ Gradient styling for each word type with smooth hover effects
- ✅ Command Palette integration (⌘K → "Title Anatomy")
- ✅ Mobile responsive with adjusted legend and stat grid layouts
- ✅ Dark/light mode support
- Priority: MEDIUM — **DONE** — Helps users understand WHY titles work by visualizing their structural components

## ✅ Swipe File: Pattern Analysis & Filtering (COMPLETED 2026-01-31)
- ✅ Pattern filter dropdown to filter saved titles by pattern type (How-To, Listicle, Question, Numbers, Emoji, Vs, Story, Secret, Challenge, CAPS)
- ✅ Pattern Distribution Stats panel showing count of each pattern in collection
- ✅ Clickable stat cards for quick filtering (click pattern count to filter)
- ✅ Visual pattern badges on each saved title (color-coded by type)
- ✅ 10+ pattern detection rules (How-To, Listicle, Vs, Story, Secret, Challenge, Tutorial, Review, Warning, Truth/Revealed, plus basic: emoji, number, question, caps)
- ✅ Pattern badge colors: blue for How-To, green for Listicle, yellow for Question, purple for Numbers, pink for Emoji, red for Vs, etc.
- ✅ Stats panel is collapsible with toggle button
- ✅ Shows filtered count when filters active
- ✅ Command Palette integration (⌘K → "Filter: How-To Titles", "Filter: Listicle Titles", "Filter: Question Titles", "Filter: Titles with Numbers", "Clear Pattern Filter")
- ✅ Integrates with existing folder and search filters
- ✅ Mobile responsive design with grid adjustments
- Priority: MEDIUM — **DONE** — Helps users understand what patterns they've collected and identify gaps in their swipe file

## ✅ Title of the Day (COMPLETED 2026-01-31)
- ✅ Daily featured title banner on Trending tab
- ✅ Intelligent selection algorithm prioritizing educational value (optimal length, pattern usage, engagement rate, power words, front-loading)
- ✅ Date-seeded selection for consistent "title of the day" across sessions
- ✅ "Why This Works" breakdown with up to 4 educational reasons
- ✅ Bold highlights for key concepts (optimal length, specific numbers, question hook, power words, etc.)
- ✅ Pattern badges showing techniques used (Numbers, Question, Power Words, How-To, Brackets, Emoji, CAPS, Structure, Timely)
- ✅ Channel name and view count display
- ✅ Quick actions: Score It, Save to Swipe File, Copy, Watch on YouTube
- ✅ Dismissible per day (resets automatically next day)
- ✅ Animated golden banner with sparkle effect on icon
- ✅ Educational tip footer
- ✅ Command Palette integration (⌘K → "Title of the Day")
- ✅ Dark/light mode support
- ✅ Mobile responsive design
- Priority: MEDIUM — **DONE** — Helps users develop pattern recognition instincts by studying one great title daily

## ✅ My Published Titles Tracker (COMPLETED 2026-01-31)
- ✅ Collapsible "My Published Titles" panel in Scorer tab
- ✅ Mark current scored title as "Published" with optional video URL
- ✅ Extract video ID from various YouTube URL formats
- ✅ Duplicate detection (by title or video ID)
- ✅ Store published titles with predicted score and CTR in localStorage
- ✅ Backend API: POST /api/published (track new title)
- ✅ Backend API: GET /api/published/:videoId/stats (fetch real YouTube stats)
- ✅ Backend API: POST /api/published/analyze (accuracy analysis)
- ✅ Fetch actual YouTube stats: views, likes, comments, engagement rate, views/day, video age
- ✅ Performance tier classification: Viral (10K+/day), Excellent (1K+), Good (100+), Average (10+), Low
- ✅ Visual tier badges with color-coded styling
- ✅ Score comparison: Prediction accurate / Underperformed / Close to prediction
- ✅ Accuracy analysis panel: accuracy rate, total tracked, entries with stats
- ✅ Insights: correlation between predicted scores and actual performance
- ✅ Recommendations: personalized advice based on your title performance data
- ✅ Published entry cards: title, predicted score/CTR, actual stats, performance tier
- ✅ Individual entry actions: fetch stats, watch on YouTube, use in scorer, delete
- ✅ "Refresh All Stats" button to update all tracked videos
- ✅ Export to CSV with all data (predicted + actual)
- ✅ Command Palette integration (⌘K → "My Published Titles", "Refresh All Published Stats", "Export Published Titles")
- ✅ LocalStorage persistence with collapse state
- ✅ "Mark as Published" button enabled only after scoring a title
- ✅ Mobile responsive design
- ✅ Dark mode support
- Priority: HIGH — **DONE** — Creates a feedback loop to calibrate your scoring intuition and understand how well predictions correlate with actual YouTube performance

## ✅ Trending: Outlier Success Decoder (COMPLETED 2026-01-31)
- ✅ Decode button (🔍) appears on outlier video cards after running Scan Outliers
- ✅ Fetches channel's recent 30 video titles for comparison (cached 30 minutes)
- ✅ Analyzes 10+ pattern dimensions: emoji, numbers, questions, brackets, CAPS, how-to, listicle, secret/reveal, controversy, urgency, length
- ✅ Identifies what's UNUSUAL vs channel norm with specific percentages
- ✅ Detects power words and unique vocabulary not in channel's typical titles
- ✅ Identifies unusual opening words/phrases
- ✅ Success factors explaining WHY the differences worked psychologically
- ✅ Actionable takeaways list with specific recommendations
- ✅ Channel pattern baseline display (sample size, avg length, emoji%, number%, question%)
- ✅ One-click actions: Score This Title, Copy Title
- ✅ Modal UI with loading state, responsive design, dark mode support
- ✅ API endpoint: POST /api/outlier/decode
- ✅ CSS styling for decode modal, difference items, success factors, takeaways
- Priority: HIGH — **DONE** — The gold signal for learning: not just THAT a title outperformed, but WHY

## ✅ Trending Velocity Analyzer (COMPLETED 2026-01-31)
- ✅ Calculate views-per-hour growth rate for each trending video
- ✅ Velocity tiers: Rocket (100K+/hr), Fast (50K+/hr), Growing (10K+/hr), Steady (<10K/hr)
- ✅ Velocity badges on video cards with tier emoji and rate display
- ✅ Hover tooltips showing exact velocity and video age in hours
- ✅ "Sort by Velocity" option in sort dropdown
- ✅ Velocity filter dropdown: Rockets, Fast, Growing, Fresh (<24h)
- ✅ Stats bar shows average views/hr across trending videos
- ✅ Visual highlighting for high-velocity video cards (colored left borders)
- ✅ setVelocityFilter() method for programmatic access
- ✅ Command Palette integration (⌘K → "Show Rockets", "Show Fast", "Sort by Velocity", etc.)
- ✅ Integrates with existing text/pattern/age/outlier filters
- ✅ Mobile responsive design
- ✅ Dark mode support
- Priority: HIGH — **DONE**

## ✅ Title Market Scout (COMPLETED 2026-01-31)
- ✅ Search YouTube for videos with similar titles to analyze competitive landscape
- ✅ Saturation meter (0-100) with visual slider showing market competition
- ✅ Saturation levels: low/medium/high/very-high with corresponding opportunity ratings
- ✅ Key metrics dashboard: competitor count, avg views, top video views, similar title count
- ✅ Competitive insights: view analysis, similarity warnings, recency trends
- ✅ Differentiation opportunities: year tags, numbers, questions, how-to formats, brackets
- ✅ One-click apply for differentiation suggestions
- ✅ Strategic recommendations based on saturation level
- ✅ Top 15 competitors with title similarity scores (Jaccard + phrase matching)
- ✅ One-click actions: use competitor title, copy, watch on YouTube
- ✅ Collapsible section with toggle
- ✅ Achievement tracking (Market Scout badge)
- ✅ API endpoint: GET /api/market-scout?title= (uses 101 quota: search + video stats)
- ✅ Command Palette integration (⌘K → "Title Market Scout")
- ✅ Mobile responsive design
- ✅ Dark mode support
- Priority: MEDIUM — **DONE**

## ✅ Seasonality & Timing Advisor (COMPLETED 2026-01-31)
- ✅ Comprehensive seasonal calendar with 30+ major holidays/events (New Year, Valentine's, Super Bowl, Halloween, Christmas, etc.)
- ✅ Seasonal context detection (Winter, Spring, Summer, Fall) with relevant keywords
- ✅ Timing status analysis: "Perfect Timing", "Early Bird", "Off-Season" classification
- ✅ Seasonal score (0-100) measuring how timely the title is
- ✅ Active events detection (what's happening RIGHT NOW)
- ✅ Upcoming opportunities panel (what's coming in next 45 days)
- ✅ Off-season warnings with suggestions (e.g., "Christmas is 11 months away")
- ✅ Wrong-season detection (summer content in winter, etc.)
- ✅ Evergreen content detection (tutorials, guides work year-round)
- ✅ Trending seasonal keywords suggestions (click to add to title)
- ✅ Context endpoint showing current season and upcoming events
- ✅ US region events (Super Bowl, Thanksgiving, etc.)
- ✅ Full UI panel in Scorer tab with themes, warnings, opportunities
- ✅ Command Palette integration (⌘K → "Seasonality Advisor", "View Seasonal Opportunities")
- ✅ CSS styling with optimal/early/evergreen/warning states
- ✅ Mobile responsive design
- Priority: MEDIUM — **DONE**

## ✅ Pattern Recognition Quiz Mode (COMPLETED 2026-01-31)
- ✅ Interactive quiz to train pattern recognition skills
- ✅ Three quiz modes: Pattern ID (identify patterns in titles), Title Battle (predict winner by views), Score Guess (estimate title score)
- ✅ Three difficulty levels: Easy (5 questions), Medium (10), Hard (15)
- ✅ Real trending titles used as quiz content (requires loaded trending data)
- ✅ 12 patterns detected: Question, Number, Emoji, How-To, Brackets, CAPS, Listicle, Colon/Pipe, Challenge, Reaction, Secret/Reveal, Urgency
- ✅ Instant feedback after each answer with explanations
- ✅ Correct/incorrect/partial scoring with visual highlighting
- ✅ Quiz results summary with percentage score, letter grade (A+ to F), time taken, best streak
- ✅ Animated score ring visualization
- ✅ Personalized insights based on performance
- ✅ Persistent stats: total quizzes played, total correct, best streak, mastery level
- ✅ Mini stats display on quiz card (accuracy %, current streak)
- ✅ Mastery level progression: Beginner → Intermediate → Advanced → Expert → Master
- ✅ Quiz history stored in localStorage (last 50 quizzes)
- ✅ Keyboard support (Escape to close)
- ✅ Command Palette integration (⌘K → "Pattern Recognition Quiz", "Start Pattern Quiz")
- ✅ Mobile responsive design
- ✅ Achievement hooks for future integration
- Priority: MEDIUM — **DONE**

## ✅ Trending Pattern History Tracker (COMPLETED 2026-01-31)
- ✅ Auto-save daily pattern snapshots when trending is loaded
- ✅ Track 9 pattern metrics: emoji%, numbers%, questions%, CAPS%, brackets%, how-to%, listicle%, colons%, avg length
- ✅ "Pattern Trends" panel in Trending tab
- ✅ Sparkline mini-charts showing pattern evolution over time
- ✅ Rising/Stable/Fading indicators based on 20% threshold vs 7-day average
- ✅ Summary row showing which patterns are currently rising or fading
- ✅ 14 days of history stored per region in localStorage
- ✅ Included in full backup/restore system
- ✅ Command Palette integration (⌘K → "View Pattern Trends", "Clear Pattern History")
- ✅ Mobile responsive design
- Priority: HIGH — **DONE**

## ✅ Pattern Trend Forecast (COMPLETED 2026-01-31)
- ✅ Predictive analysis panel showing which patterns will be hot or cooling next week
- ✅ Three forecast categories: "🔥 Hot Next Week", "📍 At Peak Now", "❄️ Cooling Off"
- ✅ Momentum analysis (accelerating/steady/decelerating) based on rate-of-change acceleration
- ✅ Confidence indicator (high/medium/low) based on available data points
- ✅ Actionable insights section with prioritized recommendations
- ✅ Pattern-specific action suggestions (e.g., "Try adding 1-2 relevant emojis")
- ✅ Uses 14 days of pattern history for better predictions
- ✅ Needs minimum 3 days of data to generate forecasts
- ✅ Collapsible panel with show/hide toggle
- ✅ Command Palette integration (⌘K → "Pattern Forecast")
- ✅ Mobile responsive 3-column → 1-column grid
- Priority: MEDIUM — **DONE**

## ✅ My Custom Templates (COMPLETED 2026-01-31)
- ✅ New collapsible "🗂️ My Templates" section in Scorer tab (above built-in templates)
- ✅ Create custom title templates with [PLACEHOLDER] syntax
- ✅ Template name, category, and optional notes
- ✅ 9 categories: General, How-To, Listicle, Question, Story, Curiosity, Comparison, Urgency, Personal
- ✅ Click template card to use → loads into scorer with first placeholder auto-selected
- ✅ Edit and delete individual templates
- ✅ Export templates as JSON for sharing/backup
- ✅ Import templates from JSON (merge or replace modes)
- ✅ Included in full app backup/restore system
- ✅ Live preview with highlighted placeholders in editor
- ✅ Persistent collapse state
- ✅ Template count stats display
- ✅ 3 new achievements: Template Creator (1 template), Template Collector (5 templates), Template Master (10 templates)
- ✅ Command Palette integration: "My Custom Templates", "Create New Template", "Export My Templates", "Import Templates"
- ✅ Mobile responsive design
- ✅ Dark mode support
- Priority: MEDIUM — **DONE**

## ✅ Daily Goals & Streaks (COMPLETED 2026-01-31)
- ✅ Daily Goals button in status bar with mini progress indicator
- ✅ Goals modal with streak banner (animated fire emoji, current streak, best streak)
- ✅ Three configurable daily goals: Score X titles, Save Y to Swipe File, Score 80+ on any title
- ✅ Visual progress bars and completion checkmarks for each goal
- ✅ "All goals completed" celebration message
- ✅ Customizable goal targets (adjustable via ⚙️ Customize button)
- ✅ Streak tracking: consecutive days of completing all goals
- ✅ Streak badge in status bar (🔥) when streak is active
- ✅ History section showing last 7 days with checkmarks per goal
- ✅ Progress auto-tracking: scores and swipe file saves count automatically
- ✅ Daily reset at midnight (preserves streak if previous day was complete)
- ✅ Included in full backup/restore system
- ✅ Rotating motivational tips
- ✅ Command Palette integration (⌘K → "Daily Goals", "Customize Daily Goals")
- ✅ Mobile responsive design
- ✅ Dark mode support
- Priority: MEDIUM — **DONE** — Adds daily engagement with achievable goals and streak motivation

## ✅ Weekly Progress Report (COMPLETED 2026-01-31)

**Personal analytics summary for your title creation journey:**
- ✅ Summary of titles scored this week vs last week with change indicators
- ✅ Average score trend (improving/declining/stable) with delta points
- ✅ Most used patterns in your titles with percentages
- ✅ Best title of the week with score and preview
- ✅ Achievement progress (rank, points, unlocks count)
- ✅ Grade distribution visualization (A+ through F with colored bars)
- ✅ Patterns to try (blind spots) — underused patterns highlighted
- ✅ Personalized insights based on your activity (up to 3)
- ✅ Actionable recommendations for next week (up to 4)
- ✅ Accessible via Command Palette (⌘K → "Weekly Progress Report")
- ✅ Accessible via 📈 "Weekly" button in status bar
- ✅ Exportable as markdown for journaling
- ✅ Week-over-week comparison with visual indicators
- ✅ Mobile responsive design
- ✅ Dark mode support
Priority: MEDIUM — **DONE** — Helps users track their growth, identify patterns, and stay motivated

---

## ✅ UX: Global Title Search (COMPLETED 2026-01-31)
**Feature:** Unified search across all your title data — Swipe File, Score History, and Tracked Channels

- ✅ New search modal accessible via ⌘⇧G keyboard shortcut
- ✅ Command Palette integration (⌘K → "Global Title Search")
- ✅ Added to keyboard shortcuts modal
- ✅ Search across three data sources:
  - ✅ Swipe File (titles + notes)
  - ✅ Score History
  - ✅ Tracked Channel videos
- ✅ Filter checkboxes to include/exclude sources
- ✅ Search highlights matching text in results
- ✅ Results grouped by source with icons (📚 📊 👀)
- ✅ Each result shows: title, score/grade, timestamp, quick actions
- ✅ Quick actions: Copy to clipboard, Save to Swipe File (if not already saved)
- ✅ Click any result to load it in Scorer for full analysis
- ✅ Keyboard navigation: ↑/↓ to navigate, Enter to select, Esc to close
- ✅ Stats bar shows result count breakdown by source
- ✅ Minimum 2 characters to trigger search
- ✅ Max 10 results per group to keep UI manageable
- ✅ Debounced search input (200ms) for performance
- ✅ Integrates with tracked channel data (loads when tracker loads)
- ✅ Purple gradient styling matching app theme
- ✅ Mobile responsive design (stacked layout, hidden keyboard hints on mobile)
- ✅ Dark mode support
Priority: MEDIUM — **DONE** — Find any title you've interacted with by searching once instead of checking each tab

---

## ✅ UX: Enhanced Keyboard Shortcuts Reference ⌨️ (COMPLETED 2026-02-01)
**Feature:** Comprehensive, categorized keyboard shortcuts modal with all 25+ shortcuts

**Problem:** The current shortcuts modal (press `?`) only shows 12 basic shortcuts, but the app has 25+ shortcuts scattered across features (⌘⇧F Focus Mode, ⌘⇧S Quick Score, ⌘⇧B Brain Dump, ⌘⇧G Global Search, ⌘⇧N Scratchpad, ⌘⇧V Clipboard History, ⌘⇧W Title Wizard, ⌘⇧K Creativity Sparks, etc.). Power users can't discover all available shortcuts.

**Implementation:**
- ✅ Update existing shortcuts-modal in index.html to include ALL shortcuts
- ✅ Organize shortcuts by category:
  - ✅ **Navigation** (Ctrl+0-5 tabs, ⌘K palette, Ctrl+R refresh)
  - ✅ **Scorer Tools** (⌘⇧S quick score, ⌘⇧F focus, ⌘⇧W wizard, ⌘⇧B brain dump, ⌘⇧K sparks, ⌘Z undo, ⌘⇧Z redo, ⌘Enter score all)
  - ✅ **Widgets** (⌘⇧N scratchpad, ⌘⇧V clipboard history)
  - ✅ **Search** (⌘⇧G global search, / filter)
  - ✅ **General** (? help, Esc close, arrows navigate, Enter select, Tab apply)
- ✅ Visual category headers with icons (🧭 🔧 🔍 ✨ ⚡)
- ✅ CSS styling with modern 2-column card-based layout
- ✅ Mobile responsive (stacked on small screens)
- ✅ Tip footer suggesting Command Palette for more
- ✅ Dark mode support via CSS variables

**Why this matters:**
- Power users can discover all shortcuts in one place
- Reduces friction for keyboard-first workflows
- Documents features users might not know exist
- Completes the keyboard shortcut documentation

Priority: LOW — **DONE**

---

## Feature Ideas
- ✅ Export titles to CSV
- ✅ Dark/light mode toggle
- ✅ Keyboard shortcuts
- ✅ Saved searches (covered by region/category presets)
- ✅ Title history tracking
- ✅ Full data backup & restore (export/import all data)
- ✅ Daily Title Challenge (gamified practice system)
- ✅ Trending Freshness Filter (filter by publish time)
- ✅ Achievement System (gamification with badges, points, ranks)
- ✅ Pre-Flight Checklist (final validation before publishing)
- ✅ Playlist Title Analyzer (analyze any YouTube playlist)
- ✅ Niche Pattern Gap Analyzer (find untapped patterns in your niche)
- ✅ Trending Channel Outlier Scanner (find videos outperforming their channel average)
- ✅ Personal Pattern Coach (personalized recommendations based on your title history vs trending)
- ✅ Regional Pattern Comparison (compare title patterns across countries)
- ✅ Swipe File Score Badges & Sort by Score (see which saved titles are your best)
- Browser extension (future - significant effort)
- Email digest of trending titles (future - needs email service)

## ✅ Swipe File: Score Badges & Sort by Score (COMPLETED 2026-01-31)
**Feature:** See which saved titles are your best at a glance
- ✅ Score badges on each Swipe File item (0-100 score + grade A+ to F)
- ✅ Color-coded styling (gold for A+, green for A, blue for B, yellow for C, gray for D/F)
- ✅ New sort dropdown: Newest First, Oldest First, Highest Score, Lowest Score, A→Z, Z→A
- ✅ "⭐ Score All" button to batch-score all unscored titles
- ✅ Progress indicator while scoring (processes in batches of 5)
- ✅ Score cache persists in localStorage across sessions
- ✅ Included in full backup/restore system (swipeScores + swipefileSort)
- ✅ Command Palette integration (⌘K → "Score All Titles", "Sort by Score (High→Low)", "Sort by Date (Newest)")
- ✅ Orange gradient styling for Score All button
- ✅ Mobile responsive design
- ✅ Dark mode support
- Priority: MEDIUM — **DONE** — Instantly identify your best saved titles without clicking through each one

## ✅ Playlist Title Analyzer (COMPLETED 2026-01-31)
- ✅ Paste any YouTube playlist URL or playlist ID
- ✅ Fetch playlist metadata (title, channel, description, thumbnail, video count)
- ✅ Fetch all videos with full stats (views, likes, comments, engagement rate)
- ✅ Pattern analysis (questions %, numbers %, how-to %, listicles %, emojis %, brackets %, colons %)
- ✅ Top words cloud with click-to-use in title
- ✅ Best performer banner with one-click use in Scorer
- ✅ Video list with filter (search by title text)
- ✅ Video list with sort (by playlist position, views, engagement, title length)
- ✅ Individual video actions (use in Scorer, save to Swipe File, copy title)
- ✅ Copy all titles button
- ✅ Save all titles to Swipe File button
- ✅ Supports playlist ID extraction from various URL formats
- ✅ Fetches up to 100 videos per playlist (pagination supported)
- ✅ Command Palette integration (⌘K → "Analyze Playlist")
- ✅ Mobile responsive design
- Priority: MEDIUM — **DONE**

## ✅ Niche Pattern Gap Analyzer (COMPLETED 2026-01-31)
- ✅ Backend API endpoint `/api/niche-gaps` that compares tracked competitors vs trending
- ✅ 28+ viral patterns detected (How-To, Listicle, Challenge, Vs, Tutorial, Review, Story, Secret, Revealed, Warning, Reaction, Roast, Transform, Finally, News, Dated, Urgency, FOMO, Question, Number, Bracket, Emoji, CAPS, etc.)
- ✅ Gap score calculation (trending % - competitor %)
- ✅ Opportunity classification (high/medium/low based on gap score)
- ✅ Summary stats (competitor titles analyzed, trending videos analyzed, gaps found, high opportunity count)
- ✅ Gap cards with: label, type tag, description, stats grid (trending %, competitor %, gap score)
- ✅ Trending examples for each gap with view counts and one-click actions
- ✅ Ready-to-use templates for each pattern type
- ✅ One-click actions: use in Scorer, save to Swipe File, copy title/template
- ✅ Click examples to open video on YouTube
- ✅ Loading state with spinner
- ✅ Error handling for no tracked channels or API issues
- ✅ Empty state when no significant gaps found
- ✅ CSS styling with opportunity-based color coding (green/yellow/gray borders)
- ✅ Command Palette integration (⌘K → "Analyze Niche Gaps")
- ✅ Mobile responsive design
- Priority: HIGH — **DONE**

## ✅ Trending Channel Outlier Scanner (COMPLETED 2026-01-31)
- ✅ Backend API endpoint `/api/trending/scan-outliers` that analyzes videos vs channel averages
- ✅ POST endpoint accepts array of videos with id, channelId, viewCount
- ✅ Fetches channel's recent 20 videos to calculate average views
- ✅ Uses trimmed mean (excludes top/bottom 10%) for fair channel averages
- ✅ Calculates multiplier (video views / channel avg) for each video
- ✅ Tier classification: mega (10x+), super (5x+), strong (3x+), normal (2x+)
- ✅ Caches channel stats for 30 minutes to reduce API calls
- ✅ Processes channels in batches of 5 for efficiency
- ✅ Limits to 25 unique channels per scan for quota management
- ✅ "🚀 Scan Outliers" button in Trending tab filter bar
- ✅ Stats banner showing scan summary (scanned count, outliers by tier)
- ✅ Outlier filter dropdown (2x+, 3x+, 5x+, 10x+) - hidden until scan run
- ✅ Outlier badges on video cards showing multiplier and tier emoji
- ✅ Hover tooltips showing exact views vs channel average
- ✅ Visual highlighting for outlier video cards (colored left borders, gradient backgrounds)
- ✅ Clear scan button to reset outlier data and filters
- ✅ Achievement unlock ("Outlier Hunter") for first scan
- ✅ Command Palette integration (⌘K → "Scan for Channel Outliers", "Show 3x+ Channel Avg", etc.)
- ✅ CSS styling with tier-based colors (purple for mega, blue for super, yellow for strong, red for normal)
- ✅ Mobile responsive design
- Priority: HIGH — **DONE**

## ✅ Pre-Flight Checklist (COMPLETED 2026-01-31)
- ✅ Collapsible panel at bottom of Scorer tab
- ✅ Auto-checks updated on score (7 items): title length, score threshold, truncation, hooks, front-loading, readability, authenticity
- ✅ Manual checklist (5 items): thumbnail synergy, competitor check, search keywords, description/tags ready, title-content promise match
- ✅ Pass/warn/fail visual indicators with detailed feedback
- ✅ Status badge showing X/12 ✓ progress
- ✅ Notes section for personal reminders
- ✅ Copy full report to clipboard for team sharing
- ✅ Persistent manual checks in localStorage
- ✅ Collapse state persistence
- ✅ Command Palette integration (⌘K → "Open Pre-Flight Checklist", "Copy Pre-Flight Report", "Reset Pre-Flight Checks")
- ✅ Mobile responsive
- Priority: MEDIUM — **DONE**

## ✅ Achievement System (COMPLETED 2026-01-31)
- ✅ 40+ achievements across 7 categories (Scoring, Quality, Patterns, Explorer, Challenges, Tournaments, Special)
- ✅ Points system with rank progression (Novice → Apprentice → Journeyman → Expert → Master → Grandmaster → Legend)
- ✅ Rarity tiers (common/uncommon/rare/epic/legendary) with distinct styling
- ✅ Progress tracking for multi-step achievements (shows X/Y progress bars)
- ✅ Animated unlock toasts with celebration effects
- ✅ Achievements modal accessible via 🏆 button in header
- ✅ Badge counter on achievements button showing total unlocked
- ✅ Filter achievements by: All, Unlocked, Locked, Rare
- ✅ Command Palette integration (⌘K → "View Achievements")
- ✅ Tracks: titles scored, high scores (70/80/90/95/100), pattern usage, features explored
- ✅ Time-based achievements (Night Owl 12am-5am, Early Bird 5am-7am, Weekend Warrior)
- ✅ Challenge/tournament achievements (streaks, 3-star performances)
- ✅ Special achievements (improvement tracking, competitor beats, power user)
- ✅ Meta achievements (Completionist at 30 unlocks, Title Legend at 1000 points)
- ✅ LocalStorage persistence
- Priority: MEDIUM — **DONE**

## ✅ Trending Freshness Filter (COMPLETED 2026-01-31)
- ✅ New dropdown in Trending tab controls to filter by publish time
- ✅ Options: All Time, Last 24h (🔥), Last 48h (⚡), This Week (📅), Last 2 Weeks (📆)
- ✅ Integrates with existing text filter and pattern filter
- ✅ Filter counter shows filtered/total count when active
- ✅ Command Palette integration (⌘K → "Show Last 24 Hours" / "Show This Week" / etc.)
- ✅ setAgeFilter() method for programmatic access
- ✅ Demo data updated with varied publish dates for testing
- ✅ Helps identify fresh trends vs established content
- Priority: HIGH — **DONE**

## ✅ Daily Title Challenge (COMPLETED 2026-01-31)
- ✅ Daily randomized topics from 45+ niches (tech, gaming, education, finance, lifestyle, etc.)
- ✅ 3 difficulty levels (easy/medium/hard) with scaled target scores
- ✅ Optional constraints (length limits, must include emoji/number, style requirements)
- ✅ Bonus objectives system (+2-5 points for extra achievements like numbers, questions, power words)
- ✅ Star rating system (1-3 stars based on score above target)
- ✅ Streak tracking (current streak, best streak, total wins)
- ✅ Progress persistence in localStorage
- ✅ Challenge history per day with best scores and attempt counts
- ✅ Collapsible panel on Scorer tab with collapse state persistence
- ✅ 'Use in Full Scorer' button to continue analyzing
- ✅ 'Try Again' button for quick iteration
- ✅ Command Palette integration (⌘K → "Daily Title Challenge")
- ✅ Character counter for title input
- ✅ Mobile responsive design
- Priority: MEDIUM — **DONE**

## ✅ Title Tournament Mode (COMPLETED 2026-01-31)
- ✅ Bracket-style elimination to find the best title from multiple options
- ✅ Add titles manually, from Swipe File, or from Score History
- ✅ Optional shuffle for randomized bracket seeding
- ✅ Head-to-head battles with live scoring and factor breakdowns
- ✅ Winner/loser visual animations
- ✅ Round progression (Round 1 → Semi-Final → Final)
- ✅ Handles odd numbers with automatic byes
- ✅ Full bracket results view showing all battles
- ✅ Champion crowning with animated celebration
- ✅ Tournament stats (contestants, battles, average score)
- ✅ One-click actions: use champion in Scorer, save to Swipe File, copy
- ✅ Sample titles button for demo/testing
- ✅ Command Palette integration (⌘K → "Title Tournament")
- ✅ Escape key to close modal
- ✅ Mobile responsive design
- Priority: MEDIUM — **DONE**

## ✅ Description & Tags Generator (COMPLETED 2026-01-31)
- ✅ Generate complete YouTube video descriptions from titles
- ✅ Content-type aware descriptions (tutorial, review, listicle, story, challenge, explainer, etc.)
- ✅ Hook/opening line tailored to content type
- ✅ Timestamp template placeholders (customizable by content type)
- ✅ Value proposition and CTA sections
- ✅ Links & resources placeholder section
- ✅ Channel about section
- ✅ Auto-disclaimers for money/sponsored content
- ✅ YouTube tags generation (30+ tags, 500 char limit tracking)
- ✅ Priority tags highlighted (first 5 = most SEO important)
- ✅ Click individual tags to copy
- ✅ Pinned comment suggestions (3 options per content type)
- ✅ Recommended comment highlighted
- ✅ Hashtags for description (3-5 relevant hashtags)
- ✅ Click-to-copy for all sections
- ✅ Editable description textarea
- ✅ Command Palette integration (⌘K → "Generate Description & Tags")
- ✅ Mobile responsive design
- Priority: HIGH — **DONE**

## ✅ Beat This Title - Competitor Intelligence (COMPLETED 2026-01-31)
- ✅ Analyze any competitor's YouTube video via URL
- ✅ Identify competitor title weaknesses (missing numbers, no curiosity gap, weak opener, etc.)
- ✅ Generate 5 higher-scoring title alternatives designed to outperform
- ✅ Each variation shows score improvement delta (+12 pts)
- ✅ Uses proven patterns: How-to, Question, Controversy, Personal experiment, etc.
- ✅ One-click to use variation in scorer
- ✅ One-click copy to clipboard
- ✅ One-click save to Swipe File
- ✅ Integrated into existing Video Lookup panel (⚔️ Beat This Title button)
- ✅ Backend API generates context-aware variations
- ✅ Command Palette integration (⌘K → "Beat a Competitor Title")
- Priority: HIGH — **DONE**

## ✅ Floating Quick Score Widget (COMPLETED 2026-01-31)
- ✅ Floating button (⚡) in bottom-right corner, accessible from any tab
- ✅ Click to expand mini-scorer overlay
- ✅ Type title → see instant score (0-100) with grade badge
- ✅ "Full Analysis" button opens full Scorer with the title pre-filled
- ✅ Keyboard shortcut (⌘+Shift+S or Ctrl+Shift+S)
- ✅ Collapsible, auto-hides on Scorer tab
- ✅ Works without leaving current tab context
- ✅ Save to Swipe File, Copy to clipboard buttons
- ✅ Mini breakdown bars (Length/Hooks/Clarity/Power)
- ✅ Command Palette integration (⌘K → "Quick Score Title")
- Priority: MEDIUM — **DONE**

## ✅ COMPLETED: YouTube Search Autocomplete Tool (Keyword Discovery)
- ✅ Enter topic/keyword → fetch YouTube autocomplete suggestions (what people actually search)
- ✅ Shows trending search queries related to your topic
- ✅ Click suggestions to insert into title or use as inspiration  
- ✅ Discover long-tail keywords people are actually typing
- ✅ Expand results feature (searches variations like "how to X", "best X", etc.)
- ✅ Copy all suggestions to clipboard
- ✅ Related search variations (quick chips for "X tutorial", "X for beginners", etc.)
- ✅ Command Palette integration (⌘K → "Keyword Discovery")
- ✅ Live search as you type (debounced)
- ✅ NO API KEY REQUIRED — uses YouTube's public autocomplete endpoint
- Priority: HIGH — **DONE 2026-01-31**

## Improvements
- ✅ Title comparison mode (score two titles side-by-side)
- ✅ Save/load score history (localStorage)
- ✅ Customizable scoring weights
- ✅ Light mode toggle
- ✅ Better phrase heatmap (real heatmap grid, not just word cloud)
- ✅ Region/category presets
- ✅ Competitor title pattern comparison vs trending
- ✅ Add API usage meter (show remaining quota)
- ✅ Auto-save favorite titles (with folder organization)
- ✅ Batch scoring (score multiple titles at once) → Enhanced: now supports 50 titles, file upload, filtering, export
- ✅ PWA support (installable, offline mode)
- ✅ Undo/Redo for title input (buttons + keyboard shortcuts)

## Completed Recently
- ✅ Scorer: Personal Score Context — instant comparison to your personal history after scoring! 📊 Shows how your current score compares to your average (+X above / -X below / at average), plus quick stats (your avg, best, total scored). Four visual states: above average (green), below average (red), at average (gray), new personal best (gold). Requires 3+ scored titles for meaningful data. Updates automatically. Mobile responsive, dark mode support. Provides immediate personal context alongside trending comparison.
- ✅ Scorer: Personal Best Celebration — motivation boost when you beat your all-time best! 🏆 Automatic detection and celebration when you score a title that beats your personal best. Animated celebration toast with confetti burst (30 pieces, 6 colors), golden badge showing improvement (+X from previous best), special "PERFECT SCORE!" messaging for 100s. Badge auto-hides after 10 seconds. Achievement tracking: "Self Improver" (first personal best), "Climbing Higher" (5 bests), "Unstoppable Growth" (10 bests). Command Palette "View Personal Best" opens modal with: all-time best score/title/date, stats (total scored, average, perfect 100s), quick actions ("Try to Beat It", "Use This Title"). CSS animations: confetti fall, trophy shine, shimmer, badge pop-in. Mobile responsive, dark mode support. Adds gamification and motivation to scoring experience!
- ✅ Scorer: Voice Title Input — dictate your title ideas hands-free! 🎤 New microphone button next to undo/redo controls in title input area. Uses browser's built-in Web Speech API (no API key needed). Click to start listening (red pulse animation), speak your title, auto-transcribed with capitalization. Real-time interim results while speaking. Supports continuing from existing text. Error handling for microphone issues, permission denied, no speech detected. Visual feedback with purple/red button states. Command Palette integration (⌘K → "Voice Title Input"). Works on Chrome, Edge, Safari. Mobile responsive, dark mode support. Perfect for creative brainstorming — speak instead of typing!
- ✅ Trending: Pattern Combo Analyzer — discover which element combinations work best together! 🧬 Analyzes trending titles for 2-element and 3-element pattern combinations (e.g., "Question + Number", "Emoji + How-To + Brackets"). Shows frequency and average views, highlights Power Combos that outperform average, auto-generated insights, Command Palette integration (⌘K → "Pattern Combos").
- ✅ Scorer: Smart Emoji Picker — context-aware emoji suggestions based on title topic and tone (detects 17 topic categories + 8 tone types, top picks with match percentages, categorized emoji grids for Topic/Tone/Trending, click-to-insert at start/end/both, smart tips, Command Palette integration)
- ✅ Analysis: Regional Pattern Comparison — compare title patterns across multiple countries side-by-side! 🌍 Select 2-6 regions (US, UK, India, Japan, Brazil, Germany, France, S. Korea, Mexico, Australia, Indonesia, Philippines), see key regional differences with % spreads, pattern comparison chart with highest values highlighted, regional profile cards with top patterns and #1 trending titles, unique regional characteristics showing what each region does more/less than average. API endpoint `/api/regional-comparison` fetches trending from all regions in parallel with caching. Perfect for international channels and market expansion research. Command Palette integration (⌘K → "Regional Pattern Comparison"). Mobile responsive.
- ✅ Scorer: Déjà Vu Detector — never score the same title twice! 🔮 As you type, automatically detects if your title is similar to one you've scored before (60%+ Jaccard similarity). Shows purple banner with similarity %, matching title, its score, and timestamp. "Use" button loads previous title instantly. Debounced for performance. Prevents wasted effort rescoring similar ideas. Command Palette integration (⌘K → "Check Déjà Vu"). Animated purple gradient styling, mobile responsive.
- ✅ Scorer: Personal Pattern Coach — personalized recommendations based on YOUR title history vs trending patterns! 🎓 Collapsible panel compares 12 patterns (questions, numbers, emojis, how-to, brackets, caps, listicle, length, urgency, power words, personal "I") to trending video averages. Visual comparison bars (purple = yours, pink = trending). Identifies "blind spots" — patterns trending videos use that you rarely do. Detects "overused" patterns. Generates 3-5 personalized tips with explanations and "Try It" action buttons that load example templates. "Apply Random Tip" button. Caches trending patterns for 30 mins. Requires 5+ scored titles to unlock. Command Palette integration (⌘K → "Personal Pattern Coach", "Refresh Pattern Analysis"). Dark mode support, mobile responsive.
- ✅ Scorer: Auto-Score on Paste — instant analysis when pasting titles! Paste any title (10+ chars) and it auto-scores immediately, saving a click. Toggle switch (⚡ Auto-score paste) in scorer input area for quick enable/disable. Animated "⚡ Auto-scoring..." indicator with pulse effect. Toast notification confirms auto-scored. Enabled by default, preference persists in localStorage. Hidden on mobile (use Command Palette instead). Command Palette integration (⌘K → "Toggle Auto-Score on Paste"). Speeds up competitor analysis workflow.
- ✅ Scorer: Title Draft Persistence — auto-save working title to localStorage (debounced 500ms to avoid excessive writes), restores draft on page load with "from X ago" notification, visual "💾 Draft saved" indicator badge with quick-clear button (✕), draft expires after 7 days to avoid stale content, Command Palette integration (⌘K → "Clear Title Draft"), mobile-responsive indicator styling, prevents losing work on accidental refresh, tab switch, or session close
- ✅ Trending: Viral Pattern Badges — each trending title now displays which proven viral patterns it uses (20+ patterns: How-To, Listicle, Challenge, Vs, Tutorial, Review, Story, Secret, Warning, Reaction, Transform, News, Urgency, FOMO, etc.), pattern filter dropdown to filter by specific format type, Command Palette integration for quick filtering (⌘K → "Show How-To Titles" / "Show Listicle Titles" / etc.), colored badges with distinct styling per pattern category, makes viral patterns instantly recognizable at a glance
- ✅ Scorer: Enhanced Bulk Title Import & Analysis — import up to 50 titles at once via paste or drag-drop file upload (.txt/.csv), progress bar during scoring, statistics dashboard showing average score/best/worst/grade distribution, sortable results table (score desc/asc, alphabetical, by length), filter by score range (90+/80+/70+/below 70), search within results, export filtered results to CSV, copy top 5 winners, one-click actions (✨ use in Scorer, 💾 save to Swipe File, 📋 copy), load sample titles button for testing, mobile responsive design, Command Palette integration (⌘K → "Bulk Import & Score")
- ✅ Swipe File: Notes/Annotations — add personal notes to saved titles explaining why you saved them, patterns to steal, or how to adapt them (📝 button per item, inline editor with Ctrl+Enter to save, Escape to cancel, search includes notes, exports include notes with 💭 prefix, visual left-border indicator for items with notes, fixed missing addToSwipeFile method, source tracking from Generator, Command Palette search integration)
- ✅ Analysis: Peak Publishing Times Analyzer — day×hour heatmap showing when trending videos are published, best day and golden hour stats with highlighted metrics, weekend vs weekday percentage analysis, prime time (6-10pm) tracking, top 5 publishing slots with visual bars, actionable scheduling insights (weekend trends, early bird patterns), timezone-aware display (uses viewer's local time), Command Palette integration (⌘K → "Peak Publishing Times"), mobile responsive design, hover tooltips on heatmap cells
- ✅ Scorer: Content Brief Generator — generate comprehensive production briefs from titles to help create videos that deliver on title promises (auto-detects 12 content types: tutorial/review/listicle/comparison/story/challenge/explainer/news/entertainment/gaming/reaction/general, extracts title promises with importance levels, opening hook suggestions with timing, recommended video structure with pacing guidance, interactive key points checklist, suggested video length min/optimal/max with notes, thumbnail direction elements/text/colors/face tips, audience expectation analysis: mindset/patience/expertise/wants, CTA ideas with click-to-copy, content pitfalls with prevention tips, retention hooks: pattern interrupts/curiosity loops/progress indicators/value previews, export as Markdown or download as text file, "Use in Brief" button after scoring, Command Palette integration)
- ✅ Scorer: Multi-Platform Title Adaptor — adapt YouTube titles for TikTok, Instagram, LinkedIn, Twitter/X, and Facebook with platform-specific optimizations (tone adjustments, length optimization, hashtag suggestions), platform fit scoring 0-100 with visual badges, 3 quick variations per platform with click-to-apply, suggested hashtags per platform (click to copy), best platform fit detection, Command Palette integration, mobile responsive
- ✅ Scorer: Interactive Word Swap Tool — click any word to see instant alternatives (synonyms, power words, strong openers, specific numbers), one-click swap with live preview, context-aware suggestions based on word position, 100+ curated YouTube-optimized word alternatives, category indicators for word types, mobile-responsive popup
- ✅ Scorer: Score History Search & Filter — search history by title text, filter by score range (90+/80+/70+/below 70), filter by grade (A+/A/B/C/D/F), export filtered results to CSV with filtered count display, Command Palette integration, mobile responsive
- ✅ Scorer: YouTube Shorts Optimizer — dedicated analysis for short-form video titles (Shorts-specific scoring with optimal 30-50 char range vs long-form 40-60, hashtag analysis with #shorts detection and niche suggestions, hook detection for POV/series/challenge formats, mobile-first readability, trending Shorts pattern detection, scroll-stop potential rating, one-click apply suggested optimized versions, click-to-add hashtags from suggestions)
- ✅ Scorer: Quick Video Lookup — paste any YouTube URL to fetch real video stats (views, likes, comments, engagement rate), see performance badge (Viral/Excellent/Good/Average/Low), auto-load title into scorer for full analysis, save to Swipe File, Command Palette integration (⌘K → "Analyze from URL")
- ✅ Analysis: Topic Title Research — enter any topic to discover what titles work best (searches YouTube, analyzes top results for patterns/stats/recommendations, displays winning patterns with percentages, common words cloud, actionable recommendations, top-performing titles with scores, click-to-use in Scorer, save to Swipe File)
- ✅ Scorer: Undo/Redo - Undo/redo buttons (↶/↷) next to character count, Ctrl+Z/Ctrl+Shift+Z keyboard shortcuts, debounced state tracking (500ms), max 50 undo states, Command Palette integration, updates health indicator and YouTube preview on undo/redo
- ✅ Full Data Backup & Restore - Export ALL data (tracked channels, swipe file, score history, settings, presets) as single JSON file; import with merge or replace modes; drag-drop interface; preview before import; accessible via Command Palette (⌘/Ctrl+K → "Backup")
- ✅ Enhanced Status Bar - Persistent footer showing live stats: API quota usage (mini progress bar + detailed modal), titles scored today, tracked channels count, swipe file items; auto-refresh, responsive mobile design
- ✅ Command Palette (⌘/Ctrl+K) - Modern quick-access interface with fuzzy search, keyboard navigation, categorized commands (Navigation, Actions, Quick Tools, Swipe File), shortcut hints
- ✅ Clickbait/Authenticity Meter (measures clickbait level 0-100 with visual spectrum, detects clickbait vs authenticity indicators, audience fit analysis, content type recommendations)
- ✅ Speakability Analyzer (how easy is the title to say aloud - syllable count, rhythm analysis, tricky sounds detection, speaking guide with time/words/rhythm, clean version for speech, A+-F grading, improvement suggestions)
- ✅ Title Brainstormer (topic → 37 title ideas across 15 patterns, auto-scored, filtered by category, one-click use)
- ✅ Voice & Tone Analyzer (understand title personality across 6 dimensions: Formality/Energy/Warmth/Confidence/Edge/Creativity, voice archetype detection with 8 archetypes, content-type fit recommendations, voice signals breakdown, brand consistency tips)
- ✅ Title Memorability Analyzer (measures how likely viewers will remember and recall titles - chunking analysis based on Miller's Law, distinctive word detection, concrete imagery recognition, rhythm patterns (alliteration/comparisons), emotional word encoding, story elements, named entity detection, recall simulation showing what viewers will likely remember, improvement suggestions)
- ✅ Title Energy Meter (visual gauge 1-10 from Zen to Explosive, measures title intensity through punctuation/CAPS/power words/emojis, content type matching for 13 content types with ideal energy ranges, energy factors breakdown with combo bonus, adjustment suggestions with one-click apply)
- ✅ Title Grade Report Card (unified summary view combining all scores - letter grade A+ to F, animated score ring, dimension bars for Core/CTR/Shareability/SEO/Originality/Shelf Life, auto-detected strengths & weaknesses, quick stats row, smart verdict with emoji, copy to clipboard, export as PNG image)
- ✅ History Statistics Dashboard (toggle stats panel showing average score, best score, total titles scored, trend analysis comparing recent vs older scores, grade distribution visualization, pattern insights detecting your title style, best title display with one-click use, score progress sparkline chart)
- ✅ Target Audience Analyzer (WHO will this title attract - demographics prediction for 5 age groups, viewer intent classification, content expectations detection, interest cloud, niche alignment scoring, targeting insights)
- ✅ Psychology Deep Dive (explains WHY titles work psychologically - detects 10 cognitive biases with detailed explanations, questions planted in viewer's mind, emotional responses triggered, implicit promises made, psychological hooks used, educational insights and suggestions)
- ✅ CTR Predictor (estimates click-through rate 1-15% based on YouTube click psychology, 6 triggers: curiosity gap, emotional hook, social proof, specificity, urgency/FOMO, clarity; context-specific CTR for Search/Suggested/Homepage/Notifications; benchmark scale; penalties; actionable suggestions with potential gain)
- ✅ Viral Shareability Analyzer (social platform fit, quotability scoring, viral trigger detection, share previews for Twitter/Facebook/LinkedIn/Reddit, actionable shareability suggestions)
- ✅ SEO & Searchability Analyzer (keyword extraction, front-loading analysis, high-value search terms, natural language balance, search previews with truncation warnings)
- ✅ Thumbnail Synergy Advisor (analyzes titles to recommend complementary thumbnail elements: text overlays, visuals, face expressions, colors, synergy tips)
- ✅ Freshness & Longevity Analyzer (measures title shelf-life 0-100, detects time-sensitive words, year refs, events, suggests evergreen alternatives with one-click apply)
- ✅ Trending Topics Radar (discover hot subjects from trending videos, view intensity, filters, click-to-use in Scorer)
- ✅ Smart Title Rewriter (48 proven patterns in 12 categories - listicle, question, how-to, story, controversy, power, curiosity, results, comparison, warning, trending, emotional)
- ✅ Title Originality Analyzer (uniqueness score vs common patterns, cliché detection, trending similarity check)
- ✅ What If Score Simulator (clickable suggestions showing exact point gains - "Add emoji → +3 pts")
- ✅ Hooks Library (50+ searchable opening hooks with categories, topic auto-fill, power ratings)
- ✅ Readability Analysis (Flesch score, grade level, scanability, word complexity metrics in scorer)
- ✅ YouTube Title Preview (WYSIWYG preview showing how titles appear in search, mobile, suggested, notifications)
- ✅ Emotion analysis (identify emotional triggers in trending titles)

## ✅ Scorer: Title Health Dashboard ✅ (Quick Vitals) — COMPLETED 2026-02-01
**Feature:** Visual "vital signs" dashboard showing key title elements at a glance with checkmarks/crosses

**Problem:** After scoring a title, users must read through the Score Story, open multiple panels, or examine detailed breakdowns to understand if their title has the essential elements. There's no ultra-fast visual summary showing "do I have the basics covered?" at a glance.

**What makes this different:**
- Score Story: Text paragraph explaining the score (requires reading)
- Quick Insights Bar: Shows findings from panels (analysis-focused)
- Pre-Flight Checklist: Publishing readiness with manual checks
- This: Instant visual ✓/✗ indicators for 6 key title elements in one compact row

**Implementation:**
- ✅ Backend API: POST `/api/title-health` — analyzes title for 6 key health indicators
- ✅ New compact "Title Health" bar appears immediately after scoring (before Personal Score Context)
- ✅ Shows 6 key health indicators with emoji checkmarks:
  - ✅ 📏 Length (optimal 40-60 chars)
  - ✅ 🔢 Number (has specific number)
  - ✅ 🪝 Hook (has strong opening - How-To, Why, What, Number, Personal, Warning)
  - ✅ 😀 Emoji (has visual emoji)
  - ✅ 💪 Power (has power words from 30+ word list)
  - ✅ ❓ Format (question/how-to/listicle vs plain statement)
- ✅ Each indicator shows: ✓ green check (has it) or ✗ red cross (missing)
- ✅ Hover tooltip on each indicator explains what's being checked + improvement suggestion
- ✅ Click any missing indicator to get a quick toast suggestion
- ✅ Overall "X/6 healthy" summary badge with status classification (Excellent/Great/Good/Fair/Needs Work)
- ✅ Dynamic gradient background color based on status (gold/green/blue/yellow/red)
- ✅ Compact single-row design (wraps to 2 rows on mobile)
- ✅ Animates in smoothly when score completes (fade + slide)
- ✅ CSS styling with status-based gradient backgrounds, rounded corners, responsive design
- ✅ Command Palette integration (⌘K → "Title Health Dashboard")
- ✅ Mobile responsive (indicators wrap on small screens)
- ✅ Dark mode support

Priority: MEDIUM — **DONE**

---

## Bugs
- (Add as discovered)

## ✅ Video Transcript Title Generator (COMPLETED)
- ✅ Paste any YouTube video URL (including unlisted)
- ✅ Fetch transcript via YouTube API or fallback
- ✅ Analyze content themes, key moments, emotional peaks
- ✅ Generate 10-20 title options based on actual video content
- ✅ Score each suggestion
- Priority: HIGH — **DONE 2026-01-30**

## ✅ AI Style-Aware Title Advisor (COMPLETED 2026-01-30)
- ✅ Two modes: "Objectively Best" vs "Best for This Creator"
- ✅ Learn creator's style from their tracked channel titles (patterns, tone, length preferences, emoji usage)
- ✅ "Objectively Best" = highest predicted CTR/engagement regardless of style
- ✅ "Creator Style" = matches their established voice while optimizing performance
- ✅ Show style fingerprint: avg length, questions %, numbers %, emojis %, brackets %, how-to %
- ✅ Tone profile: energy, formality, clickbait level, curiosity
- ✅ Top opening words and signature words detection
- ✅ Style match scoring with detailed matches/mismatches breakdown
- ✅ Generate style-adapted title variations
- ✅ Smart recommendations balancing performance and consistency

## ⚠️ PRIORITY NOTE: Outlier Detection is Core
Finding videos that outperform their channel's average (3x, 5x, 10x) is the most valuable signal.
- These reveal what's ACTUALLY working, not just what's common
- Outliers = proven experiments that won
- Every analysis feature should surface outliers prominently
- Add outlier badges/filters everywhere (Trending, Tracker, Cross-niche)
- "This title got 8x the channel's average views" is gold
- Don't bury this — make it front and center

## 🌟 NORTH STAR
Build the perfect tool for anyone trying to make unbelievable YouTube titles + help them operationally.

## ✅ Old Video Title Optimizer (Resurrection Engine) - COMPLETED 2026-01-30
Pain point: Creators have back catalogs of videos that could perform better with updated titles
- ✅ Connect YouTube channel (paste channel URL, @handle, or search)
- ✅ Scan entire video library with current stats (up to 200 videos)
- ✅ Identify "underperformers with potential" — good content, weak titles
- ✅ Score existing titles, show what's wrong
- ✅ Generate optimized title alternatives for each
- ✅ Predict view lift: "This change could increase CTR by ~15%"
- ✅ Prioritized list: "Fix these 10 titles first for max impact"
- Track before/after when creator updates (future enhancement)
- ✅ "Title Audit Report" — exportable markdown for the whole channel
- ✅ Filter by: upload date, view count, score range
- Priority: HIGH — **DONE**

## ✅ Title A/B Test Tracker (COMPLETED 2026-01-30)
- ✅ Log when creator changes a title (with view count at time of change)
- ✅ Track view velocity before/after change (views gained since change)
- ✅ Build dataset of what changes actually worked (aggregated learnings)
- ✅ Insights on what patterns work: "Added emoji correlates with +X views"
- ✅ Learnings panel showing performance by change type
- ✅ Detects reverted titles (failed A/B tests)
- ✅ Format transition analysis (statement → question, etc.)
- ✅ Top performers showcase
- Priority: MEDIUM — **DONE**

## ✅ Scorer: Title DNA Extractor 🧬 (COMPLETED 2026-01-31)

**Feature:** Reverse-engineer any successful title into a reusable template formula

- ✅ New "🧬 Extract DNA" button on Trending video cards and in Scorer (score-actions)
- ✅ Backend API: POST `/api/extract-dna` analyzes title structure
- ✅ Word classification into template slots:
  - [NUMBER] for any numbers (7, 100K, 24 Hours)
  - [TOPIC] for main subject nouns
  - [EMOTION] for power/emotion words (SECRET, INSANE, SHOCKING)
  - [ACTION] for verbs (Built, Tried, Made, Tested)
  - [OUTCOME] for result words (Changed, Discovered, Learned)
  - [TIMEFRAME] for time references (in 30 Days, After 1 Year)
  - [QUALIFIER] for adjectives (Easy, Simple, Ultimate)
  - [CONTRAST] for comparison words (vs, Better Than, Without)
- ✅ Show extracted template with color-coded slots (visual DNA visualization)
- ✅ Display "DNA Profile" showing:
  - Structure type (Question, How-To, Story, Listicle, Comparison, Reveal, Challenge, etc.)
  - Psychological triggers used (Curiosity, Urgency/FOMO, Social Proof, Specificity, Open Loop, Value Promise, Surprise, Fear/Avoidance, Personal Story, Utility, Authority, Comparison)
  - Emotional tone (Excitement, Surprise, Controversy, Emotional, Humor, Fear, Educational, Calm)
  - Length profile (Short/Medium/Long with char count)
  - Opening pattern (How-To Hook, Why Hook, Number Hook, Personal Hook, Warning Hook, etc.)
- ✅ Generate 3 example variations using the template (context-aware based on structure type)
- ✅ "Use This Template" button loads template into Scorer with first placeholder auto-selected
- ✅ Save extracted templates to "My Templates" collection (integrates with existing My Templates feature)
- ✅ Copy Analysis button exports full DNA breakdown to clipboard
- ✅ Variation quick actions: Use in Scorer, Copy to clipboard
- ✅ Achievement: "DNA Scientist" (extract 10 title DNAs, 20 points, uncommon)
- ✅ Command Palette integration (⌘K → "Extract Title DNA")
- ✅ Beautiful modal UI with color-coded sections and slot visualizations
- ✅ Mobile responsive design
- ✅ Dark mode support
Priority: HIGH — **DONE** — Provides deeper structural learning than current "Steal Format" feature by showing the exact formula behind any title

---

## ⚠️ CONSTRAINT: YouTube Focus Only
Keep the tool 100% focused on YouTube titles.
- No multi-platform adapters (TikTok, Instagram, LinkedIn, etc.)
- No generic social media features
- Every feature should directly help YouTube creators make better titles
- If a feature doesn't serve YouTube title optimization, don't build it
- Depth over breadth — go deeper on YouTube, not wider across platforms

## ✅ Title Starter / Inspiration Panel (COMPLETED 2026-01-31)
- ✅ Appears when title input is empty (under 5 characters)
- ✅ Three-section layout: Hot Right Now, Your Top Titles, Quick Starters
- ✅ Hot Right Now: Detects trending patterns (How-To, Listicle, Question, Versus, Reveal, Time Challenge) from loaded trending data with usage counts
- ✅ Your Top Titles: Shows top 3 highest-scoring titles from history with scores
- ✅ Quick Starters: 5 proven title templates with [PLACEHOLDERS] that auto-select on load
- ✅ Click any item to load into title input
- ✅ Auto-hides when user starts typing
- ✅ Dismissible for current session
- ✅ Refreshes when trending data loads
- ✅ Tracks current tab to only show on Scorer tab
- ✅ Command Palette integration (⌘K → "Title Inspiration")
- ✅ Animated entrance with fade-in
- ✅ Dark mode support
- ✅ Mobile responsive 3-column → 1-column grid
- Priority: MEDIUM — **DONE**

## ✅ Score Story - Narrative Score Explanation (COMPLETED 2026-01-31)
- ✅ New /api/score-story endpoint generates plain-English paragraph
- ✅ Explains score in human-friendly language based on scoring data
- ✅ Opening assessment based on grade (A+ = celebratory, C = encouraging)
- ✅ Length analysis with character count and specific guidance
- ✅ Highlights key strengths (numbers, questions, emojis, power words, viral patterns)
- ✅ Identifies improvement opportunities with specific suggestions
- ✅ Motivational closing based on score range
- ✅ Score Story panel appears after scoring, before breakdown
- ✅ Purple gradient styling matching app theme
- ✅ Highlights important terms (scores, grades, action words)
- ✅ Loading state while generating
- ✅ Command Palette integration (⌘K → "Score Story")
- ✅ Mobile responsive design
- ✅ Dark mode support
- Priority: MEDIUM — **DONE** — Helps users understand WHY their title scored what it did, not just the number

---

## ✅ Scorer: Title Test Audience 👥 (COMPLETED 2026-01-31)
**Feature:** Simulate how different viewer personas would react to your title

- ✅ 5 viewer personas with distinct personalities:
  - 🧐 The Skeptic: "Why should I believe this?" — questions claims, looks for proof
  - 📱 The Casual Browser: "Worth my time?" — scrolling feed, easily distracted
  - ❤️ The Superfan: "How excited am I?" — already interested in the topic
  - 🎓 The Expert: "Is this credible?" — knowledgeable, spots BS quickly
  - ⏰ The Busy Person: "Quick payoff?" — limited time, needs clear value
- ✅ Each persona gives: click probability (0-100%), specific feedback quote, emotional reaction
- ✅ Overall "Audience Approval" score averaging all personas
- ✅ Visual persona cards with avatars, reactions, and feedback
- ✅ Identifies which persona types the title works best/worst for
- ✅ Suggestions based on lowest-scoring personas
- ✅ API endpoint: POST /api/test-audience
- ✅ Collapsible section in Scorer tab (after Score Story)
- ✅ Command Palette integration (⌘K → "Test Audience")
- ✅ Mobile responsive design
- ✅ Dark mode support
- Priority: MEDIUM — **DONE** — Helps creators understand how different viewer mindsets perceive their titles

## ✅ Scorer: Tournament History 🏆 (COMPLETED 2026-01-31)
**Feature:** Save and analyze results from your title tournaments

- ✅ Save tournament results automatically when a champion is crowned
- ✅ Store: all contestants, bracket progression, final standings, champion, date
- ✅ View tournament history in a collapsible panel on Scorer tab
- ✅ Stats panel: total tournaments run, most crowned champion, average contestants
- ✅ Click any past tournament to view full bracket results
- ✅ Re-run any historical tournament with same contestants
- ✅ Export tournament history to Markdown
- ✅ Delete individual tournaments
- ✅ Included in full backup/restore system
- ✅ Command Palette integration (⌘K → "Tournament History")
- ✅ Achievement: "Tournament Historian" (run 5+ tournaments)
- ✅ Mobile responsive design
- ✅ Dark mode support
Priority: MEDIUM — **DONE**

---

## ✅ Swipe File: Health Check 🩺 (COMPLETED 2026-01-31)
**Feature:** Scan your entire Swipe File collection for stale titles that need updating

- ✅ 🩺 "Health Check" button in Swipe File toolbar (green gradient)
- ✅ Scan all saved titles for staleness indicators:
  - Old year references (2024, 2025 when it's 2026) — high/medium severity based on age
  - Fading patterns (based on pattern history trends if available)
  - Seasonal content saved outside its season (Christmas, Halloween, Summer, etc.)
- ✅ Health Check results modal showing:
  - Summary stats (healthy count, needs attention count, total scanned)
  - Breakdown by issue type (outdated year, off-season, fading pattern) with colored tags
  - Results list with severity badges (🔴 Stale, 🟡 Attention, 🟣 Minor, ✅ Healthy)
  - Each title shows issues and suggestions
  - "Edit in Scorer" button to fix the title
  - "Find in List" button to navigate to the title in Swipe File
- ✅ Filter dropdown option: "🩺 Needs Update" to show only stale titles
- ✅ Filter button in modal to show only stale titles
- ✅ Quick update suggestions (e.g., "Update '2025' → '2026'")
- ✅ All-healthy celebration state when no issues found
- ✅ Command Palette integration (⌘K → "Swipe File Health Check", "Show Stale Titles")
- ✅ API endpoint POST /api/swipe-health
- ✅ Mobile responsive design
- ✅ Dark mode support
Priority: MEDIUM — **DONE** — Helps creators maintain a fresh, relevant swipe file instead of letting saved titles go stale

---

## ✅ Swipe File: Content Calendar 📆 (COMPLETED 2026-01-31)
**Feature:** Plan and schedule your title ideas with publish dates

- ✅ Calendar view toggle (📆 Calendar button) switches between list and calendar view
- ✅ Monthly calendar grid showing all scheduled titles with dot indicators
- ✅ Click any calendar day to view/manage titles scheduled for that date
- ✅ Day cells show: day number, title dots (up to 3), overflow count
- ✅ Visual color coding: green for scheduled, purple for today, red for overdue
- ✅ Upcoming Titles panel showing next 10 scheduled with status badges
- ✅ Status badges on items: 🎯 Today!, ⏰ Tomorrow, 📅 In X days, ⚠️ Overdue
- ✅ Schedule filter dropdown: All, Scheduled, Unscheduled, Upcoming (7 days), Overdue
- ✅ Sort options: Publish Date (Soonest), Publish Date (Latest)
- ✅ 📅 button on each swipe file item to set/edit publish date
- ✅ Date picker popover with Save and Clear buttons
- ✅ Calendar navigation: prev/next month buttons, Today button
- ✅ Legend showing scheduled/today/overdue color meanings
- ✅ Integrates with existing folder, pattern, and search filters
- ✅ Stats footer shows scheduled count (e.g., "📅 5 scheduled")
- ✅ plannedDate field stored with swipe file items
- ✅ Included in full backup/restore system
- ✅ Command Palette integration (⌘K → "Content Calendar", "List View", "Show Scheduled Titles", "Show Unscheduled Titles", "Show Upcoming (7 days)", "Show Overdue Titles", "Sort by Publish Date")
- ✅ Mobile responsive calendar with adjusted cell sizes
- ✅ Dark mode support
Priority: MEDIUM — **DONE** — Helps creators plan their content pipeline by scheduling when they intend to publish each title idea

## ✅ Scorer: Upload Package Export 📦 (COMPLETED 2026-01-31)
**Feature:** One-click export of all YouTube metadata for easy upload workflow

- ✅ New "Upload Package" section at the bottom of Description & Tags Generator
- ✅ "📋 Copy All to Clipboard" button copies all metadata in formatted text block
- ✅ "📄 Download as TXT" button saves everything as downloadable text file
- ✅ Package format includes: title, description, tags, hashtags, pinned comment
- ✅ Formatted with box-drawing characters and section headers for clean structure
- ✅ Timestamp included showing when package was generated
- ✅ Preview panel shows formatted package content with close button
- ✅ Safe filename generation from title (e.g., "upload-package-how-to-edit.txt")
- ✅ Warning message if metadata hasn't been generated yet
- ✅ Command Palette integration (⌘K → "Copy Upload Package", "Download Upload Package")
- ✅ Purple/pink gradient button styling matching app theme
- ✅ Hover animations with transform and shadow effects
- ✅ Collapsible preview panel with close button
- ✅ Mobile responsive design (stacked buttons, smaller preview text)
- ✅ Dark mode support
Priority: MEDIUM — **DONE** — Streamlines the final step of YouTube upload workflow. Instead of copying title, description, tags, and hashtags separately, get everything in one click. Perfect for content calendars, team handoffs, or having metadata ready during upload.

## ✅ Scorer: Score Improvement Roadmap 🗺️ (COMPLETED 2026-01-31)
**Feature:** Step-by-step action plan showing exactly how to improve a title's score

- ✅ New collapsible panel in Scorer tab (appears after scoring titles below 85)
- ✅ Visual progress bar showing: current score → potential score → target marker (🎯)
- ✅ Summary stats: current score, potential score, total gain, steps required
- ✅ Prioritized roadmap steps with numbered steps
- ✅ Each step shows: icon, issue identified, category badge, action to take
- ✅ Multiple example fixes per step (click to instantly apply)
- ✅ Actual point gains calculated and displayed per step (+10 → 65)
- ✅ Running totals show score progression through the roadmap
- ✅ Quick Wins section highlights highest-impact improvements
- ✅ Summary message with context about reaching target score
- ✅ Celebration state for high-scoring titles (85+) with tips
- ✅ Improvements detected: length, numbers, power words, curiosity hooks, questions, emoji, brackets, year reference, colon structure
- ✅ API endpoint POST /api/score-roadmap with example generation
- ✅ Collapsible toggle with state persistence
- ✅ Command Palette integration (⌘K → "Score Improvement Roadmap")
- ✅ Achievement tracking integration
- ✅ Purple gradient theme matching app
- ✅ Mobile responsive design
- ✅ Dark mode support
Priority: MEDIUM — **DONE** — Provides clear, actionable guidance for improving titles — instead of just seeing a score and vague suggestions, users get a concrete step-by-step plan with one-click implementation.

## ✅ Scorer: Title Burnout Detector 🔥💨 (COMPLETED 2026-01-31)
**Feature:** Detect pattern overuse in your own titles and trending fatigue to stay fresh

- ✅ Analyze user's scoring history for overused patterns (15 pattern types: question, number, emoji, how-to, brackets, caps, listicle, colon, urgency, power words, personal, versus, story, challenge, reveal)
- ✅ Compare current title patterns against user's last 20 scored titles
- ✅ Calculate "freshness score" (0-100) based on pattern variety and overuse penalties
- ✅ Detect trending pattern fatigue (patterns appearing in 35%+ of trending = oversaturation warning)
- ✅ Show which patterns user is overusing (50%+ usage = warning, 70%+ = high severity)
- ✅ Personalized suggestions for fresh patterns to try (patterns user uses <20% of the time)
- ✅ Visual freshness meter: Red (burnout, 0-59) → Yellow (moderate, 60-79) → Green (fresh, 80-100)
- ✅ Quick tips based on analysis (pattern overuse, trending fatigue, fresh ideas)
- ✅ Trending fatigue alerts with specific percentages
- ✅ Word repetition detection (words appearing in 3+ recent titles)
- ✅ API endpoint: POST /api/burnout-check
- ✅ Collapsible section in Scorer tab with freshness badge
- ✅ Command Palette integration (⌘K → "Burnout Detector")
- ✅ Mobile responsive design
- ✅ Dark mode support
Priority: MEDIUM — **DONE** — Helps users avoid creative ruts and pattern fatigue

---

## ✅ Scorer: YouTube Context Optimizer 🎯 (COMPLETED 2026-01-31)
**Feature:** Analyze how your title performs across different YouTube discovery contexts

- ✅ New collapsible panel in Scorer tab after scoring
- ✅ 5 context analysis cards: Search Results, Suggested Videos, Mobile Feed, Notifications, Homepage Browse
- ✅ Each context shows fit score 0-100 with color-coded progress bar
- ✅ Factors analysis per context (what works, what doesn't)
- ✅ Context-specific truncation warnings with actual character limits
- ✅ Auto-generated optimized title versions per context
- ✅ One-click Apply and Copy buttons for optimized versions
- ✅ Overall weighted score across all contexts
- ✅ Best/worst context identification
- ✅ Actionable insights panel
- ✅ API endpoint POST /api/context-optimizer
- ✅ Truncation thresholds: Search 48, Suggested 55, Mobile 40, Notifications 35, Homepage 70
- ✅ Weighting: Search 25%, Suggested 25%, Mobile 20%, Notifications 15%, Homepage 15%
- ✅ Factors analyzed: front-loading, curiosity words, urgency words, power words, questions, emoji, year, brackets, CAPS, how-to, colons, scanability
- ✅ Command Palette integration (⌘K → "Context Optimizer")
- ✅ Mobile responsive design
- ✅ Dark mode support
Priority: HIGH — **DONE** — Different YouTube surfaces have different requirements. A title that crushes in search might fail in notifications. Helps creators optimize for their primary discovery channel or find the best all-around title.

---

## ✅ Trending: Archive / Wayback Machine 📚 (COMPLETED 2026-01-31)
**Feature:** Browse historical trending data and compare patterns over time

- ✅ New "📚 Archive" button in Trending filter bar
- ✅ Collapsible archive panel with purple gradient theme
- ✅ Auto-save snapshots: trending data saved automatically when loaded (daily)
- ✅ Manual save: 💾 Save Snapshot button for on-demand archiving
- ✅ Browse by date: dropdown lists all available archive dates with video counts
- ✅ Load historical data: click any date to view that day's trending
- ✅ Archive status banner shows when viewing historical data
- ✅ "Back to Live" button to return to current trending
- ✅ Date comparison: select two dates for side-by-side analysis
- ✅ Comparison stats: persistent count, new arrivals, dropped titles, channel overlap
- ✅ Pattern evolution visualization: shows changes in emoji%, numbers%, questions%, how-to%, brackets%, caps%, avg length
- ✅ Pattern change cards with rising/falling/stable indicators (color-coded)
- ✅ Clickable title lists in comparison (persistent, new, dropped)
- ✅ Click any comparison title to load in Scorer
- ✅ Backend API: POST /api/archive/save (save snapshot)
- ✅ Backend API: GET /api/archive/dates (list available archives with stats)
- ✅ Backend API: GET /api/archive/:date (load specific date's trending)
- ✅ Backend API: GET /api/archive/compare (compare two dates with pattern analysis)
- ✅ Backend API: DELETE /api/archive/:date (remove archive)
- ✅ Backend API: POST /api/archive/auto-save (daily auto-save on trending load)
- ✅ Archives stored as JSON files in data/archive/ directory
- ✅ File naming: YYYY-MM-DD-{region}.json
- ✅ Achievement tracking for archive saves
- ✅ Command Palette integration (⌘K → "Trending Archive", "Save Archive Snapshot", "Back to Live Trending")
- ✅ Mobile responsive design with stacked layouts
- ✅ Dark mode support
Priority: MEDIUM — **DONE** — Enables understanding seasonal trends, tracking pattern evolution over time, and discovering which titles have long-term staying power vs flash-in-the-pan viral moments.

## ✅ Scorer: Personal Vocabulary Dashboard 📖 (COMPLETED 2026-01-31)
**Feature:** Track all unique words used across scored titles, identify patterns, and expand vocabulary

- ✅ Backend API: POST `/api/vocabulary-dashboard` analyzes all scored title history
- ✅ Extracts and counts unique words (filters stop words, numbers)
- ✅ Categorizes words: Power Words (7 categories), Hook Words, Regular Words
- ✅ Calculates vocabulary diversity score (0-100)
- ✅ Word frequency cloud with size-based visualization (top 30 words)
- ✅ Click any word to add it to current title
- ✅ Overused words warning (words appearing in 30%+ of titles) with synonym suggestions
- ✅ Power word category breakdown with progress bars (Urgency, Curiosity, Value, Emotion, Authority, Action, Results)
- ✅ Category usage percentages and top words per category
- ✅ Underused power word suggestions with examples and reasons
- ✅ Click suggestion cards to add power words to title
- ✅ Personalized insights based on vocabulary patterns
- ✅ Stats overview: Unique words, Titles analyzed, Diversity score
- ✅ Requires minimum 5 scored titles to unlock analysis
- ✅ Collapsible panel with localStorage state persistence
- ✅ Refresh button to re-analyze vocabulary
- ✅ Command Palette integration (⌘K → "Personal Vocabulary Dashboard")
- ✅ Color-coded word types (purple=power words, blue=hooks, gray=regular)
- ✅ Mobile responsive design
- ✅ Dark mode support
Priority: MEDIUM — **DONE** — Helps creators understand their word choice patterns, avoid repetitive vocabulary, and discover fresh power words to improve title variety and impact.

## ✅ Scorer: Title Continuation Suggestions ✍️ (COMPLETED 2026-01-31)
**Feature:** Smart autocomplete that suggests proven completions as you type based on opening patterns

- ✅ Backend API: POST `/api/title-continuations` analyzes partial titles and returns suggestions
- ✅ 20+ opening pattern categories detected:
  - "How to" → Quick Tutorial, Structured Tutorial, Pain Removal, Beginner-Friendly, Comprehensive, Authority
  - "Why" → Controversy, Hidden Truth, Prediction, Personal Revelation, Correction, Warning
  - "I tried/tested" → Challenge, Service, Transformation, Extreme, Definitive Test, Review
  - "The" → Listicle, Investigation, Exposé, Comprehensive, Secret, Problem-Solution
  - "This" → Game Changer, Analysis, Hack, Personal Best, Trend, Conspiracy
  - "What" → Experiment, Hidden Truth, Reveal, Lessons, Value Test, Hypothetical
  - "You" → Urgency, Shock, Correction, Truth
  - Numbers (5, 7, 10) → Future Value, Correction, Regret, Quick Win, Verified, Shock
  - And more: Stop, Don't, Watch, Here's, Finally, Is, Can, We, I, My, Everything, Never, Before, After
- ✅ Each suggestion shows: full title preview, pattern name badge, tip explaining why it works
- ✅ Context-aware suggestions based on topic keywords (tech, gaming, money, food, fitness)
- ✅ Universal endings for longer partial titles (shock, year tags, emoji, authenticity, urgency)
- ✅ Real-time suggestions as you type (debounced 400ms for performance)
- ✅ Suggestions panel appears below title input with smooth slide-in animation
- ✅ Keyboard navigation: ↑/↓ to navigate, Tab to apply, Escape to dismiss
- ✅ Click any suggestion to apply instantly
- ✅ Auto-selects first [PLACEHOLDER] for easy replacement
- ✅ Toast notification guides user to replace placeholders
- ✅ Dismissible per session (doesn't keep showing after user dismisses)
- ✅ Auto-hides when title is long (>50 chars) — user is past the "starter" phase
- ✅ Command Palette integration (⌘K → "Title Continuation Suggestions")
- ✅ Green gradient styling distinct from other features
- ✅ Context suggestions highlighted with purple accent
- ✅ Mobile responsive design with simplified keyboard hints
- ✅ Dark mode support
Priority: HIGH — **DONE** — Like having a YouTube title expert co-writing with you. Solves the "I know how to START but not how to END" problem that most creators face.

---

## ✅ Scorer: Title + Thumbnail Visual Preview 📸 (COMPLETED 2026-01-31)
**Feature:** See your title and thumbnail together as they appear on YouTube

Thumbnail Synergy Advisor gives text suggestions, but creators need to **SEE** how their title + thumbnail work together visually before publishing.

**Implementation:**
- ✅ Upload thumbnail image (drag-drop or file picker) or paste URL
- ✅ Show title + thumbnail in YouTube-style frames for multiple contexts:
  - Search Results (320x180 thumbnail, title with truncation at 60 chars)
  - Suggested Videos (168x94 thumbnail, compact title with truncation at 48 chars)
  - Mobile Feed (full-width, larger thumbnail, truncation at 55 chars)
  - Homepage Browse (medium thumbnail, title preview with truncation at 65 chars)
- ✅ Include truncation markers showing where title gets cut (red dashed underline)
- ✅ Editable channel name with avatar initial mockup
- ✅ View count placeholder with realistic formatting
- ✅ Duration badge overlay on thumbnail
- ✅ Toggle between light/dark YouTube themes
- ✅ "Download Preview" button to save mockup as image (uses html2canvas)
- ✅ Quick feedback indicators (truncation warnings, good length confirmation, tips)
- ✅ Sample thumbnail generator for testing (gradient with "SAMPLE THUMBNAIL" text)
- ✅ Persistent thumbnail storage in localStorage (survives page refresh)
- ✅ Auto-updates when title is scored
- ✅ Collapsible panel with state persistence
- ✅ Command Palette integration (⌘K → "Thumbnail Preview", "Clear Thumbnail Preview", "Load Sample Thumbnail")
- ✅ Mobile responsive design (stacked layouts on small screens)
- ✅ Dark mode support

Priority: MEDIUM — **DONE** — Helps creators verify title + thumbnail synergy visually before publishing

---

## ✅ Trending: Channel Diversity Mode 🎭 (COMPLETED 2026-01-31)
**Feature:** Show only one video per channel to discover more unique creators

- ✅ "🎭 1 per Channel" toggle button in Trending filter bar
- ✅ When enabled, shows only the best-performing video from each channel
- ✅ Best video selected by: outlier multiplier (if scanned), then by view count
- ✅ Diversity badge on video cards showing "Best of X" when channel has multiple trending videos
- ✅ Visual highlighting for diversity-filtered videos (purple left border)
- ✅ Integrates with all existing filters (text, pattern, age, outlier, velocity, tracked, longevity)
- ✅ Integrates with all sort modes (views, velocity, title score, heat score)
- ✅ Count display updates to show filtered count vs total
- ✅ Toggle button shows active state with purple gradient
- ✅ Toast notification shows unique channel count when enabling
- ✅ Command Palette integration (⌘K → "Enable Diversity Mode", "Disable Diversity Mode", "Toggle Diversity Mode")
- ✅ Mobile responsive (label hidden on small screens, icon only)
- ✅ Dark mode support

Priority: MEDIUM — **DONE** — Reduces mega-channel dominance in trending feed. Instead of seeing 5 videos from MrBeast, see the best one and discover 4 other unique creators. Perfect for finding fresh channels worth tracking.

---

## ✅ Scorer: Title Wizard 🧙 (COMPLETED 2026-01-31)
**Feature:** Simple 3-step guided flow for beginners to create great titles without navigating all advanced features

- ✅ "🧙 Title Wizard" button in Scorer tab (prominent, above the title input)
- ✅ Home tab Quick Action to launch wizard
- ✅ Modal wizard with 3 steps + Results
- ✅ **Step 1: What's your video about?**
  - Text input with helpful placeholder examples
  - Character count (0-100)
  - Example buttons to quickly fill topic
  - Keyboard Enter to proceed
- ✅ **Step 2: What type of content?**
  - Visual 12-button grid (Tutorial, Gaming, Tech, Finance, Cooking, Fitness, Education, Vlog, Music, Beauty, DIY, News)
  - Click to select with visual highlight
- ✅ **Step 3: What's your style?**
  - Three sliders: Energy (Calm↔Energetic), Tone (Professional↔Casual), Approach (Educational↔Entertaining)
  - "Skip (use defaults)" button for quick generation
- ✅ **Results:**
  - 8-10 titles generated using content-type specific proven patterns
  - Each title shows: score, grade badge (A+ to F), pattern used
  - "Best Pick" highlighted with reasoning explanation
  - Quick actions per title: ✨ Use (loads in Scorer + auto-scores), 📋 Copy, 💾 Save to Swipe File
  - "🔄 More Ideas" button regenerates
  - "↩️ Start Over" button resets wizard
- ✅ **API Endpoint:** POST /api/title-wizard
  - Input: { topic, contentType, energy, tone, approach }
  - Output: { titles: [{ title, score, grade, pattern, styleMatch, isBestPick, reasoning }], bestPick, avgScore }
  - Smart topic parsing handles verb forms ("edit videos") and gerund forms ("video editing") correctly
  - Content-type specific templates: 10 templates per type × 12 types = 120+ template variations
- ✅ Command Palette integration (⌘K → "Title Wizard")
- ✅ Keyboard shortcut: ⌘+Shift+W (Ctrl+Shift+W) to toggle
- ✅ Escape key to close
- ✅ Click backdrop to close
- ✅ Progress indicator (Step 1 of 3, step dots with completed/active states)
- ✅ Back button to revise previous steps
- ✅ Animated modal entrance and step transitions
- ✅ Mobile responsive design
- ✅ Dark mode support
- ✅ Achievement tracking integration (wizard_use)

Priority: HIGH — **DONE** — Addresses the biggest UX gap: making the app accessible to beginners while power users can still access all detailed tools. Reduces time-to-value for new users from "explore 9 tabs" to "3 clicks".

---

## ✅ Scorer: Rapid Fire Mode 🚀 (COMPLETED 2026-01-31)
**Feature:** Timed title generation practice game to build title-writing speed and instincts

- ✅ New collapsible "🚀 Rapid Fire Mode" panel in Scorer tab (after Daily Challenge)
- ✅ Backend API: GET /api/rapid-fire/topics (returns random topic pool from 45+ options)
- ✅ Backend API: POST /api/rapid-fire/analyze (analyzes session results, calculates stats, insights)
- ✅ Topic selection: Random topic (draws from Tech/Gaming/Finance/Lifestyle/Food/Education/Fitness/Entertainment/DIY niches) or Custom topic
- ✅ Duration selection: 3 or 5 minute options with toggle buttons
- ✅ Topic preview with niche badge and hint text
- ✅ Active session UI with:
  - Visual timer bar with countdown display (mm:ss format)
  - Timer fill animation that changes color (white → orange → red as time runs low)
  - Live title count display
  - Topic badge reminder
  - Title input with Enter to submit, Escape to end
  - Instant auto-scoring of each submitted title
  - Scrollable list of submitted titles with score badges (color-coded by grade)
  - End early button
- ✅ Results screen with:
  - Performance tier (Beginner/Developing/Intermediate/Advanced/Expert/Master) with emoji
  - Stats grid: Total Titles, Avg Score, Best Score, Titles/Min
  - Grade distribution visualization (A+ through F with bar fills)
  - Best title highlight section with score
  - Auto-generated insights (output praise, quality feedback, specific tips)
  - All submitted titles list with scores
  - Copy All button exports all titles to clipboard
  - Play Again and Save Best to Swipe File buttons
- ✅ Personal Bests tracking (localStorage):
  - Most titles in 3min session
  - Most titles in 5min session
  - Highest average score
  - Most 90+ titles in a session
- ✅ Personal best notification when records are broken (animated celebration)
- ✅ Personal best badge in panel header showing record
- ✅ Command Palette integration (⌘K → "Rapid Fire Mode", "Start Rapid Fire")
- ✅ Achievement tracking integration (rapidfire_start, rapidfire_pb)
- ✅ CSS animations: rocket float, timer tick, pop-in for submitted titles, pulse-glow for PB
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Builds title-writing muscle memory through rapid practice
- Different from Daily Challenge (deliberate, one title) — this is about speed and volume
- Helps overcome perfectionism and writer's block
- Gamified with personal bests to encourage repeated practice
- Fun and engaging way to improve skills

Priority: MEDIUM — **DONE**

---

## ✅ Home: Trending Opportunity Alerts 🎯 (COMPLETED 2026-01-31)
**Feature:** Detect when patterns YOU'RE good at are currently hot in trending — "strike now" timing signals

**Problem:** Users score titles and build up pattern strengths, but they don't know WHEN their strengths align with trending. This feature connects personal performance data with real-time trending to surface optimal creation moments.

**Different from Blind Spots:** Blind Spots say "you don't use Questions much" (try this pattern). Opportunity Alerts say "Questions are up 20% AND you average 85 on Questions" (create NOW).

**Implementation:**
- ✅ Backend API: POST `/api/trending-opportunities` 
- ✅ Compares user's pattern scores (from score history) to current trending patterns
- ✅ Calculates "opportunity score" based on: pattern strength × trending surge
- ✅ Generates opportunity alerts when conditions align
- ✅ New "🎯 Strike Now!" card on Home dashboard showing:
  - Pattern name with user's average score for it
  - Current trending % (up/down from baseline)
  - "Strike Now" recommendation with explanation
  - Quick template to get started
  - One-click "Use Template in Scorer" action
- ✅ Notifications integration: push opportunity alerts to notification center
- ✅ Smart timing: only surfaces opportunities for patterns where user scores 75+ (they're actually good at it)
- ✅ Trending surge threshold: pattern must be 20%+ above historical average
- ✅ Shows up to 3 best opportunities at a time
- ✅ Refreshes when Home tab loads
- ✅ Achievement: "Opportunity Seeker" (act on 5 opportunities, 30 points, uncommon)
- ✅ Command Palette integration (⌘K → "Trending Opportunities")
- ✅ CSS styling: purple gradient theme, animated badges, hover effects
- ✅ Empty states for: not enough data, no strong opportunities
- ✅ Insights panel showing timing tips
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Timing is everything on YouTube — patterns that work THIS WEEK may not work next week
- Helps users capitalize on their existing strengths at optimal moments
- Provides actionable "create now" signals instead of generic advice
- Connects the user's personal data with real-time market conditions
- Encourages timely content creation aligned with trends

Priority: HIGH — **DONE**

---

## ✅ Trending: Keyword Spotlight Tracker (COMPLETED 2026-01-31)
**Feature:** Track specific keywords/topics you care about across trending data to know when YOUR niche is hot

**Problem:** Creators want to know when their specific topic (e.g., "iPhone", "budget", "morning routine") is trending. Pattern tracking shows format trends (How-To, Listicle), but not topic trends. Niche tags are pre-defined categories. Users need custom keyword tracking.

**Implementation:**
- ✅ New "🔑 Keywords" button in Trending filter bar (amber/orange gradient styling)
- ✅ Collapsible "Keyword Spotlight" panel with warm amber theme
- ✅ Input to add custom keywords to track (max 10, 2-50 chars)
- ✅ Tracked keywords stored in localStorage with history
- ✅ For each tracked keyword, show:
  - Current match count in trending (e.g., "iPhone: 7 videos (14%)")
  - Percentage of trending containing this keyword
  - Change indicator vs historical average (📈 +40% / 📉 -20% / ➡️ stable)
  - Click to filter trending to only show videos with this keyword
- ✅ Keywords with significant surge (50%+ above average) highlighted as "🔥 Hot Now" with pulsing animation
- ✅ Trend classification: hot (50%+), rising (20%+), falling (-20%), stable
- ✅ Top 3 matching videos for each keyword with view counts, click to load in Scorer
- ✅ Historical tracking: store keyword counts per day (last 30 days)
- ✅ Summary stats: total keywords, hot count, total matches, average change
- ✅ Filter button on each keyword card to filter trending
- ✅ Remove keyword with ✕ button
- ✅ Export keyword stats as CSV
- ✅ Notifications integration: push alert when tracked keyword spikes
- ✅ Backend API: POST /api/keyword-spotlight (analyze keywords against trending with historical comparison)
- ✅ Included in full backup/restore system (merge + replace modes)
- ✅ Command Palette integration (⌘K → "Keyword Spotlight", "Add Tracked Keyword")
- ✅ Refresh button to re-analyze keywords
- ✅ Mobile responsive design (stacked cards on small screens)
- ✅ Dark mode support with appropriate color adjustments

**Different from existing features:**
- Pattern tracking: tracks formats (How-To), not topics (iPhone)
- Niche tags: pre-defined categories, not user-defined keywords
- Text filter: temporary search, not persistent tracking with history
- Archive: stores snapshots, but doesn't aggregate keyword-specific trends

**Why this matters:**
- Creators often have specific topics they cover (tech reviewers track "iPhone", fitness creators track "weight loss")
- Knowing when YOUR topic is hot helps with timing content creation
- Historical trends show seasonal patterns for specific keywords
- Personalized intelligence that generic pattern tracking can't provide

Priority: HIGH — **DONE**

---

## ✅ Scorer: Title Goal Optimizer 🎯 (COMPLETED 2026-01-31)
**Feature:** Optimize titles for specific YouTube metrics/goals — views vs watch time vs comments vs subscribers vs shares

Different YouTube success metrics require different title strategies. Currently, scoring is one-size-fits-all. This feature lets creators optimize for their specific objective.

**Goals & Strategies:**
1. **Maximize Views** — Broad curiosity, trending hooks, emotional triggers, FOMO, sensational elements
2. **Maximize Watch Time** — Accurate promises, no clickbait (reduces bounce), clear value proposition, realistic expectations
3. **Maximize Comments** — Controversy, questions, opinion-seeking, call-to-action, polarizing statements
4. **Maximize Subscribers** — Series potential, expertise signals, "Part X" language, value consistency
5. **Maximize Shares** — Emotional impact, surprising facts, quotable phrases, social-friendly formatting

**Implementation:**
- ✅ Backend API: POST `/api/goal-optimizer` — analyzes title against 5 different goal criteria
- ✅ Goal-specific scoring (0-100) for each metric with detailed factors and gaps
- ✅ Visual goal bars showing fit across all 5 goals
- ✅ Best/Worst goal summary (quick insight into strongest and opportunity areas)
- ✅ Goal selector tabs to switch between detailed analysis per goal
- ✅ Working factors (what's helping) and gaps (opportunities) with point impacts
- ✅ Goal-specific suggestions with one-click apply
- ✅ Generate goal-optimized variations per metric (3 per goal)
- ✅ "Sweet Spot" indicator when title scores 70+ across 3+ goals
- ✅ Auto-generated actionable insights
- ✅ New collapsible panel in Scorer tab (after Context Optimizer)
- ✅ Command Palette integration (⌘K → "Goal Optimizer", "Optimize for Views", "Optimize for Watch Time", "Optimize for Comments", "Optimize for Subscribers", "Optimize for Shares")
- ✅ Achievement tracking integration
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Different content has different goals (viral short vs community engagement vs course promo)
- One-size-fits-all scoring doesn't account for strategic intent
- Helps creators align title craft with business objectives
- Educational: teaches WHY different elements serve different purposes

Priority: HIGH — **DONE**

---

## ✅ Home: Market Digest 📰 (COMPLETED 2026-01-31)
**Feature:** Weekly summary of what's happening in YouTube titles — market intelligence, not user progress

Different from Weekly Progress Report (user-focused): Market Digest is MARKET-focused — what's happening in the broader YouTube title ecosystem.

**Implementation:**
- ✅ Backend API: POST `/api/market-digest` aggregates multiple data sources
- ✅ Pattern Evolution: Shows which patterns are rising/falling this week vs last (from pattern history)
- ✅ Rising Patterns: Patterns with 15%+ increase highlighted
- ✅ Fading Patterns: Patterns with 15%+ decrease highlighted
- ✅ Top Performers: Best-performing trending videos by view count
- ✅ Outlier Highlights: Videos that significantly outperformed their channel average (3x+)
- ✅ Competitor Summary: New videos from tracked channels, best performer highlighted
- ✅ Key Insights: AI-generated observations based on the data (pattern surges, outlier finds, competitor activity)
- ✅ Recommendations: Actionable advice prioritized by impact (high/medium/low)
- ✅ Summary Stats: Trending analyzed, outliers found, rising/fading pattern counts, competitor videos
- ✅ New home card on dashboard with green gradient styling
- ✅ Full modal view with all sections
- ✅ Copy Summary button exports digest as plain text
- ✅ Empty state guidance when no data loaded
- ✅ Command Palette integration (⌘K → "Market Digest")
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Users need to understand what's happening in the market, not just their own progress
- Pattern evolution helps identify what's working RIGHT NOW
- Outlier highlights surface the best titles to study
- Competitor activity keeps users informed about their competitive landscape
- Actionable recommendations based on real market data

Priority: MEDIUM — **DONE**

---

## ✅ Trending: Engagement Rate Filter ❤️ (COMPLETED 2026-01-31)
**Feature:** Filter trending videos by engagement rate (likes/views ratio) to find titles that delivered on their promise

High engagement rate indicates the title accurately represented the content — viewers weren't disappointed (they liked instead of bouncing). This helps identify titles where the PROMISE matched the DELIVERY.

**Implementation:**
- ✅ Engagement rate badges on video cards:
  - 💎 Exceptional (8%+ engagement)
  - ❤️ High (5-8% engagement)
  - 👍 Good (3-5% engagement)
  - (no badge for <3%)
- ✅ New filter dropdown in Trending tab controls: "❤️ Engagement"
  - Options: All, Good (3%+), High (5%+), Exceptional (8%+)
- ✅ Visual highlighting for high-engagement video cards (pink/red left border, gradient background)
- ✅ Hover tooltip showing exact engagement rate, likes/views breakdown, and tier description
- ✅ Integrates with getFilteredVideos() and all other existing filters
- ✅ setEngagementFilter() method for programmatic access
- ✅ calculateEngagementRate(), getEngagementTier(), getEngagementBadge() helper methods
- ✅ Command Palette integration (⌘K → "Show Good Engagement", "Show High Engagement", "Show Exceptional Engagement", "Clear Engagement Filter")
- ✅ CSS styling with pink/red gradient theme for engagement badges
- ✅ Animated glow effect for exceptional engagement badges
- ✅ Filter count display updates when engagement filter is active
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Views can be misleading (clickbait gets views but low engagement)
- High engagement = title-content alignment, audience satisfaction
- Helps identify titles that succeeded BEYOND just getting clicks
- Different signal than views, velocity, or outlier status
- Teaches creators to craft titles that promise what they deliver

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Content Safety Scanner 🛡️ (COMPLETED 2026-01-31)
**Feature:** Detect words/phrases that could trigger YouTube's content moderation, leading to demonetization, age-restriction, or reduced recommendations

**Problem:** Many creators unknowingly use words that trigger YouTube's automated content moderation, resulting in:
- Demonetization (no ads or limited ads)
- Age-restriction (hidden from viewers under 18)
- Limited advertiser interest (brands don't want to be associated)

**Implementation:**
- ✅ Backend API: POST `/api/content-safety` analyzes title for problematic terms
- ✅ Three risk categories with severity levels (high/medium/low):
  - **Demonetization Risk:** Violence, drugs, adult content, scams (30+ flagged terms)
  - **Age Restriction Risk:** Mature/graphic content indicators (20+ flagged terms)
  - **Limited Ads Risk:** Controversial/drama-related terms (20+ flagged terms)
- ✅ Overall safety score 0-100 (weighted: monetization 50%, age 30%, ads 20%)
- ✅ Status classification: Safe (90+), Caution (70-89), Risk (50-69), High Risk (<50)
- ✅ Visual safety score ring with color-coded status
- ✅ Category breakdown bars showing individual category scores
- ✅ Detailed issues list with:
  - Word/phrase detected
  - Severity level (high/medium/low)
  - Explanation of why it's flagged
  - One-click alternative suggestions (50+ curated safe alternatives)
- ✅ Auto-generated safer title version with one-click apply
- ✅ Contextual recommendations based on detected issues
- ✅ Educational note explaining this is based on known policies
- ✅ Collapsible section in Scorer tab (after Burnout Detector)
- ✅ Status badge in header showing safety status
- ✅ Command Palette integration (⌘K → "Content Safety Scanner")
- ✅ replaceWordInTitle() helper for one-click word swaps
- ✅ Integrates with undo/redo history
- ✅ CSS styling with teal/green safety theme
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Creators lose significant revenue from accidental demonetization
- Many don't know which words trigger YouTube's algorithms
- Proactive scanning prevents problems before publishing
- Alternative suggestions help maintain intent while staying safe
- Educational component teaches creators about content policies

Priority: HIGH — **DONE**

---

## ✅ Scorer: Capitalization Strategy Optimizer 📝 (COMPLETED 2026-01-31)
**Feature:** Optimize CAPS usage for maximum impact and readability

- ✅ Backend API: POST `/api/caps-optimizer` analyzes title capitalization patterns
- ✅ Detect current casing style: Title Case, Sentence case, Selective CAPS, Heavy CAPS, ALL CAPS
- ✅ Calculate "CAPS intensity" (0-100): percentage of words that are ALL CAPS
- ✅ Health score (0-100) measuring overall capitalization quality
- ✅ Word-by-word analysis with visual color-coded preview
- ✅ Power words detection (INSANE, CRAZY, SECRET, etc.) - effective CAPS highlighted
- ✅ Weak words detection (THE, IS, A, etc.) - warns when these have unnecessary CAPS
- ✅ Missed opportunities detection - power words that could benefit from CAPS emphasis
- ✅ Warnings for problematic patterns (over-capitalization >40%, heavy caps >25%, weak word CAPS)
- ✅ Suggestions with one-click apply (add emphasis, remove weak CAPS)
- ✅ One-click style transformations: Title Case, Sentence case, Smart Emphasis, Remove All CAPS
- ✅ Performance insights showing optimal CAPS range and user's current usage
- ✅ Contextual insights based on analysis (positive feedback for good usage, tips for improvement)
- ✅ Visual legend explaining word color coding
- ✅ Collapsible section in Scorer tab
- ✅ Health badge in section header
- ✅ Command Palette integration (⌘K → "Caps Optimizer")
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Strategic CAPS drive clicks by creating visual emphasis
- Over-capitalization triggers spam associations
- Optimal CAPS usage (1-2 strategic words) performs best
- Simple one-click fixes to improve titles instantly

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: One-Click Auto-Improver ⚡ (COMPLETED 2026-02-01)
**Feature:** Automatically apply top improvements to a title with one click — no manual decision-making required

**Problem:** Score Improvement Roadmap and What If suggestions show great improvements, but users must manually click each one and decide which to apply. This creates decision fatigue and slows down workflow.

**Implementation:**
- ✅ New "⚡ Auto-Improve" button in score-actions section (prominent orange gradient)
- ✅ Backend API: POST `/api/auto-improve` — analyzes title and applies up to 3 non-conflicting improvements
- ✅ Six improvement strategies in priority order:
  - Add specific number (if missing) — context-aware placement
  - Add power word (if missing) — situational word selection
  - Add emoji (if missing) — topic-aware emoji matching
  - Add brackets (if missing and space allows) — content-type context
  - Add curiosity hook (if missing) — wrap in curiosity format
  - Expand length (if too short) — add descriptive context
- ✅ Smart conflict avoidance — re-checks conditions after each improvement
- ✅ Preview modal showing:
  - Before/After titles side-by-side
  - Original vs improved scores with grades (color-coded)
  - Total point gain highlighted
  - List of changes applied with individual gains
- ✅ "Apply Improved Title" button loads improved title and auto-scores
- ✅ "Keep Original" button to cancel
- ✅ Integrates with undo/redo history (can undo the improvement)
- ✅ Toast notifications for feedback
- ✅ Already-optimized detection (90+ score titles skip improvement)
- ✅ Command Palette integration (⌘K → "Auto-Improve Title")
- ✅ Loading state with animation
- ✅ Mobile responsive modal design
- ✅ Dark mode support

**Why this matters:**
- Reduces decision fatigue — users don't have to evaluate each suggestion
- One-click workflow improvement — faster iteration on titles
- Smart improvement sequencing — applies non-conflicting changes in optimal order
- Preview before commit — see exactly what will change before applying
- Integrates with existing undo system — easy to revert if needed

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Title Remix 🔀 (COMPLETED 2026-02-01)
**Feature:** Intelligently combine elements from multiple titles to create new hybrid variations

**Problem:** Creators often have multiple title ideas or reference titles they like, but struggle to manually combine the best elements from each. This feature automates creative remixing.

**Implementation:**
- ✅ New "🔀 Title Remix" button in score-actions section (purple/pink gradient)
- ✅ Modal interface for entering 2-5 titles to remix
- ✅ Load titles from: manual entry, Score History, or Swipe File
- ✅ Backend API: POST `/api/title-remix` — extracts elements and generates remixes
- ✅ Element extraction for each title:
  - Hooks (How-to, I tried, 10 tips, Why, What, etc.)
  - Numbers with position tracking
  - Power words (30+ detected: ultimate, secret, insane, etc.)
  - Emojis
  - Bracketed content
  - Structure type (how-to, listicle, question, personal-story, etc.)
  - Keywords (filtered stop words)
- ✅ Eight remix strategies:
  - Hook Swap — combine opening hook from one title with body from another (compatible hook type matching)
  - Power Word Injection — inject power words in grammatically correct positions
  - Emoji Transplant — add emojis from one title to another
  - Number Enhancement — add numbers in context-appropriate formats
  - Bracket Transplant — add bracketed context
  - Keyword Fusion — combine keywords into proven template structures
  - Structure Swap — apply title formats to keywords from other titles
  - Full Mashup — combine halves at natural break points
- ✅ Smart filtering removes generic words from keyword fusion
- ✅ Grammatical validation ensures hook swaps produce sensible titles
- ✅ All remixes automatically scored with grades (A+ to F)
- ✅ Results panel showing:
  - Best remix with trophy badge, score, method, description
  - Stats: total generated, avg score, improvement vs originals
  - Scrollable list of all remixes with quick actions
- ✅ Quick actions: Use in Scorer, Copy, Save to Swipe File
- ✅ Command Palette integration (⌘K → "Title Remix")
- ✅ Purple/pink gradient modal styling with animated header icon
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Creative brainstorming tool for exploring hybrid variations
- Finds combinations you might not have thought of
- Learns from your best titles and competitor titles
- Faster ideation than manual mixing

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Published Title Milestone Alerts 🎯 (COMPLETED 2026-02-01)
**Feature:** Proactive notifications when your tracked published videos hit performance milestones

**Problem:** The Published Titles Tracker shows stats when you manually refresh, but users have to remember to check. Creators want to know immediately when their videos hit milestones or need attention.

**Implementation:**
- ✅ New milestone tracking system (localStorage: yta_published_milestones)
- ✅ Milestone detection during stats refresh:
  - First 1K views — "Your video 'X' just hit 1,000 views! 🎉"
  - First 10K views — "Your video 'X' is taking off! 10K views! 🚀"
  - First 100K views — "Congratulations! 'X' hit 100K views! 🔥"
  - First 1M views — "VIRAL! 'X' reached 1 MILLION views! 🏆"
  - High engagement (5%+ rate) — "'X' has exceptional engagement (X%)! 💎"
  - Underperforming alert (views/day < 10 after 7 days) — "'X' may need a title update 📉"
- ✅ Push notifications to Notification Center with:
  - Type: 'milestone' (new notification type)
  - Icon based on milestone level
  - Link to video stats in Published Titles panel
- ✅ Visual milestone badges on published entry cards (circular badges with icons)
- ✅ Milestone history stored per video ID to avoid repeat notifications
- ✅ Command Palette integration (⌘K → "Check Published Milestones")
- ✅ CSS styling with celebration animations (pop animation, pulse for warnings)
- ✅ Included in full backup/restore system
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Closes the feedback loop — know when your titles succeed or fail
- Celebrates wins to motivate creators
- Warns about underperformers early so you can take action (title update)
- Makes the app proactive instead of passive
- Connects Published Titles feature with Notifications system

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Before/After Score Explainer 🔍 (COMPLETED 2026-02-01)
**Feature:** Understand exactly WHY two title versions have different scores with detailed change analysis

**Problem:** Users iterate on titles but don't understand which specific changes caused score improvements or drops. Side-by-side comparison shows scores but not the reasoning. Title Lab generates variations but users want to analyze their OWN iterations.

**Implementation:**
- ✅ New "🔍 Compare Versions" button in Scorer tab score-actions section
- ✅ Modal interface with two input fields: "Original Title" and "Revised Title"
- ✅ Backend API: POST `/api/explain-difference` — deep analysis of score differences
- ✅ Score cards showing original vs revised with scores, grades, and title preview
- ✅ Visual diff arrow showing point difference (+/-) with color coding
- ✅ Change impact analysis detecting 10+ change types:
  - Length changes (optimal range detection)
  - Number added/removed (+5/-3 points)
  - Emoji added/removed (+3/-2 points)
  - Question format change (+4/-2 points)
  - How-To format change (+3/0 points)
  - Listicle format change (+4/-2 points)
  - Brackets added/removed (+2/-1 points)
  - Year reference added/removed (+2/-1 points)
  - Power words added/removed (up to +6/-4 points)
  - ALL CAPS changes (+1/0 points)
  - Colon structure changes (+1/0 points)
- ✅ Each change shows: icon, description, from → to, and point impact
- ✅ Color-coded change items (green=positive, red=negative, gray=neutral)
- ✅ Learning insights explaining WHY changes affect scores psychologically
- ✅ Word analysis section showing added/removed words with chips
- ✅ Summary message adapting to score difference (celebration, encouragement, warning)
- ✅ Swap button to reverse original/revised titles
- ✅ Load from History buttons (📊) opening picker modal
- ✅ Save comparison to localStorage history (max 20)
- ✅ Use Original / Use Revised buttons to load into Scorer
- ✅ Character count displays for both inputs
- ✅ Analyze button disabled until both titles valid and different
- ✅ Command Palette integration (⌘K → "Compare Title Versions", "Explain Score Difference")
- ✅ Mobile responsive design (stacked layout, adjusted score cards)
- ✅ Dark mode support with full color scheme
- ✅ Loading state with spinner
- ✅ Escape to close, click backdrop to close

**Why this matters:**
- Teaches users WHY changes matter, not just that they do
- Builds title optimization intuition over time
- Helps creators learn from their own iteration process
- Different from Title Lab (which generates variations) — this analyzes user's OWN changes
- Fills the gap between "I improved my title" and "I understand why it improved"

Priority: HIGH — **DONE**

---

## ✅ Scorer: Score Calculator Transparency 🔬 (COMPLETED 2026-02-01)
**Feature:** Show exactly how your title score is calculated, step by step — complete algorithmic transparency

**Problem:** Users see a score but don't understand how each element contributes to it. The scoring breakdown shows factors but not the actual math. This creates a "black box" feeling and limits learning.

**Implementation:**
- ✅ New collapsible "🔬 How Your Score is Calculated" panel in Scorer tab
- ✅ Visual breakdown showing:
  - The 5 core categories (Length, Clarity, Emotion, Curiosity, Specificity)
  - Raw score per category (0-20 scale)
  - Weight multiplier applied to each
  - Weighted score per category
  - Individual factors that contributed points (from breakdown array)
  - Pattern bonus section showing matched patterns and points
  - Final calculation formula display: (L×W₁ + C×W₂ + E×W₃ + Cu×W₄ + S×W₅ + Pattern) × normalization
- ✅ Interactive elements:
  - Category cards with hover effects and tooltips
  - "Why?" tooltips explaining what each category measures
  - Visual progress bars with tier-based coloring for each category
- ✅ Educational footer explaining the scoring philosophy
- ✅ Shows current weights (default vs custom if using presets)
- ✅ Command Palette integration (⌘K → "Score Calculator", "How Score Calculated")
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Transparency builds trust in the tool
- Users learn WHY scores change, not just that they do
- Educational: teaches what makes titles effective
- Helps users focus improvement efforts on lowest-scoring areas
- Different from existing breakdown bars which show simplified metrics without the actual calculation

Priority: MEDIUM — **DONE**


---

## ✅ Trending: Top Channels Leaderboard 👑 (COMPLETED 2026-02-01)
**Feature:** Discover which channels dominate trending and study their title strategies

**Problem:** Users can see individual trending videos but have no easy way to identify which channels consistently appear in trending. Understanding who's winning at titles helps users find the best channels to study and potentially track.

**Implementation:**
- ✅ New "👑 Top Channels" button in Trending filter bar (golden gradient)
- ✅ Collapsible Top Channels panel with golden theme styling
- ✅ Backend API: POST `/api/trending/top-channels` analyzes videos and aggregates by channel
- ✅ Channel aggregation with: trending count, total views, average title score, best performing video
- ✅ Summary stats: unique channels, top channel name, average title score, top average score
- ✅ Sort options: Most Trending Videos, Best Avg Title Score, Most Total Views
- ✅ Leaderboard display with ranked channel cards showing:
  - Rank badges (🥇🥈🥉 for top 3)
  - Channel avatar (thumbnail or initial)
  - Channel name with meta info
  - Stats boxes (videos count, avg score)
  - Quick actions: Track channel, View channel's videos
  - Best performing title preview (click to load in Scorer)
- ✅ One-click tracking from leaderboard (integrates with Tracker)
- ✅ Filter by channel: click "View" to filter trending to show only that channel's videos
- ✅ Insights generation (channel dominators, title craft leaders, single-hit wonders)
- ✅ Command Palette integration (⌘K → "Top Channels Leaderboard", "Channels Leaderboard")
- ✅ CSS styling with golden gradient theme, rank highlighting, responsive design
- ✅ Mobile responsive layout
- ✅ Dark mode support

**Why this matters:**
- Helps identify the best channels to study for title inspiration
- Shows who's consistently winning at titles (not just one viral video)
- Quick tracking workflow for prolific trending channels
- Channel-level insights complement video-level analysis
- Different from outlier scanner (individual videos) — this is channel aggregation

Priority: MEDIUM — **DONE**

---

## ✅ UX: Status Bar Smart Insight Ticker 💡 (COMPLETED 2026-02-01)
**Feature:** Rotating display of personalized insights in the status bar — ambient learning without user action

**Problem:** The app has incredible depth with many features, but users may not always know where to focus their attention. The status bar shows stats but doesn't provide personalized, actionable insights. Users need ambient guidance that helps them improve without requiring them to dig through analysis tools.

**Implementation:**
- ✅ New insight ticker section in status bar (between Goals and meta info)
- ✅ Rotating insights every 8 seconds with smooth fade animation
- ✅ 9 insight categories generated from user data:
  - Personal score average with motivational context (crushing it / above average / keep practicing)
  - Best score today with count of titles scored
  - Pattern trend alerts (e.g., "Questions up 15% in trending")
  - Blind spot tips (patterns you underuse with point values)
  - Streak recognition
  - Achievement points and rank
  - Swipe file growth milestones
  - Tracked channels count
  - Random helpful tips (SEO, patterns, length)
- ✅ Priority-based insight ordering (important insights shown first)
- ✅ Color-coded insight types: positive (green), alert (amber), tip (purple), trend (pink), milestone (gold)
- ✅ Clickable ticker shows toast with current insight
- ✅ Auto-refreshes when:
  - Scores are saved
  - Trending data loads
  - Page loads
- ✅ CSS styling:
  - Purple/pink gradient background
  - Pulsing icon animation
  - Fade-in text animation
  - Hover lift effect
- ✅ Responsive design (hidden on mobile <600px, narrower on tablet)
- ✅ Command Palette integration (⌘K → "Refresh Insights")
- ✅ Dark mode support

**Why this matters:**
- Provides ambient learning without requiring user action
- Keeps users informed about their progress and opportunities
- Surfaces actionable insights (blind spots, trends)
- Makes the status bar more engaging and useful
- Reinforces positive behaviors (streaks, milestones)
- Reduces cognitive load — key insights come to you

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Title Revision Timeline 🕐 (COMPLETED 2026-02-01)
**Feature:** Visual timeline showing all title revisions in the current session with diff highlighting

**Problem:** Creators iterate on titles but lose track of what they tried. The existing Title Evolution Tracker shows edit history, but there's no clear visual diff showing exactly what changed between versions. Creators want to:
- See their full iteration journey at a glance
- Understand which specific word/phrase changes affected the score
- Quickly restore any previous version
- Learn from their editing patterns

**Different from existing features:**
- Title Evolution Tracker: shows history with scores but no visual diffs
- Undo/Redo: single-step navigation, no overview
- Before/After Explainer: compares two specific titles, not a timeline

**Implementation:**
- ✅ New collapsible "🕐 Revision Timeline" panel in Scorer tab (after Score History Stats)
- ✅ Track all scored title versions in current session (max 20)
- ✅ Session tracking starts fresh on page reload (intentional - focuses on current work session)
- ✅ Timeline cards showing:
  - Version number (v1, v2, v3...)
  - Timestamp (relative: "2 min ago", "just now")
  - Score + Grade badge (color-coded)
  - Score delta from previous version (+5 ↗ / -3 ↘ / = unchanged)
- ✅ Visual diff highlighting:
  - Strikethrough for removed text (red)
  - Highlight for added text (green)
  - Smart word-level diff algorithm (not character-level)
- ✅ Quick actions per version:
  - 🔄 Restore: load this version into the scorer
  - 📋 Copy: copy title to clipboard
- ✅ Timeline summary stats:
  - Total revisions this session
  - Best score achieved (with version number)
  - Net improvement (final - first score)
  - Time spent iterating
- ✅ "Clear Timeline" button to reset
- ✅ Best version highlighted with gold badge
- ✅ Auto-scrolls to show newest revision
- ✅ Empty state when no revisions yet (guidance to score a title)
- ✅ Command Palette integration (⌘K → "Revision Timeline", "Clear Revision Timeline")
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Makes the iteration process visible and learnable
- Helps creators understand which changes improved their titles
- Quick restoration of any version they preferred
- Session-focused design keeps it relevant to current work
- Visual diffs make changes obvious at a glance

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Quick Format Converter 🔄 (COMPLETED 2026-02-01)
**Feature:** One-click conversion between proven title formats with instant scoring

**Problem:** Creators often want to quickly see how their title would look in a different format (Question vs Statement, Listicle vs Single Focus, Personal vs Objective) but manually rewriting each variation is tedious. Existing tools generate variations but don't focus on structural FORMAT changes.

**Implementation:**
- ✅ New "🔄 Quick Convert" button in Scorer score-actions section
- ✅ Backend API: POST `/api/format-convert` — analyzes title and generates format conversions
- ✅ 10+ conversion types across 6 categories:
  - **Tone:** Statement ↔ Question, Add Controversy/Contrarian
  - **Structure:** Listicle ↔ Single Focus
  - **Voice:** Personal ↔ Objective
  - **Hook:** How-To ↔ Why, Add Reveal/Secret hook
  - **Urgency:** Add/Remove urgency language
  - **Context:** Add/Remove year, Add/Remove brackets
- ✅ Modal interface showing:
  - Original title display
  - Category filter buttons (All, Tone, Structure, Voice, Hook, Urgency, Context)
  - Conversion cards with: format name, score + grade badge, title preview, change description, rationale explaining why this format works
- ✅ Each conversion automatically scored with grades (A+ to F)
- ✅ Quick actions per conversion: Use (loads in Scorer + scores), Copy, Save to Swipe File
- ✅ Best format summary showing top performer
- ✅ Smart topic extraction from original title for generating conversions
- ✅ Conversion rationales explain the psychology (e.g., "Questions create curiosity")
- ✅ Command Palette integration (⌘K → "Quick Format Converter")
- ✅ Keyboard accessible (Escape to close)
- ✅ Mobile responsive grid layout
- ✅ Dark mode support
- ✅ Feature and achievement tracking integration

**Why this matters:**
- Quick experimentation with different title formats without manual rewriting
- Learn which formats score best for your specific topic
- Understand the trade-offs between formats (urgency vs evergreen, personal vs objective)
- Educational: rationales explain WHY each format works psychologically
- Faster workflow than using multiple generators

Priority: MEDIUM — **DONE**


---

## ✅ Home: Score Journey Chart 📈 (COMPLETED 2026-02-01)
**Feature:** Visual line chart showing score improvement over time on the Home dashboard

**Problem:** The app has lots of scoring features but no clear visual showing progress over time. Activity Heatmap shows activity by day (binary), Weekly Progress Report shows stats, but neither provides a visual CHART of score improvement. Users want to SEE their growth trajectory at a glance.

**Different from existing features:**
- Activity Heatmap: Shows activity days (binary), not scores
- Weekly Progress Report: Shows stats text, not a visual chart
- Score History Stats: Shows sparkline but small, not prominent
- This: A dedicated, prominent chart on the Home dashboard

**Implementation:**
- ✅ New "📈 Score Journey" card on Home dashboard (spans 2 columns)
- ✅ Backend API: POST `/api/score-journey` aggregates score history by week
- ✅ Visual SVG line chart showing:
  - X-axis: weeks (last 6 weeks) with labels (e.g., "Jan 26")
  - Y-axis: score (0-100) with grid lines
  - Average score line (purple gradient with shadow)
  - Best score points (gold dots)
  - Area fill with gradient for visual impact
- ✅ Stats row below chart:
  - Total titles scored in period
  - Trend direction with color coding (↗ green improving, ↘ red declining, → gray stable)
  - All-time best score
- ✅ Interactive hover showing week details (title tooltips on points)
- ✅ Empty state with encouragement for new users
- ✅ Trend badge in card header (updates with direction and color)
- ✅ Legend showing average vs best score meanings
- ✅ Command Palette integration (⌘K → "Score Journey")
- ✅ Mobile responsive design (single column on small screens)
- ✅ Dark mode support

**Why this matters:**
- Visual motivation — see improvement at a glance
- Identifies patterns in scoring (weekend warrior? consistent daily?)
- Celebrates growth over time
- Provides a reason to keep coming back to the app
- Makes progress tangible, not just numbers

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Title Post-Mortem Analyzer 🔍 (COMPLETED 2026-02-01)
**Feature:** Analyze why a published title underperformed and learn from it with historical context

**Problem:** When a video underperforms, creators don't know WHY the title failed. Existing tools score titles in isolation, but don't provide retrospective analysis comparing to what was trending WHEN the video was published. Creators need actionable post-mortems to avoid repeating mistakes.

**Different from existing features:**
- Published Titles Tracker: Shows stats but doesn't explain WHY underperformance happened
- Score Improvement Roadmap: Works on current titles, not historical context
- Before/After Explainer: Compares two versions, not against market conditions
- This: Uses ARCHIVE data to contextualize what was working when you published

**Implementation:**
- ✅ Backend API: POST `/api/title-postmortem` — comprehensive failure analysis
- ✅ Input: title text, publish date (YYYY-MM-DD), region selector
- ✅ Fetch archived trending data from publish date (if available)
- ✅ Score the title with current algorithm
- ✅ Compare title patterns to what was trending on publish date
- ✅ Analysis sections:
  - ✅ **Title Score & Grade** — current scoring with visual ring and breakdown
  - ✅ **Market Context** — what patterns were hot when you published (from archive)
  - ✅ **Pattern Mismatch** — patterns you missed that were working (with high/medium/low impact)
  - ✅ **Competitive Gap** — example trending titles that outperformed similar topics
  - ✅ **Timing Issues** — day of week analysis
  - ✅ **What You Should Have Done** — alternative titles using patterns that WERE working
- ✅ Improvement recommendations with specific fixes
- ✅ "Use Best Alternative" button loads improved version in Scorer
- ✅ "Copy Report" exports full analysis as formatted text
- ✅ Collapsible section in Scorer tab (after Success Patterns panel)
- ✅ Command Palette integration (⌘K → "Title Post-Mortem", "Analyze Failed Title")
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Turns failures into learning opportunities
- Uses historical data (archive) to provide accurate context
- Helps creators avoid repeating the same mistakes
- Different angle than forward-looking tools — this is retrospective analysis
- Closes the feedback loop between publishing and learning

Priority: HIGH — **DONE**


---

## ✅ Scorer: Word Position Power Map 🗺️ (COMPLETED 2026-02-01)
**Feature:** Visualize word positions and power word placement for maximum attention capture

**Problem:** Word Impact shows point VALUES and Title Anatomy shows word TYPES, but neither shows WHERE words sit in the attention landscape. Research shows first and last words get the most attention (eye-tracking studies). Creators need to know if their power words are in optimal positions.

**Implementation:**
- ✅ Backend API: POST `/api/word-position-map` analyzes word positions
- ✅ Position power scoring: U-shaped curve with first word = 100%, last = 85%, middle dips to ~40%
- ✅ 7 power word categories detected: urgency, curiosity, value, emotion, action, results, hooks
- ✅ Numbers detected as specificity category
- ✅ Stop words identified with reduced value (the, a, an, is, to, of, in, for, etc.)
- ✅ Placement status classification: optimal (positions 1-2), good (end positions), suboptimal (buried)
- ✅ Placement score calculated as % of well-placed power words
- ✅ Position Zones visualization: Prime Zone (words 1-2), End Zone (last 2), Middle Zone
- ✅ Zone cards show description and recommendation
- ✅ Word visualization: chips with position-based coloring (green=prime, purple=end, gray=middle)
- ✅ Attention power percentage shown on each word
- ✅ Power word indicators: ⚡ detected, ✨ optimal, 📍 buried
- ✅ Stop words shown with dashed border and dimmed styling
- ✅ Hover tooltips with position details, category, impact level
- ✅ Power Words Summary: count, optimal placements, buried placements
- ✅ Suggestions generated for: weak first word, buried power words, weak endings
- ✅ Insights: success/good/opportunity/warning messages
- ✅ Placement grade (A+ to F) in panel badge
- ✅ Real-time updates as you type (debounced 500ms)
- ✅ Listens to titleScored event for auto-update
- ✅ Legend showing position zone colors
- ✅ Command Palette integration (⌘K → "Word Position Power Map")
- ✅ Blue gradient theme styling
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Eye-tracking research shows first and last words get most attention
- Buried power words waste their impact in low-attention zones
- Stop words starting a title waste prime real estate
- Complements Word Impact (VALUES) and Title Anatomy (TYPES) with POSITION analysis
- Teaches optimal word placement for maximum clicks

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Title Complexity Analyzer 🧩 (COMPLETED 2026-02-01)
**Feature:** Analyze cognitive complexity of titles to ensure they're in the "Goldilocks zone" — not too simple (boring), not too complex (hard to scan)

**Problem:** Users optimize for patterns, emotions, and power words, but don't know if their title is cognitively appropriate for quick YouTube browsing. Research shows viewers spend <2 seconds deciding to click. Titles need to be:
- Simple enough to parse instantly
- Complex enough to be interesting and memorable
- Balanced between familiar and novel

**What makes this different:**
- Readability Analysis: Flesch scores measure reading level (grade-based)
- Speakability Analyzer: Measures pronunciation difficulty
- This: Measures COGNITIVE LOAD and scanning efficiency specifically for YouTube context

**Implementation:**
- ✅ Backend API: POST `/api/complexity-analyzer` analyzes title cognitive complexity
- ✅ Complexity dimensions analyzed:
  - **Structural Complexity** (0-100): Sentence structure, clause count, conjunction use
  - **Vocabulary Complexity** (0-100): Word familiarity, syllable density, technical terms
  - **Conceptual Density** (0-100): Ideas per word, information compression
  - **Processing Fluency** (0-100): How smoothly the brain processes the title
- ✅ Overall "Complexity Score" with optimal range indicator (35-65 ideal for YouTube)
- ✅ Visual complexity meter with zones: Too Simple (0-30) | Sweet Spot (35-65) | Too Complex (65-100)
- ✅ Word-by-word complexity highlighting:
  - Green = common/simple words (aids scanning)
  - Yellow = moderate complexity (adds interest)
  - Red = high complexity (potential friction)
- ✅ Technical term detection with simpler alternatives (50+ curated alternatives)
- ✅ Sentence structure analysis: simple vs compound vs complex
- ✅ "Cognitive Load" estimate (1-5 brain icons)
- ✅ Simplification suggestions with one-click apply
- ✅ "Add Intrigue" suggestions for overly simple titles
- ✅ Example titles at different complexity levels for reference
- ✅ Real-time analysis as you type (debounced 400ms)
- ✅ Collapsible section in Scorer tab
- ✅ Command Palette integration (⌘K → "Complexity Analyzer", "Check Title Complexity")
- ✅ Teal/cyan gradient theme styling
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- YouTube browsing is fast — titles must be instantly parseable
- Too simple = forgettable, doesn't stand out
- Too complex = requires effort, viewers skip
- Helps creators find the sweet spot for their audience
- Different from readability (grade level) — this is about cognitive scanning

Priority: HIGH — **DONE**

---

## ✅ Trending: Topic Clusters 🔗 (COMPLETED 2026-02-01)
**Feature:** Group trending titles by topic similarity to compare how different creators approach the SAME subject

**Problem:** When browsing trending, users see individual titles but can't easily compare different creators' approaches to the SAME topic. If 5 videos are about "iPhone 16", comparing their title strategies provides valuable apples-to-apples insights. Existing features group by:
- Formula Leaderboard: groups by PATTERN (How-To, Listicle)
- Niche Detection: groups by CATEGORY (Mobile Gaming, Budget Tech)  
- Channel Size: groups by SUBSCRIBER COUNT
But none group by TOPIC SIMILARITY — what's actually being discussed.

**What makes this different:**
- Not about format (How-To vs Question)
- Not about category (Gaming vs Tech)
- About the SUBJECT being discussed (iPhone, Super Bowl, specific person/event)

**Implementation:**
- ✅ New "🔗 Clusters" button in Trending filter bar (cyan/teal gradient)
- ✅ Backend API: POST `/api/trending/topic-clusters` analyzes titles and groups by topic
- ✅ Topic extraction using:
  - Named entity detection (people, products, events)
  - Noun phrase extraction
  - Keyword co-occurrence (words appearing together across titles)
- ✅ Clustering algorithm groups titles with 2+ shared key terms
- ✅ Cluster panel showing:
  - Summary stats (clusters found, largest cluster, avg cluster size)
  - Cluster cards with: topic name, video count, total views, avg engagement
  - Best performer badge for highest views in cluster (🏆)
  - Pattern breakdown within cluster (which formats dominate)
- ✅ Click cluster to filter trending to only show those videos
- ✅ Insights: "5 videos about Super Bowl — Questions got 2x more views than Reactions"
- ✅ Winner analysis: what made the top title beat others on same topic?
- ✅ Pattern badges showing which formats are used (How-To, Listicle, Question, Versus, etc.)
- ✅ Copy cluster titles button to export all titles with stats
- ✅ Click any title to load in Scorer
- ✅ Hot topic badge (🔥 HOT) for largest cluster
- ✅ Command Palette integration (⌘K → "Topic Clusters", "Group by Topic")
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Apples-to-apples comparison: same topic, different title approaches
- Reveals which title STRATEGIES win for specific subjects
- Helps creators craft titles for current events/trending topics
- Different from all existing grouping features
- Actionable: see what's working for YOUR topic right now

Priority: HIGH — **DONE**

---

## ✅ Scorer: Translation Quality Check 🌍 (COMPLETED 2026-02-01)
**Feature:** Check if your title will work well globally when YouTube auto-translates it to other languages

**Problem:** YouTube auto-translates titles for international viewers, but many titles use idioms, slang, wordplay, and cultural references that don't translate well. This can confuse or mislead international viewers, reducing global reach.

**What makes this different from existing features:**
- Content Safety Scanner: Checks for demonetization/age-restriction risks
- Readability Analysis: Measures reading level (grade-based)
- This: Checks translation quality for global audiences

**Implementation:**
- ✅ Backend API: POST `/api/translation-check` analyzes title for translation issues
- ✅ Comprehensive database of 70+ problematic idioms and slang terms:
  - Modern slang (bussin, no cap, lowkey, highkey, hits different, goated, slay)
  - Internet culture (sus, cringe, flex, drip, simp, stan, based, mid)
  - Common idioms (break the internet, spill the tea, throw shade, killing it)
  - Phrasal expressions (glow up, catch feels, ghost, sleep on)
- ✅ Cultural reference detection (30+ US-centric references):
  - Events (Super Bowl, March Madness, Black Friday, Thanksgiving)
  - Institutions (401k, IRS, DMV, HOA)
  - Brands (Costco, Target, Walmart, Trader Joe's, In-N-Out)
- ✅ Problematic contractions detection (y'all, ain't, gonna, wanna, imma, finna)
- ✅ Wordplay pattern detection (alliteration, repetition, echo structures)
- ✅ Format issues detection:
  - Currency without context ($ could be USD, CAD, AUD)
  - Imperial measurements (lbs, feet, miles, Fahrenheit)
  - US date format (MM/DD/YYYY)
- ✅ Abbreviation analysis
- ✅ Translation-friendliness score (0-100)
- ✅ Status classification: Excellent (90+), Good (75+), Fair (60+), Needs Work (40+), Poor (<40)
- ✅ Visual score ring with color-coded status
- ✅ Issue count summary (high/medium/low severity)
- ✅ Detailed issues list with:
  - Issue type badge (idiom, cultural, contraction, wordplay, format, abbreviation)
  - Detected term highlighted
  - Literal translation (what it would become in other languages)
  - Explanation of why it's problematic
  - Suggested replacement with one-click apply
- ✅ Auto-generated translation-friendly version with one-click apply
- ✅ Language impact grid showing 6 major languages (Spanish, Chinese, Hindi, Portuguese, Japanese, German) with:
  - Speaker count
  - Impact level (high/medium/low) based on translation score
- ✅ Contextual insights (success, warning, info messages)
- ✅ Prioritized recommendations
- ✅ Educational note explaining YouTube auto-translation
- ✅ Real-time analysis as you type (debounced 500ms)
- ✅ Triggers on titleScored event
- ✅ Collapsible section in Scorer tab
- ✅ Command Palette integration (⌘K → "Translation Quality Check")
- ✅ Blue gradient theme styling
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- YouTube has 2+ billion monthly users — majority are non-English speakers
- Auto-translation is enabled by default for international viewers
- Titles with idioms and slang literally translate to nonsense (e.g., "no cap" → "without hat")
- Helps creators expand their global reach by crafting universally understood titles
- Educational: teaches creators which expressions don't translate
- Provides actionable replacements with one-click application

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: What's Next Guide 💡 (COMPLETED 2026-02-01)
**Feature:** Personalized recommendations for which features to explore after scoring a title

**Problem:** The app has 50+ powerful features across multiple tabs, but users may not know which ones are most relevant for their current situation. After scoring a title, users need guidance on what to do next based on their specific score, title characteristics, and context.

**Implementation:**
- ✅ New collapsible "💡 What's Next?" panel that appears after scoring
- ✅ Backend API: POST `/api/whats-next` — contextual recommendations based on title and user state
- ✅ Contextual recommendations based on:
  - Score level (< 60: Auto-Improve + Roadmap, 60-75: Roadmap + Title Lab, 75-85: Format Converter, 85+: Tournament + Pre-Flight)
  - Missing elements (no emoji → Smart Emoji Picker, no numbers → Word Swap, short → Title Lab, long → Context Optimizer)
  - Title type (question → Test Audience, how-to → Niche Template Packs)
  - User history (many scored → Déjà Vu + Pattern Coach, published titles exist → Success Patterns)
  - Trending context (trending loaded → Trending Rank Preview)
  - Swipe file status (small collection → Save to Swipe File)
- ✅ Each recommendation shows: feature icon, name, brief reason why it's relevant, one-click action to open that feature
- ✅ Max 4 recommendations shown (prioritized by relevance score)
- ✅ Dismissible per session (sessionStorage tracking, dismissed state persists until browser close)
- ✅ Learns from clicks to improve future recommendations (localStorage tracking of clicked actions)
- ✅ Summary insight at top adapts to score level (motivational message)
- ✅ 15+ different feature recommendations possible based on context
- ✅ One-click actions open/scroll to relevant features
- ✅ Command Palette integration (⌘K → "What's Next Guide")
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Reduces decision paralysis from too many options
- Helps users discover relevant features at the right moment
- Creates guided analysis flow for both beginners and power users
- Increases feature adoption by surfacing the right tool at the right time

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Title Win Probability Predictor 🎰 (COMPLETED 2026-02-01)
**Feature:** Predict which of two titles would win a real YouTube A/B test with probability and confidence levels

**Problem:** The Title Tournament compares titles by score, but a score is just one factor. Real YouTube A/B test performance depends on: current trending alignment, viewer psychology, market saturation, and contextual timing. Creators need a predictive tool that estimates real-world A/B test winners before publishing.

**What makes this different:**
- Title Tournament: Compares by score only
- A/B Significance Calculator: Analyzes results AFTER the test
- Before/After Explainer: Explains WHY scores differ, not which would win
- This: PREDICTS the winner using multiple signals beyond score

**Implementation:**
- ✅ Backend API: POST `/api/predict-winner` — multi-factor prediction analysis
- ✅ Input: Two titles (titleA, titleB)
- ✅ Analysis factors:
  - **Score Comparison** (30% weight): Raw scoring difference
  - **Trending Alignment** (25% weight): Which title's patterns match current trending better
  - **Psychological Edge** (20% weight): Curiosity gap, urgency, emotional hooks
  - **Clarity Advantage** (15% weight): Scannability, comprehension speed
  - **Distinctiveness** (10% weight): How different from typical trending titles
- ✅ Win probability calculation (50-95%)
- ✅ Confidence level (Low/Medium/High) based on:
  - Score gap magnitude
  - Factor agreement (do all factors point same direction?)
  - Data availability (trending loaded?)
- ✅ Output structure:
  - `winner`: "A" or "B"
  - `probability`: 50-95 (e.g., 72 = "Title A 72% likely to win")
  - `confidence`: "low" | "medium" | "high"
  - `factors`: Array of factor analyses with scores and explanations
  - `recommendation`: Summary advice
  - `caveats`: What could change the outcome
- ✅ UI: New "🎰 Predict Winner" button in Scorer score-actions
- ✅ Modal interface:
  - Two title input fields (pre-fill from current + history/swipe file)
  - Visual probability meter showing winner with percentage
  - Factor breakdown cards showing contribution of each factor
  - Confidence badge with explanation
  - Winning factors highlighted
  - "Use Winner" button loads predicted winner into Scorer
- ✅ Command Palette integration (⌘K → "Predict Winner", "Title A/B Prediction")
- ✅ Mobile responsive design
- ✅ Dark mode support

Priority: HIGH — **DONE**

---

## ✅ Scorer: Title Decision Matrix 🎯 (COMPLETED 2026-02-01)
**Feature:** Multi-criteria weighted decision tool for choosing between 2-5 titles based on customizable priorities

**Problem:** The Title Tournament compares by score, A/B Predictor compares two titles for probability, but when creators have multiple final title candidates, they need a way to weigh different factors according to their specific priorities. A gaming creator might prioritize CTR; an educational creator might prioritize safety and global reach.

**What makes this different:**
- Tournament: Uses score only, elimination format
- A/B Predictor: Compares 2 titles, predicts real-world winner
- This: 2-5 titles, multi-criteria weighted comparison with customizable priorities

**Implementation:**
- ✅ Backend API: POST `/api/decision-matrix` — analyzes titles across 6 criteria
- ✅ 6 weighted criteria:
  - **Title Score** (default 25%): Raw scoring algorithm result
  - **Content Safety** (default 20%): Demonetization/age-restriction risk analysis
  - **Global Reach** (default 15%): Translation friendliness, idiom/slang detection
  - **Readability** (default 15%): Complexity balance (optimal 35-65 range)
  - **Platform Fit** (default 15%): Context optimization (search, mobile, notifications, etc.)
  - **CTR Potential** (default 10%): Click-through rate estimation
- ✅ Compare 2-5 titles side by side
- ✅ User-adjustable weight sliders (0-50% each)
- ✅ 5 weight presets: Balanced, Quality First, Safety First, Global Audience, Max Clicks
- ✅ "Decision Score" calculated from weighted criteria
- ✅ Winner recommendation with confidence level (High/Medium/Low)
- ✅ Visual comparison matrix table showing all criteria scores
- ✅ Crown badge (👑) on highest score per criterion
- ✅ Winner banner with golden styling
- ✅ Strengths/weaknesses analysis (where winner excels/lags)
- ✅ Caveats section warning of potential issues
- ✅ Load titles from score history via picker modal
- ✅ Result actions: Use Winner in Scorer, Copy, Save to Swipe File
- ✅ Command Palette integration (⌘K → "Title Decision Matrix", "Weighted Title Comparison")
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Different creators have different priorities (safety vs clicks vs global reach)
- Makes the final decision process explicit and data-driven
- Educates users about the trade-offs between different title aspects
- Goes beyond simple score comparison to holistic decision-making
- Reduces decision fatigue when stuck between multiple good options

Priority: MEDIUM — **DONE**

---

## ✅ Tracker: Quick Channel Title Audit ⚡ (COMPLETED 2026-02-01)
**Feature:** Instant one-shot title pattern analysis for ANY YouTube channel without tracking

**Problem:** To analyze a competitor's title patterns, users must first track them. But creators often want quick, one-off analysis of channels they discover without cluttering their tracked list. "Should I track this channel?" requires seeing their patterns first!

**What makes this different:**
- Tracker: Requires tracking, ongoing monitoring, stored data
- Score Timeline: Requires tracking, shows scores over time
- Style Advisor: Requires tracked channels, focused on style matching
- This: Instant one-shot audit for ANY channel, no commitment needed

**Implementation:**
- ✅ New "⚡ Quick Audit" collapsible section in Tracker tab (before Search)
- ✅ Input: channel URL, @handle, or channel name (flexible parsing)
- ✅ Backend API: POST `/api/channel-audit` resolves channel and fetches up to 50 recent videos
- ✅ Channel resolution supports: direct channel ID, youtube.com/channel/*, youtube.com/@*, youtube.com/c/*, youtube.com/user/*, plain @handle, or channel name search
- ✅ Analysis includes:
  - **Pattern Breakdown:** Questions %, Numbers %, Emojis %, How-To %, Brackets %, CAPS %, Listicles %, Personal (I/My) %, Urgency %, Year references %
  - **Average Title Score:** Score all titles, show grade distribution (A+ through F)
  - **Best Performers:** Top 5 titles by view count with scores, grades, and pattern badges
  - **Style Profile:** Energy level (0-100), Formality (0-100), Clickbait level (0-100), Average title length
  - **Signature Elements:** Top 10 most-used words, top 5 opening words, unique style markers
  - **Strengths Summary:** Auto-generated based on pattern analysis
  - **Opportunities:** Patterns they're missing compared to trending benchmarks
- ✅ Comparison vs trending baselines (above/below average indicators)
- ✅ "👀 Track" button to track channel if user wants ongoing monitoring (updates to "✓ Tracked" when tracked)
- ✅ "📋 Copy" button exports full analysis as markdown report
- ✅ Audit history (localStorage, last 10 channels) with click-to-re-audit
- ✅ Click any best-performing title to load in Scorer
- ✅ Command Palette integration (⌘K → "Quick Channel Audit", "Run Quick Audit")
- ✅ Demo mode response when no API key configured
- ✅ Loading state with spinner
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Reduces friction in competitive research workflow
- Quick validation before committing to track a channel
- One-shot research for any channel, not just competitors
- Helps discover channels worth following
- Educational: see how successful creators structure titles

Priority: HIGH — **DONE**

---

## ✅ Scorer: Pattern Drill Mode 🎯 (COMPLETED 2026-02-01)
**Feature:** Focused practice mode to master specific title patterns through repetition and targeted feedback

**Problem:** Creators learn about patterns (How-To, Listicle, Question, etc.) through various analysis tools, but there's no focused way to PRACTICE a specific pattern until it becomes second nature. The Daily Challenge provides random topics with random requirements, but doesn't allow drilling on a specific weakness identified by Pattern Coach.

**What makes this different:**
- Daily Challenge: Random topics with various optional constraints
- Pattern Recognition Quiz: Tests ability to IDENTIFY patterns, not CREATE them
- Niche Template Packs: Shows templates, but doesn't provide practice feedback
- This: Focused practice on a SINGLE pattern with targeted feedback and mastery tracking

**Implementation:**
- New collapsible "🎯 Pattern Drill" panel in Scorer tab (after Daily Challenge)
- Backend API: GET `/api/pattern-drill/prompts` — generates practice prompts for selected pattern
- Backend API: POST `/api/pattern-drill/validate` — validates if title correctly uses the pattern
- Backend API: GET `/api/pattern-drill/mastery` — returns mastery stats per pattern
- 10 drillable patterns: How-To, Listicle, Question, Number, Personal Story, Challenge, Comparison, Reveal/Secret, Tutorial, Urgency
- Each drill session: 5 prompts, timed (optional), scored with pattern-specific validation
- Pattern validation goes beyond simple detection:
  - How-To: Must start with "How to" or "How I" and include action
  - Listicle: Must have number + plural noun (5 Ways, 10 Tips)
  - Question: Must end with ? and be a genuine question
  - Number: Must include specific number in impactful position
  - Personal Story: Must use I/My and imply experience
  - Challenge: Must imply attempt/experiment (I tried, I tested, for X days)
  - Comparison: Must compare two things (vs, or, better than)
  - Reveal/Secret: Must promise hidden information
  - Tutorial: Must promise teaching (Complete Guide, Tutorial, Learn)
  - Urgency: Must create time pressure (Now, Today, Before, Limited)
- Score breakdown: Pattern Accuracy (40%), Title Quality (30%), Creativity (30%)
- Pattern-specific tips displayed during drill
- Example trending titles using that pattern shown for inspiration
- Mastery tracking per pattern:
  - XP earned per correct drill (10 XP base + bonus for score)
  - Levels: Novice (0) → Beginner (50 XP) → Intermediate (150 XP) → Advanced (300 XP) → Expert (500 XP) → Master (1000 XP)
  - Visual progress bar per pattern
  - Mastery badge displayed when reaching Expert+
- Drill history stored in localStorage
- "Focus on Weaknesses" button suggests patterns where you have lowest mastery
- Streak tracking: consecutive correct pattern usages
- Achievement integration: "Pattern Specialist" (Expert in 3 patterns), "Pattern Master" (Master in 5 patterns)
- Command Palette integration (⌘K → "Pattern Drill", "Drill How-To", "Drill Listicles", etc.)
- CSS styling with orange/amber gradient theme (distinct from Daily Challenge's blue)
- Mobile responsive design
- Dark mode support

**Why this matters:**
- Builds muscle memory for specific patterns through deliberate practice
- Addresses blind spots identified by Pattern Coach
- Different from passive learning (reading examples) — active practice with feedback
- Mastery system provides long-term motivation
- Helps creators specialize in their strongest patterns

Priority: HIGH — **DONE**

---

## ✅ Scorer: Pattern Mastery Overview 🏆 (COMPLETED 2026-02-01)
**Feature:** Comprehensive visual dashboard showing mastery progress across all 10 drillable patterns

**Problem:** Users complete Pattern Drills but have no central view of their overall progress. They can't see at a glance which patterns they've mastered, which need work, or their overall "Title Craftsman" level. The mastery data exists but isn't visualized in a motivating, actionable way.

**What makes this different:**
- Pattern Drill Mode: Focused practice on ONE pattern at a time
- Pattern Coach: Compares YOUR patterns to TRENDING (what's popular now)
- This: Shows YOUR mastery progress across ALL patterns in one visual dashboard

**Implementation:**
- ✅ Backend API: POST `/api/pattern-mastery-overview` — aggregates mastery data across all patterns
- ✅ New collapsible panel in Scorer tab: "🏆 Pattern Mastery Overview"
- ✅ "Title Craftsman" overall level system with 7 tiers:
  - Apprentice (0 XP) → Journeyman (200) → Artisan (500) → Expert (1000) → Master Craftsman (2000) → Grand Master (4000) → Title Legend (7000)
- ✅ Visual craftsman card showing: current level with emoji, total XP, progress bar to next level, XP needed
- ✅ Stats grid: Total Sessions, Avg XP/Pattern, Best Streak, Expert+ Count
- ✅ Pattern Progress grid showing all 10 patterns with:
  - Pattern name with icon
  - Current level badge (Novice/Beginner/Intermediate/Advanced/Expert/Master)
  - XP progress bar with level-specific coloring
  - Current XP and XP to next level
  - Click to open Pattern Drill with that pattern selected
- ✅ Master/Expert cards have special highlighting (gold/blue borders)
- ✅ Recommendations section with personalized suggestions:
  - 🆕 Explore: untouched patterns to try
  - ⬆️ Level-up: patterns close to leveling up
  - 📈 Improve: patterns with low avg scores
  - 🌈 Diversify: branch out if one pattern dominates
- ✅ Click recommendations to open Pattern Drill with relevant pattern
- ✅ Pattern Achievements section showing unlocked/locked achievements:
  - Pattern Expert (reach Expert level)
  - Pattern Master (reach Master level)
  - Pattern Specialist (Expert+ in 3 patterns)
  - Pattern Grandmaster (Master in 5 patterns)
  - Dedicated Driller (50 sessions)
  - Pattern Explorer (practice every pattern)
- ✅ Real-time updates: listens to patternDrillComplete event
- ✅ Cross-tab sync via storage event listener
- ✅ Level badge in panel header updates dynamically
- ✅ Refresh button to manually reload data
- ✅ Empty state with guidance for new users
- ✅ Command Palette integration (⌘K → "Pattern Mastery Overview")
- ✅ Purple gradient theme matching app styling
- ✅ Mobile responsive design (2-column → 1-column grid)
- ✅ Dark mode support

**Why this matters:**
- Visualizes progress in a motivating way — see your growth at a glance
- Identifies which patterns need work vs which you've mastered
- Personalized recommendations guide focused practice
- "Title Craftsman" level provides long-term progression goal
- Connects Pattern Drill sessions into a cohesive learning journey
- Click-to-drill integration reduces friction to practice weak areas
- Achievement tracking adds gamification motivation

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Title Improvement Challenge 🏋️ (COMPLETED 2026-02-01)
**Feature:** Gamified editing mode where users must improve a low-scoring title to beat a target score with strategic edits

**Problem:** Existing practice modes focus on WRITING titles from scratch (Daily Challenge, Rapid Fire) or practicing specific PATTERNS (Pattern Drill). But a critical skill for YouTube creators is EDITING and IMPROVING existing titles strategically. When you see a competitor's title or revisit your own underperforming videos, you need editing skills — knowing what to change and what to keep.

**What makes this different:**
- Daily Challenge: Write from scratch about a random topic
- Pattern Drill: Practice using a specific pattern
- Rapid Fire: Write many titles quickly (speed over quality)
- This: IMPROVE an existing title to reach a target score

**Implementation:**
- ✅ New collapsible "🏋️ Title Improvement Challenge" panel in Scorer tab
- ✅ Backend API: GET `/api/improvement-challenge/start` — generates a challenge
- ✅ Backend API: POST `/api/improvement-challenge/submit` — validates improvement
- ✅ Backend API: GET `/api/improvement-challenge/categories` — lists all challenge types
- ✅ Backend API: GET `/api/improvement-challenge/difficulties` — lists difficulty settings
- ✅ Difficulty levels: Easy (target 65+), Medium (target 70+), Hard (target 75+), Expert (target 80+)
- ✅ Challenge shows original title with weaknesses identified (weakness tags)
- ✅ User edits in real-time with live score updates
- ✅ Visual progress bar toward target score with color transitions
- ✅ "Hint" button reveals one specific improvement (-10 points penalty)
- ✅ Time limits by difficulty (180/120/90/60 seconds)
- ✅ Win conditions: beat target score, bonus stars for exceeding by 10+, no hints used
- ✅ 5 Challenge categories: Fix Clickbait, Wake Up Boring, Clear Clutter, Add Specificity, Hook Makeover
- ✅ Stats tracking: total completed, wins, win rate, best improvement, streaks (localStorage)
- ✅ 1-3 star rating system based on performance
- ✅ XP rewards with difficulty multipliers
- ✅ Before/After comparison with score improvement display
- ✅ Changes detection showing what user improved
- ✅ Generates weak titles from category-specific templates
- ✅ Command Palette integration (⌘K → "Title Improvement Challenge", "Start Improvement Challenge")
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Teaches a DIFFERENT skill than existing practice modes — editing vs writing
- Directly applicable to: optimizing old videos, improving competitor research findings
- Creates "editor's eye" — ability to quickly spot and fix title weaknesses
- Fills the gap between seeing a bad title and knowing how to make it great

Priority: HIGH — **DONE**

---

## ✅ Home: Scoring Session Streak Tracker 🔥 (COMPLETED 2026-02-01)
**Feature:** Track consecutive high-quality scores (75+) and celebrate streaks with visual feedback and milestones

**Problem:** The existing perf-streak element on the Home dashboard showed daily goals streaks but wasn't tracking actual scoring session streaks. Users had no way to see when they were "on a roll" with consecutive high-scoring titles. Gamification for scoring quality was missing.

**What makes this different:**
- Daily Goals Streaks: Tracks consecutive DAYS of completing goals
- Pattern Drill Streaks: Tracks consecutive correct pattern attempts
- Activity Heatmap: Shows activity by day (binary presence)
- This: Tracks consecutive HIGH-QUALITY title scores (75+) within scoring sessions

**Implementation:**
- ✅ Backend API: POST `/api/score-streak/analyze` — analyzes each score for streak calculation
  - Determines if score qualifies (75+ threshold)
  - Calculates new streak count
  - Tracks all-time best streak
  - Detects milestone hits (3, 5, 10, 15, 25, 50, 100)
  - Classifies streak tier (hot, fire, blazing, legendary, unstoppable)
  - Generates contextual messages and recovery tips
- ✅ Backend API: POST `/api/score-streak/summary` — provides streak statistics summary
  - Analyzes streak patterns from full history
  - Calculates average streak length
  - Determines "streak style" (Beginner → Streak Legend)
  - Generates personalized recommendations
- ✅ Streak tiers with escalating visual feedback:
  - 🔥 Hot (3-4): Basic streak indicator
  - 🔥🔥 On Fire (5-9): Enhanced glow
  - 🔥🔥🔥 Blazing (10-14): Prominent animation
  - ⚡🔥 Legendary (15-24): Purple/red gradient with strong glow
  - 🌟 Unstoppable (25+): Gold/purple gradient with pulse animation
- ✅ Home dashboard perf-streak element updated dynamically:
  - Shows current streak count with tier emoji
  - "NEW BEST!" badge when personal record is broken
  - Building indicator (1-2 qualifying scores: "2/3 to streak")
  - Falls back to daily goals streak when no scoring streak active
- ✅ Milestone celebrations:
  - Toast notifications for streak milestones (5, 10, 15+)
  - Notification center integration for significant streaks
  - New personal best streak announcements
- ✅ Streak recovery support:
  - When streak breaks, shows previous streak count
  - Provides recovery tips (Auto-Improve, Roadmap, Templates)
  - Encourages quick recovery
- ✅ Session tracking via sessionStorage (resets on browser close)
- ✅ Persistent best streak in localStorage
- ✅ Achievement tracking integration for streak milestones
- ✅ CSS animations: pulse for active streaks, enhanced glow per tier
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Adds gamification to the core scoring experience
- Motivates users to maintain quality across multiple titles
- Creates "flow state" awareness — users know when they're performing well
- Builds good habits: aiming for 75+ becomes a fun challenge
- Complements existing achievement system with real-time feedback
- Makes the Home dashboard's streak indicator actually functional

Priority: MEDIUM — **DONE**

---

## ✅ Tracker: Multi-Channel Score Trend Comparison 📈 (COMPLETED 2026-02-01)
**Feature:** Compare title score trends across multiple tracked channels on a single chart to see who's improving their title game fastest

**Problem:** Competitor Score Timeline shows ONE channel's scores over time. But creators often want to compare MULTIPLE competitors: "Is Channel A getting better at titles faster than Channel B?" There's no way to see multiple score trendlines on the same chart.

**What makes this different:**
- Competitor Score Timeline: Single channel focus, individual timeline
- Competitor Comparison Matrix: Point-in-time comparison, no time dimension
- This: Multiple channels over TIME on same visualization

**Implementation:**
- ✅ New "📈 Compare Trends" collapsible section in Tracker tab
- ✅ Select 2-5 tracked channels via checkboxes
- ✅ Backend API: POST `/api/channels/compare-trends` — fetches and scores recent videos for each channel
- ✅ For each channel: fetch last 30 videos with publish dates, score each title
- ✅ Calculate rolling average score per week for each channel
- ✅ SVG line chart visualization:
  - X-axis: time (last 8 weeks)
  - Y-axis: average score (0-100)
  - Multiple colored lines (one per channel)
  - Legend with channel names, colors, and current avg score
  - Grid lines for readability
- ✅ Trend analysis per channel: ↗ Improving, ↘ Declining, → Stable
- ✅ Summary stats: weeks analyzed, best improver, highest avg score
- ✅ Channel cards with trend badges, avg score, delta, video count
- ✅ Auto-generated insights: improving/declining alerts, study recommendations
- ✅ Export chart as PNG (with html2canvas fallback)
- ✅ Export data as CSV
- ✅ Demo mode with realistic sample data when no API key
- ✅ Command Palette integration (⌘K → "Compare Channel Trends")
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Competitive intelligence: Know if competitors are getting better at titles
- Benchmark your improvement against the field
- Identify who to study (the ones improving fastest)
- Strategic planning: If all competitors are improving, you need to up your game
- Answers: "Who's winning the title game in my niche?"

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Learning Moments Feed 📚 (COMPLETED 2026-02-01)
**Feature:** Capture and display key learning moments from your scoring sessions to build title-writing intuition over time

**Problem:** Users score many titles but don't have a way to capture and recall the key insights they've learned. Every time they improve a title significantly, discover a pattern that works, or see Auto-Improve make a big difference, these "aha moments" are lost when they move on. Building title-writing intuition requires accumulating and reviewing these learnings.

**What makes this different:**
- Weekly Progress Report: Shows stats (titles scored, average), not specific learnings
- Pattern Coach: Compares you to trending, doesn't capture YOUR personal discoveries
- Score History: Shows raw data, doesn't extract insights
- This: Captures LEARNING MOMENTS - specific insights from your scoring journey

**Implementation:**
- ✅ New collapsible "📚 Learning Moments" panel in Scorer tab
- ✅ Backend API: POST `/api/learning-moments` — analyzes score history to extract insights
- ✅ Learning moment types captured:
  - **Big Improvements:** When you improved a title by 10+ points, what changed?
  - **Personal Bests:** Context around your highest-scoring titles
  - **Pattern Discoveries:** Patterns you started using that improved your scores
  - **Breakthrough Sessions:** Sessions where your average was significantly above normal
- ✅ Each moment shows:
  - Type badge (improvement, discovery, best, breakthrough)
  - Timestamp (relative: "2 days ago")
  - Before/after context (titles, scores)
  - Key insight explanation
  - "Mark Important" button to highlight key moments
- ✅ Feed displays last 20 learning moments chronologically
- ✅ Filter by type (improvements, discoveries, bests, breakthroughs, marked important)
- ✅ "Export Learnings" button generates markdown summary
- ✅ Stats banner: total moments, improvements, discoveries, personal bests
- ✅ Auto-generated themes identify common patterns
- ✅ Auto-captures moments when titles are scored
- ✅ LocalStorage persistence (learningMoments array, up to 100 moments)
- ✅ Command Palette integration (⌘K → "Learning Moments", "Export Learnings")
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Transforms random scoring into intentional learning
- Captures insights that would otherwise be forgotten
- Builds personalized knowledge base over time
- Helps users develop intuition, not just follow suggestions
- Creates a "title-writing journal" unique to each user
- Different from analysis (which looks at data) — this captures INSIGHTS

Priority: HIGH — **DONE**

---

## ✅ Home: Today's Focus Card 🎯 (COMPLETED 2026-02-01)
**Feature:** A personalized daily recommendation telling users exactly ONE thing to work on today

**Problem:** The app has 50+ features and many analysis panels. Users often feel overwhelmed or don't know where to start. "What should I work on today?" is a common question that existing features don't directly answer. Users need a single, focused recommendation to guide their daily practice.

**What makes this different:**
- What's Next Guide: Recommends features to use AFTER scoring (reactive)
- Pattern Coach: Shows all blind spots at once (overwhelming)
- Trending Opportunities: Shows multiple patterns when conditions align
- This: ONE focused daily recommendation based on the BEST opportunity

**Implementation:**
- ✅ Backend API: POST `/api/todays-focus` — generates personalized daily focus
- ✅ Smart recommendation algorithm considers:
  - Pattern mastery levels (from Pattern Drill)
  - User's pattern usage history (from score history)
  - Trending pattern changes (what's rising/falling)
  - Patterns user scores well on (play to strengths)
  - Variety (don't repeat recently completed focus)
- ✅ Day-seeded randomization for consistent daily recommendations
- ✅ 10 pattern types analyzed: Question, Number, Emoji, How-To, Brackets, Listicle, Story, Urgency, Reveal/Secret, CAPS
- ✅ Each pattern includes: action, why it works, template, 3 alternate templates
- ✅ Opportunity score calculated (0-100) based on:
  - Blind spot bonus (patterns you underuse)
  - Trending bonus (patterns that are rising)
  - Mastery bonus (patterns you haven't practiced)
  - Performance bonus (patterns where you score well)
  - Variety bonus (haven't completed recently)
- ✅ Response includes:
  - Primary focus with emoji, action, why, template, alternates
  - Up to 3 personalized reasons
  - Insight message tailored to user's situation
  - Usage stats (your %, trending %, avg score)
  - 2 alternative recommendations
- ✅ Home dashboard card showing:
  - Today's focus pattern with emoji
  - Why this matters (1-2 sentence insight)
  - Ready-to-use template with click-to-load
  - "Start Now" button opens Scorer with template
  - Alternative options (collapsible)
- ✅ Personalized insights based on context:
  - "Pattern X is HOT (+25% trending) and you rarely use it!"
  - "You're GREAT at Pattern Y (avg 82) — lean into your strength!"
  - "Level up your Pattern Z skills — untapped potential!"
- ✅ Daily refresh (changes each day)
- ✅ Requires 5+ scored titles for personalized recommendations
- ✅ Fallback to exploration recommendation for new users
- ✅ Command Palette integration (⌘K → "Today's Focus")
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Reduces decision paralysis with a single focused recommendation
- Creates daily engagement habit — "what's my focus today?"
- Combines multiple data sources into one actionable insight
- Helps users systematically improve by addressing blind spots
- Makes the app feel like a personal coach, not just a tool
- Different from overwhelming multi-option displays

Priority: HIGH — **DONE**

---

## ✅ Analysis: Your Title DNA Card 🧬 (COMPLETED 2026-02-01)
**Feature:** A beautiful, shareable visualization card showing your complete title-writing profile based on all your scored titles

**Problem:** Users have various analysis tools (Pattern Coach, Vocabulary Dashboard, Learning Moments) but no single, shareable visualization of their complete title-writing "DNA". They can't quickly see or share what makes their title-writing style unique. This feature creates a beautiful visual card summarizing everything about their title-writing profile.

**What makes this different:**
- Pattern Coach: Compares your patterns to TRENDING (reactive recommendations)
- Personal Vocabulary Dashboard: Focuses on WORDS only
- Learning Moments: Shows INSIGHTS from sessions
- Style-Aware Advisor: Analyzes OTHER channels' styles
- This: Beautiful VISUAL CARD of YOUR complete title DNA (shareable, comprehensive)

**Implementation:**
- ✅ Backend API: POST `/api/title-dna-card` — comprehensive analysis of user's score history
- ✅ Analyze all dimensions from score history:
  - Pattern usage radar chart data (10 patterns: Question, Number, Emoji, How-To, Brackets, CAPS, Listicle, Personal, Urgency, Colon)
  - Style metrics (avg length, avg score, energy level, complexity, clickbait level)
  - Signature elements (top 5 words, top 3 opening patterns, unique markers)
  - Title personality classification (8 types: The Hook Master, The Data Wizard, The Storyteller, etc.)
  - Strengths (top 3 patterns you excel at)
  - Growth areas (patterns you underuse or score low on)
  - Fun stats (total titles, favorite emoji, longest/shortest title)
- ✅ Comparison to "average creator" benchmarks
- ✅ New card on Analysis tab: "🧬 Your Title DNA"
- ✅ Beautiful visual card design:
  - Radar chart showing pattern usage
  - Stats grid with key metrics
  - Personality type badge with description
  - Signature words/phrases section
  - Strengths badges
  - Fun facts section
- ✅ "Download as Image" button (uses html2canvas)
- ✅ "Copy Summary" button for text export
- ✅ Requires minimum 10 scored titles to generate meaningful DNA
- ✅ Command Palette integration (⌘K → "Title DNA Card", "My Title DNA")
- ✅ CSS styling with DNA-themed gradient (purple/blue/teal)
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Creates a shareable visual of your unique title-writing style
- Gamifies self-improvement with personality types
- Helps users understand their strengths at a glance
- Different from scattered analysis tools — unified visualization
- Fun and engaging way to see your title-writing profile

Priority: MEDIUM — **DONE**

---

## ✅ Home: Dashboard Customizer 🎨 (COMPLETED 2026-02-01)
**Feature:** Let users customize which cards appear on their Home dashboard and in what order

**Problem:** The Home dashboard has 14 cards which can feel overwhelming. Different users have different workflows and priorities. Some may want to see Daily Challenge prominently, others may never use it. Currently there's no way to personalize the dashboard layout.

**What makes this different:**
- Not about CONTENT customization (that's Goals customization)
- About LAYOUT customization — visibility and order of cards
- Quality-of-life improvement for power users

**Implementation:**
- ✅ New ⚙️ "Customize" button next to refresh button in Home header
- ✅ Modal with list of all 14 cards showing:
  - Toggle switch to show/hide each card
  - Move up/down buttons for reordering
  - Card preview showing name and icon
- ✅ Card list:
  - ⚡ Quick Actions
  - 📊 Your Progress
  - 📈 Score Journey
  - 🔥 Trending Now
  - 🎯 Daily Goals
  - 🎯 Today's Focus
  - 🎯 Blind Spots
  - 🎯 Strike Now!
  - 👀 Competitor Activity
  - 🍎 Low-Hanging Fruit
  - 🌟 Title of the Day
  - 🎮 Daily Challenge
  - 📋 Title Cheat Sheet
  - 📰 Market Digest
- ✅ "Reset to Default" button restores original layout
- ✅ Preferences saved to localStorage (yta_dashboard_layout)
- ✅ JavaScript dynamically shows/hides cards based on prefs
- ✅ JavaScript reorders cards in DOM based on prefs
- ✅ Smooth animations when toggling cards
- ✅ Included in backup/restore system
- ✅ Command Palette integration (⌘K → "Customize Dashboard", "Reset Dashboard Layout")
- ✅ Mobile responsive modal
- ✅ Dark mode support

**Why this matters:**
- Reduces cognitive load by hiding unused features
- Lets power users create their ideal workflow
- Doesn't add complexity for new users (sensible defaults)
- Personalization increases engagement
- Quick way to declutter the dashboard

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Comprehensive Analysis Report 📋 (COMPLETED 2026-02-01)
**Feature:** Generate a beautiful, professional analysis report combining ALL scoring results into one shareable document

**Problem:** Users have access to 30+ analysis panels (Score Story, Psychology, Audience, Safety, Translation, etc.) but there's no way to compile them into a single, professional report. When sharing analysis with clients, team members, or for personal documentation, users must copy from multiple panels individually.

**What makes this different:**
- Copy with Analysis: Single title summary in text format
- Upload Package: Title + description + tags
- Cheat Sheet Generator: Template-focused reference card
- This: COMPREHENSIVE report combining ALL analysis results from ALL panels

**Implementation:**
- ✅ New "📋 Full Report" button in Scorer score-actions section
- ✅ Backend API: POST `/api/full-report` — aggregates all analysis data
- ✅ Collects data from: Score Story, Psychology Deep Dive, Target Audience, Content Safety, Translation Quality, Context Optimizer, Complexity Analyzer, Word Position Map, Title Test Audience, and more
- ✅ Generates professional report with sections:
  - **Executive Summary:** Title, score, grade, quick verdict
  - **Score Breakdown:** Category scores with visual indicators
  - **Why It Works:** Key psychological triggers and strengths
  - **Audience Insights:** Who will click and why
  - **Safety & Reach:** Safety score, translation friendliness, global reach
  - **Platform Performance:** How it performs across different YouTube contexts
  - **Improvement Opportunities:** Top 3 actionable suggestions
  - **Competitive Position:** How it compares to trending
- ✅ Two export formats:
  - **Markdown:** Clean text for easy copy/paste to docs, notes, Notion
  - **HTML:** Styled document for sharing, printing, or embedding
- ✅ Preview modal shows formatted report before export
- ✅ "Copy Report" and "Download Report" buttons
- ✅ Report includes generation timestamp and app branding
- ✅ Command Palette integration (⌘K → "Generate Full Report", "Export Analysis Report")
- ✅ Mobile responsive modal
- ✅ Dark mode support

**Why this matters:**
- Professional deliverable for client work
- Easy sharing with teams and collaborators
- Personal documentation and learning journal
- Shows the full value of the analysis in one place
- Differentiates from competitors that only show isolated metrics

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Visual Score Share Card 🖼️ (COMPLETED 2026-02-01)
**Feature:** Generate a beautiful, branded image showing the title score that users can download and share on social media

**Problem:** The current shareScore function only copies text to clipboard. Users who want to share their results on social media (Twitter, LinkedIn, Discord, etc.) need a visually appealing image, not plain text. Visual content gets significantly more engagement on social platforms.

**What makes this different:**
- Title Cheat Sheet Export: Reference card with templates (not individual score results)
- Title DNA Card: Comprehensive profile visualization (not quick share-friendly)
- Thumbnail Preview: Mockup of how title looks (not score visualization)
- Full Report: Markdown/HTML document (not visual image)
- This: Quick, beautiful share card image specifically designed for social media sharing

**Implementation:**
- ✅ New "🖼️ Share Card" button in Scorer score-actions section
- ✅ Backend API: POST `/api/score-share-card` — generates share card data
- ✅ HTML/CSS share card design with:
  - App branding header with logo
  - Title text (with ellipsis if too long)
  - Large visual score ring (animated fill)
  - Grade badge (A+ to F with appropriate colors)
  - Quick metrics row: Length • Clarity • Emotion • Curiosity • Specificity
  - Pattern badges detected (How-To, Listicle, Question, etc.)
  - Key strengths (2-3 bullet points)
  - Footer with app URL and timestamp
- ✅ Dark and light theme variants
- ✅ Download as PNG (via html2canvas)
- ✅ Direct share buttons for:
  - Twitter/X (opens compose with image)
  - Copy to clipboard
  - Download
- ✅ Preview modal before download/share
- ✅ Aspect ratio optimized for social media (1200x630 for link previews)
- ✅ Command Palette integration (⌘K → "Generate Share Card", "Share Score as Image")
- ✅ Mobile responsive preview
- ✅ Dark mode support

**Why this matters:**
- Visual content gets 2-3x more engagement on social media
- Users can showcase their title optimization skills
- Free marketing for the app when users share
- Professional-looking output for client presentations
- Quick sharing without needing to screenshot and crop

Priority: MEDIUM — **DONE**

---

## ✅ Home: Trending Sentiment Pulse 😊 (COMPLETED 2026-02-01)
**Feature:** Real-time emotional landscape of trending titles — see what emotional tone is working RIGHT NOW

**Problem:** Users can analyze patterns (How-To, Listicle), categories (Gaming, Tech), and structural elements, but they don't have insight into the EMOTIONAL TONE of trending titles. Is trending currently dominated by positive, enthusiastic content? Or are drama and controversy winning? Understanding the emotional landscape helps creators craft titles that match (or strategically contrast with) what's working.

**What makes this different:**
- Sentiment Analyzer: Analyzes ONE title for emotional content
- Voice & Tone Analyzer: Measures formality/energy dimensions
- Pattern Analysis: Tracks structural patterns (emoji%, questions%)
- This: Aggregates sentiment across ALL trending titles for emotional landscape overview

**Implementation:**
- ✅ Backend API: POST `/api/trending-sentiment-pulse` — analyzes sentiment of all trending titles
- ✅ Uses sentiment lexicon (200+ emotional words with scores -100 to +100)
- ✅ Overall sentiment calculation: average across all titles
- ✅ Mood classification: Very Positive 🤩, Positive 😊, Neutral 😐, Negative 😟, Very Negative 😰
- ✅ Distribution visualization: stacked bar showing positive/neutral/negative percentages
- ✅ Top emotional words: most-used positive and negative words across trending
- ✅ Example titles: most positive and most negative currently trending
- ✅ Emotional winners: high-view titles with strong sentiment (shows what's working)
- ✅ Auto-generated insights based on sentiment distribution
- ✅ Actionable recommendations: how to leverage the current emotional landscape
- ✅ New "😊 Sentiment Pulse" card on Home dashboard
- ✅ Mood badge updates with overall sentiment classification
- ✅ Animated emoji with pulse glow effect
- ✅ Color-coded distribution bar (green/gray/red)
- ✅ Top words displayed as chips with counts
- ✅ Insights section with icon-prefixed observations
- ✅ Recommendations section with actionable advice
- ✅ Command Palette integration (⌘K → "Sentiment Pulse")
- ✅ Dashboard Customizer integration (can show/hide/reorder card)
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Emotional intelligence for title creation
- Know whether to match the trending mood or contrast with it
- Understand which emotional words are currently working
- Strategic insight: if everything is positive, maybe drama stands out (and vice versa)
- Complements pattern analysis with emotional analysis
- Helps creators craft emotionally resonant titles

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Competitor Overlap Detector 🔍 (COMPLETED 2026-02-01)
**Feature:** Automatically detect when your title topic overlaps with recent videos from tracked competitors

**Problem:** Users create titles without knowing if their competitors have already covered the same topic recently. This leads to:
- Duplicating content that competitors already published
- Missing opportunities to differentiate or improve on competitor approaches
- Not knowing how competitors titled similar topics (potential inspiration)

**What makes this different:**
- Market Scout: Searches ALL of YouTube for similar titles (broad competition)
- Déjà Vu Detector: Checks YOUR own scoring history (self-duplication)
- This: Checks your TRACKED COMPETITORS specifically (direct competitive intelligence)

**Implementation:**
- ✅ Backend API: POST `/api/competitor-overlap` — checks tracked channels for similar content
- ✅ Triggers automatically when a title is scored
- ✅ Keyword extraction from user's title (removes stop words with comprehensive 60+ word list)
- ✅ Searches recent videos (last 30 days) from tracked channels for keyword matches
- ✅ Similarity scoring using Jaccard index + bigram phrase matching
- ✅ Threshold: 40%+ similarity = overlap warning
- ✅ UI: Alert banner in Scorer tab (appears after scoring if overlap found)
- ✅ Shows for each overlapping video:
  - ✅ Competitor channel name with initial avatar
  - ✅ Competitor's title
  - ✅ Publish date (relative: "5d ago")
  - ✅ View count (formatted)
  - ✅ Similarity percentage
  - ✅ Quick actions: Watch on YouTube (▶️), Use their title in Scorer (✨)
- ✅ Insights section with auto-generated contextual tips:
  - ✅ Warning about recent competitor videos
  - ✅ Info about multiple competitors covering topic
  - ✅ Tips for differentiation based on overlapping keywords
- ✅ Dismissible per title (remembers dismissed state)
- ✅ Message when no tracked channels configured
- ✅ Works with existing tracked channels data
- ✅ Caches competitor videos for 30 minutes to reduce API calls
- ✅ "View Details" button opens modal with full analysis:
  - ✅ Summary stats: overlaps found, channels checked, videos scanned, time range
  - ✅ Full list of overlapping videos with all metadata
  - ✅ Matching keywords display
  - ✅ Actions per video: Watch, Use Title, Save to Swipe File
- ✅ Demo mode returns sample data when no API key configured
- ✅ Command Palette integration (⌘K → "Check Competitor Overlap")
- ✅ Amber/orange gradient theme styling
- ✅ Mobile responsive design
- ✅ Dark mode support with light mode adjustments

**Why this matters:**
- Competitive intelligence: Know if you're entering contested territory
- Strategic differentiation: See how to make your title stand out
- Inspiration source: Learn from competitor approaches to similar topics
- Time savings: Avoid creating content that's already well-covered
- Unique value: Direct competitor awareness not available elsewhere in the app

Priority: MEDIUM — **DONE**

---

## ✅ Tracker: Your Style vs Competitor Comparison 🎭 (COMPLETED 2026-02-01)
**Feature:** Side-by-side comparison of your title-writing style against any competitor channel to identify specific learnable differences

**Problem:** Quick Channel Audit shows a competitor's title patterns, but users can't easily see how their OWN style compares. To learn from successful creators, users need to see specific differences: "They use 40% questions while I only use 15%" — this makes learning actionable rather than just observational.

**What makes this different:**
- Quick Channel Audit: Shows ONE channel's patterns (no comparison to yours)
- Style-Aware Advisor: Requires tracking, focuses on style matching for a specific title
- Competitor Comparison Matrix: Compares multiple TRACKED channels to EACH OTHER
- This: Compares YOUR personal style to ANY channel directly with learning suggestions

**Implementation:**
- ✅ New "🎭 Compare to My Style" button appears in Quick Audit results
- ✅ Backend API: POST `/api/style-compare` — compares user's score history patterns to channel patterns
- ✅ Comparison modal showing side-by-side analysis:
  - ✅ Pattern usage comparison bars (Questions, Numbers, Emojis, How-To, etc.)
  - ✅ "You" column vs "Them" column with visual percentage bars
  - ✅ Difference indicators (+ or - with gap percentage)
  - ✅ Style metrics comparison (avg length, avg score, energy level)
  - ✅ Best patterns: their top patterns vs your top patterns
- ✅ Auto-generated learning insights:
  - ✅ "They use 40% questions, you use 15% — try adding more questions to boost engagement"
  - ✅ "You match their emoji usage (25% vs 28%) ✓"
  - ✅ "They average 52 chars, you average 68 — consider shorter, punchier titles"
- ✅ "Adopt This Pattern" suggestions with one-click templates
- ✅ Requires minimum 5 scored titles for meaningful comparison
- ✅ Works with Quick Audit data (no need to track the channel)
- ✅ Copy Summary button exports full comparison as markdown
- ✅ Command Palette integration (⌘K → "Compare My Style to Competitor")
- ✅ Purple/pink gradient theme styling
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Makes learning from competitors ACTIONABLE (specific gaps to work on)
- Shows measurable differences rather than just displaying their patterns
- Bridges competitive research and personal improvement
- Answers: "What should I learn from this creator's title style?"
- Different from existing comparison tools which don't include YOUR data

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Series Title Consistency Checker 📺 (COMPLETED 2026-02-01)
**Feature:** Detect series/playlist titles and ensure naming consistency across your video series

**Problem:** Many YouTubers create series content (tutorials split into parts, daily vlogs, weekly shows, challenges over multiple days, etc.) but there's no tool to help ensure their series titles follow a consistent pattern. Inconsistent series naming hurts:
- Viewer recognition (can't find next episode easily)
- Playlist cohesion (titles look disjointed)
- Brand consistency (professional channels maintain strict naming conventions)
- SEO (search engines prefer consistent series metadata)

**What makes this different:**
- Published Titles Tracker: Shows individual video performance (no series detection)
- Pattern Coach: Analyzes pattern types (How-To, Listicle), not series structures
- Déjà Vu Detector: Finds similar titles (not specifically series-aware)
- This: Specifically detects series patterns and checks consistency across numbered content

**Implementation:**
- ✅ New collapsible "📺 Series Consistency" panel in Scorer tab
- ✅ Backend API: POST `/api/series-consistency` — detects and analyzes series titles
- ✅ Series pattern detection for common formats:
  - ✅ Part-based: "Part 1", "Part 2", "Pt. 1", "Pt 2"
  - ✅ Day-based: "Day 1", "Day 5", "Day 30"
  - ✅ Episode-based: "Episode 1", "Ep. 5", "E01"
  - ✅ Week-based: "Week 1", "Week 12"
  - ✅ Chapter-based: "Chapter 1", "Ch. 3"
  - ✅ Number-prefixed: "#1", "#25", "1.", "2."
  - ✅ Volume-based: "Vol. 1", "Volume 2"
  - ✅ Season-based: "Season 1", "S1"
- ✅ Auto-scan score history and swipe file for related series titles
- ✅ Consistency analysis:
  - ✅ Number format (1 vs 01 vs One vs #1)
  - ✅ Position consistency (number at start vs end vs middle)
  - ✅ Punctuation (Part 1 vs Part 1: vs Part 1 -)
  - ✅ Capitalization (PART 1 vs Part 1 vs part 1)
  - ✅ Separator consistency (colon vs dash vs pipe)
- ✅ If previous series titles found, show comparison:
  - ✅ Your current: "Day 5: My Morning Routine"
  - ✅ Previous Day 4: "Day 4 - My Morning Routine"
  - ✅ Inconsistency detected: "Different separator (colon vs dash)"
- ✅ Suggestion panel with:
  - ✅ "Apply Consistent Title" button (auto-fixes to match)
  - ✅ Series template display showing detected pattern
  - ✅ Preview of consistent title
- ✅ Series best practices tips:
  - ✅ "Keep numbering format consistent (Day 5, not Day Five)"
  - ✅ "Place series identifier in same position across titles"
  - ✅ "Use consistent separators (colons or dashes, not both)"
- ✅ If no previous series titles found but series pattern detected:
  - ✅ "Starting a new series? Here's a template for consistency"
  - ✅ Suggested naming conventions
- ✅ Empty state when title is not part of a series
- ✅ Command Palette integration (⌘K → "Series Consistency Checker", "Analyze Series Consistency")
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Helps creators maintain professional, consistent series naming
- Catches inconsistencies before publishing
- Improves viewer experience (easier to find episodes)
- Strengthens playlist cohesion and brand identity
- Educational: teaches series naming best practices

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Title A/B Test Planner 📋 (COMPLETED 2026-02-01)
**Feature:** Help creators plan scientifically rigorous A/B tests before running them on YouTube

**Problem:** Existing features help generate variations (Title Lab) and analyze results (Significance Calculator), but there's no tool to help PLAN a structured test. Users often test multiple variables at once, making results inconclusive. Proper A/B testing requires:
- Single variable isolation (change ONE thing)
- Clear hypotheses
- Sample size estimation
- Success criteria definition

**What makes this different:**
- Title Lab: Generates variations without test structure
- Significance Calculator: Post-test analysis only
- Win Probability Predictor: Predicts winner but doesn't help plan tests
- This: Pre-test PLANNING with single-variable isolation and scientific test design

**Implementation:**
- ✅ Backend API: POST `/api/ab-test-planner` — generates comprehensive test plan
- ✅ Input: Control title
- ✅ Auto-generate 6-8 single-variable test variations:
  - ✅ Number change (add/remove/modify number)
  - ✅ Format change (question vs statement)
  - ✅ Hook change (how-to vs why vs what)
  - ✅ Emotion change (add/remove power word)
  - ✅ Structure change (add/remove brackets, emoji)
  - ✅ Length change (shorter vs longer version)
  - ✅ Freshness (add year reference)
- ✅ Each variation shows:
  - ✅ Test variation title
  - ✅ Variable being tested (isolated)
  - ✅ Clear hypothesis (e.g., "Adding a number will increase specificity and CTR")
  - ✅ Expected impact prediction (High/Medium/Low)
  - ✅ Risk assessment (Low risk = small change, High risk = major change)
  - ✅ Reasoning explaining the psychology behind the test
  - ✅ Metrics to track (CTR, Watch Time, etc.)
- ✅ Test plan generation:
  - ✅ Prioritized test ordering (highest impact first)
  - ✅ Sample size recommendations based on channel size (small/medium/large)
  - ✅ Success criteria suggestions (10%+ CTR improvement)
  - ✅ Test duration recommendations (3-14 days based on channel size)
  - ✅ Best practice tips
- ✅ Export options:
  - ✅ Copy test plan as formatted markdown document
  - ✅ Download as text file
  - ✅ Use Variation button loads into Scorer
- ✅ New collapsible panel in Scorer tab (after Title Lab)
- ✅ Auto-shows when title is scored, regenerates when panel is opened
- ✅ Channel size selector affects sample size recommendations
- ✅ Expandable test cards with full hypothesis and comparison view
- ✅ Insights banner with prioritized recommendations
- ✅ Command Palette integration (⌘K → "A/B Test Planner", "Plan Title Test")
- ✅ Green gradient theme styling (distinct from Title Lab's purple)
- ✅ Mobile responsive design with stacked layouts
- ✅ Dark mode support

**Why this matters:**
- Teaches proper A/B testing methodology (single variable isolation)
- Increases test success rate by ensuring clear hypotheses
- Saves time by generating structured test plans
- Helps smaller creators understand sample size requirements
- Bridges gap between "generate variations" and "run actual tests"
- Different from all existing features — focuses on TEST DESIGN not just variations

Priority: HIGH — **DONE**

---

## ✅ Tracker: Auto-Score Competitor Activity 🎯 (COMPLETED 2026-02-01)
**Feature:** Automatically score competitor titles when viewing activity, showing instant quality insights

**Problem:** The Competitor Activity Monitor shows new videos from tracked channels with views/likes/publish time, but users must click "Score" individually on each title to understand quality. This creates friction and misses the opportunity for immediate competitive intelligence.

**What makes this different:**
- Competitor Activity Monitor: Shows new videos but requires manual scoring
- Quick Channel Audit: Analyzes ONE channel at a time (not activity stream)
- Multi-Channel Score Trends: Shows historical trends, not real-time activity
- This: Auto-scores ALL competitor titles immediately when activity loads

**Implementation:**
- ✅ Backend API: POST `/api/batch-score-titles` — efficient batch scoring of multiple titles at once
  - Accepts array of titles (max 50)
  - Returns scores, grades (A+ to F), and summary statistics
  - Generates competitive insights based on score distribution
- ✅ Modified `checkCompetitorActivity` to auto-score titles after fetching videos
- ✅ Score badges displayed on each activity item:
  - 🏆 Gold gradient for 90+ (excellent)
  - 🌟 Green gradient for 80-89 (great)
  - ✨ Blue for 70-79 (good)
  - 📝 Gray for 60-69 (fair)
  - 📋 Red-tinted for <60 (weak)
- ✅ High-score items (80+) get subtle green left border highlight
- ✅ Activity Score Insights banner showing:
  - How many titles have excellent craft (80+)
  - How many titles are weak (opportunity to outperform)
  - Competitor average score with strategic context
- ✅ Status bar shows average score: "5 videos (avg score: 72)"
- ✅ CSS styling with gradient badges, dark mode support
- ✅ Mobile responsive design

**Why this matters:**
- Instant competitive intelligence — see competitor title quality at a glance
- Saves clicks — no need to manually score each title
- Strategic insights — know if competitors are bringing their A-game or slacking
- Identifies opportunities — weak competitor titles = easy to outperform
- Makes Competitor Activity Monitor significantly more actionable

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Title Rhythm & Pacing Analyzer 🎵 (COMPLETED 2026-02-01)
**Feature:** Visualize the reading rhythm and tempo of your title — understand how word lengths and punctuation create flow that affects engagement

**Problem:** Users analyze sentiment, readability, and complexity, but no tool shows the RHYTHM of reading a title. Research shows that word length patterns create subconscious rhythm that affects engagement:
- Short-short-LONG patterns create punch and emphasis
- Even-length patterns feel monotonous
- Strategic punctuation creates natural pauses
- Rhythm affects memorability and attention capture

**What makes this different:**
- Speakability Analyzer: Focuses on pronunciation difficulty (syllables, tricky sounds)
- Readability Analysis: Measures grade level (Flesch scores)
- Complexity Analyzer: Measures cognitive load
- Word Position Power Map: Analyzes attention zones
- This: Analyzes the TEMPO and FLOW of reading, showing rhythm patterns

**Implementation:**
- ✅ Backend API: POST `/api/rhythm-analyzer` — analyzes title rhythm patterns
- ✅ Word-level analysis:
  - ✅ Word length classification: Short (1-3), Medium (4-6), Long (7+)
  - ✅ Rhythm pattern detection (short-short-long, even, varied)
  - ✅ Punctuation pause points (commas, colons, dashes)
  - ✅ Emphasis words (ALL CAPS, numbers, emojis)
- ✅ Rhythm score (0-100) based on:
  - ✅ Variety: mix of word lengths (monotonous = bad)
  - ✅ Punch: strategic short-long contrasts
  - ✅ Flow: natural reading tempo
  - ✅ Pauses: well-placed punctuation
- ✅ Visual rhythm graph:
  - ✅ X-axis: word position
  - ✅ Y-axis: syllable count (bar height)
  - ✅ Color-coded bars by word length (green=short, blue=medium, purple=long)
  - ✅ Highlighted punch points with pink border glow
- ✅ Rhythm classification with 6 types:
  - ✅ Punchy (short-heavy with long emphasis)
  - ✅ Flowing (smooth, varied)
  - ✅ Staccato (choppy, many shorts)
  - ✅ Monotone (same-length words)
  - ✅ Dynamic (strategic contrasts)
  - ✅ Balanced (mix of elements)
- ✅ Reading tempo estimate (words per second, read time, pace classification)
- ✅ Punch points section with word, position, and reason for each
- ✅ Breakdown bars showing Variety, Punch, Flow, and Pauses scores
- ✅ Contextual insights (success, good, warning, tip types)
- ✅ Improvement suggestions with examples and impact descriptions
- ✅ Collapsible section in Scorer tab (after Complexity Analyzer)
- ✅ Real-time analysis on input (debounced 500ms) and titleScored events
- ✅ Panel state persistence in localStorage
- ✅ Command Palette integration (⌘K → "Title Rhythm & Pacing Analyzer")
- ✅ Mobile responsive design with adjusted layouts
- ✅ Dark mode support with full color scheme

**Why this matters:**
- Rhythm affects how titles "feel" when read quickly
- Good rhythm creates natural emphasis on key words
- Monotonous rhythm is forgettable
- Complements existing analyzers with a unique perspective
- Teaches creators about the musicality of language

Priority: MEDIUM — **DONE**

## ✅ Scorer: Pattern Score Correlation Tracker 📊 (COMPLETED 2026-02-01)
**Feature:** Discover which patterns correlate with YOUR highest scores — find your personal winning formula!

**Problem:** Existing features compare your patterns to TRENDING (Pattern Coach) or require PUBLISHED titles with performance data (Success Patterns). There's no tool that shows which patterns correlate with your best SCORES in your own history. Users need to know their personal pattern strengths based on their actual scoring results.

**What makes this different:**
- Pattern Coach: Compares YOUR patterns to TRENDING patterns (what's popular now)
- Success Pattern Learning: Requires PUBLISHED titles with YouTube performance data
- Title DNA Card: Shows overall profile without score correlation
- This: Correlates patterns with YOUR SCORES to find which patterns YOU score highest on

**Implementation:**
- ✅ Backend API: POST `/api/pattern-score-correlation` — comprehensive pattern correlation analysis
- ✅ Analyzes all scored titles from score history
- ✅ 15 patterns tracked: How-To, Listicle, Question, Challenge, Personal, Reveal, Emoji, Numbers, Brackets, CAPS, Colon, Warning, PowerWord, YouFocused, YearRef
- ✅ For each pattern, calculates:
  - Average score when pattern IS present
  - Average score when pattern is NOT present
  - Score differential (the correlation)
  - Usage percentage in your history
  - Best-scoring title with that pattern
- ✅ Identifies "Score Boosters" — patterns where you score 4+ above your average
- ✅ Identifies "Score Penalties" — patterns where you score 4+ below your average
- ✅ Finds "Hidden Gems" — high-impact patterns you're underusing (<20% usage)
- ✅ Detects "Pattern Traps" — low-impact patterns you're overusing (>30% usage)
- ✅ Best pattern combinations discovery (2-pattern combos with 3+ occurrences)
- ✅ Auto-generated insights with type classification (success, warning, opportunity, tip, combo)
- ✅ Personalized recommendations (patterns to use more/less)
- ✅ Full pattern analysis chart showing score impact for all patterns
- ✅ New collapsible panel in Scorer tab (after Success Patterns)
- ✅ Visual summary stats: total titles, your avg score, best pattern, worst pattern
- ✅ Pattern cards with impact indicators and usage stats
- ✅ Hidden gems section highlighting underused boosters
- ✅ Power combos section showing best pattern combinations
- ✅ Insights section with contextual tips
- ✅ Recommendations section with actionable advice
- ✅ Auto-refresh when new titles are scored (debounced)
- ✅ Collapse state persistence in localStorage
- ✅ Command Palette integration (⌘K → "Pattern Score Correlation Tracker", "Refresh Pattern Correlation Analysis")
- ✅ Requires minimum 10 scored titles for meaningful analysis
- ✅ CSS styling with purple gradient theme
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Provides personalized intelligence based on YOUR scoring data
- Helps creators find patterns they're naturally good at
- Identifies opportunities to improve by using underutilized strong patterns
- Creates a feedback loop: score titles → discover strengths → apply strengths → score higher
- Different from all existing features — focuses on YOUR score correlations

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Title-Thumbnail Text Conflict Detector 🖼️ (COMPLETED 2026-02-01)
**Feature:** Analyze the relationship between your title text and thumbnail text overlay to avoid redundancy or messaging mismatch

**Problem:** Many YouTube thumbnails include text overlays (1-5 words). Creators often make these mistakes:
- **Redundancy:** Title and thumbnail say the exact same thing (wasted real estate)
- **Mismatch:** Title and thumbnail convey conflicting messages (confusing)
- **Missing complement:** Opportunity to have title+thumbnail tell a fuller story together

Research shows the best performing videos use title and thumbnail text COMPLEMENTARILY — each adds information the other doesn't have.

**What makes this different:**
- Thumbnail Synergy Advisor: Suggests visual ELEMENTS (faces, colors, text overlays) — doesn't analyze actual text content
- Title + Thumbnail Visual Preview: Shows how they LOOK together — doesn't analyze text relationship
- This: Analyzes the TEXT CONTENT relationship between title and thumbnail text

**Implementation:**
- ✅ New collapsible "🖼️ Thumbnail Text Conflict" panel in Scorer tab (after Thumbnail Visual Preview)
- ✅ Backend API: POST `/api/thumbnail-text-conflict` — analyzes title vs thumbnail text relationship
- ✅ Input: Current title + thumbnail text field (user types/pastes thumbnail text overlay)
- ✅ Analysis dimensions:
  - ✅ **Word Overlap Score (0-100):** Percentage of shared words (excluding stop words)
  - ✅ **Semantic Similarity (0-100):** Whether they convey similar meaning even with different words
  - ✅ **Complementarity Score (0-100):** How well they work together to tell a complete story
  - ✅ **Health Score (0-100):** Overall relationship health combining all factors
- ✅ Relationship classification:
  - ✅ **🔴 Redundant (70%+ overlap):** "Your thumbnail text repeats your title"
  - ✅ **🟡 Partial Overlap (40-70%):** "Some redundancy detected"
  - ✅ **🟢 Complementary (20-40%):** "Good balance - title and thumbnail work together"
  - ✅ **🔵 Independent (0-20%):** "Low overlap - might be disconnected messaging"
- ✅ Visual word analysis with color-coded chips:
  - ✅ Overlapping words (red/orange gradient)
  - ✅ Power word overlap (gold with ⚡ indicator)
  - ✅ Title-only words (blue)
  - ✅ Thumbnail-only words (purple)
- ✅ Best practice recommendations adapt to relationship type
- ✅ Suggested thumbnail text alternatives with one-click apply to re-analyze
- ✅ Example combinations showing ideal title/thumbnail text pairs
- ✅ Tips section explaining title+thumbnail text strategy (4 best practices)
- ✅ Stats row showing word counts and overlap count
- ✅ Badge in panel header shows relationship emoji and type
- ✅ Enter key in input triggers analysis
- ✅ Command Palette integration (⌘K → "Thumbnail Text Conflict Detector", "Check Thumbnail Text")
- ✅ Cyan/purple gradient theme styling
- ✅ Mobile responsive design with grid adjustments
- ✅ Dark mode support with full color scheme

**Why this matters:**
- Thumbnails and titles are seen TOGETHER — they should work as a unit
- Redundancy wastes valuable real estate that could convey more information
- Mismatch creates confusion and reduces click-through rate
- Complements existing thumbnail tools with TEXT-specific analysis
- Teaches creators about title+thumbnail synergy beyond just visuals

Priority: HIGH — **DONE**

---

## ✅ Scorer: Title Brain Dump Mode ✍️ (COMPLETED 2026-02-01)
**Feature:** Focused brainstorming mode that separates ideation from evaluation — dump many title ideas quickly without scoring interruptions, then score all at once

**Problem:** Current tools either score one title at a time (interrupting creative flow) or are gamified with time pressure (Rapid Fire). Creative writing research shows that separating the IDEATION phase from the EVALUATION phase produces better results. Users need a dedicated space to brainstorm freely, then evaluate all ideas at once.

**What makes this different:**
- Bulk Import: Requires pre-written list or file upload — not for live brainstorming
- Rapid Fire: Timed game with scoring AFTER EACH title — interrupts flow
- Scratchpad: For rough notes, not focused sessions with batch analysis
- This: Dedicated brainstorming sessions with NO scoring until user is done

**Implementation:**
- ✅ New "✍️ Brain Dump" button in Scorer tab (next to Focus button)
- ✅ Modal interface for focused brainstorming:
  - ✅ Large textarea for rapid entry (one title per line)
  - ✅ Live line count showing ideas entered
  - ✅ Optional timer for timed sessions (5/10/15 min with countdown)
  - ✅ NO SCORING visible during ideation phase (key design principle)
  - ✅ Tips sidebar with brainstorming tips
  - ✅ Pattern prompts sidebar (click to insert templates)
  - ✅ Power words quick-copy chips
- ✅ "Score All" button when ready to evaluate
- ✅ Results view showing:
  - ✅ All titles scored with grades (A+ to F)
  - ✅ Sort by: Entry order, Score (high→low), Score (low→high)
  - ✅ Filter by score range (80+, 70+, 60+, <60)
  - ✅ Best idea highlighted with trophy badge
  - ✅ Stats: total ideas, avg score, best score, excellent count
  - ✅ Grade distribution visualization chart
  - ✅ Pattern badges on each title
- ✅ Session summary:
  - ✅ Session duration with formatted time
  - ✅ Ideas per minute (productivity metric)
  - ✅ Auto-generated insights (quality, productivity, variety)
  - ✅ Smart recommendations
- ✅ Bulk actions:
  - ✅ Save best (80+) to Swipe File
  - ✅ Copy all titles with scores
  - ✅ Export session as markdown file
  - ✅ Start new session
- ✅ Individual title actions: Use in Scorer, Save to Swipe File, Copy
- ✅ Backend API: POST `/api/brain-dump/score-batch` — batch scoring with analytics
- ✅ Backend API: GET `/api/brain-dump/prompts` — dynamic tips and pattern prompts
- ✅ Command Palette integration (⌘K → "Brain Dump Mode", "Start Brainstorm")
- ✅ Keyboard shortcuts: Cmd+Shift+B to toggle, Cmd+Enter to score, Escape to close
- ✅ Timer warning animation when < 30 seconds remain
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Follows proven creative writing principle: separate ideation from evaluation
- No interruptions — users stay in creative flow state
- Batch evaluation reveals relative quality across ideas
- Productivity tracking helps users understand their brainstorming efficiency
- Different workflow than any existing feature — fills a genuine gap

Priority: HIGH — **DONE**

---

## ✅ Scorer: First Glance Preview ⏱️ (COMPLETED 2026-02-01)
**Feature:** Simulate how viewers scan your title in real-time — what do they see in the first 0.5, 1, 1.5, and 2 seconds?

**Problem:** YouTube research shows viewers spend approximately 1-2 seconds looking at a thumbnail+title before deciding to click or scroll. Users optimize for truncation (character limits), but not for READING TIME — how much of their title will actually be read in that critical first glance. Key information buried at the end may never be seen even if not truncated.

**What makes this different:**
- YouTube Title Preview: Shows how title LOOKS (truncation) — not how it's READ over time
- Truncation warnings: Character-based (space) — not time-based (reading speed)
- Word Position Power Map: Shows attention zones — not animated scanning simulation
- Rhythm Analyzer: Shows tempo/flow — not reading time simulation
- This: Animates the actual READING EXPERIENCE showing what's seen at each time threshold

**Implementation:**
- ✅ Backend API: POST `/api/first-glance` — analyzes title for first-glance impact
- ✅ Research-based reading speed: 3.5 words per second at scanning speed (YouTube viewers scan, not read carefully)
- ✅ Time thresholds: 0.5s (instant), 1.0s (quick glance), 1.5s (interested), 2.0s (engaged)
- ✅ Word visibility at each threshold calculated based on reading speed
- ✅ "First Glance Score" (0-100) measuring how much key information is in the fast-read zone
- ✅ New collapsible panel in Scorer tab: "⏱️ First Glance Preview"
- ✅ Visual preview showing:
  - ✅ Title with progressive highlighting (which words are read by 0.5s, 1s, 1.5s, 2s)
  - ✅ Color-coded zones (green = instant, blue = quick, yellow = interested, purple = engaged, red = may miss)
  - ✅ "Play Simulation" button that animates word-by-word reveal at scanning speed
  - ✅ Timer display during animation
- ✅ Analysis sections:
  - ✅ "Instant Impact" — what's guaranteed to be seen (first 1-2 words)
  - ✅ "Quick Scan" — what's seen in first second (first 3-4 words)
  - ✅ "Full Read" — what requires attention to see (words 5+)
- ✅ Key element detection:
  - ✅ Is the hook in the instant zone? ✓/✗
  - ✅ Is the topic in the quick scan zone? ✓/✗  
  - ✅ Are power words visible immediately? ✓/✗
  - ✅ Are numbers front-loaded? ✓/✗
- ✅ Auto-generated insights based on where key elements fall
- ✅ Recommendations for front-loading important content with impact levels
- ✅ Real-time analysis as you type (debounced 600ms)
- ✅ Listens to titleScored events
- ✅ Word chips show time-to-see on hover
- ✅ Key element indicators (🪝 hook, 🔢 number, ⚡ power, ✨ emoji)
- ✅ Command Palette integration (⌘K → "First Glance Preview", "Simulate Reading")
- ✅ Blue/teal gradient theme styling
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Viewers make decisions in 1-2 seconds — every word's position matters
- Front-loading hooks and key info increases click-through rate
- Educational: teaches creators to think about reading time, not just characters
- Unique angle that complements existing truncation and position analysis
- Animated simulation makes the concept tangible and memorable

Priority: HIGH — **DONE**

---

## ✅ Analysis: Title Creativity Rhythm Analyzer 🕐 (COMPLETED 2026-02-01)
**Feature:** Discover when YOU write your best titles — analyze your peak creative hours based on scoring history

**Problem:** Users know WHAT makes great titles (patterns, words, formats) but don't know WHEN they write their best titles. Creative productivity varies by time of day and day of week. Some people write better in the morning, others at night. Some have a weekend spike. Understanding your personal creative rhythm helps you schedule title-writing sessions for maximum quality.

**What makes this different:**
- Activity Heatmap: Shows when you're ACTIVE (binary presence) — not score quality
- Peak Publishing Times: Analyzes when TRENDING videos were published — not your writing quality
- Session Summary: Shows current session productivity — not long-term patterns
- This: Correlates YOUR scores with TIME to discover your peak creative hours

**Implementation:**
- Backend API: POST `/api/creativity-rhythm` — analyzes score history by timestamp
- Extracts timestamp from each scored title (already stored in score history)
- Groups scores by: hour of day (0-23) and day of week (Mon-Sun)
- Calculates average score per time slot
- Identifies "Peak Hours" — times when you score 5+ points above your average
- Identifies "Creative Slumps" — times when you score 5+ points below average
- New card on Analysis tab: "🕐 Your Creative Rhythm"
- Visual SVG heatmap showing hour×day grid with color intensity by avg score
- Stats section showing:
  - Best hour of day (e.g., "10 AM - avg 82")
  - Best day of week (e.g., "Saturday - avg 79")
  - Your creative "golden window" (best hour on best day)
  - Worst times to write (for awareness)
- Insights: "You score 15% higher on weekend mornings vs weekday evenings"
- Recommendation: "Schedule your title writing for [peak time] for best results"
- Requires minimum 20 scored titles with timestamps for meaningful analysis
- Empty state with guidance for new users
- Command Palette integration (⌘K → "Creativity Rhythm Analyzer")
- Purple/blue gradient theme styling
- Mobile responsive design
- Dark mode support

**Why this matters:**
- Helps users optimize their creative workflow scheduling
- Personal insight unique to each user
- ✅ Leverages existing data (timestamps already in score history)
- ✅ Practical advice: know when to write titles vs when to do other work
- Gamification potential: "Write in your peak hours" challenges (future enhancement)

Priority: MEDIUM — **DONE**

---

## ✅ Scorer: Personal Winning Templates Generator 🏆 (COMPLETED 2026-02-01)
**Feature:** Auto-generate reusable title templates from YOUR highest-scoring titles

**Problem:** Users see their best titles in score history and Title DNA Card, but can't easily reuse those winning structures. They have to manually analyze patterns and create templates themselves. The app should auto-extract templates from proven personal winners.

**What makes this different:**
- Title DNA Extractor: Extracts template from ANY single title on demand
- My Templates: User manually creates templates  
- Niche Template Packs: Pre-made templates (not personalized)
- Success Pattern Learning: Shows patterns but not reusable templates
- This: AUTO-generates templates from YOUR top-scoring titles with placeholders

**Implementation:**
- ✅ Backend API: POST `/api/winning-templates` — analyzes score history, extracts templates
- ✅ Analyzes top 10-15 highest-scoring titles from user's history
- ✅ Groups similar structures together to identify reliable patterns
- ✅ Extracts common structures and word patterns
- ✅ Generates 5-8 reusable templates with [PLACEHOLDER] slots:
  - ✅ Replaces specific nouns/topics with [TOPIC]
  - ✅ Replaces numbers with [NUMBER]
  - ✅ Replaces time references with [TIME]
  - ✅ Preserves structure words (How, Why, The, I, etc.)
- ✅ Each template shows:
  - ✅ Source title(s) it was derived from
  - ✅ Average score of source titles
  - ✅ Reliability indicator (multiple high scorers using similar structure = more reliable)
  - ✅ Pattern type badge (How-To, Personal Story, Question, etc.)
- ✅ Template actions:
  - ✅ "Use" — loads template into scorer with first placeholder auto-selected
  - ✅ "Add to My Templates" — saves to user's custom templates collection
  - ✅ "Copy" — copies template to clipboard
- ✅ New collapsible "🏆 Your Winning Templates" panel in Scorer tab (near My Templates)
- ✅ Panel header shows: "X templates from your top performers"
- ✅ Empty state when user has fewer than 5 high-scoring titles (80+)
- ✅ Progress indicator: "Score X more titles above 80 to unlock"
- ✅ Auto-refresh option when score history grows
- ✅ Refresh button to regenerate templates
- ✅ Command Palette integration (⌘K → "Winning Templates", "Your Winning Templates", "Refresh Winning Templates")
- ✅ Golden/trophy gradient theme styling
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Turns past success into reusable assets
- Personalized templates based on what works FOR YOU specifically
- No manual analysis needed — system identifies winning structures automatically
- Reinforces successful patterns by making them easy to reuse
- Bridges the gap between analysis (seeing what works) and action (using what works)
- Different from all existing template features — truly personalized and automatic

Priority: HIGH — **DONE**

---

## ✅ Scorer: Dual-Hook Detector 🪝🪝 (COMPLETED 2026-02-01)
**Feature:** Detect and analyze multiple curiosity hooks in your title — the most viral titles often have TWO hooks working together

**Problem:** Research shows the most successful YouTube titles don't rely on a single hook — they use MULTIPLE curiosity gaps. For example:
- "I Spent $10,000 on Amazon Products (and THIS Happened)" — Hook 1: spending stakes, Hook 2: mystery outcome
- "Why I Quit My $500K Job to Become a YouTuber (The Truth)" — Hook 1: shocking decision, Hook 2: promised reveal
- "I Tried the Navy SEAL Morning Routine for 30 Days - Here's What Changed" — Hook 1: extreme challenge, Hook 2: transformation promise

Existing tools analyze patterns, psychology, and scoring, but none specifically detect and evaluate the HOOK STRUCTURE — how many curiosity points exist and how they work together.

**What makes this different:**
- Psychology Deep Dive: Explains cognitive biases (general why)
- Title Test Audience: Simulates persona reactions (personas)
- Curiosity Analysis: Part of scoring (general curiosity score)
- This: Specifically detects, counts, and classifies HOOKS as structural elements

**Implementation:**
- Backend API: POST `/api/dual-hook-detector` — analyzes title for hook count and quality
- Hook detection categories:
  - **Stakes Hook:** Money amounts, time investments, risk ("$10,000", "quit my job", "risked everything")
  - **Mystery Hook:** Unexplained outcomes, open loops ("THIS happened", "you won't believe", "the truth")
  - **Challenge Hook:** Extreme tasks, experiments ("Navy SEAL routine", "for 30 days", "I tried")
  - **Reveal Hook:** Promised information ("the secret", "what I learned", "here's why")
  - **Conflict Hook:** Versus, opposition ("vs", "why I hate", "the problem with")
  - **Transformation Hook:** Change, results ("what changed", "before/after", "results")
  - **Urgency Hook:** Time pressure, scarcity ("before it's too late", "while you still can")
  - **Authority Hook:** Expertise, credentials ("as a doctor", "expert reveals", "insider")
- Hook structure classification:
  - **Single Hook:** Standard title with one curiosity point (adequate)
  - **Dual Hook:** Two distinct hooks working together (optimal)
  - **Triple+ Hook:** Three or more hooks (potentially cluttered)
  - **No Clear Hook:** Missing obvious curiosity trigger (needs work)
- Hook quality scoring:
  - Hook strength (weak/medium/strong based on language intensity)
  - Hook synergy (do the hooks complement or compete?)
  - Hook positioning (front-loaded vs back-loaded)
- Suggestions for adding a second hook when only one exists
- Examples of successful dual-hook titles from trending (if loaded)
- New collapsible panel in Scorer tab: "🪝🪝 Dual-Hook Detector"
- Visual hook diagram showing detected hooks with labels
- Hook-by-hook breakdown with strength indicators
- "Add Second Hook" suggestions with click-to-apply
- Synergy score (0-100) measuring how well hooks work together
- Real-time analysis as you type (debounced)
- Command Palette integration (⌘K → "Dual-Hook Detector", "Analyze Title Hooks")
- Purple/cyan gradient theme styling
- Mobile responsive design
- Dark mode support

**Why this matters:**
- The difference between good and viral titles is often hook count
- Dual hooks create compound curiosity — viewers MUST click to resolve both
- Single-hook titles are common; dual-hook titles stand out
- Actionable: specific suggestions for where to add a second hook
- Educational: teaches hook theory and how hooks synergize
- Fills a genuine gap — no existing feature specifically analyzes hook structure

Priority: HIGH — **DONE**

---

## ✅ Scorer: Title Publish Timing Optimizer 🕐 (COMPLETED 2026-02-01)
**Feature:** Suggest optimal publish time based on your title's CONTENT — when viewers are most likely to be thinking about your topic

**Problem:** Peak Publishing Times shows when trending videos are generally posted, but doesn't account for the CONTENT of your specific title. Different topics resonate at different times:
- "Morning Routine" → viewers search this when they wake up
- "Before Bed" content → best posted in the evening
- "Weekend Project" → Friday evening for weekend planning
- "Lunch Recipe" → post before lunch time
- "Gaming" content → evenings and weekends
- "Work Productivity" → Monday morning when people are planning their week

**What makes this different:**
- Peak Publishing Times: Shows when trending videos were published (general)
- Seasonality Advisor: Checks calendar events and holidays (dates)
- This: Analyzes title CONTENT to suggest optimal TIME OF DAY and DAY OF WEEK

**Implementation:**
- Backend API: POST `/api/publish-timing-optimizer` — analyzes title content for timing cues
- Content-time associations (18 categories):
  - Morning content: "morning", "wake up", "sunrise", "breakfast", "before work" → 6-8 AM
  - Lunch/midday: "lunch", "noon", "midday", "afternoon" → 11 AM - 1 PM
  - Evening/night: "evening", "dinner", "night", "before bed", "sleep" → 6-9 PM
  - Weekend: "weekend", "saturday", "sunday", "project", "DIY" → Friday 5 PM or Saturday morning
  - Work/productivity: "productivity", "work", "office", "meeting", "career" → Monday 7-9 AM
  - Gaming: "gaming", "gameplay", "stream", "walkthrough", "playthrough" → Friday/Saturday 7-10 PM
  - Education/learning: "learn", "tutorial", "course", "study", "how to" → Sunday 7-9 PM (prep for week)
  - Fitness/health: "workout", "exercise", "gym", "fitness", "yoga" → Early morning 5-7 AM
  - Food/cooking: "recipe", "cooking", "meal prep", "baking" → Before meal times
  - Relaxation: "relax", "unwind", "meditation", "chill", "asmr" → Evening 8-10 PM
  - News/current events: "news", "update", "breaking", "announcement" → Early morning 7-8 AM
  - Entertainment: "react", "review", "funny", "comedy" → Evening 6-8 PM
  - Tech/gadgets: "unboxing", "review", "tech", "gadget" → Weekend afternoons
  - Travel: "travel", "trip", "vacation", "destination" → Thursday evening (weekend planning)
  - Finance/money: "investing", "budget", "money", "stocks" → Sunday evening (week planning)
  - Kids/family: "kids", "family", "parenting", "children" → Weekend mornings
  - Beauty/fashion: "makeup", "skincare", "fashion", "style" → Saturday mid-morning
  - Music: "music", "song", "album", "playlist" → Friday evening (new music friday tradition)
- Primary recommendation showing:
  - Best time slot (e.g., "Friday 7-9 PM")
  - Confidence level (high/medium/low based on keyword matches)
  - Reasoning explaining why this time works
- Alternative times with their own reasoning
- Day-of-week recommendation with visual calendar indicator
- Visual clock display with highlighted optimal hours
- Timezone note ("times shown in your local timezone")
- Insights section with content-specific tips
- "Why this time?" explanation based on viewer behavior patterns
- Fallback to general best times when no content-specific cues detected
- Collapsible panel in Scorer tab (after Seasonality Advisor)
- Auto-analysis when title is scored (debounced 600ms)
- Listens to titleScored events
- Command Palette integration (⌘K → "Publish Timing Optimizer", "Best Time to Post")
- ✅ Blue/purple gradient theme styling
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Publishing when viewers are thinking about your topic increases initial engagement
- Initial velocity (views per hour) affects YouTube algorithm ranking
- Different content types have different peak consumption times
- Complements Peak Publishing Times with CONTENT-SPECIFIC intelligence
- Practical, immediately actionable recommendation
- Educational: teaches creators to think about viewer mindset and timing

Priority: MEDIUM — **DONE**

---

## ✅ Analysis: Title DNA Evolution Tracker 📈 (COMPLETED 2026-02-01)
**Feature:** Track how your title-writing style has evolved over time — see pattern usage trends week by week

**Problem:** The Title DNA Card shows a snapshot of your current title-writing profile, but users have no way to see how their style has CHANGED over time. Improvement is invisible. Users want to answer:
- "Am I getting better at using questions?"
- "When did I start using more emojis?"
- "How has my average score trended over weeks/months?"
- "Which patterns have I adopted vs abandoned?"

**What makes this different:**
- Title DNA Card: Shows current snapshot (single point in time)
- Score Journey Chart: Shows score trend over time (but not pattern breakdown)
- Pattern Coach: Compares you to trending (not your own history)
- Activity Heatmap: Shows when you're active (binary presence)
- This: Shows how YOUR PATTERNS have evolved week-by-week over time

**Implementation:**
- Backend API: POST `/api/title-dna-evolution` — analyzes score history grouped by time period
- Groups scored titles by week (minimum 8 weeks for meaningful visualization)
- For each week, calculates DNA profile: pattern percentages (Question, Number, Emoji, etc.), avg score, avg length
- Calculates trend direction for each pattern (rising, falling, stable)
- Identifies significant shifts: "You started using 40% more questions 4 weeks ago"
- Milestone detection: "Week of Jan 15: Your first 90+ score!"
- New card on Analysis tab: "📈 Your Title DNA Evolution"
- Visual multi-line chart showing pattern evolution:
  - X-axis: weeks (last 8-12 weeks)
  - Y-axis: percentage (0-100%)
  - Multiple lines for top 4-5 patterns (color-coded)
  - Toggle to show/hide specific patterns
  - Tooltip on hover showing week details
- Score trend overlay showing average score per week
- Summary cards showing:
  - Biggest improvement: "Questions usage +25% over 8 weeks"
  - Pattern milestone: "First week using brackets consistently"
  - Score trend: "Avg score improved from 68 to 76 (+12%)"
- Personalized insights:
  - "You've been using more specific numbers lately — great for CTR!"
  - "Your emoji usage peaked 4 weeks ago and has declined"
  - "Your best scoring weeks correlate with high question usage"
- Growth areas: patterns that improved vs declined
- Correlation analysis: which pattern changes correlate with score improvements
- Export as PNG for sharing progress
- Requires minimum 20 scored titles across 4+ weeks
- Progress indicator for users with insufficient data
- Command Palette integration (⌘K → "Title DNA Evolution", "Track Style Evolution")
- Purple/blue gradient theme matching Title DNA Card
- Mobile responsive design (simplified chart on small screens)
- Dark mode support

**Why this matters:**
- Makes improvement VISIBLE — users can see they're getting better
- Identifies successful pattern adoptions (what worked when you changed)
- Creates accountability: track whether you're acting on coach recommendations
- Motivational: see your journey and growth over time
- Connects learning (pattern recommendations) with results (actual usage change)
- Different from all existing features — LONGITUDINAL pattern tracking

Priority: HIGH — **DONE**

---

## ✅ Scorer: Title Competitive Positioning Map 🗺️ (COMPLETED 2026-02-01)
**Feature:** A 2D visual scatter plot showing where your title sits compared to trending titles across two key dimensions — visualize your competitive positioning at a glance

**Problem:** Users can see individual metrics (Energy, Clarity, Clickbait level, etc.) but have no way to visualize WHERE their title sits in the competitive landscape. Are they in a crowded space? Are they differentiated? A visual positioning map instantly answers: "How does my title compare to what's trending right now?"

**What makes this different:**
- Niche Benchmarks: Shows percentile within ONE dimension (score)
- Title Grade Report Card: Shows multiple metrics as bars (not 2D positioning)
- Trending Rank Preview: Shows rank position (1D)
- Decision Matrix: Compares YOUR titles to each other
- This: Shows YOUR title plotted against ALL trending titles in a 2D visual space

**Implementation:**
- Backend API: POST `/api/competitive-positioning` — calculates position for title and trending
- Two selectable axis dimensions:
  - Energy (0-100): calm ↔ explosive
  - Clarity (0-100): vague ↔ crystal clear
  - Clickbait (0-100): authentic ↔ sensational
  - Specificity (0-100): general ↔ highly specific
  - Curiosity (0-100): rational ↔ mysterious
  - Emotion (0-100): rational ↔ emotional
- Default axes: Energy (X) vs Clarity (Y)
- Dropdown selectors to change dimensions
- Visual SVG scatter plot showing:
  - Trending titles as small dots (colored by category or score)
  - YOUR title as a large highlighted marker (distinct color, pulsing)
  - Quadrant labels describing each zone (e.g., "High Energy + High Clarity = Punchy & Clear")
  - Clusters highlighted showing where competition is densest
- Quadrant analysis:
  - Top-right: High on both dimensions (often ideal)
  - Bottom-left: Low on both (often weak)
  - Diagonal insights about trade-offs
- Differentiation score (0-100): How unique is your position vs the crowd?
- Nearest competitors: 3-5 trending titles closest to your position
- White space opportunities: Areas with few competitors
- Positioning insights: "Your title is in the crowded 'High Energy, Low Clarity' zone — consider adding specificity"
- Click any trending dot to see that title
- Zoom/pan for dense areas
- New collapsible panel in Scorer tab (after Trending Rank Preview)
- Requires trending data loaded for comparison
- Auto-updates when title is scored
- Command Palette integration (⌘K → "Competitive Positioning Map", "Title Position Map")
- Purple/blue gradient theme
- Mobile responsive (simplified view on small screens)
- Dark mode support

**Why this matters:**
- Visual learners instantly understand competitive landscape
- Identifies crowded vs white-space opportunities
- Shows trade-offs between dimensions (high energy often means lower clarity)
- Strategic positioning: choose to compete or differentiate
- Makes abstract metrics concrete and spatial
- Educational: teaches that titles exist in a competitive space

Priority: HIGH — **DONE**

---

## ✅ Scorer: Panel Favorites Quick Bar 📌 (COMPLETED 2026-02-01)
**Feature:** A sticky bar at the top of Scorer results showing quick-access icons for user's favorite/pinned panels — faster navigation through 30+ analysis panels

**Problem:** The Scorer tab has 30+ collapsible analysis panels. After scoring a title, users must scroll through many panels to find the ones they frequently use. Power users develop preferences for specific panels (e.g., always checking Content Safety, Title Lab, and Psychology Deep Dive), but there's no way to quickly access their favorites without scrolling.

**What makes this different:**
- Quick Insights Bar: Shows FINDINGS from panels (insight summaries)
- What's Next Guide: RECOMMENDS panels based on context (reactive)
- Command Palette: Requires typing to navigate
- This: Visual quick-access bar with USER'S CHOSEN favorite panels (persistent preference)

**Implementation:**
- New sticky "📌 Favorites" bar appears below score display (above analysis panels)
- Shows icon buttons for user's pinned panels (max 8)
- Click any icon to instantly scroll to and expand that panel
- Each Scorer panel header gets a small 📌 pin button
- Click pin = add to favorites bar, click again = remove
- Pinned panels saved in localStorage (persistent across sessions)
- Default favorites for new users: Quick Insights, Auto-Improve, Title Lab, Content Safety
- Tooltip on hover showing panel name
- Panel icons: 📊 Quick Insights, ⚡ Auto-Improve, 🧪 Title Lab, 🛡️ Safety, 🌍 Translation, 🎯 Goals, 💡 What's Next, 🧬 DNA, 📋 A/B Planner, etc.
- Badge indicator when panel has findings/alerts
- Smooth scroll-to-panel with highlight flash
- Command Palette integration (⌘K → "Panel Favorites", "Pin Panel", "Manage Pinned Panels")
- Included in backup/restore system
- Mobile responsive (horizontal scroll on small screens)
- Dark mode support

**Why this matters:**
- Faster workflow for power users who know their preferred panels
- Reduces scrolling fatigue in a feature-rich Scorer tab
- Personal customization of the analysis workflow
- Visual quick-access bar is faster than typing in Command Palette
- Helps users build muscle memory for their favorite tools

Priority: MEDIUM

---

## ✅ Scorer: Hook Strength Meter 💪 (COMPLETED 2026-02-01)
**Feature:** Specifically analyze the opening hook (first 3-4 words) of your title with dedicated scoring, comparison to trending, and one-click improvements

**Problem:** Dual-Hook Detector finds ALL hooks throughout a title, but doesn't specifically analyze the OPENING hook — the first 3-4 words that viewers scan first. Research shows the opening hook determines whether viewers keep reading. Users need dedicated analysis of this critical "hook zone."

**What makes this different:**
- Dual-Hook Detector: Finds multiple hooks throughout the entire title
- First Glance Preview: Simulates reading time across the whole title
- Word Position Power Map: Shows attention zones but not hook-specific analysis
- This: Specifically analyzes the OPENING HOOK (first 3-4 words) with type detection, strength scoring, and targeted improvements

**Implementation:**
- ✅ Backend API: POST `/api/hook-strength` — dedicated opening hook analysis
- ✅ Hook type detection for 12 types:
  - How-To (85 strength): "How to", "How I", "Learn to"
  - Question (90 strength): "Why", "What if", "Should you", "Can you"
  - Number Lead (88 strength): "7 ways", "Top 10", Numbers first
  - Personal Story (92 strength): "I tried", "I tested", "My story"
  - Warning (87 strength): "Stop", "Don't", "Never", "Avoid"
  - Reveal/Secret (91 strength): "The secret", "The truth", "Finally"
  - This/Here's (83 strength): "This is why", "Here's what"
  - Superlative (80 strength): "The ultimate", "The best", "The worst"
  - Challenge (89 strength): "I survived", "24 hours"
  - Breaking/News (78 strength): "Breaking:", "Just announced"
  - Comparison (84 strength): "vs", "versus", "or"
  - Weak Opening (35 strength): "A", "The", "Another" — penalized
- ✅ Hook strength score (0-100) with grade (A+ to F)
- ✅ Strength modifiers that boost/reduce score:
  - +5 for numbers in hook zone
  - +3 for punctuation emphasis
  - +7 for power words in hook
  - -10 for weak opening words
  - -5 for long first word (>12 chars)
- ✅ Visual score ring with gradient fill animation
- ✅ Hook type card showing: emoji, name, description, grade
- ✅ Hook words display showing the analyzed first 4 words
- ✅ Modifiers list showing what boosted/reduced the score
- ✅ Alternative hook suggestions (4-5 stronger alternatives):
  - Different hook types with expected improvements
  - One-click to use alternative in Scorer
  - One-click to copy
  - Shows improvement potential (+X pts)
- ✅ Trending hook comparison:
  - Shows which hook types are popular in current trending
  - Highlights if your hook type is "hot" right now
  - Top 5 trending hook types with percentages
- ✅ Contextual insights based on score and hook type
- ✅ Recommendations for improving opening hooks
- ✅ Real-time analysis as you type (debounced 600ms)
- ✅ Triggers on titleScored event
- ✅ New collapsible "💪 Hook Strength Meter" panel in Scorer tab (after Dual-Hook Detector)
- ✅ Educational note explaining hook zone importance
- ✅ Command Palette integration (⌘K → "Hook Strength Meter", "Analyze Hook Strength")
- ✅ Pink/purple gradient theme styling
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- The first 3-4 words are the most critical for capturing attention
- Strong opening hooks like Questions (90) and Personal Stories (92) consistently outperform weak starters (35)
- Provides specific, actionable alternatives to improve the opening
- Complements Dual-Hook Detector with specialized opening analysis
- Teaches creators about hook types and their relative effectiveness
- One-click alternatives make improvement effortless

Priority: HIGH — **DONE**

---

## ✅ Trending: Emoji Analytics Dashboard 🎭 (COMPLETED 2026-02-01)
**Feature:** Data-driven emoji intelligence showing which emojis perform best in trending titles — discover the most effective emojis for maximum engagement

**Problem:** Smart Emoji Picker suggests emojis based on your title's topic/tone (reactive), but users don't have visibility into which emojis are actually PERFORMING in trending titles. They need data-driven emoji market intelligence to make informed choices about which emojis to use.

**What makes this different:**
- Smart Emoji Picker: Suggests emojis based on YOUR title topic (input → output)
- Emoji Pattern Detection: Simple count of emoji usage percentage
- This: Deep analytics on which emojis PERFORM BEST with view correlations

**Implementation:**
- ✅ Backend API: POST `/api/trending/emoji-analytics` — comprehensive emoji analysis
- ✅ Analyzes all emojis in currently loaded trending titles
- ✅ For each unique emoji, calculates:
  - Usage count (how many titles use it)
  - Average views for titles using this emoji
  - Position analysis (start vs middle vs end)
  - Category (face, object, symbol, nature, etc.)
- ✅ Emoji Performance Leaderboard showing top 10 performing emojis by avg views
- ✅ Emoji Popularity Chart showing most-used emojis
- ✅ Position Effectiveness analysis with visual bars
- ✅ Emoji Category breakdown: faces vs gestures vs fire/stars vs hearts vs symbols vs arrows vs objects vs nature
- ✅ "Hot Emojis" section — emojis appearing in top 10 view-count titles
- ✅ Quick actions: click any emoji to copy it
- ✅ New "🎭 Emoji Analytics" button in Trending filter bar (teal/cyan gradient)
- ✅ Collapsible panel with 4 tabs:
  - 🏆 Leaderboard (most used emojis)
  - 📈 By Performance (highest avg views)
  - 📍 Position (start/middle/end distribution)
  - 📁 Categories (emoji type breakdown)
- ✅ Summary stats: emoji usage %, unique emojis, most popular, views boost
- ✅ Auto-generated insights section with contextual tips
- ✅ Recommendations section with priority levels
- ✅ Command Palette integration (⌘K → "Emoji Analytics", "Analyze Trending Emojis")
- ✅ Teal/cyan gradient theme styling
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Data-driven emoji selection instead of guesswork
- Shows which emojis are actually correlated with high views
- Position insights help optimize emoji placement
- Category analysis reveals viewer preferences (faces vs objects, etc.)
- Quick-copy action connects research to immediate implementation

Priority: MEDIUM — **DONE**

---

## ✅ Trending: Number Analytics Dashboard 🔢 (COMPLETED 2026-02-01)
**Feature:** Data-driven number intelligence showing which numbers perform best in trending titles — discover the most effective numbers and formats for maximum engagement

**Problem:** Emoji Analytics Dashboard provides deep analytics on which emojis perform best, but there's no equivalent for NUMBERS — which are equally critical in YouTube titles (listicles, challenges, transformations). Users need data-driven insights on which numbers and number formats correlate with high views.

**What makes this different:**
- Pattern detection: Simple count of "has numbers" percentage
- Title Anatomy: Shows numbers exist but not performance correlation
- Emoji Analytics: Deep analytics for emojis (this is the equivalent for numbers)
- This: Deep analytics on which NUMBERS and NUMBER FORMATS perform best

**Implementation:**
- ✅ Backend API: POST `/api/trending/number-analytics` — comprehensive number analysis
- ✅ Analyzes all numbers in currently loaded trending titles
- ✅ Number extraction via regex (handles various formats: 10, 100K, $500, 24 Hours, 2024)
- ✅ For each unique number/format, calculates:
  - Usage count (how many titles use it)
  - Average views for titles using this number
  - Position analysis (start vs middle vs end)
  - Format type (raw, K/M suffix, currency, time, year)
- ✅ Number categories:
  - **Small specific** (1-10): 5, 7, 3 — feel achievable, promise specificity
  - **Medium round** (10-100): 10, 50, 100 — listicles, round numbers
  - **Large impressive** (100+): 1000, 10K, 1M — scale, impressiveness
  - **Money amounts**: $100, $10K, $1M — stakes, value
  - **Time durations**: 24 hours, 30 days, 1 year — challenges, experiments
  - **Years**: 2024, 2025, 2026 — freshness, relevance
  - **Percentages**: 50%, 100% — results, transformations
- ✅ Number Performance Leaderboard showing top performing numbers by avg views
- ✅ Number Popularity Chart showing most-used numbers
- ✅ Position Effectiveness analysis with visual bars (where numbers work best)
- ✅ Category breakdown: small vs large vs money vs time vs years
- ✅ "Hot Numbers" section — numbers appearing in top 10 view-count titles
- ✅ Psychological insights: why 7 outperforms 6, why odd numbers work better
- ✅ Quick actions: click any number to copy it
- ✅ New "🔢 Number Analytics" button in Trending filter bar (blue gradient)
- ✅ Collapsible panel with 4 tabs:
  - 🏆 Leaderboard (highest avg views)
  - 📊 Most Used (frequency)
  - 📍 Position (start/middle/end effectiveness)
  - 📁 Categories (number type breakdown)
- ✅ Summary stats: number usage %, unique numbers, most popular, views boost
- ✅ Auto-generated insights section with contextual tips
- ✅ Recommendations section with priority levels
- ✅ Command Palette integration (⌘K → "Number Analytics", "Analyze Trending Numbers")
- ✅ Blue gradient theme styling (distinct from Emoji Analytics teal)
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Numbers are CRITICAL in YouTube titles (listicles, challenges, results)
- Data-driven number selection instead of guesswork
- Shows which numbers are actually correlated with high views
- Position insights help optimize number placement
- Category analysis reveals viewer preferences (specific vs impressive)
- Psychological insights teach WHY certain numbers work
- Natural complement to Emoji Analytics Dashboard
- Quick-copy action connects research to immediate implementation

Priority: HIGH — **DONE**

---

## ✅ Trending: Hook Analytics Dashboard 🪝 (COMPLETED 2026-02-01)
**Feature:** Data-driven hook intelligence showing which opening patterns perform best in trending titles — discover the most effective hooks for maximum engagement

**Problem:** There are analytics dashboards for Emojis (which emojis perform best), Numbers (which numbers perform best), and Length (what lengths perform best), but no equivalent for HOOKS/OPENING PATTERNS. Users need data-driven insights on which opening hooks correlate with high views.

**What makes this different:**
- Hook Strength Meter: Analyzes YOUR title's hook (input → feedback)
- Dual-Hook Detector: Finds hooks throughout YOUR title
- Formula Leaderboard: Shows overall title formulas (broader than hooks)
- This: Deep analytics on which OPENING HOOKS perform best in trending with view correlations

**Implementation:**
- Backend API: POST `/api/trending/hook-analytics` — comprehensive hook analysis
- Analyzes the first 3-5 words of all trending titles
- Hook type detection (12 categories):
  - How-To: "How to", "How I"
  - Question: "Why", "What", "Should", "Can"
  - Number Lead: "7 Ways", "10 Tips", "5 Things"
  - Personal Story: "I tried", "I tested", "I quit", "I spent"
  - Warning: "Stop", "Don't", "Never", "Avoid"
  - Reveal/Secret: "The secret", "The truth", "Finally"
  - This/Here's: "This is", "Here's why", "Here's what"
  - Challenge: "I survived", "24 hours", "30 days"
  - Breaking/News: "Breaking:", "Just announced"
  - Comparison: "vs", "versus", "or"
  - Superlative: "The best", "The worst", "The ultimate"
  - Statement: Standard declarative (baseline)
- For each hook type, calculates:
  - Usage count (how many titles use it)
  - Percentage of trending using this hook
  - Average views for titles using this hook
  - Top performing title example
- Hook Performance Leaderboard showing hooks by avg views
- Hook Usage Chart showing most-used hooks
- "Hot Hooks" section — hooks in top 10 view-count titles
- Psychological insights: why Questions outperform Statements, etc.
- Quick actions: click hook type to see example templates
- New "🪝 Hook Analytics" button in Trending filter bar (pink/purple gradient)
- Collapsible panel with 3 tabs:
  - 🏆 Leaderboard (highest avg views)
  - 📊 Most Used (frequency distribution)
  - 📈 Insights (psychological explanations)
- Summary stats: dominant hook, unique hooks detected, views boost
- Auto-generated insights section with contextual tips
- Recommendations section with priority levels
- Copy template buttons for each hook type
- Command Palette integration (⌘K → "Hook Analytics", "Analyze Trending Hooks")
- Pink/purple gradient theme styling (distinct from other analytics)
- Mobile responsive design
- Dark mode support

**Why this matters:**
- Hooks are the MOST critical part of a title (first impression)
- Data-driven hook selection instead of guesswork
- Shows which hooks are actually correlated with high views RIGHT NOW
- Completes the analytics trifecta: Emoji + Number + Length + Hook
- Natural companion to Hook Strength Meter (which analyzes YOUR title)
- Provides actionable templates for each hook type

Priority: HIGH

---

## ✅ Trending: Title Length Distribution Dashboard 📏 (COMPLETED 2026-02-01)
**Feature:** Data-driven length intelligence showing optimal title lengths based on trending data — visualize the character count landscape and discover what lengths perform best

**Problem:** Users know "40-60 characters is optimal" as a general rule, but don't know what lengths are ACTUALLY working in current trending. The Emoji and Number Analytics dashboards provide deep insights for their respective elements, but there's no equivalent visualization for TITLE LENGTH — which is one of the most fundamental title optimization factors.

**What makes this different:**
- Character count indicator: Shows current title length (reactive)
- Niche Benchmarks: Shows score percentiles (not length distribution)
- Title Health Dashboard: Shows if length is optimal (binary check)
- This: Deep analytics on title LENGTH distribution with performance correlations

**Implementation:**
- ✅ Backend API: POST `/api/trending/length-analytics` — comprehensive length analysis
- ✅ Analyzes all titles in currently loaded trending data
- ✅ For analysis:
  - ✅ Character count distribution (histogram buckets: 0-30, 31-40, 41-50, 51-60, 61-70, 71-80, 80+)
  - ✅ Word count distribution (buckets: 1-5, 6-8, 9-11, 12-15, 15+)
  - ✅ Average views per length bucket
  - ✅ Top performers in each bucket
- ✅ Length Performance Leaderboard showing best-performing length ranges by avg views
- ✅ Visual histogram chart showing distribution
- ✅ "Sweet Spot" identification — length range with highest avg views
- ✅ Length vs Views correlation indicator (shorter-better / longer-better / neutral)
- ✅ Comparison to user's average title length (from score history)
- ✅ Shortest and longest title display with character counts
- ✅ New "📏 Length Analytics" button in Trending filter bar (green gradient)
- ✅ Collapsible panel with 3 tabs:
  - ✅ 📊 Distribution (histogram of character counts)
  - ✅ 🏆 Performance (length ranges by avg views)
  - ✅ 📖 Word Count (word-based analysis)
- ✅ Summary stats: avg length, median length, sweet spot range, avg word count
- ✅ Auto-generated insights (e.g., "Sweet spot: 41-50 chars average 2.3M views")
- ✅ Recommendations section with priority levels (high/medium/low)
- ✅ Top example titles per length bucket with click-to-use-in-Scorer
- ✅ Bucket selector dropdown to view top titles for each length range
- ✅ Command Palette integration (⌘K → "Length Analytics", "Analyze Title Lengths")
- ✅ Green gradient theme styling (distinct from Emoji teal and Number blue)
- ✅ Mobile responsive design
- ✅ Dark mode support

**Why this matters:**
- Length is one of the MOST important title factors
- Data-driven length optimization instead of following generic "40-60 char" rules
- Shows which lengths are ACTUALLY performing in current trending
- Reveals category-specific length preferences
- Helps users calibrate their titles to what's working NOW
- Natural complement to Emoji and Number Analytics dashboards
- Completes the "analytics trifecta" for key title elements

Priority: HIGH — **DONE**

---

## ✅ Trending: Ending Pattern Analytics Dashboard 🎬 (COMPLETED 2026-02-01)
**Feature:** Data-driven ending intelligence showing which title ENDINGS perform best in trending — the natural complement to Hook Analytics

**Problem:** Hook Analytics Dashboard provides deep analytics on how titles BEGIN (opening patterns), but there's no equivalent for how titles END. Research shows that title endings are equally important for:
- Creating curiosity/open loops ("...What Happened Next")
- Punctuation impact (questions vs statements vs exclamations)
- Calls to action ("...You Need to Know")
- Freshness signals (year references at end)
- Closure vs mystery balance

**What makes this different:**
- Hook Analytics: Analyzes title BEGINNINGS (first 3-5 words)
- Rhythm Analyzer: Analyzes word flow throughout (tempo/pacing)
- Punctuation analysis: Simple check for ending punctuation
- This: Deep analytics on title ENDINGS with view correlations

**Implementation:**
- Backend API: POST `/api/trending/ending-analytics` — comprehensive ending analysis
- Analyzes the last 3-5 words and final punctuation of all trending titles
- Ending type detection (12 categories):
  - **Question** (?): Curiosity-driven endings
  - **Exclamation** (!): Excitement/emphasis endings
  - **Statement** (.): Declarative/authoritative endings
  - **Ellipsis** (...): Mystery/continuation endings
  - **Open Loop**: "What Happened", "The Truth", "Here's Why"
  - **Reveal Promise**: "REVEALED", "Finally", "The Secret"
  - **Call to Action**: "You Need to Know", "Must See", "Watch This"
  - **Year Reference**: "(2025)", "in 2025", "2025 Edition"
  - **Bracket Ending**: "[EXPOSED]", "(Not Clickbait)", "(Gone Wrong)"
  - **Emoji Ending**: Titles ending with emoji
  - **Result/Outcome**: "It Worked", "What Changed", "The Results"
  - **Transformation**: "Before/After", "Then vs Now"
- For each ending type, calculates:
  - Usage count and percentage
  - Average views for titles with this ending
  - Performance vs baseline (% better/worse than average)
  - Top performing example titles
- Ending Performance Leaderboard by avg views
- Ending Usage Distribution chart
- "Hot Endings" section — endings from top 10 view-count titles
- Psychological insights: why open loops outperform closed endings
- Quick template suggestions for each ending type
- New "🎬 Ending Analytics" button in Trending filter bar (amber/orange gradient)
- Collapsible panel with 3 tabs:
  - 🏆 Leaderboard (highest avg views per ending type)
  - 📊 Distribution (usage frequency)
  - 📈 Insights (psychological explanations and templates)
- Summary stats: dominant ending, unique endings detected, views boost
- Auto-generated insights section
- Recommendations with priority levels
- Command Palette integration (⌘K → "Ending Analytics", "Analyze Title Endings")
- Amber/orange gradient theme (distinct from Hook Analytics pink)
- Mobile responsive design
- Dark mode support

**Why this matters:**
- Endings are CRITICAL — they're the last thing viewers read before deciding to click
- Data-driven ending selection instead of guesswork
- Shows which endings correlate with high views RIGHT NOW
- Natural complement to Hook Analytics (beginning vs ending)
- Completes the "full title anatomy" analytics suite
- Provides actionable templates for each ending type

Priority: HIGH — **DONE**
