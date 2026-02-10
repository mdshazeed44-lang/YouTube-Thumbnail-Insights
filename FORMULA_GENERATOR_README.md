# Formula-Powered Title Generator - Setup & Usage

## ✅ What's Been Installed

The formula-powered title generator has been successfully integrated into your YouTube Title Analyzer app. Here's what's new:

### Backend Changes
- **@anthropic-ai/sdk** npm package installed
- **POST /api/generate-titles-from-formula** - Uses Claude AI to generate 7-10 title variations based on proven formulas
- **GET /api/match-formula** - Matches titles against viral formulas or suggests alternatives

### Frontend Changes
- **Generator Page** - Now has two modes:
  - ✨ Formula-Powered: Select a proven formula + topic → get AI-generated titles
  - 🎥 From Video: Existing transcript-based generation
- **Scorer Page** - Now shows formula matches:
  - ✅ Green highlight when title matches a proven formula
  - ⚠️ Yellow warning with suggestions when no match found

## 🔑 Required: Add Your Anthropic API Key

**IMPORTANT:** You need to add your Anthropic API key to use the AI-powered title generation.

1. Get your API key from: https://console.anthropic.com/settings/keys
2. Open `~/clawd/youtube-title-analyzer/.env.local`
3. Add your key:
   ```bash
   ANTHROPIC_API_KEY=sk-ant-api03-...your-key-here...
   ```
4. Restart the server:
   ```bash
   cd ~/clawd/youtube-title-analyzer
   npx pm2 restart yta
   ```

## 🎯 How to Use

### Generate Titles from Formulas

1. Navigate to **Generator** tab
2. Click **✨ Formula-Powered** mode
3. Select a formula (sorted by avg multiplier)
   - Shows: avg multiplier, channel count, niches
4. Enter your topic (e.g., "intermittent fasting", "React hooks")
5. Click **✨ Generate Titles**
6. Results show:
   - 7-10 AI-generated title variations
   - Formula stats (avg multiplier, channel count)
   - Proof section (expandable) with real viral examples
   - Copy button and Score button for each title

### Check Formula Match

1. Navigate to **Scorer** tab
2. Enter any title
3. See formula match results:
   - **Match found**: Green box with formula stats and examples
   - **No match**: Yellow box with 3 suggested high-performing formulas

## 📊 How It Works

1. **Title Formulas** are extracted from your outlier database
   - Patterns like "How I [X]", "Why [X]", "[X] vs [Y]", etc.
   - Calculated stats: avg multiplier, channel count, video count
   - Real viral proof examples included

2. **Claude AI Generation**
   - Takes formula template + your topic
   - Gets 3-5 real viral examples as "proof"
   - Generates 7-10 natural, clickable title variations
   - Returns JSON array of titles

3. **Formula Matching**
   - Regex-based pattern matching against all known formulas
   - If no match: suggests top 3 formulas by avg multiplier
   - Shows real examples for each matched/suggested formula

## 🐛 Troubleshooting

### "Anthropic API key not configured" error
- Make sure you added `ANTHROPIC_API_KEY` to `.env.local`
- Restart the PM2 process after adding the key

### No formulas showing up
- Run a full outlier scan first: `/api/outliers/scan`
- Check that you have outliers in the database

### Generation is slow
- Claude API typically takes 2-5 seconds
- This is normal for AI text generation

## 🚀 Next Steps

- Add your Anthropic API key to start generating titles
- Try different formula + topic combinations
- Check your existing titles for formula matches in the Scorer

---

**Status:** ✅ Installed and ready to use (just add API key)
**Commit:** `feat: Add formula-powered title generator with Claude AI`
**PM2 Process:** Restarted (ID: yta)
