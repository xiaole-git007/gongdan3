import unittest
from algorithms.diagnosis import diagnose
from tests.unit.test_core import Pair,event
class Golden(unittest.TestCase):
    def check(self,values,label,ref):
        r=diagnose(Pair(**event(values)))
        self.assertEqual(r.fusion['decision'],label)
        self.assertIn(ref,[c.id for c in r.citations])
        self.assertFalse(r.fusion['release_allowed'])
    def test_normal(self): self.check([0,0,0],'合格','QC-05')
    def test_all_ng(self): self.check([2,3,2],'不合格','DIM-02')
    def test_missing(self): self.check([.1,.2],'待复核','QC-04')
    def test_conflict(self): self.check([2,.2,.2],'待复核','VIS-01')
    def test_audio(self): self.check([0,0,2],'待复核','AUD-03')

