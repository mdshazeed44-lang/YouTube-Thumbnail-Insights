/**
 * Language Detection Tests
 * Tests for transcript language detection and language-specific resource loading
 */

const path = require('path');
const fs = require('fs');
const { detectLanguageSync, loadStopwords, loadIdfWeights } = require('../server/languageDetector');
const { extractTopicsFromText } = require('../server/transcriptToTitle');

// Sample transcripts for testing
const ENGLISH_TRANSCRIPT = `
Welcome back to the channel everyone. Today we're going to dive deep into machine learning 
and artificial intelligence. We'll explore how neural networks work, discuss the latest 
developments in transformers and attention mechanisms. This is going to be an amazing tutorial 
that covers everything from basic concepts to advanced techniques. Don't forget to subscribe 
and hit the notification bell to stay updated with our latest content about programming, 
software development, and technology trends. Let's get started with our comprehensive guide 
to machine learning fundamentals. First, we need to understand what training data is and how 
models learn from examples. The algorithm processes thousands of data points to find patterns.
`;

const SPANISH_TRANSCRIPT = `
Bienvenidos de nuevo al canal. Hoy vamos a hablar sobre programación y desarrollo de software.
Aprenderemos sobre inteligencia artificial y aprendizaje automático. Este tutorial te enseñará
las mejores técnicas para crear aplicaciones web modernas. También discutiremos sobre bases
de datos y servidores. La tecnología está cambiando rápidamente y necesitamos mantenernos
actualizados. Vamos a explorar las herramientas más importantes para el desarrollo web.
Cada programador debe conocer estos conceptos fundamentales. El código limpio es esencial
para el éxito de cualquier proyecto. No olvides suscribirte para más contenido sobre
desarrollo de software y tecnología. Ahora comencemos con nuestra guía completa.
`;

const SHORT_TEXT = 'Hello world';

const MIXED_TEXT = 'This is a test with some random characters 12345!@#$%';

describe('Language Detection Module', () => {
  const dataDir = path.join(__dirname, '..', 'data');

  describe('detectLanguageSync', () => {
    test('detects English text correctly', () => {
      const lang = detectLanguageSync(ENGLISH_TRANSCRIPT);
      expect(lang).toBe('en');
    });

    test('detects Spanish text correctly', () => {
      const lang = detectLanguageSync(SPANISH_TRANSCRIPT);
      expect(lang).toBe('es');
    });

    test('returns English for very short text (fallback)', () => {
      const lang = detectLanguageSync(SHORT_TEXT);
      expect(lang).toBe('en');
    });

    test('returns English for empty or null input', () => {
      expect(detectLanguageSync('')).toBe('en');
      expect(detectLanguageSync(null)).toBe('en');
      expect(detectLanguageSync(undefined)).toBe('en');
    });

    test('returns English for text with no clear language markers', () => {
      const lang = detectLanguageSync(MIXED_TEXT);
      expect(lang).toBe('en');
    });
  });

  describe('loadStopwords', () => {
    test('loads English stopwords from stopwords.txt', () => {
      const stopwords = loadStopwords('en', dataDir);
      expect(stopwords).toBeInstanceOf(Set);
      expect(stopwords.size).toBeGreaterThan(0);
      expect(stopwords.has('the')).toBe(true);
      expect(stopwords.has('and')).toBe(true);
    });

    test('loads Spanish stopwords from stopwords.es.txt', () => {
      const stopwords = loadStopwords('es', dataDir);
      expect(stopwords).toBeInstanceOf(Set);
      expect(stopwords.size).toBeGreaterThan(0);
      expect(stopwords.has('el')).toBe(true);
      expect(stopwords.has('la')).toBe(true);
      expect(stopwords.has('los')).toBe(true);
    });

    test('falls back to English stopwords for unknown language', () => {
      const stopwords = loadStopwords('xx', dataDir);
      expect(stopwords).toBeInstanceOf(Set);
      // Should load default stopwords.txt (English)
      expect(stopwords.has('the')).toBe(true);
    });

    test('returns empty set for invalid data directory', () => {
      const stopwords = loadStopwords('en', '/nonexistent/path');
      expect(stopwords).toBeInstanceOf(Set);
      expect(stopwords.size).toBe(0);
    });
  });

  describe('loadIdfWeights', () => {
    test('loads English IDF weights from idf.json', () => {
      const idf = loadIdfWeights('en', dataDir);
      expect(typeof idf).toBe('object');
      // Check for at least some keys from idf.json
      expect(Object.keys(idf).length).toBeGreaterThan(0);
    });

    test('loads Spanish IDF weights from idf.es.json', () => {
      const idf = loadIdfWeights('es', dataDir);
      expect(typeof idf).toBe('object');
      expect(Object.keys(idf).length).toBeGreaterThan(0);
      // Check for Spanish-specific terms
      expect(idf['tecnología']).toBeDefined();
      expect(idf['programación']).toBeDefined();
    });

    test('falls back to default IDF for unknown language', () => {
      const idf = loadIdfWeights('xx', dataDir);
      expect(typeof idf).toBe('object');
      // Should load default idf.json
    });

    test('returns empty object for invalid data directory', () => {
      const idf = loadIdfWeights('en', '/nonexistent/path');
      expect(typeof idf).toBe('object');
      expect(Object.keys(idf).length).toBe(0);
    });
  });
});

describe('Topic Extraction with Language Detection', () => {
  describe('English transcript processing', () => {
    test('extracts topics from English transcript', () => {
      const topics = extractTopicsFromText(ENGLISH_TRANSCRIPT, 5);
      expect(Array.isArray(topics)).toBe(true);
      expect(topics.length).toBeGreaterThan(0);
      expect(topics.length).toBeLessThanOrEqual(5);
    });

    test('detects English language during processing', () => {
      extractTopicsFromText(ENGLISH_TRANSCRIPT, 5);
      expect(extractTopicsFromText._lastDetectedLang).toBe('en');
    });

    test('filters out English stopwords', () => {
      const topics = extractTopicsFromText(ENGLISH_TRANSCRIPT, 10);
      // Common English stopwords should not appear in topics
      const stopwords = ['the', 'and', 'is', 'to', 'of', 'a', 'with'];
      for (const topic of topics) {
        for (const sw of stopwords) {
          // Topic itself should not be just a stopword
          expect(topic).not.toBe(sw);
        }
      }
    });
  });

  describe('Spanish transcript processing', () => {
    test('extracts topics from Spanish transcript', () => {
      const topics = extractTopicsFromText(SPANISH_TRANSCRIPT, 5);
      expect(Array.isArray(topics)).toBe(true);
      expect(topics.length).toBeGreaterThan(0);
      expect(topics.length).toBeLessThanOrEqual(5);
    });

    test('detects Spanish language during processing', () => {
      extractTopicsFromText(SPANISH_TRANSCRIPT, 5);
      expect(extractTopicsFromText._lastDetectedLang).toBe('es');
    });

    test('filters out Spanish stopwords', () => {
      const topics = extractTopicsFromText(SPANISH_TRANSCRIPT, 10);
      // Common Spanish stopwords should not appear as standalone topics
      const stopwords = ['el', 'la', 'los', 'las', 'de', 'en', 'y', 'que'];
      for (const topic of topics) {
        for (const sw of stopwords) {
          expect(topic).not.toBe(sw);
        }
      }
    });

    test('extracts Spanish-relevant terms', () => {
      const topics = extractTopicsFromText(SPANISH_TRANSCRIPT, 10);
      // At least some Spanish tech terms should be extracted
      const spanishTechTerms = ['programación', 'desarrollo', 'software', 'tecnología', 'código', 'aplicaciones', 'web', 'tutorial', 'inteligencia', 'artificial', 'aprendizaje'];
      const foundTerms = topics.filter(t => 
        spanishTechTerms.some(term => t.toLowerCase().includes(term.toLowerCase()))
      );
      expect(foundTerms.length).toBeGreaterThan(0);
    });
  });

  describe('Language fallback behavior', () => {
    test('falls back to English for short/ambiguous text', () => {
      const topics = extractTopicsFromText('test data sample code', 5);
      expect(extractTopicsFromText._lastDetectedLang).toBe('en');
    });

    test('handles empty input gracefully', () => {
      const topics = extractTopicsFromText('', 5);
      expect(Array.isArray(topics)).toBe(true);
      expect(topics.length).toBe(0);
    });

    test('handles null input gracefully', () => {
      const topics = extractTopicsFromText(null, 5);
      expect(Array.isArray(topics)).toBe(true);
      expect(topics.length).toBe(0);
    });

    test('allows forcing language via options', () => {
      // Force English even for Spanish text
      const topics = extractTopicsFromText(SPANISH_TRANSCRIPT, 5, { lang: 'en' });
      expect(extractTopicsFromText._lastDetectedLang).toBe('en');
      expect(Array.isArray(topics)).toBe(true);
    });

    test('allows forcing Spanish language via options', () => {
      // Force Spanish even for English text
      const topics = extractTopicsFromText(ENGLISH_TRANSCRIPT, 5, { lang: 'es' });
      expect(extractTopicsFromText._lastDetectedLang).toBe('es');
      expect(Array.isArray(topics)).toBe(true);
    });
  });
});

describe('Data file integrity', () => {
  const dataDir = path.join(__dirname, '..', 'data');
  const langResourcesDir = path.join(__dirname, '..', 'lang-resources');

  test('stopwords.txt exists and is valid (data or lang-resources)', () => {
    const dataPath = path.join(dataDir, 'stopwords.txt');
    const langPath = path.join(langResourcesDir, 'stopwords.txt');
    expect(fs.existsSync(dataPath) || fs.existsSync(langPath)).toBe(true);
    const filePath = fs.existsSync(dataPath) ? dataPath : langPath;
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n').filter(l => l.trim());
    expect(lines.length).toBeGreaterThan(10);
  });

  test('stopwords.es.txt exists and is valid (data or lang-resources)', () => {
    const dataPath = path.join(dataDir, 'stopwords.es.txt');
    const langPath = path.join(langResourcesDir, 'stopwords.es.txt');
    expect(fs.existsSync(dataPath) || fs.existsSync(langPath)).toBe(true);
    const filePath = fs.existsSync(dataPath) ? dataPath : langPath;
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n').filter(l => l.trim());
    expect(lines.length).toBeGreaterThan(10);
  });

  test('idf.json exists and is valid JSON (data or lang-resources)', () => {
    const dataPath = path.join(dataDir, 'idf.json');
    const langPath = path.join(langResourcesDir, 'idf.json');
    expect(fs.existsSync(dataPath) || fs.existsSync(langPath)).toBe(true);
    const filePath = fs.existsSync(dataPath) ? dataPath : langPath;
    const content = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(content);
    expect(typeof parsed).toBe('object');
  });

  test('idf.es.json exists and is valid JSON (data or lang-resources)', () => {
    const dataPath = path.join(dataDir, 'idf.es.json');
    const langPath = path.join(langResourcesDir, 'idf.es.json');
    expect(fs.existsSync(dataPath) || fs.existsSync(langPath)).toBe(true);
    const filePath = fs.existsSync(dataPath) ? dataPath : langPath;
    const content = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(content);
    expect(typeof parsed).toBe('object');
    expect(Object.keys(parsed).length).toBeGreaterThan(5);
  });

  test('lang-resources directory exists with language files (for git tracking)', () => {
    expect(fs.existsSync(langResourcesDir)).toBe(true);
    const files = fs.readdirSync(langResourcesDir);
    expect(files).toContain('stopwords.txt');
    expect(files).toContain('stopwords.es.txt');
    expect(files).toContain('idf.json');
    expect(files).toContain('idf.es.json');
  });
});
