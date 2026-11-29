import json
import struct
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'engine'))
import app


class RecoveryTests(unittest.TestCase):
    def test_offline_picker_lists_complete_sessions_and_supported_slot_names(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(app, 'DATA', Path(folder)):
            sessions = app.DATA / 'consoles/0123456789AB/sessions'
            session = sessions / '20261125-175836'
            (sessions / '20261126-120000/dec').mkdir(parents=True)
            (session / 'orig').mkdir(parents=True)
            for name in ('SARC0004', 'SARC12345', 'memory.dat'):
                dirname = 'sdimg_sce_sdmemory' if name == 'memory.dat' else 'sdimg_SAVEDATA' + name
                slot = session / 'dec' / dirname
                slot.mkdir(parents=True)
                (slot / name).touch()
            self.assertEqual(app.offline_backups(), {'0123456789AB/20261125-175836': session})
            self.assertEqual(app.backup_slots(session), {'SARC0004': '', 'memory.dat': ''})

    def test_offline_endpoints_remain_private_with_lan_enabled(self):
        from types import SimpleNamespace
        import ipaddress
        request = SimpleNamespace(client_address=('192.0.2.2', 9999), headers={'Host': 'localhost'})
        with patch.object(app, 'ALLOW_NETS', [ipaddress.ip_network('0.0.0.0/0')]):
            for path in ('/api/local-file', '/api/local-open?name=SARC0004', '/api/open-history',
                         '/api/offline-backups', '/api/open-backup-slot', '/api/recover-slot'):
                request.path = path
                self.assertFalse(app.H._local_only(request))
            request.path = '/api/state'
            self.assertTrue(app.H._local_only(request))
            request.path = '/api/offline-backups'
            request.client_address = ('127.0.0.1', 9999)
            self.assertTrue(app.H._local_only(request))

    def test_recovery_keeps_the_source_download_date(self):
        original = Path('sessions/20261125-175836')
        recovery = original / 'recoveries/1234'
        self.assertEqual(app.source_snapshot(original), original)
        self.assertEqual(app.source_snapshot(recovery), original)

    def test_reject_truncation_bad_sections_and_version(self):
        ids = (app.money.SEC_INV, app.money.SEC_STAT, app.money.SEC_LEDGER)
        offset = 16 + 20 * len(ids)
        header = struct.pack('<4sIII', b'JSAV', 3, 3, 0)
        index = b''.join(struct.pack('<IIIII', key, 0, 0, offset + 2*i, 2) for i, key in enumerate(ids))
        good = header + index + b'{}{}{}' + b']\r\n}'
        duplicate = bytearray(good)
        struct.pack_into('<I', duplicate, 36, ids[0])
        overlap = bytearray(good)
        struct.pack_into('<I', overlap, 48, offset)
        with patch.object(app.money, 'scan'):
            app.validate_recovery(good, good)
            for bad in (good[:-1], good[:20], good + b'junk', good.replace(b'{}', b'!!'), duplicate, overlap,
                        good[:4] + b'XXXX' + good[8:]):
                with self.subTest(length=len(bad)), self.assertRaises(app.Fail) as failure:
                    app.validate_recovery(bytes(bad), good)
                self.assertEqual(failure.exception.code, 'invalid_recovery_file')

    def test_preflight_checks_hidden_files_and_original_sizes(self):
        with tempfile.TemporaryDirectory() as folder:
            sess = Path(folder)
            live = sess / 'lib/Saves/user/title'
            meta = sess / 'lib/Transfer-Metadata'
            orig = sess / 'orig'
            for path in (live, meta, orig):
                path.mkdir(parents=True)
            names = ('sdimg_SAVEDATASARC0000', 'sdimg_SAVEDATAPlayer')
            for name in names:
                (live / name).write_bytes(b'abc')
                (orig / name).write_bytes(b'abc')
            records = [{'file': name, 'size': 3, 'sha256': app.backup_digest(live / name)} for name in names]
            (meta / 'manifest.json').write_text(json.dumps({'4': {'files': records}}))
            def ready():
                return app.backup_ready(sess, 'user', 'title', 4)
            self.assertTrue(ready())
            (orig / names[1]).write_bytes(b'x')
            self.assertFalse(ready())
            (orig / 'sizes.json').write_text(json.dumps({names[0]: 3, names[1]: 1}))
            self.assertFalse(ready())
            (orig / 'hashes.json').write_text(json.dumps({name: app.backup_digest(orig / name) for name in names}))
            self.assertTrue(ready())
            with patch.object(app, 'poll_digest', return_value=records[0]['sha256']):
                (live / names[1]).write_bytes(b'bad')
                self.assertFalse(ready())
            self.assertFalse(ready())
            (live / names[1]).unlink()
            self.assertFalse(ready())
