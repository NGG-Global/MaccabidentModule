"""Track a point on the receptionist's chest through a clip: similarity transform from optical flow on her torso."""
import cv2, numpy as np, json, sys
def track(path, anchor, roi, reverse=False):
    cap=cv2.VideoCapture(path); frames=[]
    while True:
        ok,f=cap.read()
        if not ok: break
        frames.append(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY))
    n=len(frames); order=list(range(n))[::-1] if reverse else list(range(n))
    # roi: (x0,y0,x1,y1) at the first processed frame; kept as 4 corners and moved with the transform
    corners=np.float32([[roi[0],roi[1]],[roi[2],roi[1]],[roi[2],roi[3]],[roi[0],roi[3]]])
    A=np.float32(anchor); s=1.0; ang=0.0
    out={order[0]:(float(A[0]),float(A[1]),1.0,0.0,0)}
    for a,b in zip(order[:-1],order[1:]):
        mask=np.zeros_like(frames[a]); cv2.fillConvexPoly(mask,corners.astype(np.int32),255)
        p0=cv2.goodFeaturesToTrack(frames[a],400,0.005,4,mask=mask,blockSize=5)
        if p0 is None or len(p0)<6: out[b]=(float(A[0]),float(A[1]),s,ang,0); continue
        p1,st,_=cv2.calcOpticalFlowPyrLK(frames[a],frames[b],p0,None,winSize=(21,21),maxLevel=3)
        pb,stb,_=cv2.calcOpticalFlowPyrLK(frames[b],frames[a],p1,None,winSize=(21,21),maxLevel=3)
        good=(st.ravel()==1)&(stb.ravel()==1)&(np.linalg.norm((pb-p0).reshape(-1,2),axis=1)<0.7)
        if good.sum()<4: out[b]=(float(A[0]),float(A[1]),s,ang,0); continue
        M,inl=cv2.estimateAffinePartial2D(p0[good],p1[good],method=cv2.RANSAC,ransacReprojThreshold=1.5)
        if M is None: M=np.float32([[1,0,0],[0,1,0]])
        A=(M[:,:2]@A+M[:,2]).astype(np.float32); corners=(corners@M[:,:2].T+M[:,2]).astype(np.float32)
        ds=float(np.hypot(M[0,0],M[1,0])); s*=ds; ang+=float(np.degrees(np.arctan2(M[1,0],M[0,0])))
        out[b]=(float(A[0]),float(A[1]),s,ang,int(inl.sum()) if inl is not None else 0)
    return [out[i] for i in range(n)]
if __name__=='__main__':
    cfg=json.load(open(sys.argv[1])); res={}
    for cid,c in cfg.items():
        res[cid]=track(c['path'],c['anchor'],c['roi'],c.get('reverse',False))
        t=res[cid]; print(cid,len(t),'end',[round(v,2) for v in t[-1][:4]],'min inliers',min(x[4] for x in t[1:]))
    json.dump(res,open(sys.argv[2],'w'))
