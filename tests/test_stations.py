from copy import deepcopy
import json
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from stations import guides
from collect import validate_against_previous


class Stations(unittest.TestCase):
    def test_refresh_accepts_unchanged_chart_but_rejects_incomplete_coverage(self):
        saved = json.loads((ROOT / 'web/data/route.json').read_text())
        new = deepcopy(saved)
        new['retrieved_at'] = '2030-01-01'
        validate_against_previous(new, saved)
        incomplete = deepcopy(new)
        incomplete['stops'].pop()
        with self.assertRaisesRegex(ValueError, 'lost saved station IDs'):
            validate_against_previous(incomplete, saved)
        incomplete = deepcopy(new)
        incomplete['bridges'].pop()
        with self.assertRaisesRegex(ValueError, 'lost bridge rows'):
            validate_against_previous(incomplete, saved)
        new['source_modified'] = '2000-01-01'
        with self.assertRaisesRegex(ValueError, 'source page date moved backwards'):
            validate_against_previous(new, saved)

    def test_chart_special_cases_and_an_additional_featured_page(self):
        data = json.loads((ROOT / 'web/data/route.json').read_text())
        stops = {s['id']:s for s in data['stops']}
        self.assertTrue(stops['33']['branch'])
        self.assertFalse(stops['34']['branch'])
        self.assertEqual(stops['44']['kind'], 'railway')
        self.assertEqual(stops['21']['lift'], 19.8)
        self.assertEqual(stops['11-12']['kind'], 'flight')
        self.assertTrue(any(b['clearance'] is None for b in data['bridges']))
        data['featured'] = ['45']
        with tempfile.TemporaryDirectory() as temp:
            urls = guides(Path(temp), {'url':'/lockprofile/'}, data)
            self.assertIn('https://coolcode.ca/lockprofile/stations/port-severn/', urls)
            self.assertTrue((Path(temp) / 'stations/port-severn/index.html').is_file())
