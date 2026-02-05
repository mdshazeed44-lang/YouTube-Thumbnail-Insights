// Heuristic / template-based title localization for common YouTube title patterns.
// NOTE: This is intentionally lightweight. We can swap in a real translation API later.

const DEFAULT_TARGET_LANGUAGES = ['es', 'pt', 'de', 'fr', 'ja'];

const LANGUAGES = {
  es: { name: 'Spanish' },
  pt: { name: 'Portuguese' },
  de: { name: 'German' },
  fr: { name: 'French' },
  ja: { name: 'Japanese' }
};

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isAllCaps(token) {
  return token && token === token.toUpperCase() && /[A-Z]/.test(token);
}

function replacePreserveCase(input, from, to) {
  // Replace occurrences of `from` regardless of case, while preserving casing style.
  const re = new RegExp(`\\b${escapeRegExp(from)}\\b`, 'gi');
  return input.replace(re, (m) => {
    if (isAllCaps(m)) return to.toUpperCase();
    if (m[0] && m[0] === m[0].toUpperCase()) {
      return to.charAt(0).toUpperCase() + to.slice(1);
    }
    return to;
  });
}

function replacePhrase(input, from, to) {
  // Phrase replacement (case-insensitive). Word boundaries are best-effort.
  const re = new RegExp(escapeRegExp(from), 'gi');
  return input.replace(re, (m) => {
    if (isAllCaps(m)) return to.toUpperCase();
    return to;
  });
}

function detectPattern(title) {
  const t = title.trim();

  const howTo = t.match(/^how\s+to\s+(.+)$/i);
  if (howTo) return { kind: 'how_to', rest: howTo[1] };

  const why = t.match(/^why\s+(.+)$/i);
  if (why) return { kind: 'why', rest: why[1] };

  const iTried = t.match(/^i\s+tried\s+(.+)$/i);
  if (iTried) return { kind: 'i_tried', rest: iTried[1] };

  const listicle = t.match(/^(\d{1,3})\s+(.+)$/);
  if (listicle) return { kind: 'listicle', n: listicle[1], rest: listicle[2] };

  return { kind: 'generic' };
}

function getDictionaries({ preserveStyle }) {
  // Shared (applies after template) — keep short and high-signal.
  const sharedHype = {
    SECRET: { es: 'SECRETO', pt: 'SEGREDO', de: 'GEHEIM', fr: 'SECRET', ja: '秘密' },
    NOW: { es: 'AHORA', pt: 'AGORA', de: 'JETZT', fr: 'MAINTENANT', ja: '今すぐ' },
    "RIGHT NOW": { es: 'AHORA MISMO', pt: 'AGORA MESMO', de: 'SOFORT', fr: 'MAINTENANT', ja: '今すぐ' },
    "HERE'S WHAT HAPPENED": {
      es: 'esto fue lo que pasó',
      pt: 'olha o que aconteceu',
      de: 'das ist passiert',
      fr: "voici ce qui s'est passé",
      ja: '結果がヤバかった'
    },
    "THIS CHANGES EVERYTHING": {
      es: 'esto lo cambia TODO',
      pt: 'isso muda TUDO',
      de: 'das ändert ALLES',
      fr: 'ça change TOUT',
      ja: 'これで全てが変わる'
    },
    "THE REAL REASON": {
      es: 'la VERDADERA razón',
      pt: 'o VERDADEIRO motivo',
      de: 'der WAHRE Grund',
      fr: 'la VRAIE raison',
      ja: '本当の理由'
    }
  };

  const sharedNeutral = {
    SECRET: { es: 'secreto', pt: 'segredo', de: 'geheim', fr: 'secret', ja: '秘密' },
    NOW: { es: 'ahora', pt: 'agora', de: 'jetzt', fr: 'maintenant', ja: '今' },
    "RIGHT NOW": { es: 'ahora mismo', pt: 'agora mesmo', de: 'sofort', fr: 'maintenant', ja: '今すぐ' },
    "HERE'S WHAT HAPPENED": {
      es: 'esto fue lo que pasó',
      pt: 'isso foi o que aconteceu',
      de: 'das ist passiert',
      fr: "voici ce qui s'est passé",
      ja: '何が起きたか'
    },
    "THIS CHANGES EVERYTHING": {
      es: 'esto cambia todo',
      pt: 'isso muda tudo',
      de: 'das ändert alles',
      fr: 'ça change tout',
      ja: 'これで全てが変わる'
    },
    "THE REAL REASON": {
      es: 'la razón real',
      pt: 'o motivo real',
      de: 'der wahre Grund',
      fr: 'la vraie raison',
      ja: '本当の理由'
    }
  };

  const connective = {
    and: { es: 'y', pt: 'e', de: 'und', fr: 'et', ja: '＆' },
    with: { es: 'con', pt: 'com', de: 'mit', fr: 'avec', ja: 'と' },
    without: { es: 'sin', pt: 'sem', de: 'ohne', fr: 'sans', ja: 'なしで' },
    for: { es: 'para', pt: 'para', de: 'für', fr: 'pour', ja: 'のための' },
    your: { es: 'tu', pt: 'seu', de: 'dein', fr: 'ton', ja: 'あなたの' },
    my: { es: 'mi', pt: 'meu', de: 'mein', fr: 'mon', ja: '私の' },
    this: { es: 'esto', pt: 'isso', de: 'das', fr: 'ça', ja: 'これ' }
  };

  return {
    shared: preserveStyle ? sharedHype : sharedNeutral,
    connective
  };
}

function localizeByTemplate(title, lang, preserveStyle) {
  const pattern = detectPattern(title);
  const t = title.trim();

  // Template first (keeps YouTube-native phrasing per language)
  if (pattern.kind === 'how_to') {
    const rest = pattern.rest;
    if (lang === 'es') return `Cómo ${rest}`;
    if (lang === 'pt') return `Como ${rest}`;
    if (lang === 'de') return `So machst du ${rest}`;
    if (lang === 'fr') return `Comment ${rest}`;
    if (lang === 'ja') return `${rest}のやり方`;
  }

  if (pattern.kind === 'why') {
    const rest = pattern.rest;
    if (lang === 'es') return `Por qué ${rest}`;
    if (lang === 'pt') return `Por que ${rest}`;
    if (lang === 'de') return `Warum ${rest}`;
    if (lang === 'fr') return `Pourquoi ${rest}`;
    if (lang === 'ja') return `なぜ${rest}なのか`;
  }

  if (pattern.kind === 'i_tried') {
    const rest = pattern.rest;
    if (lang === 'es') return `Probé ${rest}`;
    if (lang === 'pt') return `Eu testei ${rest}`;
    if (lang === 'de') return `Ich habe ${rest} getestet`;
    if (lang === 'fr') return `J'ai testé ${rest}`;
    if (lang === 'ja') return `${rest}をやってみた`;
  }

  if (pattern.kind === 'listicle') {
    const rest = pattern.rest;
    const n = pattern.n;
    // Keep number-first structure; many locales use the same.
    if (lang === 'ja') {
      // Japanese listicle vibe: add 「選」 when it fits.
      return preserveStyle ? `${n}選：${rest}` : `${n}つの${rest}`;
    }
    return `${n} ${rest}`;
  }

  // Fallback: return original and rely on phrase dictionaries.
  return t;
}

function applyHeuristicLocalization(title, lang, { preserveStyle } = {}) {
  let out = localizeByTemplate(title, lang, preserveStyle);
  const { shared, connective } = getDictionaries({ preserveStyle });

  // Phrase replacements (longest first)
  const sharedKeys = Object.keys(shared).sort((a, b) => b.length - a.length);
  for (const k of sharedKeys) {
    const to = shared[k][lang];
    if (!to) continue;
    out = replacePhrase(out, k, to);
  }

  // A small set of connective word replacements (word-boundary)
  for (const [from, langs] of Object.entries(connective)) {
    const to = langs[lang];
    if (!to) continue;
    out = replacePreserveCase(out, from, to);
  }

  // Very small locale-specific finishing touches
  if (lang === 'es') {
    out = out.replace(/\s+\(2024\)/g, ' (2024)');
  }
  if (lang === 'pt') {
    out = out.replace(/\s+\(2024\)/g, ' (2024)');
  }
  if (lang === 'de') {
    // German titles often capitalize nouns; we avoid aggressive casing changes.
    out = out;
  }
  if (lang === 'fr') {
    out = out.replace(/\s+\(2024\)/g, ' (2024)');
  }

  return out;
}

function buildNotes(lang, { preserveStyle }) {
  const styleNote = preserveStyle
    ? 'Preserved hook/power-word intensity where possible.'
    : 'Used a more neutral tone (reduced hype) where possible.';

  const localeNoteByLang = {
    es: 'Spanish YouTube-style phrasing; kept proper nouns in original form.',
    pt: 'Portuguese YouTube-style phrasing; kept proper nouns in original form.',
    de: 'German YouTube-style phrasing; kept proper nouns in original form.',
    fr: 'French YouTube-style phrasing; kept proper nouns in original form.',
    ja: 'Japanese YouTube-style phrasing; used natural JP hooks rather than literal translation.'
  };

  return `${styleNote} ${localeNoteByLang[lang] || ''}`.trim();
}

function translateTitleVariants({ title, targetLanguages, preserveStyle } = {}) {
  if (!title || typeof title !== 'string' || !title.trim()) {
    const err = new Error('title is required');
    err.code = 'TITLE_REQUIRED';
    throw err;
  }

  const original = title.trim();
  const langs = Array.isArray(targetLanguages) && targetLanguages.length
    ? targetLanguages
    : DEFAULT_TARGET_LANGUAGES;

  const preserve = typeof preserveStyle === 'boolean' ? preserveStyle : true;

  const variants = langs
    .map((language) => (typeof language === 'string' ? language.trim().toLowerCase() : ''))
    .filter(Boolean)
    .filter((language, idx, arr) => arr.indexOf(language) === idx)
    .filter((language) => LANGUAGES[language])
    .map((language) => {
      const localized = applyHeuristicLocalization(original, language, { preserveStyle: preserve });
      return {
        language,
        languageName: LANGUAGES[language].name,
        title: localized,
        notes: buildNotes(language, { preserveStyle: preserve })
      };
    });

  return { original, variants };
}

module.exports = {
  DEFAULT_TARGET_LANGUAGES,
  LANGUAGES,
  translateTitleVariants
};
