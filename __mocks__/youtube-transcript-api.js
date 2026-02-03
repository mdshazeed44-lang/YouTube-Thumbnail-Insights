class TranscriptsDisabledError extends Error {
  constructor(message = 'Transcripts disabled') {
    super(message);
    this.name = 'TranscriptsDisabledError';
  }
}

module.exports = {
  TranscriptsDisabledError,
  // default export mimic: fetch as a function that throws by default so tests opt-in
  getTranscript: async function () {
    throw new TranscriptsDisabledError();
  }
};
