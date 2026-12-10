/**
 * Layout of "מלווים אותך לאורך הדרך" (valueAccompanying): the nodes, the line that joins them and
 * where each step's label sits. Kept apart from the composition so that tests can check that no label
 * touches the line (review of 10.12).
 *
 * Landscape: the nodes run right to left (RTL reading order) and alternate between two heights. Each
 * segment of the line is a quadratic curve whose control point has the height of the node it leaves, so
 * the line never rises above the high nodes nor drops below the low ones. Labels sit above the high
 * nodes and below the low ones, a fixed gap away, and therefore clear of the line wherever it runs.
 *
 * Portrait: the nodes run top to bottom on the left; each control point lies between the two nodes it
 * joins, so the line never reaches further right than the rightmost node. The labels share one column
 * to the right of it.
 */
export interface Point {
  x: number;
  y: number;
}

export interface Segment {
  from: Point;
  control: Point;
  to: Point;
}

export interface StepLabel {
  left: number;
  width: number;
  /** Top edge of a label below its node (landscape) or beside it (portrait). */
  top?: number;
  /** Bottom edge, measured from the top of the frame, of a label above its node. */
  bottomEdge?: number;
  align: 'center' | 'right';
}

export interface AccompanyingLayout {
  portrait: boolean;
  /** 1 unit = 1px on a 1080-tall landscape frame (or 1080-wide portrait frame). */
  u: number;
  nodes: Point[];
  segments: Segment[];
  /** SVG path of the line through every node. */
  d: string;
  labels: StepLabel[];
  /** Node radius once reached, before the stroke. */
  nodeRadius: number;
  /** Clear space between a node's centre and the near edge of its label. */
  gap: number;
}

/** Heights of the nodes in landscape, as fractions of the frame height. */
export const LANDSCAPE_HIGH = 0.5;
export const LANDSCAPE_LOW = 0.68;

export function accompanyingLayout(width: number, height: number, count: number): AccompanyingLayout {
  const portrait = height > width;
  const u = (portrait ? width : height) / 1080;
  const nodeRadius = 16 * u;
  const k = (i: number) => (count === 1 ? 0.5 : i / (count - 1));

  const nodes: Point[] = Array.from({ length: count }, (_, i) =>
    portrait
      ? { x: width * (0.2 + 0.18 * Math.sin(k(i) * Math.PI * 2)), y: height * (0.46 + k(i) * 0.44) }
      : { x: width * (0.88 - k(i) * 0.76), y: height * (i % 2 === 1 ? LANDSCAPE_HIGH : LANDSCAPE_LOW) },
  );

  const segments: Segment[] = nodes.slice(1).map((to, i) => {
    const from = nodes[i]!;
    const control = portrait ? { x: from.x + (to.x - from.x) * 0.1, y: (from.y + to.y) / 2 } : { x: (from.x + to.x) / 2, y: from.y };
    return { from, control, to };
  });
  const d = segments.reduce((acc, s) => `${acc} Q ${s.control.x} ${s.control.y} ${s.to.x} ${s.to.y}`, nodes.length ? `M ${nodes[0]!.x} ${nodes[0]!.y}` : '');

  let labels: StepLabel[];
  let gap: number;
  if (portrait) {
    gap = 60 * u;
    const left = Math.max(...nodes.map((p) => p.x)) + nodeRadius + gap;
    const width_ = width - left - 60 * u;
    labels = nodes.map((p) => ({ left, width: width_, top: p.y - 30 * u, align: 'right' }));
  } else {
    gap = 44 * u;
    const w = 360 * u;
    labels = nodes.map((p, i) => (i % 2 === 1 ? { left: p.x - w / 2, width: w, bottomEdge: p.y - gap, align: 'center' } : { left: p.x - w / 2, width: w, top: p.y + gap, align: 'center' }));
  }
  return { portrait, u, nodes, segments, d, labels, nodeRadius, gap };
}

/** Points along the line, for checks: `perSegment` samples on each quadratic segment. */
export function samplePath(segments: Segment[], perSegment = 64): Point[] {
  return segments.flatMap(({ from, control, to }) =>
    Array.from({ length: perSegment + 1 }, (_, j) => {
      const t = j / perSegment;
      const a = (1 - t) * (1 - t);
      const b = 2 * t * (1 - t);
      const c = t * t;
      return { x: a * from.x + b * control.x + c * to.x, y: a * from.y + b * control.y + c * to.y };
    }),
  );
}
