import { useMemo, useSyncExternalStore } from 'react';
import { ui } from '../content';
import { Icon } from '../components/Icon';
import { cueAt, cuesFor } from './captions';
import { useMediaPrefs } from './prefs';
import { useStage } from './StageProvider';

/** The spoken line of the active beat at the current playback time ('' when silent or captions are off). */
export function useLiveCaption(): string {
  const stage = useStage();
  const beat = stage.state.status === 'empty' ? undefined : stage.state.beats[stage.state.index];
  const cues = useMemo(() => cuesFor(beat), [beat]);
  return useSyncExternalStore(
    stage.clock.subscribe,
    () => {
      const snap = stage.clock.get();
      return snap.token === stage.token ? (cueAt(cues, snap.time)?.text ?? '') : '';
    },
    () => '',
  );
}

/**
 * The strip under the stage frame, always the same height so the frame never
 * jumps: live captions while media plays, and when the sequence has ended a
 * plain statement of that with a replay action. Missing narration is named here.
 *
 * With captions on it is part of the dark frame. With captions off (the default since the review of 23.12) it is
 * a row of the page under the frame, empty while media plays: no dark band without words, and the frame keeps its
 * size when captions are turned on or off.
 */
export function StageStatusBar({ tone }: { tone: 'dark' | 'light' }) {
  const stage = useStage();
  const { captions } = useMediaPrefs();
  const text = useLiveCaption();
  const { status, missing } = stage.state;
  const dark = tone === 'dark';
  const base = `flex h-12 items-center justify-center gap-3 px-4 text-center ${dark ? 'bg-ink text-white' : 'text-ink'}`;

  if (status === 'ended') {
    return (
      <div className={base} data-testid="stage-ended">
        {missing.length > 0 ? (
          <MissingNotice dark={dark} />
        ) : (
          <span className={`flex items-center gap-1.5 text-sm ${dark ? 'text-mist' : 'text-ink/75'}`}>
            <Icon name="check" className={`size-4 ${dark ? 'text-violet' : 'text-violet-ink'}`} strokeWidth={3} />
            {ui.stage.ended}
          </span>
        )}
        <button
          type="button"
          onClick={stage.play}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium ${dark ? 'bg-white/10 hover:bg-white/20' : 'bg-navy/8 text-navy hover:bg-navy/15'}`}
        >
          <Icon name="replay" className="size-4" />
          {ui.stage.replayAll}
        </button>
      </div>
    );
  }
  if (missing.length > 0 && !text) return <div className={base}><MissingNotice dark={dark} /></div>;
  if (!captions) return <div aria-hidden="true" className={base} data-testid="caption-off" />;
  return (
    <div aria-hidden="true" data-testid={status !== 'ready' ? 'caption' : undefined} className={`${base} text-sm leading-snug sm:text-base md:text-lg`}>
      <span className="line-clamp-2">{status !== 'ready' ? text : ''}</span>
    </div>
  );
}

function MissingNotice({ dark }: { dark: boolean }) {
  const stage = useStage();
  return (
    <span className={`flex items-center gap-2 text-sm ${dark ? 'text-white/90' : 'text-ink/85'}`} data-testid="missing-narration">
      <span aria-hidden className="inline-block size-2 shrink-0 rounded-full bg-amber-400" />
      {ui.stage.missingNarration}
      <button type="button" className="underline underline-offset-4" onClick={() => stage.setTranscriptOpen(true)}>
        {ui.stage.transcript}
      </button>
    </span>
  );
}
