class TranscriptsDisabledError extends Error {
  constructor(message) {
    super(message);
    this.name = 'TranscriptsDisabledError';
  }
}

module.exports = { TranscriptsDisabledError };
