const { predictCTR, getSupportedNiches, CTR_FACTORS, BASE_CTR } = require('../server/ctrPredictor');

describe('CTR Predictor', () => {
  describe('predictCTR', () => {
    test('returns required fields', () => {
      const result = predictCTR('Test title');
      
      expect(result).toHaveProperty('title');
      expect(result).toHaveProperty('predictedCTR');
      expect(result).toHaveProperty('predictedCTR.low');
      expect(result).toHaveProperty('predictedCTR.mid');
      expect(result).toHaveProperty('predictedCTR.high');
      expect(result).toHaveProperty('confidence');
      expect(result).toHaveProperty('rating');
      expect(result).toHaveProperty('factors');
      expect(result).toHaveProperty('suggestions');
      expect(result).toHaveProperty('benchmarks');
    });

    test('throws on empty title', () => {
      expect(() => predictCTR('')).toThrow();
      expect(() => predictCTR(null)).toThrow();
      expect(() => predictCTR(undefined)).toThrow();
    });

    test('base CTR without patterns is around 3.5%', () => {
      // Plain title with no special patterns
      const result = predictCTR('Regular Video Content');
      
      expect(result.predictedCTR.mid).toBeGreaterThanOrEqual(2.5);
      expect(result.predictedCTR.mid).toBeLessThanOrEqual(4.5);
    });

    test('question format adds +0.8% boost', () => {
      const withQuestion = predictCTR('Why Does This Work?');
      const withoutQuestion = predictCTR('This Works Great');
      
      const questionFactor = withQuestion.factors.find(f => f.id === 'question');
      expect(questionFactor.matched).toBe(true);
      expect(questionFactor.boost).toBe(0.8);
      
      // CTR should be higher with question
      expect(withQuestion.predictedCTR.mid).toBeGreaterThan(withoutQuestion.predictedCTR.mid);
    });

    test('numbers/lists adds +0.5% boost', () => {
      const withNumbers = predictCTR('7 Tips for Better Results');
      const numbersFactor = withNumbers.factors.find(f => f.id === 'numbersLists');
      
      expect(numbersFactor.matched).toBe(true);
      expect(numbersFactor.boost).toBe(0.5);
    });

    test('curiosity gap adds +1.2% boost', () => {
      const withCuriosity = predictCTR('The Truth About What Nobody Tells You');
      const curiosityFactor = withCuriosity.factors.find(f => f.id === 'curiosityGap');
      
      expect(curiosityFactor.matched).toBe(true);
      expect(curiosityFactor.boost).toBe(1.2);
    });

    test('emotional triggers adds +0.6% boost', () => {
      const withEmotion = predictCTR('This Incredible Discovery Will Shock You');
      const emotionFactor = withEmotion.factors.find(f => f.id === 'emotionalTriggers');
      
      expect(emotionFactor.matched).toBe(true);
      expect(emotionFactor.boost).toBe(0.6);
    });

    test('brackets adds +0.4% boost', () => {
      const withBrackets = predictCTR('Secret Method [REVEALED]');
      const bracketsFactor = withBrackets.factors.find(f => f.id === 'brackets');
      
      expect(bracketsFactor.matched).toBe(true);
      expect(bracketsFactor.boost).toBe(0.4);
    });

    test('optimal length (45-60 chars) adds +0.3% boost', () => {
      // Title with exactly 50 characters
      const optimalTitle = predictCTR('This Is An Optimally Sized Title For YouTube Test');
      expect(optimalTitle.title.length).toBeGreaterThanOrEqual(45);
      expect(optimalTitle.title.length).toBeLessThanOrEqual(60);
      
      const lengthFactor = optimalTitle.factors.find(f => f.id === 'optimalLength');
      expect(lengthFactor.matched).toBe(true);
      expect(lengthFactor.boost).toBe(0.3);
    });

    test('personalization (You/Your) adds +0.5% boost', () => {
      const withPersonal = predictCTR('How You Can Transform Your Life Today');
      const personalFactor = withPersonal.factors.find(f => f.id === 'personalization');
      
      expect(personalFactor.matched).toBe(true);
      expect(personalFactor.boost).toBe(0.5);
    });

    test('multiple factors stack for higher CTR', () => {
      // Title with multiple factors: question, numbers, curiosity, personalization
      const optimized = predictCTR('Why You Need These 5 Secrets Nobody Tells You?');
      const plain = predictCTR('Regular Content Video');
      
      expect(optimized.predictedCTR.mid).toBeGreaterThan(plain.predictedCTR.mid);
      expect(optimized.meta.factorsMatched).toBeGreaterThanOrEqual(3);
    });

    test('penalizes very long titles', () => {
      const longTitle = 'a'.repeat(75);
      const result = predictCTR(longTitle);
      
      const penalty = result.penalties.find(p => p.id === 'tooLong');
      expect(penalty).toBeDefined();
    });

    test('penalizes very short titles', () => {
      const result = predictCTR('Short');
      
      const penalty = result.penalties.find(p => p.id === 'tooShort');
      expect(penalty).toBeDefined();
    });

    test('penalizes excessive caps', () => {
      const result = predictCTR('THIS IS ALL CAPS SPAMMY TITLE');
      
      const penalty = result.penalties.find(p => p.id === 'allCaps');
      expect(penalty).toBeDefined();
    });

    test('generates improvement suggestions', () => {
      const result = predictCTR('Basic video about something');
      
      expect(result.suggestions.length).toBeGreaterThan(0);
      expect(result.suggestions[0]).toHaveProperty('text');
      expect(result.suggestions[0]).toHaveProperty('potentialBoost');
    });

    test('calculates potential CTR with improvements', () => {
      const result = predictCTR('Plain video title');
      
      expect(result.potential).toHaveProperty('ctr');
      expect(result.potential).toHaveProperty('improvement');
      expect(result.potential.ctr).toBeGreaterThanOrEqual(result.predictedCTR.mid);
    });

    test('CTR is clamped between 1.0 and 15.0', () => {
      // Even with all penalties
      const terrible = predictCTR('x');
      expect(terrible.predictedCTR.mid).toBeGreaterThanOrEqual(1.0);
      
      // Even with all boosts
      const amazing = predictCTR('Why You Need These 7 Incredible Secrets Nobody Tells You [REVEALED]?');
      expect(amazing.predictedCTR.mid).toBeLessThanOrEqual(15.0);
    });

    test('confidence levels work correctly', () => {
      // Few factors = low confidence
      const lowConf = predictCTR('Regular video');
      expect(['low', 'medium']).toContain(lowConf.confidence);
      
      // Many factors = higher confidence
      const highConf = predictCTR('Why You Need These 7 Amazing Secrets [REVEALED]?');
      expect(highConf.meta.factorsMatched).toBeGreaterThanOrEqual(3);
    });

    test('rating tiers are assigned correctly', () => {
      // Hard to guarantee exact ratings, but structure should be correct
      const result = predictCTR('Test title');
      
      expect(result.rating).toHaveProperty('label');
      expect(result.rating).toHaveProperty('tier');
      expect(result.rating).toHaveProperty('emoji');
      expect(['below', 'average', 'good', 'excellent', 'viral']).toContain(result.rating.tier);
    });
  });

  describe('niche support', () => {
    test('accepts niche parameter', () => {
      const result = predictCTR('Gaming Video Title', { niche: 'gaming' });
      
      expect(result.niche.detected).toBe('Gaming');
      expect(result.niche.baseline).toBe(5.2);
    });

    test('different niches have different baselines', () => {
      const gaming = predictCTR('Test Title', { niche: 'gaming' });
      const finance = predictCTR('Test Title', { niche: 'finance' });
      
      // Gaming has higher baseline (5.2) than finance (3.0)
      expect(gaming.predictedCTR.mid).toBeGreaterThan(finance.predictedCTR.mid);
    });

    test('unknown niche falls back to default', () => {
      const result = predictCTR('Test Title', { niche: 'unknown_niche_xyz' });
      
      expect(result.niche.detected).toBe('General');
      expect(result.niche.baseline).toBe(BASE_CTR);
    });
  });

  describe('getSupportedNiches', () => {
    test('returns array of niches', () => {
      const niches = getSupportedNiches();
      
      expect(Array.isArray(niches)).toBe(true);
      expect(niches.length).toBeGreaterThan(0);
    });

    test('each niche has required fields', () => {
      const niches = getSupportedNiches();
      
      niches.forEach(niche => {
        expect(niche).toHaveProperty('id');
        expect(niche).toHaveProperty('name');
        expect(niche).toHaveProperty('baseline');
        expect(typeof niche.baseline).toBe('number');
      });
    });

    test('does not include default in list', () => {
      const niches = getSupportedNiches();
      const ids = niches.map(n => n.id);
      
      expect(ids).not.toContain('default');
    });
  });

  describe('pattern matching accuracy', () => {
    test('question patterns', () => {
      const questions = [
        'Why does this work?',
        'What happened next?',
        'How to do this?',
        'Can you believe it?',
        'Is this real?'
      ];
      
      questions.forEach(title => {
        const result = predictCTR(title);
        const factor = result.factors.find(f => f.id === 'question');
        expect(factor.matched).toBe(true);
      });
    });

    test('curiosity gap patterns', () => {
      const curiosityTitles = [
        'The Truth About Success',
        'What Nobody Tells You About Money',
        'I Discovered Something Amazing',
        "Here's What Happened",
        'The Real Reason Why'
      ];
      
      curiosityTitles.forEach(title => {
        const result = predictCTR(title);
        const factor = result.factors.find(f => f.id === 'curiosityGap');
        expect(factor.matched).toBe(true);
      });
    });

    test('number patterns', () => {
      const numberTitles = [
        '10 Ways to Improve',
        'Top 5 Mistakes',
        '7 Tips for Success',
        '3 Secrets You Need'
      ];
      
      numberTitles.forEach(title => {
        const result = predictCTR(title);
        const factor = result.factors.find(f => f.id === 'numbersLists');
        expect(factor.matched).toBe(true);
      });
    });
  });
});
