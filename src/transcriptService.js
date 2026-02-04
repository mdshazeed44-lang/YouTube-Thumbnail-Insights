const fetch = require('node-fetch');
const xml2js = require('xml2js');

async function fetchTimedTextXml(url) {
  const res = await fetch(url, { timeout: 10000 });
  if (!res.ok) return null;
  const text = await res.text();
  if (!text || text.trim().length === 0) return null;
  return text;
}

function parseWebVtt(vtt) {
  // Simple WEBVTT parser: collect text lines and group by cue
  const lines = vtt.split(/\r?\n/).map(l => l.trim());
  const transcripts = [];
  let buffer = [];
  for (const line of lines) {
    if (!line) {
      if (buffer.length > 0) {
        const text = buffer.filter(l => !/-->/.test(l) && !/^WEBVTT/.test(l)).join(' ').trim();
        if (text) transcripts.push({ start: 0, dur: 0, text });
        buffer = [];
      }
    } else {
      buffer.push(line);
    }
  }
  if (buffer.length > 0) {
    const text = buffer.filter(l => !/-->/.test(l) && !/^WEBVTT/.test(l)).join(' ').trim();
    if (text) transcripts.push({ start: 0, dur: 0, text });
  }
  return transcripts;
}

function parseTimedtextXml(xml) {
  // If it looks like WEBVTT, use the simple parser
  if (typeof xml === 'string' && xml.trim().startsWith('WEBVTT')) {
    return Promise.resolve(parseWebVtt(xml));
  }

  return xml2js.parseStringPromise(xml, { explicitArray: false }).then((parsed) => {
    const transcripts = [];
    const text = parsed.transcript && parsed.transcript.text;
    if (!text) return transcripts;
    if (Array.isArray(text)) {
      for (const t of text) {
        transcripts.push({ start: parseFloat(t.$.start || 0), dur: parseFloat(t.$.dur || 0), text: (t._ || '').replace(/\n+/g, ' ').trim() });
      }
    } else {
      transcripts.push({ start: parseFloat(text.$.start || 0), dur: parseFloat(text.$.dur || 0), text: (text._ || '').replace(/\n+/g, ' ').trim() });
    }
    return transcripts;
  });
}

function extractVideoId(url) {
  try {
    // support full urls and youtu.be
    const u = new URL(url);
    if (u.hostname === 'youtu.be') return u.pathname.slice(1);
    if (u.hostname.endsWith('youtube.com')) return u.searchParams.get('v');
    return null;
  } catch (e) {
    return null;
  }
}

async function fetchTranscriptFromYouTube(videoUrl) {
  const videoId = extractVideoId(videoUrl);
  if (!videoId) throw new Error('Invalid YouTube URL / missing video id');

  // TEST STUB: If the special test stub id is used, load a local fixture instead
  // This allows E2E tests to run without hitting YouTube APIs and avoids quota usage.
  try {
    const useStub = process.env.YTA_TEST_STUB === '1' || process.env.VIDEO_ID_YTA_TEST_STUB === videoId;
    if (useStub || videoId === 'VIDEO_ID_YTA_TEST_STUB') {
      const fixturePath = path.join(__dirname, '..', 'test-fixtures', 'yta_test_stub', 'transcript.json');
      if (fs.existsSync(fixturePath)) {
        const raw = fs.readFileSync(fixturePath, 'utf8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
        // Support older fixture shape { segments: [...] }
        if (parsed && Array.isArray(parsed.segments)) return parsed.segments;
      }
      // If fixture missing, fall through to normal behaviour
    }
  } catch (e) {
    // ignore fixture errors and continue to attempt live fetches
  }

  // Try common timedtext endpoints and languages.
  const tries = [
    `https://www.youtube.com/api/timedtext?v=${videoId}&lang=en&fmt=xml`,
    `https://www.youtube.com/api/timedtext?v=${videoId}&type=track&fmt=xml`,
    `https://www.youtube.com/api/timedtext?lang=en&v=${videoId}`,
    `https://www.youtube.com/api/timedtext?v=${videoId}&asr=1&fmt=xml`,
  ];

  for (const url of tries) {
    try {
      const xml = await fetchTimedTextXml(url);
      if (!xml) continue;
      const parsed = await parseTimedtextXml(xml);
      if (parsed && parsed.length > 0) return parsed;
    } catch (e) {
      // continue to next
    }
  }

  // Last resort: try captions list (returns tracks) which some videos expose
  const listUrl = `https://www.youtube.com/api/timedtext?type=list&v=${videoId}`;
  try {
    const xml = await fetchTimedTextXml(listUrl);
    if (xml) {
      // parse tracks to pick the first track and fetch it
      const parsed = await xml2js.parseStringPromise(xml, { explicitArray: false });
      const tracks = parsed.transcript && parsed.transcript.track;
      const first = Array.isArray(tracks) ? tracks[0] : tracks;
      if (first && first.$ && first.$.lang_code) {
        const lang = first.$.lang_code;
        const url = `https://www.youtube.com/api/timedtext?v=${videoId}&lang=${lang}&fmt=xml`;
        const xml2 = await fetchTimedTextXml(url);
        if (xml2) return await parseTimedtextXml(xml2);
      }
    }
  } catch (e) {
    // ignore
  }

  throw new Error('Transcript not found');
}

module.exports = { fetchTranscriptFromYouTube, extractVideoId, parseTimedtextXml };
