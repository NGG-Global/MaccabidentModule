import '@fontsource-variable/assistant';
import { Composition } from 'remotion';
import { TaggedClip, type Track } from './TaggedClip';
import compareA from '../tracks/VID-COMPARE-A-01.json';
import compareB from '../tracks/VID-COMPARE-B-01.json';
import care from '../tracks/VID-CARE-01.json';
import closing from '../tracks/VID-REC-CLOSING-01.json';
import service from '../tracks/VID-SERVICE-01.json';
import referral from '../tracks/VID-REC-REFERRAL-01.json';

export const TRACKS = [compareA, compareB, care, closing, service, referral] as unknown as Track[];

export const Root: React.FC = () => (
  <>
    {TRACKS.map((track) => (
      <Composition key={track.clip} id={track.clip} component={TaggedClip} width={1280} height={720} fps={track.fps} durationInFrames={track.frames.length} defaultProps={{ track }} />
    ))}
  </>
);
