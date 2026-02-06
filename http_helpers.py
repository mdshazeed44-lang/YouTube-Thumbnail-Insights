class Response:
    def __init__(self, status_code=200, text='', json_data=None):
        self.status_code = status_code
        self.text = text
        self._json = json_data
    def json(self):
        return self._json

def get(url, timeout=10):
    return Response(404, '')
