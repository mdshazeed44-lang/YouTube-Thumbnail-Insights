/**
 * My Channel Routes — API endpoints for personal A/B test tracking and channel-aware title generation
 */

const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const myChannelDb = require('./myChannelDb');

const router = express.Router();

// Import YouTube API wrapper and Anthropic SDK
const { makeYouTubeRequest } = require('./apiCache');
const Anthropic = require('@anthropic-ai/sdk');

// ============================================
// File Upload Configuration
// ============================================

// Ensure uploads directory exists
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads', 'tests');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const testId = req.params.id;
    const testDir = path.join(UPLOADS_DIR, String(testId));
    
    // Create test-specific directory if it doesn't exist
    if (!fs.existsSync(testDir)) {
      fs.mkdirSync(testDir, { recursive: true });
    }
    
    cb(null, testDir);
  },
  filename: (req, file, cb) => {
    const variantId = req.body.variant_id || 'general';
    const screenshotType = req.body.screenshot_type || 'screenshot';
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    
    const filename = `variant-${variantId}-${screenshotType}-${timestamp}${ext}`;
    cb(null, filename);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept images only
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images are allowed.'));
    }
  }
});

// ============================================
// API Routes
// ============================================

/**
 * POST /api/my-channel/tests
 * Create a new test with variants
 */
router.post('/tests', (req, res) => {
  try {
    const { video_url, video_title, niche, variants, notes } = req.body;

    if (!variants || variants.length === 0) {
      return res.status(400).json({ error: 'At least one variant is required' });
    }

    const test = myChannelDb.createTest({
      video_url,
      video_title,
      niche,
      variants,
      notes,
    });

    res.json(test);
  } catch (error) {
    console.error('Error creating test:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/my-channel/tests
 * List all tests, optionally filtered by status
 */
router.get('/tests', (req, res) => {
  try {
    const { status } = req.query;
    const tests = myChannelDb.getAllTests(status || null);
    res.json(tests);
  } catch (error) {
    console.error('Error fetching tests:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/my-channel/tests/:id
 * Get a single test by ID
 */
router.get('/tests/:id', (req, res) => {
  try {
    const test = myChannelDb.getTestById(parseInt(req.params.id));
    
    if (!test) {
      return res.status(404).json({ error: 'Test not found' });
    }

    res.json(test);
  } catch (error) {
    console.error('Error fetching test:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/my-channel/tests/:id
 * Update test status/notes
 */
router.put('/tests/:id', (req, res) => {
  try {
    const { status, notes, completed_at } = req.body;
    const test = myChannelDb.updateTest(parseInt(req.params.id), {
      status,
      notes,
      completed_at,
    });

    res.json(test);
  } catch (error) {
    console.error('Error updating test:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/my-channel/tests/:id/variants/:variantId
 * Update variant metrics
 */
router.put('/tests/:id/variants/:variantId', (req, res) => {
  try {
    const { impressions, ctr, views, avg_view_duration, is_winner } = req.body;
    
    const variant = myChannelDb.updateVariantMetrics(parseInt(req.params.variantId), {
      impressions,
      ctr,
      views,
      avg_view_duration,
      is_winner,
    });

    res.json(variant);
  } catch (error) {
    console.error('Error updating variant:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/my-channel/tests/:id/screenshots
 * Upload screenshot for a test/variant
 */
router.post('/tests/:id/screenshots', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const testId = parseInt(req.params.id);
    const variantId = req.body.variant_id ? parseInt(req.body.variant_id) : null;
    const screenshotType = req.body.screenshot_type || 'screenshot';

    // Store relative path from uploads directory
    const relativePath = path.join('tests', String(testId), req.file.filename);

    const screenshot = myChannelDb.addScreenshot({
      test_id: testId,
      variant_id: variantId,
      screenshot_type: screenshotType,
      file_path: relativePath,
    });

    res.json({
      ...screenshot,
      url: `/uploads/${relativePath}`,
    });
  } catch (error) {
    console.error('Error uploading screenshot:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/my-channel/formula-performance
 * Get aggregated formula performance stats
 */
router.get('/formula-performance', (req, res) => {
  try {
    const stats = myChannelDb.getFormulaPerformance();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching formula performance:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/my-channel/stats
 * Get general statistics
 */
router.get('/stats', (req, res) => {
  try {
    const stats = myChannelDb.getStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// Channel-Aware Title Generation Endpoints
// ============================================

/**
 * POST /api/my-channel/connect
 * Connect a YouTube channel by handle or URL
 */
router.post('/connect', async (req, res) => {
  try {
    const { handle } = req.body;

    if (!handle || !handle.trim()) {
      return res.status(400).json({ error: 'Channel handle is required' });
    }

    let cleanHandle = handle.trim();
    
    // Extract handle from URL if provided
    if (cleanHandle.includes('youtube.com')) {
      const match = cleanHandle.match(/@([^\/\?]+)/);
      if (match) {
        cleanHandle = '@' + match[1];
      }
    }

    // Ensure @ prefix
    if (!cleanHandle.startsWith('@')) {
      cleanHandle = '@' + cleanHandle;
    }

    // Search for channel by handle
    const searchResult = await makeYouTubeRequest('search', {
      q: cleanHandle,
      type: 'channel',
      part: 'snippet',
      maxResults: 1,
    });

    if (!searchResult.items || searchResult.items.length === 0) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const channelId = searchResult.items[0].id.channelId;
    
    // Fetch channel details
    const channelResult = await makeYouTubeRequest('channels', {
      id: channelId,
      part: 'snippet,statistics,contentDetails',
    });

    if (!channelResult.items || channelResult.items.length === 0) {
      return res.status(404).json({ error: 'Channel details not found' });
    }

    const channel = channelResult.items[0];
    const uploadsPlaylistId = channel.contentDetails.relatedPlaylists.uploads;

    // Fetch last 50 video titles
    let videoTitles = [];
    let pageToken = null;
    
    while (videoTitles.length < 50) {
      const playlistResult = await makeYouTubeRequest('playlistItems', {
        playlistId: uploadsPlaylistId,
        part: 'snippet',
        maxResults: 50,
        pageToken: pageToken || undefined,
      });

      const titles = playlistResult.items.map(item => item.snippet.title);
      videoTitles = videoTitles.concat(titles);

      if (!playlistResult.nextPageToken || videoTitles.length >= 50) {
        break;
      }
      pageToken = playlistResult.nextPageToken;
    }

    videoTitles = videoTitles.slice(0, 50);

    // Save to database
    const connectedChannel = myChannelDb.connectMyChannel({
      handle: cleanHandle,
      channel_id: channelId,
      channel_name: channel.snippet.title,
      subscriber_count: parseInt(channel.statistics.subscriberCount) || 0,
      recent_titles: videoTitles,
      avatar_url: channel.snippet.thumbnails.high?.url || channel.snippet.thumbnails.medium?.url || channel.snippet.thumbnails.default?.url || null,
    });

    res.json({
      channel_id: channelId,
      channel_name: channel.snippet.title,
      subscriber_count: parseInt(channel.statistics.subscriberCount) || 0,
      avatar_url: channel.snippet.thumbnails.high?.url || channel.snippet.thumbnails.medium?.url || channel.snippet.thumbnails.default?.url || null,
      title_count: videoTitles.length,
    });
  } catch (error) {
    console.error('Error connecting channel:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/my-channel/analyze-style
 * Analyze channel title style with Claude
 */
router.post('/analyze-style', async (req, res) => {
  try {
    const channel = myChannelDb.getMyChannel();
    
    if (!channel) {
      return res.status(404).json({ error: 'No channel connected' });
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: 'Anthropic API key not configured' });
    }

    const anthropic = new Anthropic({ apiKey });

    const prompt = `Analyze these YouTube video titles from a single channel and create a style profile.

Titles:
${channel.recent_titles.join('\n')}

Return a JSON object with:
{
  "tone": "casual/professional/educational/entertainment/clickbait",
  "common_patterns": ["list of recurring title structures"],
  "avg_title_length": number,
  "power_words": ["words they frequently use"],
  "topics": ["main topics/themes"],
  "style_notes": "2-3 sentence summary of their title style"
}

Return ONLY the JSON object, no other text.`;

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    });

    const responseText = message.content[0].text;
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    
    if (!jsonMatch) {
      throw new Error('Failed to parse Claude response');
    }

    const styleSummary = JSON.parse(jsonMatch[0]);

    // Update database
    myChannelDb.updateMyChannelStyle(channel.id, styleSummary);

    res.json(styleSummary);
  } catch (error) {
    console.error('Error analyzing style:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/my-channel/info
 * Get connected channel info and style
 */
router.get('/info', (req, res) => {
  try {
    const channel = myChannelDb.getMyChannel();
    res.json(channel || null);
  } catch (error) {
    console.error('Error fetching channel info:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/my-channel/disconnect
 * Disconnect the connected channel
 */
router.delete('/disconnect', (req, res) => {
  try {
    const channel = myChannelDb.getMyChannel();
    if (!channel) {
      return res.status(404).json({ error: 'No channel connected' });
    }

    myChannelDb.disconnectMyChannel(channel.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error disconnecting channel:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/my-channel/generate-titles-smart
 * Generate titles with both channel style and outlier formulas
 */
router.post('/generate-titles-smart', async (req, res) => {
  try {
    const { topic, formula } = req.body;

    if (!topic || !topic.trim()) {
      return res.status(400).json({ error: 'Topic is required' });
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: 'Add your Anthropic API key in .env.local to enable AI generation' });
    }

    const channel = myChannelDb.getMyChannel();
    
    // Get top formulas
    const formulaDetector = require('./formulaDetector');
    const formulasResult = await formulaDetector.detectFormulas();
    const topFormulas = formulasResult.formulas.slice(0, 5);

    const anthropic = new Anthropic({ apiKey });

    let prompt = `You are a YouTube title expert. Generate titles for the topic: "${topic}"

`;

    // Add channel style section if connected
    if (channel && channel.style_summary) {
      const style = channel.style_summary;
      const recentTitles = channel.recent_titles.slice(0, 10);
      
      prompt += `SECTION 1: "Inspired By Your Channel"
This creator's style profile:
- Tone: ${style.tone}
- Common patterns: ${style.common_patterns.join(', ')}
- Power words: ${style.power_words.join(', ')}
- Recent titles: ${recentTitles.slice(0, 5).join(' | ')}

Generate 5 titles that match this creator's existing voice and style.
These should feel familiar to their audience.

`;
    }

    prompt += `SECTION 2: "Inspired By Top Outliers"
These proven viral formulas work across multiple channels and niches:
${topFormulas.map((f, i) => `${i + 1}. "${f.formula_template}" (${f.avg_multiplier}× avg, ${f.channel_count} channels)\nExamples: ${f.example_titles?.slice(0, 2).map(ex => `"${ex.title}"`).join(', ') || 'N/A'}`).join('\n')}

Generate 5 titles using these proven formulas adapted for the topic.
These should push beyond ${channel ? "the creator's" : "a typical"} comfort zone.

${formula ? `Prioritize using this specific formula: "${formula}"` : ''}

Return as JSON:
{
  ${channel && channel.style_summary ? '"channel_style": [{"title": "...", "reasoning": "..."}],' : ''}
  "outlier_inspired": [{"title": "...", "formula": "...", "reasoning": "..."}]
}

Return ONLY the JSON object, no other text.`;

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }],
    });

    const responseText = message.content[0].text;
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    
    if (!jsonMatch) {
      throw new Error('Failed to parse Claude response');
    }

    const result = JSON.parse(jsonMatch[0]);

    res.json(result);
  } catch (error) {
    console.error('Error generating smart titles:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/saved-titles
 * Save a generated title
 */
router.post('/saved-titles', (req, res) => {
  try {
    const { title_text, source, formula_used, topic } = req.body;

    if (!title_text || !source) {
      return res.status(400).json({ error: 'title_text and source are required' });
    }

    const savedTitle = myChannelDb.saveTitle({
      title_text,
      source,
      formula_used,
      topic,
    });

    res.json(savedTitle);
  } catch (error) {
    console.error('Error saving title:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/saved-titles
 * Get all saved titles
 */
router.get('/saved-titles', (req, res) => {
  try {
    const titles = myChannelDb.getSavedTitles();
    res.json(titles);
  } catch (error) {
    console.error('Error fetching saved titles:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/saved-titles/:id
 * Delete a saved title
 */
router.delete('/saved-titles/:id', (req, res) => {
  try {
    myChannelDb.deleteSavedTitle(parseInt(req.params.id));
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting saved title:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/saved-titles
 * Clear all saved titles
 */
router.delete('/saved-titles', (req, res) => {
  try {
    myChannelDb.clearSavedTitles();
    res.json({ success: true });
  } catch (error) {
    console.error('Error clearing saved titles:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
