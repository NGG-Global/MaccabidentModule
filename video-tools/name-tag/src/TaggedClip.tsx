import { AbsoluteFill, OffthreadVideo, staticFile, useCurrentFrame } from 'remotion';
import { Badge, BADGE_H, BADGE_W } from './Badge';

export interface Track {
  clip: string;
  fps: number;
  /** How far the badge faces away from the camera, in degrees (rotateY). */
  turn: number;
  /** Per frame: centre x, centre y, width (px in a 1280x720 frame), tilt (deg), light relative to the first frame. */
  frames: [number, number, number, number, number][];
}

export const TaggedClip: React.FC<{ track: Track }> = ({ track }) => {
  const frame = useCurrentFrame();
  const [x, y, w, tilt, light] = track.frames[Math.min(frame, track.frames.length - 1)]!;
  const scale = w / BADGE_W;
  return (
    <AbsoluteFill>
      <OffthreadVideo src={staticFile(`${track.clip}.mp4`)} />
      <div
        style={{
          position: 'absolute',
          left: x - BADGE_W / 2,
          top: y - BADGE_H / 2,
          width: BADGE_W,
          height: BADGE_H,
          transformOrigin: 'center',
          transform: `rotate(${tilt}deg) perspective(700px) rotateY(${track.turn}deg) scale(${scale})`,
          // Sit in the picture: the clip's softness, a thin shadow under the pin, and the light on the shirt.
          filter: `blur(${0.45 / scale}px) drop-shadow(0 ${1.2 / scale}px ${1.2 / scale}px rgba(40,50,70,0.35)) brightness(${0.93 * light}) contrast(0.88) saturate(0.85)`,
        }}
      >
        <Badge />
      </div>
    </AbsoluteFill>
  );
};
