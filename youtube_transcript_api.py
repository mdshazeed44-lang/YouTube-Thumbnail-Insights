class TranscriptsDisabled(Exception):
    pass

class YouTubeTranscriptApi:
    @staticmethod
    def get_transcript(video_id, languages=None):
        raise TranscriptsDisabled('no transcripts')

    @staticmethod
    def list_transcripts(video_id):
        raise TranscriptsDisabled('no transcripts')
