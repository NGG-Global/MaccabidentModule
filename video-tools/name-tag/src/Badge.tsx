import { Img, staticFile } from 'remotion';
import { BADGE } from './badge';

/** Base size of the badge before it is scaled to the clip: 2.4 : 1, like the brushed-steel staff badge. */
export const BADGE_W = 240;
export const BADGE_H = 100;

export const Badge: React.FC = () => (
  <div
    style={{
      width: BADGE_W,
      height: BADGE_H,
      borderRadius: 10,
      position: 'relative',
      overflow: 'hidden',
      // Brushed steel: soft vertical bands of light, then fine horizontal grain.
      background:
        'repeating-linear-gradient(0deg, rgba(255,255,255,0.10) 0px, rgba(255,255,255,0.10) 1px, rgba(0,0,0,0.05) 1px, rgba(0,0,0,0.05) 2px), linear-gradient(100deg, #b4b6b7 0%, #dfe0df 16%, #c4c5c4 33%, #ecebe8 50%, #c0c1c0 68%, #d9d9d6 85%, #b1b3b4 100%)',
      boxShadow: 'inset 0 0 0 1.5px rgba(80,84,90,0.55), inset 0 2px 1px rgba(255,255,255,0.45)',
      fontFamily: 'Assistant, Heebo, Arial, sans-serif',
    }}
  >
    <Img src={staticFile('LOGO-MACCABIDENT-01.png')} style={{ position: 'absolute', left: 12, top: 11, width: 92 }} />
    <div dir="rtl" style={{ position: 'absolute', right: 16, top: 42, fontSize: 25, fontWeight: 800, color: '#1b1e63', lineHeight: 1, whiteSpace: 'nowrap' }}>
      {BADGE.name}
    </div>
    <div dir="rtl" style={{ position: 'absolute', right: 16, top: 70, fontSize: 21, fontWeight: 500, color: '#1b1e63', lineHeight: 1, whiteSpace: 'nowrap' }}>
      {BADGE.role}
    </div>
  </div>
);
