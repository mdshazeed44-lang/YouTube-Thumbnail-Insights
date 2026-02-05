// Curated list of high-performing hook patterns (opening-focused)
// Used by hookAnalyzer for suggestions and references.

module.exports = {
  strongestHooks: [
    {
      key: 'personal_experiment',
      pattern: 'I Tried <thing> for <time> (Here\'s What Happened)',
      examples: [
        'I Tried Waking Up at 5AM for 30 Days',
        'I Lived on $5 a Day for a Week'
      ]
    },
    {
      key: 'question_why',
      pattern: 'Why <audience> <problem>?',
      examples: [
        'Why Most Beginners Quit Too Soon',
        'Why Your Videos Aren\'t Getting Views'
      ]
    },
    {
      key: 'curiosity_truth',
      pattern: 'The Truth About <thing>',
      examples: [
        'The Truth About Viral Shorts',
        'The Truth About Building Muscle'
      ]
    },
    {
      key: 'curiosity_gap',
      pattern: 'This <thing> Changed Everything',
      examples: [
        'This One Setting Changed Everything',
        'This Habit Changed My Life'
      ]
    },
    {
      key: 'contrarian_stop',
      pattern: 'Stop Doing <common thing>',
      examples: [
        'Stop Editing Like This',
        'Stop Buying Cheap Microphones'
      ]
    },
    {
      key: 'listicle',
      pattern: '<number> <things/ways/tips> to <result>',
      examples: [
        '7 Ways to Get More Views in 2026',
        '5 Mistakes Killing Your CTR'
      ]
    },
    {
      key: 'how_to',
      pattern: 'How to <result> (Fast / Without <pain>)',
      examples: [
        'How to Write Better Titles (In 10 Minutes)',
        'How to Film Better Videos Without a Camera'
      ]
    }
  ]
};
