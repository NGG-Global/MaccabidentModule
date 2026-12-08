import { AbsoluteFill } from 'remotion';
import { Arc, MaskLine, Stage, useClock } from '../primitives';
import type { ChapterPropsT, CommonProps } from '../props';
import { color, font, surface } from '../theme';

/**
 * Chapter transition: the brand arc drawing in, the title rising from a mask under it, then the subtitle.
 * Chapters carry no number (review of 7.12): the block is centred on the frame's height and set larger,
 * so the card stays balanced without the outlined numeral that used to sit above the title.
 */
export function Chapter(props: ChapterPropsT & CommonProps) {
  const c = useClock(props.reducedMotion);
  const { u, portrait } = c;
  return (
    <Stage background={surface.night} style={{ color: color.white }}>
      <AbsoluteFill style={{ justifyContent: 'center', paddingInline: (portrait ? 90 : 180) * u }}>
        <Arc draw={c.progress(0.1, 1.5)} width={(portrait ? 340 : 420) * u} thickness={8} style={{ marginBottom: 36 * u }} />
        <MaskLine p={c.enter(0.35)} m={c.move(0.35)} style={{ fontFamily: font.display, fontSize: (portrait ? 128 : 156) * u, fontWeight: 700, lineHeight: 1.1 }}>
          {props.title}
        </MaskLine>
        {props.subtitle && (
          <MaskLine p={c.enter(0.7)} m={c.move(0.7)} style={{ fontSize: (portrait ? 48 : 52) * u, color: color.mist, marginTop: 14 * u }}>
            {props.subtitle}
          </MaskLine>
        )}
      </AbsoluteFill>
    </Stage>
  );
}
