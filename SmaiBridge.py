"""Local Android port of SMAI's face_recognition frame processing."""
import io, json
from http.server import BaseHTTPRequestHandler, HTTPServer
import face_recognition as faces
import numpy as np
from PIL import Image

class Frames(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        if (self.headers.get('Host') != '127.0.0.1:18768' or self.path != '/frame'
                or self.headers.get('X-Mirror') != 'SMAI' or self.headers.get('Origin')):
            return self.send_error(403)
        try:
            size = int(self.headers['Content-Length'])
            if not 0 < size <= 900000:
                raise ValueError()
            with Image.open(io.BytesIO(self.rfile.read(size)), formats=['JPEG']) as img:
                if img.width * img.height > 2000000:
                    raise ValueError()
                img.thumbnail((640,480))
                rgb = np.array(img.convert('RGB'))
            boxes = faces.face_locations(rgb, number_of_times_to_upsample=1)
            result = [{'descriptor':v.tolist()} for v in faces.face_encodings(rgb, boxes[:2])]
            data = json.dumps(result).encode()
        except Exception:
            return self.send_error(422)
        self.send_response(200)
        self.send_header('Content-Type','application/json')
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        self.wfile.write(data)

if __name__ == '__main__':
    HTTPServer(('127.0.0.1',18768), Frames).serve_forever()
