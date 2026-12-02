import json
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from stations import guides


class Stations(unittest.TestCase):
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
