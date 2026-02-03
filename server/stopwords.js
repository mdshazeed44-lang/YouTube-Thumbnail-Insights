// Minimal, intentionally pragmatic stopword list for transcript topic extraction.
// Keep it configurable (callers can pass their own Set/array).
exports.words = [
  // articles / conjunctions / helpers
  'the','and','is','in','to','a','of','it','that','for','on','with','as','this','are','was','but','be','by','an','or','at','from','so','if','not','just','about',

  // pronouns
  'you','i','we','they','he','she','me','my','your','our','their','them','us',

  // common transcript filler
  'yeah','okay','ok','right','like','really','basically','actually','literally','kind','kinda','sort','gonna','wanna',
  'today','now','then','here','there','thing','things','stuff',
  'going','go','get','got','make','made','doing','do','does','did','say','says','said','talk','talking',

  // Note: avoid adding meaningful title/content words here (e.g. "works") because
  // this list is also used by title format signature extraction.
];
