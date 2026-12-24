import unittest
import numpy as np
from algorithms.vision import measure,calibrate
from algorithms.audio import features
from algorithms.fusion import Pair,fuse
from algorithms.diagnosis import compose

def event(scores=(.2,.2,.2)):
    key=dict(product_id='P1',batch_id='B1',inspection_id='I1')
    return dict(**key,pairing_type='synthetic',evidence=[dict(**key,modality=k,case_id='s1',version='t',score=v,threshold=1) for k,v in zip(['vision','dimension','audio'],scores)])

class Core(unittest.TestCase):
    def test_length(self): self.assertAlmostEqual(measure([(0,0),(3,4)],.2,1,.1)['value_mm'],1)
    def test_boundary(self): self.assertFalse(measure([(0,0),(11,0)],.1,1,.1)['ng'])
    def test_over(self): self.assertTrue(measure([(0,0),(12,0)],.1,1,.1)['ng'])
    def test_bad_board(self):
        with self.assertRaises(ValueError): calibrate([],1)
    def test_distortion(self):
        r=measure([(0,0),(3,4)],1,5,.1,dict(K=np.eye(3),dist=np.zeros(5)))
        self.assertAlmostEqual(r['value_mm'],5)
    def test_mel(self): self.assertEqual(features(np.zeros((64,496))).shape,(192,))
    def test_gain(self):
        x=np.random.default_rng(42).normal(size=(64,496))
        np.testing.assert_allclose(features(x),features(x+2),atol=1e-6)
    def test_cross_event(self):
        x=event();x['evidence'][1]['inspection_id']='OTHER'
        with self.assertRaises(ValueError): Pair(**x)
    def test_duplicate(self):
        x=event();x['evidence'][1]['modality']='vision'
        with self.assertRaises(ValueError): Pair(**x)
    def test_not_real(self):
        with self.assertRaises(ValueError): Pair(**dict(event(),pairing_type='real'))
    def test_margin(self): self.assertIn('接近阈值',fuse(Pair(**event([.99,.3,.3])))['reasons'])
    def test_reference(self):
        r=compose(dict(event=Pair(**event()),fusion={'reasons':[]},status='ok',observation='',citations=[dict(id='bogus',excerpt='fake')]))['report']
        self.assertTrue(r.review_required and not r.citations)

