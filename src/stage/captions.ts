import { content } from '../content';
import type { Beat, Cue } from '../content/schema';

/** Caption cues for a beat, if any were produced. */
export function cuesFor(beat: Beat | undefined): Cue[] {
  if (!beat || beat.kind === 'composition') return [];
  const id = beat.kind === 'narration' ? beat.audioId : beat.mediaId;
  const captionsId = content.media[id]?.captionsId;
  return (captionsId && content.captions[captionsId]?.cues) || [];
}

export function cueAt(cues: Cue[], time: number): Cue | undefined {
  return cues.find((c) => time >= c.start - 0.05 && time < c.end + 0.35);
}

/**
 * Cues joined into one paragraph. A cue is shown on its own as a caption, without a full stop at its
 * end; read in a row, the sentences still need to be told apart. So a full stop goes between a cue that
 * ends a sentence (it ends on a word and is not marked `runsOn`) and the next one, and none after the last.
 */
export function joinCues(cues: Cue[]): string {
  return cues
    .map((c, i) => (i < cues.length - 1 && !c.runsOn && /[\p{L}\p{N}"”')\]]$/u.test(c.text) ? `${c.text}.` : c.text))
    .join(' ');
}

/** Readable text of a beat for the transcript panel. */
export function transcriptOf(beat: Beat): string | null {
  if (beat.kind === 'composition') return null;
  const cues = cuesFor(beat);
  if (cues.length) return joinCues(cues);
  return beat.kind === 'narration' ? (beat.transcript ?? null) : null;
}
