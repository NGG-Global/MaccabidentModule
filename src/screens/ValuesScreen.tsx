import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { content, ui } from '../content';
import { useTrack } from '../analytics/TrackContext';
import { Icon } from '../components/Icon';
import { useScreenNav } from '../components/ScreenNav';
import { optionOrder } from '../engine/assessment';
import { itemKey } from '../engine/flow';
import { resolveMedia } from '../media/resolveMedia';
import { useLiveCaption } from '../stage/CaptionLine';
import { useMediaPrefs } from '../stage/prefs';
import { useStage } from '../stage/StageProvider';
import { StageViewport } from '../stage/StageViewport';
import { BrandLogo } from '../components/BrandLogo';
import { ScreenFrame, ScreenHeading, type StepInfo } from './ScreenHeading';
import { elapsedMs, nowMs } from './timing';
import { useEnterSequence } from './useEnterSequence';
import { useSteps } from './useSteps';
import type { ScreenProps } from './types';

const fill = (template: string, values: Record<string, number>) => template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ''));
type Step = 'watch' | 'exercise';

const narrow = '(max-width: 639px)';
const subscribeNarrow = (cb: () => void) => {
  const mql = window.matchMedia?.(narrow);
  mql?.addEventListener?.('change', cb);
  return () => mql?.removeEventListener?.('change', cb);
};
/**
 * On a phone the six actions cannot all show their three choices and still fit one window, so
 * only one action is open at a time; the others are one row each and open on a tap.
 */
const useNarrow = () => useSyncExternalStore(subscribeNarrow, () => Boolean(window.matchMedia?.(narrow).matches), () => false);

/**
 * S03. Two steps: the three values, each with its own narrated animation and
 * an index to jump between them; then a short exercise, matching each action
 * to its value. Wrong tries are allowed and recorded; the screen is complete
 * when every action is matched correctly, and the exercise summary is then spoken.
 * Reaching the exercise plays its introduction (`introSequence`) once, unless every action is already matched.
 */
export function ValuesScreen({ screen, state, dispatch, done }: ScreenProps) {
  const stage = useStage();
  const track = useTrack();
  const shownAt = useRef(0);
  const interaction = screen.interaction?.type === 'valuesMatch' ? screen.interaction : null;
  const solvedAll = interaction ? interaction.items.every((item) => state.answers[itemKey(screen.screenId, item.id)]?.includes(item.valueId)) : false;
  const [step, setStep] = useSteps<Step>(solvedAll ? 'exercise' : 'watch');
  const [lastItem, setLastItem] = useState<string | null>(null);
  const [openItem, setOpenItem] = useState<string | null>(null);
  const compact = useNarrow();
  useEnterSequence(done);

  useEffect(() => {
    if (step === 'exercise') shownAt.current = nowMs();
  }, [step]);

  const feedbackKey = interaction?.feedbackSequence;
  const feedbackPlayed = useRef(done);
  const introKey = interaction?.introSequence;
  /** How to do the exercise; once every action is matched it is no longer needed and makes room for the summary. */
  const instruction = solvedAll ? undefined : interaction?.instruction;
  const introPlayed = useRef(done);
  // The exercise summary is spoken once every action is matched. It waits for narration that is
  // actually playing; a value narration the learner paused by moving to the exercise does not hold it back.
  // The introduction to the exercise does not hold it back either: once all are matched it has nothing left to say.
  useEffect(() => {
    if (step !== 'exercise' || !feedbackKey || feedbackPlayed.current || !solvedAll) return;
    if (stage.state.status === 'playing' && stage.state.key !== introKey) return;
    feedbackPlayed.current = true;
    stage.run(feedbackKey, { autoplay: true });
  }, [step, solvedAll, feedbackKey, introKey, stage]);

  const onEnter = stage.state.key === 'enter';
  const watchEnded = onEnter && stage.state.status === 'ended';
  // Once watched to the end, the first step stays done: the introduction to the exercise replaces the sequence.
  const [watched, setWatched] = useState(false);
  if (watchEnded && !watched) setWatched(true);
  const goExercise = () => {
    setStep('exercise');
    // The introduction to the exercise is spoken the first time it is reached. A recording not yet
    // supplied is skipped by the stage, and the instruction on screen stands in for it.
    if (introKey && !introPlayed.current && !solvedAll) {
      introPlayed.current = true;
      stage.run(introKey, { autoplay: true });
    } else if (stage.state.status === 'playing') stage.pause();
  };
  const goWatch = () => {
    setStep('watch');
    if (!onEnter) stage.run('enter', { autoplay: false });
  };

  const steps: StepInfo[] = [
    { label: ui.values.steps[0]!, reachable: true, done: watched || watchEnded || solvedAll },
    { label: ui.values.steps[1]!, reachable: true, done: solvedAll },
  ];

  useScreenNav(
    screen.screenId,
    step === 'watch'
      ? { next: { label: ui.nav.toExercise, enabled: true, run: goExercise }, ready: watchEnded, hint: watchEnded ? ui.nav.watchEnded : undefined }
      : { back: goWatch, ready: solvedAll, hint: solvedAll ? ui.nav.activityDone : ui.nav.matchAll },
  );

  if (!interaction) return null;
  const values = content.values.values;
  const nameOf = (id: string) => values.find((v) => v.id === id)?.name ?? id;
  // Shown in a stable shuffled order (the same on every visit), so the order in the file gives nothing away.
  const items = optionOrder(interaction.items, `${screen.screenId}:${interaction.type}`);
  const matched = interaction.items.filter((item) => state.answers[itemKey(screen.screenId, item.id)]?.includes(item.valueId)).length;

  const isSolved = (itemId: string, valueId: string) => Boolean(state.answers[itemKey(screen.screenId, itemId)]?.includes(valueId));
  // Compact layout: the open action is the one tapped last, or else the first one not yet matched.
  const firstOpen = items.find((item) => !isSolved(item.id, item.valueId))?.id ?? null;
  const active = openItem && !items.some((item) => item.id === openItem && isSolved(item.id, item.valueId)) ? openItem : firstOpen;

  const choose = (itemId: string, valueId: string, correctId: string) => {
    const key = itemKey(screen.screenId, itemId);
    const attempts = state.answers[key]?.length ?? 0;
    dispatch({ type: 'MATCH_VALUE', itemId, valueId });
    setLastItem(itemId);
    // Once matched, the next action still to match opens.
    if (valueId === correctId) {
      const at = items.findIndex((item) => item.id === itemId);
      const next = [...items.slice(at + 1), ...items.slice(0, at)].find((item) => !isSolved(item.id, item.valueId));
      setOpenItem(next?.id ?? null);
    }
    track('question_answered', {
      questionId: key,
      answerId: valueId,
      isCorrect: valueId === correctId,
      attemptNumber: attempts + 1,
      responseTimeMs: elapsedMs(shownAt.current),
    });
  };

  return (
    <ScreenFrame
      heading={
        <ScreenHeading
          screen={screen}
          lead={screen.learningObjective}
          steps={steps}
          step={step === 'watch' ? 0 : 1}
          onStep={(i) => (i === 0 ? goWatch() : goExercise())}
          brand={<BrandLogo height={44} alt={ui.brandLogoAlt} className="h-9 w-auto sm:h-11" />}
        />
      }
    >
      <h2 tabIndex={-1} data-step-heading className="sr-only">
        {steps[step === 'watch' ? 0 : 1]!.label}
      </h2>
      {step === 'watch' ? (
        <motion.div key="watch" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[1fr_15rem] lg:gap-6">
          <StageViewport label={screen.title} />
          <nav aria-label={ui.values.index} className="hidden lg:block">
            <h3 className="mb-2 text-sm font-semibold text-ink/60">{ui.values.index}</h3>
            <ol className="space-y-1">
              {interaction.chapters.map((chapter, i) => {
                const current = onEnter && stage.state.index === chapter.beatIndex && stage.state.status !== 'ended';
                const passed = onEnter && (stage.state.index > chapter.beatIndex || stage.state.status === 'ended');
                return (
                  <li key={chapter.valueId}>
                    <button
                      type="button"
                      aria-current={current ? 'true' : undefined}
                      onClick={() => (onEnter ? stage.goToBeat(chapter.beatIndex) : stage.run('enter', { autoplay: true, startIndex: chapter.beatIndex }))}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition ${current ? 'bg-navy text-white' : 'hover:bg-white'}`}
                    >
                      <span className={`font-display text-2xl tabular-nums ${current ? 'text-violet-ink' : 'text-ink/30'}`}>{String(i + 1).padStart(2, '0')}</span>
                      <span className="flex-1">
                        <span className="block font-display text-lg font-semibold leading-tight">{nameOf(chapter.valueId)}</span>
                        <span className={`flex items-center gap-1 text-sm ${current ? 'text-mist' : 'text-ink/55'}`}>
                          {passed && !current && <Icon name="check" className="size-3.5" strokeWidth={3} />}
                          {current ? ui.stage.nowPlaying : ui.values.play}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        </motion.div>
      ) : (
        <motion.section
          key="exercise"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 160 }}
          aria-labelledby="exercise-heading"
          className="mx-auto flex w-full max-w-4xl flex-col gap-2.5 rounded-2xl bg-white p-3.5 shadow-[0_20px_60px_-40px_rgba(11,31,58,0.5)] sm:gap-3 sm:p-6 lg:max-w-5xl"
        >
          {/* The instruction, while it is needed, takes the place of the "exercise" label (the step indicator already names the step). */}
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1.5">
            <div className="min-w-0">
              <p className={`text-xs font-semibold text-violet-ink sm:text-sm ${instruction ? 'sr-only' : 'max-sm:sr-only'}`}>{ui.values.exercise}</p>
              <h3 id="exercise-heading" className="font-display text-lg font-semibold leading-snug sm:text-2xl">
                {interaction.prompt}
              </h3>
              {instruction && <ExerciseInstruction text={instruction} introKey={introKey} />}
            </div>
            {/* On a phone, once all are matched, the summary below says it; the count stays for screen readers. */}
            <div className={`flex items-center gap-3 sm:flex-col sm:items-end sm:gap-1 ${solvedAll ? 'max-sm:sr-only' : ''}`}>
              {introKey && !solvedAll && <ExerciseIntro introKey={introKey} audioId={introAudioId(screen.sequences[introKey])} />}
              <p className="flex items-center gap-2 text-sm text-ink/65" data-testid="match-progress" aria-live="polite">
                <span aria-hidden className="flex gap-1">
                  {items.map((item) => (
                    <span key={item.id} className={`size-2 rounded-full ${state.answers[itemKey(screen.screenId, item.id)]?.includes(item.valueId) ? 'bg-navy' : 'bg-ink/15'}`} />
                  ))}
                </span>
                {fill(ui.values.progress, { done: matched, total: interaction.items.length })}
              </p>
            </div>
          </div>

          <ol className="space-y-1 sm:space-y-2">
            {items.map((item, i) => {
              const history = state.answers[itemKey(screen.screenId, item.id)] ?? [];
              const solved = history.includes(item.valueId);
              const last = history.at(-1);
              const showFeedback = last !== undefined && lastItem === item.id;
              if (compact && (solved || item.id !== active))
                return (
                  <CompactItem
                    key={item.id}
                    id={item.id}
                    number={i + 1}
                    text={item.text}
                    matched={solved ? nameOf(item.valueId) : null}
                    // Once all are matched, the spoken summary below takes over from the last action's feedback.
                    feedback={showFeedback && solved && !solvedAll ? item.feedback : null}
                    onOpen={() => setOpenItem(item.id)}
                  />
                );
              return (
                <li key={item.id} className={`rounded-xl border px-3 py-1.5 sm:px-4 sm:py-2 sm:[@media(max-height:50rem)]:py-1.5 ${solved ? 'border-navy/20 bg-brand-50/60' : 'border-ink/10'}`} data-testid={`match-${item.id}`} data-matched={solved}>
                  <div>
                    <div className={`flex gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4 ${solved ? 'flex-wrap items-center justify-between gap-y-1' : 'flex-col'}`}>
                      <p id={`item-${item.id}`} className="flex items-baseline gap-2 text-[15px] font-semibold leading-snug sm:text-lg">
                        <span aria-hidden className="font-display text-ink/30">{String(i + 1).padStart(2, '0')}</span>
                        {item.text}
                      </p>
                      {solved ? (
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-navy px-3 py-1 text-sm font-semibold text-white">
                          <Icon name="check" className="size-4" strokeWidth={3} />
                          {nameOf(item.valueId)}
                        </span>
                      ) : (
                        <div className="grid shrink-0 grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:justify-end" role="group" aria-labelledby={`item-${item.id}`} aria-describedby={`choose-${item.id}`}>
                          <span id={`choose-${item.id}`} className="sr-only">{ui.values.choose}</span>
                          {values.map((v) => {
                            const wrong = history.includes(v.id);
                            return (
                              <button
                                key={v.id}
                                type="button"
                                aria-pressed={last === v.id}
                                onClick={() => choose(item.id, v.id, item.valueId)}
                                className={`min-h-11 rounded-lg border-2 px-1.5 py-1 text-[13px] font-medium leading-tight transition sm:rounded-full sm:px-4 sm:text-sm ${
                                  wrong ? 'border-ink/30 bg-paper text-ink/55 line-through decoration-ink/40' : 'border-ink/15 hover:border-navy/50 hover:bg-brand-50'
                                }`}
                              >
                                {v.name}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                    <AnimatePresence mode="wait">
                      {showFeedback && (
                        <motion.p
                          key={`${last}-${history.length}`}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          role="status"
                          className={`pt-2 text-sm leading-relaxed sm:text-base ${solved ? 'text-navy' : 'text-ink/75'}`}
                        >
                          <strong>{solved ? ui.values.correct : ui.values.incorrect}</strong>
                          {solved && <> {item.feedback}</>}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                </li>
              );
            })}
          </ol>

          {solvedAll && <ExerciseSummary feedbackKey={feedbackKey} onListen={() => (feedbackPlayed.current = true)} />}
        </motion.section>
      )}
    </ScreenFrame>
  );
}

/**
 * An action in the compact (phone) layout that is not the open one: a matched action shows its
 * principle, and the feedback when it was matched last; one still to match opens on a tap.
 */
function CompactItem({ id, number, text, matched, feedback, onOpen }: { id: string; number: number; text: string; matched: string | null; feedback: string | null; onOpen: () => void }) {
  const label = (
    <span className="flex items-baseline gap-2 text-[14px] font-semibold leading-snug">
      <span aria-hidden className="font-display text-ink/30">
        {String(number).padStart(2, '0')}
      </span>
      <span id={`item-${id}`}>{text}</span>
    </span>
  );
  if (matched === null)
    return (
      <li data-testid={`match-${id}`} data-matched={false}>
        <button type="button" onClick={onOpen} aria-expanded={false} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-ink/10 px-3 py-1.5 text-start hover:border-navy/40">
          {label}
          <Icon name="backward" className="size-4 shrink-0 text-ink/40" />
        </button>
      </li>
    );
  return (
    <li className="rounded-xl border border-navy/20 bg-brand-50/60 px-3 py-1" data-testid={`match-${id}`} data-matched>
      {label}
      <span className="flex items-center gap-1 ps-6 text-xs font-semibold leading-4 text-navy">
        <Icon name="check" className="size-3.5" strokeWidth={3} />
        {matched}
      </span>
      {feedback && (
        <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} role="status" className="pt-1 text-sm leading-snug text-navy">
          <strong>{ui.values.correct}</strong> {feedback}
        </motion.p>
      )}
    </li>
  );
}

const introAudioId = (beats: ScreenProps['screen']['sequences'][string] | undefined) => {
  const narration = beats?.find((b) => b.kind === 'narration');
  return narration?.kind === 'narration' ? narration.audioId : undefined;
};

/**
 * The instruction under the prompt. While its spoken introduction plays (captions on), the same place
 * shows the live caption; the instruction stays underneath, transparent but read by screen readers,
 * so the place keeps its height and nothing below it moves.
 */
function ExerciseInstruction({ text, introKey }: { text: string; introKey?: string }) {
  const stage = useStage();
  const { captions } = useMediaPrefs();
  const caption = useLiveCaption();
  const speaking = introKey !== undefined && stage.state.key === introKey && (stage.state.status === 'playing' || stage.state.status === 'paused');
  const live = speaking && captions;
  return (
    <div className="mt-0.5 grid text-sm leading-snug sm:text-base">
      <p className={`[grid-area:1/1] text-ink/75 ${live ? 'opacity-0' : ''}`} data-testid="exercise-instruction">
        {text}
      </p>
      {live && (
        <p aria-hidden className="line-clamp-2 [grid-area:1/1] font-medium text-navy" data-testid="exercise-intro-caption">
          {caption}
        </p>
      )}
    </div>
  );
}

/**
 * The control of the spoken introduction to the exercise (its caption shows in place of the
 * instruction). Until the recording is supplied, a short line says so; the instruction carries its content.
 */
function ExerciseIntro({ introKey, audioId }: { introKey: string; audioId?: string }) {
  const stage = useStage();
  const ready = audioId !== undefined && resolveMedia(content.media, audioId).status === 'ready';
  if (!ready)
    return (
      <p className="flex items-center gap-2 text-xs text-ink/60" data-testid="exercise-intro-missing">
        <span aria-hidden className="inline-block size-2 shrink-0 rounded-full bg-amber-400" />
        {ui.stage.narrationNotSupplied}
      </p>
    );
  const speaking = stage.state.key === introKey && (stage.state.status === 'playing' || stage.state.status === 'paused');
  const playing = speaking && stage.state.status === 'playing';
  return (
    <button
      type="button"
      onClick={() => (speaking ? (playing ? stage.pause() : stage.play()) : stage.run(introKey, { autoplay: true }))}
      className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-ink/15 px-3 text-sm font-semibold text-navy hover:border-navy/50"
      data-testid="exercise-intro"
    >
      <Icon name={playing ? 'pause' : 'play'} className="size-3.5" />
      {playing ? ui.stage.pause : ui.values.listenIntro}
    </button>
  );
}

/** Once all actions are matched: a short statement and the spoken summary with its live caption. */
function ExerciseSummary({ feedbackKey, onListen }: { feedbackKey?: string; onListen: () => void }) {
  const stage = useStage();
  const { captions } = useMediaPrefs();
  const text = useLiveCaption();
  const speaking = stage.state.key === feedbackKey && (stage.state.status === 'playing' || stage.state.status === 'paused');
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-navy px-4 py-2.5 text-white" data-testid="exercise-summary">
      <p className="flex min-w-0 flex-1 items-start gap-2">
        <Icon name="check" className="mt-0.5 size-5 text-violet-ink" strokeWidth={3} />
        <span className="min-w-0">
          <strong className="block">{ui.values.allDone}</strong>
          {speaking && captions && (
            <span aria-hidden className="line-clamp-2 text-sm text-mist">
              {text}
            </span>
          )}
        </span>
      </p>
      {feedbackKey && (
        <button
          type="button"
          onClick={() => {
            onListen();
            if (speaking) {
              if (stage.state.status === 'playing') stage.pause();
              else stage.play();
            } else stage.run(feedbackKey, { autoplay: true });
          }}
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full bg-paper px-4 text-sm font-semibold text-navy"
        >
          <Icon name={speaking && stage.state.status === 'playing' ? 'pause' : 'play'} className="size-4" />
          {speaking && stage.state.status === 'playing' ? (
            ui.stage.pause
          ) : (
            <>
              <span className="max-sm:hidden">{ui.values.listen}</span>
              <span className="sm:hidden" aria-hidden>
                {ui.values.listenShort}
              </span>
              <span className="sr-only sm:hidden">{ui.values.listen}</span>
            </>
          )}
        </button>
      )}
    </motion.div>
  );
}
