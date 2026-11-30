"""What a save's edits changed survives a restart (pull request #38): saving edits keeps the save's change list in
mod/<file>.changes.json next to its mod/<file>.edits.json, a restored session reads both, and putting the original back
removes both."""
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'engine'))
import app
from test_recovery import CONSOLE, OWNER, SLOT, TITLE, make_session, stamp

EDITS = {'money': [{'inv': 0, 'idx': 7, 'value': 5000, 'newValue': 6000}], 'ammo': [], 'stats': []}
CHANGES = [{'kind': 'cash', 'from': 5000, 'to': 6000}]


def opened(sess, slots):
    """app.STATE with the download sess open (its PS5, account, title and entry as make_session makes them)."""
    return {'console': CONSOLE, 'session': str(sess), 'selectionId': 's' * 24, 'user': {'id': OWNER, 'name': 'Player'},
            'title': TITLE, 'entryId': 111, 'slots': slots, 'localEdit': False, 'readyToUpload': False}


class ChangesKept(unittest.TestCase):
    def test_saving_keeps_the_changes_next_to_the_edits(self):
        with tempfile.TemporaryDirectory() as folder:
            sess = Path(folder) / stamp(60)
            make_session(sess)
            slot = {'file': SLOT, 'inner': 'SARC0001', 'dir': str(sess / 'dec' / SLOT), 'modified': False,
                    'changes': [], 'applied': None, 'account': 'a' * 16}
            log = [{'what': 'money', 'kind': 'cash', 'from': 5000, 'to': 6000}, {'what': 'stat_cash'}]
            with patch.dict(app.STATE, opened(sess, [slot])), patch.dict(app.JOB), patch.object(app, 'stage'), \
                    patch.object(app.savedit, 'apply', return_value=(b'JSAV edited', log)), \
                    patch.object(app, 'encrypt_and_import'):
                app.job_patch(SLOT, EDITS)
            self.assertEqual(json.loads((sess / 'mod' / (SLOT + '.edits.json')).read_text('utf-8')), EDITS)
            self.assertEqual(json.loads((sess / 'mod' / (SLOT + '.changes.json')).read_text('utf-8')), CHANGES)
            self.assertEqual((slot['modified'], slot['applied'], slot['changes']), (True, EDITS, CHANGES))

    def restored(self, changes_file):
        """The slot restore_session gives back for a download whose save was edited before a restart."""
        with tempfile.TemporaryDirectory() as folder, patch.object(app, 'DATA', Path(folder)), \
                patch.dict(app.STATE, {'console': CONSOLE, 'session': None, 'localEdit': False}), patch.dict(app.JOB), \
                patch.object(app, 'damaged', return_value=None), \
                patch.object(app, 'read_slot', side_effect=lambda name, top: {'file': name, 'inner': 'SARC0001', 'dir': str(top),
                                                                              'modified': False, 'changes': [], 'applied': None}):
            name = stamp(60)
            sess = Path(folder) / 'consoles' / CONSOLE['hostId'] / 'sessions' / name
            make_session(sess)
            (sess / 'lib' / 'Saves' / OWNER / TITLE / SLOT).write_bytes(b'edited')       # the library holds the edited save
            (sess / 'mod').mkdir()
            (sess / 'mod' / (SLOT + '.edits.json')).write_text(json.dumps(EDITS), 'utf-8')
            if changes_file is not None:
                (sess / 'mod' / (SLOT + '.changes.json')).write_text(changes_file, 'utf-8')
            self.assertTrue(app.restore_session(name))
            return app.STATE['slots'][0]

    def test_a_restart_brings_the_changes_back(self):
        s = self.restored(json.dumps(CHANGES))
        self.assertEqual((s['modified'], s['applied'], s['changes']), (True, EDITS, CHANGES))

    def test_without_a_readable_list_the_changes_are_empty(self):
        for broken in (None, '{not json', '{"kind": "cash"}'):
            s = self.restored(broken)
            self.assertEqual((s['applied'], s['changes']), (EDITS, []), broken)


if __name__ == '__main__':
    unittest.main()
