# Name badge on the receptionist

The AI-generated reception clips show the receptionist without a name badge. This tool adds one in
post-production: it tracks her shirt in each frame and renders the badge onto the clip with Remotion.
The app does not use anything in this folder; it uses only the rendered clips in `public/media/`.

## Files

| Path | What it is |
|---|---|
| `clips.json` | Per clip: where the badge sits in the first frame (`anchor`), the area whose motion carries it (`roi`), its width, how far it faces away from the camera (`turn`) and optional manual `corrections` for slow drift |
| `track.py` | Tracks the `roi` through the clip (OpenCV: corner features, Lucas–Kanade optical flow with a forward–backward check, a RANSAC similarity transform per frame) |
| `build_tracks.py` | Runs the tracker, smooths the path (Savitzky–Golay), applies the corrections, measures the brightness of the shirt around the badge and writes `tracks/<id>.json` |
| `tracks/<id>.json` | Per frame: centre x, y, width, tilt and a light factor. These files are the input of the render |
| `src/badge.ts` | The name and the role printed on the badge |
| `src/Badge.tsx` | The badge (brushed steel, Maccabident logo, name and role) |
| `src/TaggedClip.tsx`, `src/Root.tsx` | The Remotion compositions: the original clip with the badge placed by the track |
| `../../scripts/render-name-tag.mjs` | Renders the clips and the posters into `public/media/` |

The clips without the badge are kept in `archive/media/originals/` and are the input of the render.

## Re-rendering

Requires Node 22 and ffmpeg. Rebuilding the tracks also requires Python 3 with OpenCV and NumPy
(`pip install opencv-contrib-python-headless numpy`).

```bash
# only after changing clips.json: rebuild the tracks
python3 -I video-tools/name-tag/build_tracks.py [VID-SERVICE-01 ...]

# render the clips (no ids: all six) into public/media/, with posters at frame 15
node scripts/render-name-tag.mjs [VID-SERVICE-01 ...]
```

To change the name or the role, edit `src/badge.ts` and render again; the tracks stay as they are.
The script uses the browser in `REMOTION_BROWSER`, or the pre-installed Chromium headless shell under `/opt/pw-browsers` when present; otherwise Remotion downloads its own.
Check every rendered clip frame by frame before it replaces the published one.

## Licence

Under the Remotion licence (`node_modules/remotion/LICENSE.md`), the free licence covers individuals, for-profit
organisations with up to 3 employees, non-profits and evaluation; other for-profit organisations need a company
licence. The course already uses Remotion in the player, so the same question applies to both.
