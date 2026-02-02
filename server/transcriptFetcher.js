const fetch = require('node-fetch');
const xml2js = require('xml2js');

// Attempt to fetch the auto-generated or uploaded captions for a YouTube video
// by requesting the timedtext endpoints used by YouTube. Returns array of
// segments: { start, dur, text }

async function fetchTimedTextXml(videoId, lang = 'en') {
  // timedtext?lang=en&v=VIDEOID
  const url = `https://www.youtube.com/api/timedtext?lang=${encodeURIComponent(lang)}&v=${encodeURIComponent(videoId)}&fmt=json3`;
  const res = await fetch(url, { timeout: 10000 });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const err = new Error(`TimedText fetch failed: ${res.status}`);
    err.status = res.status;
    err.body = text;
    throw err;
  }
  // Some endpoints return JSON3, some XML; try to parse JSON, fallback to XML
  const body = await res.text();
  // If it looks like JSON, parse
  if (body.trim().startsWith('{') || body.trim().startsWith('[')) {
    try {
      const j = JSON.parse(body);
      // JSON3 format has events with t/d/segs
      if (Array.isArray(j.events)) return j.events;
    } catch (e) {
      // fallthrough to XML
    }
  }
  // Try XML parse
  try {
    const parsed = await xml2js.parseStringPromise(body);
    // YouTube XML format: transcripts -> text (with attributes start,dur)
    const texts = [];
    if (parsed && parsed.transcript && parsed.transcript.text) {
      parsed.transcript.text.forEach(t => {
        const _ = t._ || '';
        const start = parseFloat((t.$ && t.$.start) || 0);
        const dur = parseFloat((t.$ && t.$.dur) || 0);
        texts.push({ start, dur, text: _ });
      });
    }
    return texts;
  } catch (e) {
    throw new Error('Failed to parse timedtext response');
  }
}

function segmentsFromJson3(events) {
  // events: [{t, d, se gs: [{utf8: 'text'}]}] or events with segs
  const segs = [];
  for (const ev of events) {
    if (!ev) continue;
    const start = Number(ev.t || ev.tStartMs || 0) / (ev.t ? 1 : 1000);
    const dur = ev.d ? Number(ev.d) / (ev.d < 1000 ? 1 : 1000) : 0;
    // JSON3 has se or segs
    const segTexts = [];
    if (Array.isArray(ev.segs || ev.se)) {
      const sarr = ev.segs || ev.se;
      for (const s of sarr) {
        if (typeof s === 'string') segTexts.push(s);
        else if (s.utf8) segTexts.push(s.utf8);
        else if (s.t) segTexts.push(s.t);
      }
    } else if (typeof ev.a === 'string') {
      segTexts.push(ev.a);
    }
    const text = segTexts.join(' ').trim();
    if (text) segs.push({ start, dur, text });
  }
  return segs;
}

async function fetchTranscriptFromVideoId(videoId, lang = 'en') {
  // Try multiple fallbacks: JSON3 timedtext, plain timedtext XML, list of tracks
  try {
    const events = await fetchTimedTextXml(videoId, lang);
    if (Array.isArray(events) && events.length > 0 && events[0].t !== undefined) {
      return segmentsFromJson3(events);
    }
    // If XML returned segments objects
    if (Array.isArray(events) && events.length > 0 && events[0].text !== undefined) {
      return events.map(e => ({ start: Number(e.start || 0), dur: Number(e.dur || 0), text: (e.text || '').trim() }));
    }
    // If JSON3 returned events with se/seg
    if (Array.isArray(events)) {
      return segmentsFromJson3(events);
    }
    return [];
  } catch (err) {
    // If 404 or 204, try the timedtext list of tracks to find available languages
    // Fallback: try timedtext?type=list to get tracks and then fetch the first one
    try {
      const listUrl = `https://www.youtube.com/api/timedtext?type=list&v=${encodeURIComponent(videoId)}`;
      const r = await fetch(listUrl, { timeout: 6000 });
      if (r.ok) {
        const body = await r.text();
        // parse XML list
        const parsed = await xml2js.parseStringPromise(body);
        const tracks = [];
        if (parsed && parsed.track) {
          // root is a list of track elements
          const trackElems = Array.isArray(parsed.track) ? parsed.track : [parsed.track];
          trackElems.forEach(t => {
            if (t.$) tracks.push(t.$);
          });
        } else if (parsed && parsed.transcript && parsed.transcript.track) {
          const trackElems = parsed.transcript.track || [];
          trackElems.forEach(t => { if (t.$) tracks.push(t.$); });
        }
        if (tracks.length > 0) {
          // prefer exact lang match
          let choice = tracks.find(t => t.lang_code === lang) || tracks[0];
          const ttUrl = `https://www.youtube.com/api/timedtext?lang=${encodeURIComponent(choice.lang_code)}&v=${encodeURIComponent(videoId)}`;
          const rr = await fetch(ttUrl, { timeout: 8000 });
          if (rr.ok) {
            const body2 = await rr.text();
            // parse XML
            const parsed2 = await xml2js.parseStringPromise(body2);
            if (parsed2 && parsed2.transcript && parsed2.transcript.text) {
              return parsed2.transcript.text.map(t => ({ start: Number(t.$.start || 0), dur: Number(t.$.dur || 0), text: t._ || '' }));
            }
          }
        }
      }
    } catch (e) {
      // ignore
    }
    throw err;
  }
}

module.exports = {
  fetchTranscriptFromVideoId,
  fetchTimedTextXml,
  segmentsFromJson3
};
