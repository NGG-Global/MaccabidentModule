import { motion } from 'motion/react';
import { content, ui } from '../content';
import { Icon } from '../components/Icon';
import { useScreenNav } from '../components/ScreenNav';
import { useStage } from '../stage/StageProvider';
import { StageViewport } from '../stage/StageViewport';
import { BrandLogo } from '../components/BrandLogo';
import { ScreenFrame, ScreenHeading } from './ScreenHeading';
import { useEnterSequence } from './useEnterSequence';
import type { ScreenProps } from './types';

/**
 * S03. The three values, each with its own narrated animation, and an index beside the frame to
 * jump between them. A view screen: the learner may move on at any time, and the footer says so
 * once the sequence has been watched. Its exercise, matching actions to values, was removed in the
 * review of 23.12.
 */
export function ValuesScreen({ screen, done }: ScreenProps) {
  const stage = useStage();
  const interaction = screen.interaction?.type === 'values' ? screen.interaction : null;
  useEnterSequence(done);

  const onEnter = stage.state.key === 'enter';
  const watchEnded = onEnter && stage.state.status === 'ended';

  useScreenNav(screen.screenId, { ready: watchEnded, hint: watchEnded ? ui.nav.watchEnded : undefined });

  if (!interaction) return null;
  const nameOf = (id: string) => content.values.values.find((v) => v.id === id)?.name ?? id;

  return (
    <ScreenFrame
      heading={<ScreenHeading screen={screen} lead={screen.learningObjective} brand={<BrandLogo height={44} alt={ui.brandLogoAlt} className="h-9 w-auto sm:h-11" />} />}
    >
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[1fr_15rem] lg:gap-6">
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
    </ScreenFrame>
  );
}
