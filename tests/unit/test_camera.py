import cv2,numpy as np,unittest
from algorithms.vision import calibrate

class Camera(unittest.TestCase):
    def test_projected_checkerboards(self):
        grid=((np.indices((7,10)).sum(0)%2)*255).astype('uint8')
        grid=cv2.resize(grid,(600,420),interpolation=cv2.INTER_NEAREST)
        flat=np.float32([[-50,-35,0],[50,-35,0],[50,35,0],[-50,35,0]])
        K=np.array([[840.,0,400],[0,840.,300],[0,0,1]])
        views=[]
        for i in range(7):
            uv,_=cv2.projectPoints(flat,np.array([.1*i-.3,.2*np.cos(i),.12*np.sin(i)]),np.array([0.,0.,140.+i*3]),K,None)
            H=cv2.getPerspectiveTransform(np.float32([[0,0],[599,0],[599,419],[0,419]]),uv.reshape(-1,2))
            views.append(cv2.warpPerspective(grid,H,(800,600),borderValue=170))
        result=calibrate(views,10)
        self.assertLess(result['rms_px'],1)
        self.assertLess(abs(result['K'][0][0]-840),50)

