const express = require('express');
const generateTitlesRouter = require('./routes/api/generateTitles');
const abTitlesRouter = require('./routes/api/abTitles');
const winningFormatsRouter = require('./routes/api/winning-formats');
const fullAuditRouter = require('./routes/api/full-audit');
const analyzeHookRouter = require('./routes/api/analyze-hook');
const optimizeTitleRouter = require('./routes/api/optimize-title');
const viralPredictRouter = require('./routes/api/viral-predict');
const nicheRouter = require('./routes/api/niche');

const app = express();

// attach helpers the tests expect (scoreTitle stub if available)
try {
  const titleGen = require('./titleGenerator');
  if (typeof titleGen.scoreTitleHeuristic === 'function') {
    app.locals.scoreTitle = titleGen.scoreTitleHeuristic;
  }
} catch (e) {
  // ignore - not critical for tests
}

// mount routes
app.use('/', generateTitlesRouter);
app.use('/', abTitlesRouter);
app.use('/', winningFormatsRouter);
app.use('/', fullAuditRouter);
app.use('/', analyzeHookRouter);
app.use('/', optimizeTitleRouter);
app.use('/', viralPredictRouter);
app.use('/', nicheRouter);

module.exports = app;
