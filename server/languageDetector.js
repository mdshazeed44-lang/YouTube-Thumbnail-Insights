/**
 * Language detection module for transcript processing
 * Uses franc-min for lightweight language detection with fallback to English
 */

const fs = require('fs');
const path = require('path');

// franc-min is ESM-only in v6, so we use dynamic import
let francModule = null;

/**
 * Detect language from text using franc-min
 * @param {string} text - Text to detect language from
 * @returns {Promise<string>} - ISO 639-1 language code (e.g., 'en', 'es', 'fr')
 */
async function detectLanguage(text) {
  if (!text || typeof text !== 'string' || text.trim().length < 20) {
    return 'en'; // Default to English for very short text
  }

  try {
    // Dynamic import for ESM module
    if (!francModule) {
      francModule = await import('franc-min');
    }
    
    const franc = francModule.franc;
    
    // franc returns ISO 639-3 codes (3 letter), we need to map to ISO 639-1 (2 letter)
    const iso639_3 = franc(text.slice(0, 1000)); // Use first 1000 chars for speed
    
    if (iso639_3 === 'und') {
      return 'en'; // Undetermined, fall back to English
    }
    
    // Map common ISO 639-3 to ISO 639-1 codes
    const isoMap = {
      'eng': 'en',
      'spa': 'es',
      'fra': 'fr',
      'por': 'pt',
      'deu': 'de',
      'ita': 'it',
      'nld': 'nl',
      'rus': 'ru',
      'jpn': 'ja',
      'cmn': 'zh',
      'kor': 'ko',
      'ara': 'ar',
      'hin': 'hi',
      'pol': 'pl',
      'tur': 'tr',
      'vie': 'vi',
      'swe': 'sv',
      'nor': 'no',
      'dan': 'da',
      'fin': 'fi',
    };
    
    return isoMap[iso639_3] || 'en'; // Default to English if unknown
  } catch (err) {
    // If franc fails, return English as fallback
    console.error('Language detection failed, defaulting to English:', err.message);
    return 'en';
  }
}

/**
 * Synchronous language detection using simple heuristics (fallback when async not possible)
 * @param {string} text - Text to analyze
 * @returns {string} - ISO 639-1 language code
 */
function detectLanguageSync(text) {
  if (!text || typeof text !== 'string') return 'en';
  
  const lc = text.toLowerCase();
  
  // Spanish indicators
  if (/\b(que|para|del|las|los|est[aá]|por|una|como|pero|más|también|tiene|puede|muy|hacer|cuando|ser|todo|sobre|años?|desde|siempre|ahora|cada|solo|bien)\b/i.test(lc)) {
    // Count Spanish markers vs English markers
    const spanishMarkers = (lc.match(/\b(que|para|del|las|los|una|como|pero|más|también|tiene|puede|muy|hacer|cuando|ser|todo|sobre|años?|desde|siempre|ahora|cada|solo|bien)\b/gi) || []).length;
    const englishMarkers = (lc.match(/\b(the|and|is|are|was|were|have|has|had|will|would|could|should|this|that|these|those|with|from|about|into|your|their|there|here|what|which|when|where|while|before|after|because|although)\b/gi) || []).length;
    
    if (spanishMarkers > englishMarkers * 1.5) return 'es';
  }
  
  // Portuguese indicators
  if (/\b(não|você|para|uma|com|que|são|tem|está|isso|este|como|mais|também|muito|fazer|pode|assim|todos|seus)\b/i.test(lc)) {
    const ptMarkers = (lc.match(/\b(não|você|para|uma|com|que|são|tem|está|isso|este|como|mais|também|muito|fazer|pode|assim|todos|seus)\b/gi) || []).length;
    if (ptMarkers > 5) return 'pt';
  }
  
  // French indicators
  if (/\b(le|la|les|est|pour|dans|avec|une|que|sur|pas|qui|sont|ont|être|faire|plus|très|aussi|bien|tout|comme)\b/i.test(lc)) {
    const frMarkers = (lc.match(/\b(le|la|les|est|pour|dans|avec|une|que|sur|pas|qui|sont|ont|être|faire|plus|très|aussi|bien|tout|comme)\b/gi) || []).length;
    if (frMarkers > 5) return 'fr';
  }
  
  // German indicators
  if (/\b(das|die|der|und|ist|ein|eine|mit|von|auf|für|nicht|sich|auch|als|sind|kann|haben|werden|wird)\b/i.test(lc)) {
    const deMarkers = (lc.match(/\b(das|die|der|und|ist|ein|eine|mit|von|auf|für|nicht|sich|auch|als|sind|kann|haben|werden|wird)\b/gi) || []).length;
    if (deMarkers > 5) return 'de';
  }
  
  return 'en'; // Default to English
}

/**
 * Load stopwords for a specific language
 * Searches in dataDir first, then falls back to lang-resources (tracked in git)
 * @param {string} lang - ISO 639-1 language code
 * @param {string} dataDir - Path to data directory
 * @returns {Set<string>} - Set of stopwords
 */
function loadStopwords(lang, dataDir) {
  const stopwords = new Set();
  
  // Fallback directory for git-tracked language resources
  const langResourcesDir = path.join(path.dirname(dataDir), 'lang-resources');
  
  // Try language-specific file first, then default
  const filesToTry = [
    path.join(dataDir, `stopwords.${lang}.txt`),        // data/stopwords.{lang}.txt
    path.join(langResourcesDir, `stopwords.${lang}.txt`), // lang-resources/stopwords.{lang}.txt
    path.join(dataDir, 'stopwords.txt'),                 // data/stopwords.txt (default)
    path.join(langResourcesDir, 'stopwords.txt'),        // lang-resources/stopwords.txt (default)
  ];
  
  for (const filePath of filesToTry) {
    try {
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        content.split(/\r?\n/).forEach(line => {
          const word = line.trim().toLowerCase();
          if (word) stopwords.add(word);
        });
        return stopwords;
      }
    } catch (err) {
      // Continue to next file
    }
  }
  
  // If we get here, no file was found
  console.error(`Failed to load stopwords for ${lang} from any location`);
  return stopwords;
}

/**
 * Load IDF weights for a specific language
 * Searches in dataDir first, then falls back to lang-resources (tracked in git)
 * @param {string} lang - ISO 639-1 language code
 * @param {string} dataDir - Path to data directory
 * @returns {Object} - Object mapping terms to IDF weights
 */
function loadIdfWeights(lang, dataDir) {
  // Fallback directory for git-tracked language resources
  const langResourcesDir = path.join(path.dirname(dataDir), 'lang-resources');
  
  // Try language-specific file first, then default
  const filesToTry = [
    path.join(dataDir, `idf.${lang}.json`),             // data/idf.{lang}.json
    path.join(langResourcesDir, `idf.${lang}.json`),    // lang-resources/idf.{lang}.json
    path.join(dataDir, 'idf.json'),                      // data/idf.json (default)
    path.join(langResourcesDir, 'idf.json'),             // lang-resources/idf.json (default)
  ];
  
  for (const filePath of filesToTry) {
    try {
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        return JSON.parse(content);
      }
    } catch (err) {
      // Continue to next file
    }
  }
  
  // If we get here, no file was found
  console.error(`Failed to load IDF weights for ${lang} from any location`);
  return {};
}

module.exports = {
  detectLanguage,
  detectLanguageSync,
  loadStopwords,
  loadIdfWeights,
};
