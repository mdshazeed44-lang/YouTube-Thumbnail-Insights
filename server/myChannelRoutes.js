/**
 * My Channel Routes — API endpoints for personal A/B test tracking
 */

const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const myChannelDb = require('./myChannelDb');

const router = express.Router();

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

module.exports = router;
