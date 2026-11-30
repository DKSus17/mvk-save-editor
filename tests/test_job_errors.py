"""How a job that fails ends (pull request #38): an unexpected error leaves its whole traceback in the job log,
scrubbed as every log entry is."""
import sys
import time
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'engine'))
import app


def run_job(fn, kind='patch'):
    """Start a job that runs fn and wait for it to end: app.JOB as it ended."""
    app.start_job(kind, fn)
    deadline = time.time() + 10
    while app.JOB['status'] == 'running' and time.time() < deadline:
        time.sleep(0.01)
    return app.JOB


class FullTraceback(unittest.TestCase):
    def test_every_frame_and_the_whole_text_scrubbed(self):
        where = str(app.DATA / 'consoles' / 'C0151B94DE35' / 'sessions')
        text = 'cannot read %s/x %s' % (where, 'y' * 700)

        def frame(n):                   # two lines in turn: a traceback shortens a line repeated more than three times
            if n == 0:
                raise ValueError(text)
            if n % 2:
                frame(n - 1)
            else:
                frame(n - 1)
        with patch.dict(app.JOB), patch.object(app, 'kill_proc'):
            job = run_job(lambda: frame(30))
            entry = job['log'][-1]['m']
            self.assertEqual((job['status'], job['error']['code']), ('error', 'internal'))
        self.assertTrue(entry.startswith('Traceback (most recent call last):'), entry[:80])
        self.assertEqual(entry.count(', in frame'), 31)                    # every frame, the first one too
        self.assertTrue(entry.endswith('cannot read <data>/consoles/<console>/sessions/x ' + 'y' * 700), entry[-80:])
        self.assertNotIn(str(app.DATA), entry)
        if len(app.HOME) > 3:
            self.assertNotIn(app.HOME, entry)

    def test_a_very_long_text_is_cut(self):
        with patch.dict(app.JOB), patch.object(app, 'kill_proc'):
            job = run_job(lambda: (_ for _ in ()).throw(ValueError('z' * 50000)))
            entry = job['log'][-1]['m']
        self.assertIn('Traceback (most recent call last):', entry)
        self.assertLess(len(entry), app.TRACE_PART + 1000)
        self.assertTrue(entry.endswith('z…'))


if __name__ == '__main__':
    unittest.main()
