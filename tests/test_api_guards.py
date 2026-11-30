"""Requests the local API turns down before doing anything (pull request #38): saving several saves in one job needs
the GarlicSaves sign-in, as saving one does."""
import email.message
import io
import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'engine'))
import app

CONSOLE = {'hostId': 'C0151B94DE35', 'host': '192.0.2.10', 'name': 'PS5', 'firmware': '14230000'}
SLOT = 'sdimg_SAVEDATASARC0001'


def request(method, path, body=None):
    """A request to the app's handler, without a server, from this computer: (HTTP status, answer)."""
    data = json.dumps(body or {}).encode() if method == 'POST' else b''
    h = app.H.__new__(app.H)
    h.client_address, h.path, h.command, h.request_version = ('127.0.0.1', 50000), path, method, 'HTTP/1.1'
    h.requestline = '%s %s HTTP/1.1' % (method, path)
    h.headers = email.message.Message()
    h.headers['Host'] = 'localhost'
    if method == 'POST':
        h.headers['Content-Type'], h.headers['Content-Length'] = 'application/json', str(len(data))
    h.rfile, h.wfile = io.BytesIO(data), io.BytesIO()
    (h.do_POST if method == 'POST' else h.do_GET)()
    head, _, answer = h.wfile.getvalue().partition(b'\r\n\r\n')
    return int(head.split()[1]), json.loads(answer)


class SignIn(unittest.TestCase):
    OPEN = {'console': CONSOLE, 'session': '/nowhere', 'selectionId': 'a' * 24, 'localEdit': False,
            'slots': [{'file': SLOT, 'inner': 'SARC0001', 'dir': '/nowhere', 'modified': False}]}

    def test_saving_several_saves_needs_the_sign_in(self):
        self.assertIn('/api/patch-many', app.NEEDS_SIGNIN)
        with patch.dict(app.STATE, self.OPEN), patch.object(app.G, 'key', None), patch.object(app, 'start_job') as start:
            self.assertEqual(request('POST', '/api/patch-many', {'items': [{'slot': SLOT, 'money': []}]}),
                             (409, {'error': 'not_signed_in', 'detail': ''}))
            self.assertEqual(request('POST', '/api/patch', {'slot': SLOT, 'money': []})[1]['error'], 'not_signed_in')
        start.assert_not_called()

    def test_signed_in_it_starts(self):
        with patch.dict(app.STATE, self.OPEN), patch.object(app.G, 'key', 'k' * 32), \
                patch.object(app, 'start_job', return_value=7) as start:
            self.assertEqual(request('POST', '/api/patch-many', {'items': [{'slot': SLOT, 'money': []}]}), (200, {'job': 7}))
        start.assert_called_once()


if __name__ == '__main__':
    unittest.main()
