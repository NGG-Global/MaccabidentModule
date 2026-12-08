"""Builds tracks/<clip>.json from clips.json: per frame, where the badge goes (x, y), its width, tilt and light.

Run from the repository root:  python3 -I video-tools/name-tag/build_tracks.py [clip ...]
Reads the clips without the badge from archive/media/originals/. Needs opencv-python-headless and numpy.
"""
import json, os, sys
import cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from track import track  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ORIG = os.path.join('archive', 'media', 'originals')

def smooth(v, k=9, order=2):
    """Savitzky-Golay: removes the tracker's frame-to-frame jitter without lagging behind a quick movement."""
    pad = k // 2
    xs = np.arange(-pad, pad + 1)
    coeffs = np.linalg.pinv(np.vander(xs, order + 1, increasing=True))[0]
    p = np.pad(np.asarray(v, dtype=float), (pad, pad), mode='reflect', reflect_type='odd')
    return np.convolve(p, coeffs[::-1], mode='valid')

def light(path, xs, ys, ws):
    """Brightness of the shirt just around the badge, relative to the first frame."""
    cap = cv2.VideoCapture(path); out = []; i = 0
    while True:
        ok, f = cap.read()
        if not ok or i >= len(xs): break
        g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
        r = max(4, int(ws[i] * 0.9)); x, y = int(xs[i]), int(ys[i])
        patch = g[max(0, y - r):y + r, max(0, x - r):x + r]
        out.append(float(np.median(patch)) if patch.size else (out[-1] if out else 1.0))
        i += 1
    out = np.array(out); base = out[0] if out[0] else 1.0
    return smooth(np.clip(out / base, 0.75, 1.25), 9)

def build(cid, c):
    path = os.path.join(ORIG, f'{cid}.mp4')
    t = np.array(track(path, c['anchor'], c['roi']))
    n = len(t)
    x, y, s, a = (smooth(t[:, i]) for i in range(4))
    # Drift corrections, in first-frame pixels, scaled with the badge.
    if c['corrections']:
        fr = [0] + [k[0] for k in c['corrections']]
        dx = np.interp(range(n), fr, [0] + [k[1] for k in c['corrections']])
        dy = np.interp(range(n), fr, [0] + [k[2] for k in c['corrections']])
        x, y = x + dx * s, y + dy * s
    w = c['width'] * s
    l = light(path, x, y, w)
    frames = [[round(float(x[i]), 2), round(float(y[i]), 2), round(float(w[i]), 2), round(float(a[i]) * 0.5, 2), round(float(l[i]), 3)] for i in range(n)]
    json.dump({'clip': cid, 'fps': 24, 'turn': c['turn'], 'frames': frames}, open(os.path.join(HERE, 'tracks', f'{cid}.json'), 'w'))
    print(cid, n, 'frames; last', frames[-1])

if __name__ == '__main__':
    clips = {k: v for k, v in json.load(open(os.path.join(HERE, 'clips.json'))).items() if not k.startswith('_')}
    for cid in sys.argv[1:] or clips:
        build(cid, clips[cid])
