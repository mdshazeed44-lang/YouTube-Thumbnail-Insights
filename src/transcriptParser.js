function decodeXMLEntities(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"');
}

function normalizeSegments(segments) {
  if (!Array.isArray(segments)) return [];
  return segments
    .filter(s => s && typeof s.text === 'string')
    .map(s => ({
      text: s.text,
      start: typeof s.start === 'number' ? s.start : (typeof s.offset === 'number' ? s.offset : 0),
      dur: typeof s.dur === 'number' ? s.dur : (typeof s.duration === 'number' ? s.duration : 0)
    }));
}

function parseStandardJSON(parsed) {
  if (!Array.isArray(parsed)) return null;
  const segments = normalizeSegments(parsed);
  return segments.length ? segments : [];
}

function parseJSON3(parsed) {
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.events)) return null;

  const segments = [];
  for (const e of parsed.events) {
    if (!e) continue;

    // youtube json3 variants: segs: [{t: "..."}] OR se: [{utf8: "..."}]
    const segs = Array.isArray(e.segs) ? e.segs : (Array.isArray(e.se) ? e.se : null);
    if (!segs) continue;

    let text = '';
    for (const s of segs) {
      if (!s) continue;
      if (typeof s.t === 'string') text += s.t;
      else if (typeof s.utf8 === 'string') text += s.utf8;
    }
    text = text.replace(/\s+/g, ' ').trim();
    if (!text) continue;

    let start = typeof e.t === 'number' ? e.t : 0;
    let dur = typeof e.d === 'number' ? e.d : 0;

    // Heuristic: json3 uses ms (often > 1000). Convert to seconds.
    if (start > 1000) start = start / 1000;
    if (dur > 1000) dur = dur / 1000;

    segments.push({ text, start, dur });
  }

  return segments;
}

function parseXML(xml) {
  if (typeof xml !== 'string') return null;
  if (!xml.includes('<text')) return null;

  const segments = [];
  const re = /<text[^>]*start="([\d\.]+)"[^>]*dur="([\d\.]+)"[^>]*>([\s\S]*?)<\/text>/g;
  let m;
  while ((m = re.exec(xml)) !== null) {
    const start = parseFloat(m[1] || '0');
    const dur = parseFloat(m[2] || '0');
    const text = decodeXMLEntities(String(m[3] || '')).replace(/\s+/g, ' ').trim();
    if (!text) continue;
    segments.push({ text, start, dur });
  }

  return segments;
}

function parseTranscript(raw) {
  // Returns { segments, method }
  // method: json | json3 | xml | failed

  try {
    if (Array.isArray(raw)) {
      return { segments: normalizeSegments(raw), method: 'json' };
    }

    if (raw && typeof raw === 'object') {
      // already-parsed JSON object
      const json = parseStandardJSON(raw);
      if (json) return { segments: json, method: 'json' };
      const json3 = parseJSON3(raw);
      if (json3) return { segments: json3, method: 'json3' };
    }

    if (typeof raw === 'string') {
      const trimmed = raw.trim();

      // JSON (array or object)
      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        try {
          const parsed = JSON.parse(trimmed);
          const json = parseStandardJSON(parsed);
          if (json) return { segments: json, method: 'json' };
          const json3 = parseJSON3(parsed);
          if (json3) return { segments: json3, method: 'json3' };
        } catch (e) {
          // Fall through to XML
        }
      }

      // XML
      const xml = parseXML(trimmed);
      if (xml) return { segments: xml, method: 'xml' };
    }

    return { segments: [], method: 'failed' };
  } catch (e) {
    return { segments: [], method: 'failed' };
  }
}

module.exports = {
  parseTranscript,
  parseStandardJSON,
  parseJSON3,
  parseXML,
  decodeXMLEntities
};
