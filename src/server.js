const express = require('express');
const generateTitlesRouter = require('./routes/api/generateTitles');
const abTitlesRouter = require('./routes/api/abTitles');
const winningFormatsRouter = require('./routes/api/winning-formats');
const fullAuditRouter = require('./routes/api/full-audit');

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

module.exports = app;
