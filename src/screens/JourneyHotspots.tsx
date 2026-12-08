import { ui } from '../content';
import { RING_NODE, cyclePoint, labelSide, ringLayout } from '../remotion/cycle';
import { FRAME } from '../remotion/registry';
import { useFrameOrientation } from '../stage/useFrameOrientation';

interface StageItem {
  id: string;
  number: number;
  title: string;
}

interface Props {
  stages: StageItem[];
  visitedIds: string[];
  onOpen: (id: string) => void;
}

const pct = (value: number, of: number) => `${((value / of) * 100).toFixed(3)}%`;

/**
 * Buttons laid over the animated ring of the journey (the Journey composition), one per station,
 * covering the station's node and its title. The narration over that ring says "choose a station in
 * the circle", and the animation itself cannot be clicked; with these, a click, a tap or Enter on a
 * station opens it, exactly as the navigator of the touchpoints step does.
 *
 * The layout comes from ringLayout, which the composition uses too, so the buttons follow the picture
 * at any size. Nothing is drawn until a button is hovered or focused: then its node is ringed.
 */
export function JourneyHotspots({ stages, visitedIds, onOpen }: Props) {
  const frame = FRAME[useFrameOrientation()];
  const { box, left, top, labelWidth, labelGap, labelSize } = ringLayout(frame.width, frame.height);
  const n = stages.length;
  const d = box * RING_NODE;
  // A title takes up to two lines.
  const labelHeight = labelSize * 1.2 * 2;

  return (
    <nav aria-label={ui.journey.route} className="absolute inset-0" data-testid="journey-hotspots">
      <ol>
        {stages.map((s, i) => {
          const p = cyclePoint(i, n);
          const cx = left + p.x * box;
          const cy = top + p.y * box;
          const side = labelSide(i, n);
          // The area of the node together with its title, as the composition places them.
          const area =
            side === 'top'
              ? { x: cx - Math.max(labelWidth, d) / 2, y: cy - d / 2 - labelGap - labelHeight, w: Math.max(labelWidth, d), h: d + labelGap + labelHeight }
              : side === 'left'
                ? { x: cx - d / 2 - labelGap - labelWidth, y: cy - Math.max(d, labelHeight) / 2, w: d + labelGap + labelWidth, h: Math.max(d, labelHeight) }
                : { x: cx - d / 2, y: cy - Math.max(d, labelHeight) / 2, w: d + labelGap + labelWidth, h: Math.max(d, labelHeight) };
          const visited = visitedIds.includes(s.id);
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => onOpen(s.id)}
                aria-label={`${s.number}. ${s.title} – ${visited ? ui.journey.visited : ui.journey.notVisited}`}
                data-testid={`ring-${s.id}`}
                data-visited={visited}
                className="group absolute cursor-pointer rounded-2xl"
                // Never under 44px in either direction, even where the frame is small (phones).
                style={{
                  left: pct(area.x + area.w / 2, frame.width),
                  top: pct(area.y + area.h / 2, frame.height),
                  width: `max(${pct(area.w, frame.width)}, 2.75rem)`,
                  height: `max(${pct(area.h, frame.height)}, 2.75rem)`,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                <span
                  aria-hidden
                  className="absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full ring-violet/0 transition group-hover:ring-4 group-hover:ring-violet/60 group-focus-visible:ring-4 group-focus-visible:ring-violet/60"
                  style={{ left: pct(cx - area.x, area.w), top: pct(cy - area.y, area.h), width: pct(d, area.w) }}
                />
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
