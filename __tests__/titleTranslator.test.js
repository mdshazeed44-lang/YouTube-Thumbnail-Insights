const { translateTitleVariants, DEFAULT_TARGET_LANGUAGES } = require('../src/services/titleTranslator');

describe('titleTranslator', () => {
  test('returns variants for default languages', () => {
    const r = translateTitleVariants({ title: '7 iPhone Settings You Need To Turn Off NOW (2024)' });
    expect(r.original).toBe('7 iPhone Settings You Need To Turn Off NOW (2024)');
    expect(Array.isArray(r.variants)).toBe(true);
    expect(r.variants).toHaveLength(DEFAULT_TARGET_LANGUAGES.length);

    const langs = r.variants.map(v => v.language);
    for (const l of DEFAULT_TARGET_LANGUAGES) expect(langs).toContain(l);

    const es = r.variants.find(v => v.language === 'es');
    expect(es.languageName).toBeTruthy();
    expect(es.title).toMatch(/^7 /);
    expect(es.title).toMatch(/iPhone/);
    expect(es.title.toUpperCase()).toContain('AHORA');
  });

  test('supports custom targetLanguages and de-dupes/filters unknown', () => {
    const r = translateTitleVariants({
      title: 'How to Build a SECRET Underground Bunker (Must See)',
      targetLanguages: ['de', 'xx', 'de', 'fr']
    });
    expect(r.variants).toHaveLength(2);
    expect(r.variants.map(v => v.language).sort()).toEqual(['de', 'fr']);
  });

  test('preserveStyle=false produces a result but is more neutral', () => {
    const hype = translateTitleVariants({
      title: "I Tried Living on $1 for 24 Hours - HERE'S WHAT HAPPENED",
      targetLanguages: ['es'],
      preserveStyle: true
    });
    const neutral = translateTitleVariants({
      title: "I Tried Living on $1 for 24 Hours - HERE'S WHAT HAPPENED",
      targetLanguages: ['es'],
      preserveStyle: false
    });

    expect(hype.variants[0].title).toBeTruthy();
    expect(neutral.variants[0].title).toBeTruthy();
    // Both should translate the phrase; hype may be punchier in notes.
    expect(hype.variants[0].title.toLowerCase()).toContain('pasó');
    expect(neutral.variants[0].title.toLowerCase()).toContain('pasó');
    expect(hype.variants[0].notes).not.toEqual(neutral.variants[0].notes);
  });
});
