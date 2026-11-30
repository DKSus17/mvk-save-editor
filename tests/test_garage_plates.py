"""Plates in the Garage (engine/garage.py; built on NexusRisen's pull request #38 and HelloMoon-1's pull request #41):
the record layout every game-written record has, the plate TLV and its two forms, the placeholder the game writes when
it holds no plate, the plates a player may write, a donor record with another plate, and the in-place change of a
record's plate and CRC-32. Synthetic records only: the real saves are checked by the dev test."""
import json
import pathlib
import struct
import sys
import zlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))  # synth.py, when run on its own

import unittest

import synth
import featurelib as fl
import garage
import garagedata as gd

M32 = 0xffffffff


def record(plate=b'EN4  76T', street=False, words=(0x11111111, 0x22222222), end=0x00a10000, spec='chavosxs'):
    """A vehicle record in the game's layout: header, the parts words, the plate TLV alone (the garage form) or tags 2-9
    (the street form, tags 3, 4 and 5 flagged as the game writes them), and the end marker."""
    body = bytearray(42 + 4 * len(words))
    struct.pack_into('<IIII', body, 4, 0, 10, 1, garage.J(spec + '_base_spec'))
    struct.pack_into('<I', body, 20, garage.J(spec))
    struct.pack_into('<HHHH', body, 24, 0x1234, 1, 0, 4 * len(words) + 4)
    struct.pack_into('<H', body, 38, len(words))
    for i, w in enumerate(words):
        struct.pack_into('<I', body, 42 + 4 * i, w)
    tags = [(7, plate)] if not street else [(t, plate if t == 7 else bytes(4 * t)) for t in range(2, 10)]
    for t, data in tags:
        body += struct.pack('<III', t, len(data), int(t in (3, 4, 5))) + data
    body += struct.pack('<III', M32, end, 0)
    struct.pack_into('<I', body, 0, len(body))
    return bytes(body)


def section(recs):
    """A Vehicles section (7e56d644) holding these records, compact as the game writes it."""
    rows = [{garage.K_REC_ID: rid, garage.K_REC_VER: 1, garage.K_REC_CRC: crc, garage.K_REC_BYTES: {'$content': 'char_array', '$data': list(raw)}}
            for rid, crc, raw in recs]
    return synth.code_section(garage.SEC_VEH, {garage.K_RECORDS: rows})


class Layout(unittest.TestCase):
    def test_garage_and_street_forms(self):
        raw = record()
        self.assertEqual(garage.record_tlvs(raw), [(7, 42 + 8 + 12, 8, 0)])
        self.assertEqual(garage.record_plate(raw), ('garage', 62, b'EN4  76T'))
        form, off, p = garage.record_plate(record(street=True))
        self.assertEqual((form, p), ('street', b'EN4  76T'))

    def test_other_layouts_are_not_read(self):
        raw = record()
        self.assertIsNone(garage.record_tlvs(raw[:4] + struct.pack('<I', 1) + raw[8:]))      # 0, 10, 1 after the length
        self.assertIsNone(garage.record_tlvs(struct.pack('<I', len(raw) + 4) + raw[4:] + bytes(4)))   # bytes after the end
        self.assertIsNone(garage.record_tlvs(raw[:-12]))                                       # no end marker
        self.assertIsNone(garage.record_tlvs(raw[:-4] + struct.pack('<I', 1)))                 # the end marker's last word 1
        bad = bytearray(raw)
        struct.pack_into('<I', bad, 50, 12)                                                    # tag 12
        self.assertIsNone(garage.record_tlvs(bytes(bad)))
        bad = bytearray(raw)
        struct.pack_into('<I', bad, 54, 900)                                                   # a TLV past the end
        self.assertIsNone(garage.record_tlvs(bytes(bad)))
        two = record(plate=b'EN4  76T' * 2)                                                    # a 16-byte plate TLV
        self.assertIsNone(garage.record_plate(two))


class Plates(unittest.TestCase):
    def test_text_of_the_bytes(self):
        self.assertEqual(garage.plate_text(b'EN4  76T'), 'EN4  76T')
        self.assertEqual(garage.plate_text(b'J26 4B7 '), 'J26 4B7')
        self.assertEqual(garage.plate_text(b'VBFIGHTR'), 'VBFIGHTR')
        for b8 in (b'BOB  RU\0', b'BOB  RU ', b'        ', b'\0' * 8, b'ab   cd ', b'A-B     '):
            self.assertIsNone(garage.plate_text(b8), b8)

    def test_what_a_player_may_write(self):
        for t, b8 in (('A', b'A       '), ('J26 4B7', b'J26 4B7 '), ('BN8  21X', b'BN8  21X'), ('ABCDEFGH', b'ABCDEFGH'), ('0', b'0       ')):
            self.assertEqual(garage.plate_bytes(t), b8)
        for t in ('', ' ', ' A', 'A ', 'a', 'ABCDEFGHI', 'A-B', 'A.B', 'ÄB', 'BOB  RU', 7, None, b'AB'):
            with self.assertRaises(fl.FeatureError) as e:
                garage.plate_bytes(t)
            self.assertEqual(str(e.exception), 'bad_plate')

    def test_every_donor_takes_a_plate(self):
        donors = list(gd.DONORS.values()) + [e['donor'] for e in gd.EDITION_CARS.values() if e['donor']]
        self.assertEqual(len(donors), 56)
        for d in donors:
            raw0, crc0 = garage._donor_raw(d)
            self.assertEqual((raw0, crc0), (bytes.fromhex(d['hex']), d['crc']))
            form, off, p = garage.record_plate(raw0)
            self.assertEqual((form, p), ('garage', b'SGARAGE '))
            raw, crc = garage._donor_raw(d, b'LUCIA 1 ')
            self.assertEqual(raw, raw0[:off] + b'LUCIA 1 ' + raw0[off + 8:])
            self.assertEqual(crc, zlib.crc32(raw))


class InPlace(unittest.TestCase):
    def test_only_the_plate_and_the_crc_change(self):
        a, c = record(), record(plate=b'N9C  T4M', words=(5, 6, 7))
        signed = next(r for r in (record(plate=b'TH3  0VH', end=e) for e in range(64)) if zlib.crc32(r) & 0x80000000)   # written signed: negative
        recs = [(0x958e300a, zlib.crc32(a), a), (0x11111111, zlib.crc32(c), c), (0x22222222, garage._s32(zlib.crc32(signed)), signed)]
        t = section(recs)
        old = fl.payload(t, garage.SEC_VEH)[garage.K_RECORDS]
        plan = [{'index': 0, 'offset': 62, 'old': b'EN4  76T', 'new': b'LUCIA 1 '},
                {'index': 2, 'offset': 62, 'old': b'TH3  0VH', 'new': b'VVC 55  '}]
        t2 = garage._write_plates(t, old, plan)
        new = fl.payload(t2, garage.SEC_VEH)[garage.K_RECORDS]
        self.assertEqual(new[1], old[1])
        for p, (rid, crc, raw) in zip(plan, (recs[0], recs[2])):
            r = new[p['index']]
            b = bytes(r[garage.K_REC_BYTES]['$data'])
            self.assertEqual(b, raw[:62] + p['new'] + raw[70:])
            self.assertEqual(r[garage.K_REC_CRC] & M32, zlib.crc32(b))
            self.assertEqual(r[garage.K_REC_ID], rid)
        self.assertGreaterEqual(new[0][garage.K_REC_CRC], 0)               # unsigned, as the game writes it
        self.assertLess(old[2][garage.K_REC_CRC], 0)                        # a CRC a save writes signed stays signed
        self.assertEqual(new[2][garage.K_REC_CRC], garage._s32(zlib.crc32(bytes(new[2][garage.K_REC_BYTES]['$data']))))
        rest = lambda x: x.replace(b' ', b'')
        self.assertEqual(len(rest(t2)) - len(rest(t)), len(str(new[0][garage.K_REC_CRC])) - len(str(old[0][garage.K_REC_CRC]))
                         + len(str(new[2][garage.K_REC_CRC])) - len(str(old[2][garage.K_REC_CRC]))
                         + sum(len(str(x)) for x in b'LUCIA 1 VVC 55  ') - sum(len(str(x)) for x in b'EN4  76TTH3  0VH'))
        json.loads(t2)

    def test_a_changed_record_is_refused(self):
        a = record()
        t = section([(1, zlib.crc32(a), a)])
        old = fl.payload(t, garage.SEC_VEH)[garage.K_RECORDS]
        with self.assertRaises(fl.FeatureError) as e:
            garage._write_plates(t, old, [{'index': 0, 'offset': 62, 'old': b'XXXXXXXX', 'new': b'LUCIA 1 '}])
        self.assertEqual(str(e.exception), 'verify_failed')


if __name__ == '__main__':
    unittest.main()
