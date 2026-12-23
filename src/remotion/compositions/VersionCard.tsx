import { AbsoluteFill, interpolate } from 'remotion';
import { Arc, MaskLine, Stage, useClock } from '../primitives';
import type { CommonProps, VersionCardPropsT } from '../props';
import { color, font, surface } from '../theme';

/**
 * A short card before each version of a comparison ("גרסה א", "גרסה ב"), so one clip no longer cuts hard into
 * the next (review of 23.12). It is a chapter card in brief: the same night surface, brand arc and title, held
 * for about a second and a half, coming up from the frame's dark ground and going back to it.
 * Under reduced motion the arc is drawn and the title in place from the start; only the fades remain.
 */
export function VersionCard(props: VersionCardPropsT & CommonProps) {
  const c = useClock(props.reducedMotion);
  const { u, portrait, t } = c;
  const end = c.durationInFrames / c.fps;
  const fade = interpolate(t, [0, 0.25, Math.max(0.3, end - 0.3), Math.max(0.31, end)], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <Stage background={surface.night} style={{ color: color.white, opacity: fade }}>
      <AbsoluteFill style={{ justifyContent: 'center', paddingInline: (portrait ? 90 : 180) * u }}>
        <Arc draw={props.reducedMotion ? 1 : c.progress(0.05, 0.9)} width={(portrait ? 300 : 360) * u} thickness={8} style={{ marginBottom: 32 * u }} />
        <MaskLine p={c.enter(0.15)} m={c.move(0.15)} style={{ fontFamily: font.display, fontSize: (portrait ? 128 : 156) * u, fontWeight: 700, lineHeight: 1.1 }}>
          {props.title}
        </MaskLine>
      </AbsoluteFill>
    </Stage>
  );
}
