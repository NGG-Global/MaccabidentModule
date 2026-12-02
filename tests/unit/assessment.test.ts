import { describe, expect, it } from 'vitest';
import { content } from '../../src/content';
import { buildContent } from '../../src/content/loader';
import type { Content } from '../../src/content/schema';
import { drawAssessment, optionOrder, shuffle } from '../../src/engine/assessment';
import { branchingRaw, hygienistTrackRaw } from './fixtures';

const fixture = buildContent(branchingRaw());
const roleOf = (c: Content, id: string) => c.roles.find((r) => r.id === id)!;
const s08 = fixture.screens.S08!.interaction!;
if (s08.type !== 'assessment') throw new Error('fixture S08 must be an assessment');

describe('drawAssessment', () => {
  it('draws the configured shared and role questions, shared first', () => {
    for (const role of fixture.roles) {
      const drawn = drawAssessment(s08, fixture.questions, role, 1);
      expect(drawn).toHaveLength(s08.commonCount + s08.roleCount);
      expect(drawn.slice(0, s08.commonCount).every((q) => q.track === 'common')).toBe(true);
      expect(drawn.slice(s08.commonCount).every((q) => q.track === role.questionTrack)).toBe(true);
    }
  });

  it('draws dentists and hygienists from the clinician questions while they share that track', () => {
    const ids = (role: string) => drawAssessment(s08, fixture.questions, roleOf(fixture, role), 1).slice(s08.commonCount).map((q) => q.questionId).sort();
    expect(ids('dentist')).toEqual(['Q-S08-07', 'Q-S08-08']);
    expect(ids('hygienist')).toEqual(['Q-S08-07', 'Q-S08-08']);
  });

  it('draws hygienists from their own questions once roles.json points them at their own track', () => {
    const own = buildContent(hygienistTrackRaw());
    const pool = own.screens.S08!.interaction!;
    if (pool.type !== 'assessment') throw new Error('fixture S08 must be an assessment');
    const ids = (role: string) => drawAssessment(pool, own.questions, roleOf(own, role), 1).slice(pool.commonCount).map((q) => q.questionId).sort();
    expect(ids('hygienist')).toEqual(['Q-S08-09', 'Q-S08-10']);
    expect(ids('dentist')).toEqual(['Q-S08-07', 'Q-S08-08']);
  });

  it('is reproducible for an attempt and may change order on a retry', () => {
    const reception = roleOf(fixture, 'reception');
    const a = drawAssessment(s08, fixture.questions, reception, 1).map((q) => q.questionId);
    expect(drawAssessment(s08, fixture.questions, reception, 1).map((q) => q.questionId)).toEqual(a);
    const orders = new Set([1, 2, 3, 4, 5, 6].map((n) => drawAssessment(s08, fixture.questions, reception, n).map((q) => q.questionId).join()));
    expect(orders.size).toBeGreaterThan(1);
  });

  it('draws exactly 2 shared + 3 role questions from the shipped pool for each role', () => {
    const shipped = content.screens.S08!.interaction!;
    if (shipped.type !== 'assessment') throw new Error('S08 must be an assessment');
    expect(content.roles.map((r) => [r.id, r.questionTrack])).toEqual([
      ['reception', 'reception'],
      ['assistant', 'assistant'],
      ['dentist', 'clinician'],
      ['hygienist', 'clinician'],
    ]);
    for (const role of content.roles) {
      const drawn = drawAssessment(shipped, content.questions, role, 1);
      const track = role.questionTrack;
      expect(drawn.map((q) => q.track), role.id).toEqual(['common', 'common', track, track, track]);
    }
  });
});

describe('option order', () => {
  it('shuffles display order but keeps option ids and correctness', () => {
    const q = content.questions['Q-S08-01']!;
    const shown = optionOrder(q.options, 'Q-S08-01:1');
    expect(shown.map((o) => o.id).sort()).toEqual(['A', 'B', 'C']);
    expect(shown.find((o) => o.correct)?.id).toBe(q.options.find((o) => o.correct)?.id);
    expect(optionOrder(q.options, 'Q-S08-01:1')).toEqual(shown);
  });

  it('keeps every item when shuffling', () => {
    expect(shuffle([1, 2, 3, 4, 5], 42).sort()).toEqual([1, 2, 3, 4, 5]);
  });
});
