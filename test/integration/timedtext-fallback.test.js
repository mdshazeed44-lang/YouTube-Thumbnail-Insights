const fs = require('fs');
const path = require('path');
const express = require('express');
const request = require('supertest');

// Test the timedtext XML fallback path for transcript fetching.
// We use dependency injection to provide a custom fetcher that returns
// parsed transcript segments (simulating what the real timedtext fetcher does).

describe('integration: timedtext XML fallback for transcript fetch', () => {
  test('POST /api/fetchTranscript returns topics + candidate titles via injected fetcher', async () => {
    // Load the XML fixture and parse it the same way transcriptService does
    const xml = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'timedtext.xml'), 'utf8');
    
    // Parse XML to segments (mimicking parseTimedtextXml behavior)
    const xml2js = require('xml2js');
    const parsed = await xml2js.parseStringPromise(xml, { explicitArray: false });
    const textNodes = parsed.transcript && parsed.transcript.text;
    const segments = [];
    if (Array.isArray(textNodes)) {
      for (const t of textNodes) {
        segments.push({
          start: parseFloat(t.$.start || 0),
          dur: parseFloat(t.$.dur || 0),
          text: (t._ || '').replace(/\n+/g, ' ').trim()
        });
      }
    }

    // Create a mock fetcher that returns our fixture segments
    let fetcherCalled = false;
    const mockFetcher = async (videoId, url) => {
      fetcherCalled = true;
      // Simulate the timedtext fallback returning parsed segments
      return segments;
    };

    // Use the createRouter factory with injected fetcher
    const { createRouter } = require('../../src/routes/fetchTranscript');
    const router = createRouter({ transcriptFetcher: mockFetcher });

    const app = express();
    app.use(express.json());
    app.use(router);

    const videoId = 'A1B2C3D4E5F';
    const res = await request(app)
      .post('/api/fetchTranscript')
      .send({ url: `https://www.youtube.com/watch?v=${videoId}` })
      .set('Accept', 'application/json');

    expect(res.status).toBe(200);
    expect(fetcherCalled).toBe(true);
    expect(res.body).toHaveProperty('videoId', videoId);

    // Transcript parsed from XML timedtext
    expect(res.body).toHaveProperty('transcript');
    expect(Array.isArray(res.body.transcript)).toBe(true);
    expect(res.body.transcript.length).toBeGreaterThan(0);

    // Topics should be generated from the transcript
    expect(res.body).toHaveProperty('topics');
    expect(Array.isArray(res.body.topics)).toBe(true);
    expect(res.body.topics.length).toBeGreaterThan(0);

    // Candidates (title suggestions) should be generated
    expect(res.body).toHaveProperty('candidates');
    expect(Array.isArray(res.body.candidates)).toBe(true);
    expect(res.body.candidates.length).toBeGreaterThan(0);

    // Should include obvious keywords from the transcript
    const topicsLower = res.body.topics.map(t => String(t).toLowerCase());
    // Transcript contains: "JavaScript testing testing", "Node.js testing", "JavaScript topics"
    expect(topicsLower).toEqual(expect.arrayContaining(['testing', 'javascript']));
  });

  test('POST /api/fetchTranscript returns 404 when fetcher throws', async () => {
    const mockFetcher = async () => {
      throw new Error('Transcript not found');
    };

    const { createRouter } = require('../../src/routes/fetchTranscript');
    const router = createRouter({ transcriptFetcher: mockFetcher });

    const app = express();
    app.use(express.json());
    app.use(router);

    const res = await request(app)
      .post('/api/fetchTranscript')
      .send({ url: 'https://www.youtube.com/watch?v=NOTFOUND123' })
      .set('Accept', 'application/json');

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('error', 'transcript_not_found');
  });

  test('POST /api/fetchTranscript returns 400 for invalid URL', async () => {
    const { createRouter } = require('../../src/routes/fetchTranscript');
    const router = createRouter({});

    const app = express();
    app.use(express.json());
    app.use(router);

    const res = await request(app)
      .post('/api/fetchTranscript')
      .send({ url: 'not-a-youtube-url' })
      .set('Accept', 'application/json');

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error', 'invalid YouTube URL');
  });
});
