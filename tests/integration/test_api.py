import unittest,json
from pathlib import Path
from fastapi.testclient import TestClient
from backend.main import app
from tests.unit.test_core import event
client=TestClient(app)
class Integration(unittest.TestCase):
    def test_schema(self):
        self.assertEqual(client.get('/openapi.json').json(),json.loads(Path('schemas/openapi.json').read_text('utf8')))
    def test_invalid_index(self): self.assertEqual(client.post('/api/run',json={'vision_index':160}).status_code,422)
    def test_fusion(self): self.assertEqual(client.post('/api/fusion',json=event()).json()['decision'],'合格')
    def test_diagnose(self): self.assertEqual(client.post('/api/diagnose',json=event()).json()['citations'][0]['id'],'QC-05')
    def test_measure(self): self.assertEqual(client.post('/api/measure',json=dict(points=[[0,0],[3,4]],mm_px=.2,target=1,tolerance=.1)).json()['value_mm'],1)
    def test_vlm_e2e(self):
        r=client.post('/api/run',json={})
        self.assertEqual(r.status_code,200)
        z=r.json();a=z['report']
        self.assertEqual(a['event']['pairing_type'],'synthetic')
        self.assertEqual(len(a['event']['evidence']),3)
        self.assertTrue(a['citations'] and a['review_required'])
        self.assertEqual(a['vlm_status'],'ok')
        Path('reports/e2e.json').write_text(json.dumps(z,ensure_ascii=False,indent=2),'utf8')
    def test_pcb(self): self.assertIn('boxes',client.get('/api/vision/D01/0').json())
    def test_heat(self): self.assertEqual(len(client.get('/api/vision/D02/0').json()['heatmap']),128)
    def test_audio(self): self.assertEqual(len(client.get('/api/audio/D05/0').json()['mel']),64)
    def test_missing(self):
        f=client.post('/api/run',json=dict(audio_index=None,use_vlm=False)).json()['report']['fusion']
        self.assertIn('模态缺失',f['reasons'])

