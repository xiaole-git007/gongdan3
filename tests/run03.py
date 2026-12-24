import unittest,json,sys
from datetime import datetime,timezone
from pathlib import Path
suite=unittest.defaultTestLoader.discover('tests',pattern='test_*.py',top_level_dir='.')
class Log(unittest.TextTestResult):
    passed=[]
    def addSuccess(self,test):
        self.passed.append(test.id())
        super().addSuccess(test)
result=unittest.TextTestRunner(verbosity=2,resultclass=Log).run(suite)
Path('reports').mkdir(exist_ok=True)
Path('reports/tests.json').write_text(json.dumps(dict(total=result.testsRun,passed=len(result.passed),cases=result.passed,
    failed=[t.id() for t,_ in result.errors+result.failures],time=datetime.now(timezone.utc).isoformat()),indent=2),'utf8')
sys.exit(not result.wasSuccessful())

