import { describe, expect, it } from 'vitest';
import { content } from '../../src/content';
import { buildContent } from '../../src/content/loader';
import type { Content } from '../../src/content/schema';
import { questionTracks } from '../../src/content/schema';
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

  it('puts a question listed under several tracks in the pool of each', () => {
    const raw = hygienistTrackRaw();
    // Q-S08-08 is now for clinicians and hygienists alike; the hygienists' second question leaves the pool.
    (raw.questions['Q-S08-08.json'] as { track: unknown }).track = ['clinician', 'hygienist'];
    delete raw.questions['Q-S08-10.json'];
    const s08raw = raw.screens['S08.json'] as { interaction: { questionIds: string[] } };
    s08raw.interaction.questionIds = s08raw.interaction.questionIds.filter((id) => id !== 'Q-S08-10');
    const both = buildContent(raw);
    const pool = both.screens.S08!.interaction!;
    if (pool.type !== 'assessment') throw new Error('fixture S08 must be an assessment');
    const ids = (role: string) => drawAssessment(pool, both.questions, roleOf(both, role), 1).slice(pool.commonCount).map((q) => q.questionId).sort();
    expect(ids('hygienist')).toEqual(['Q-S08-08', 'Q-S08-09']);
    expect(ids('dentist')).toEqual(['Q-S08-07', 'Q-S08-08']);
  });
});

describe('the shipped assessment pool (review of 7.12)', () => {
  const shipped = content.screens.S08!.interaction!;
  if (shipped.type !== 'assessment') throw new Error('S08 must be an assessment');
  const roleIds = (role: string, attempt: number) =>
    drawAssessment(shipped, content.questions, roleOf(content, role), attempt)
      .slice(shipped.commonCount)
      .map((q) => q.questionId)
      .sort();
  const attempts = Array.from({ length: 40 }, (_, i) => i + 1);

  it('gives dentists and hygienists question tracks of their own', () => {
    expect(content.roles.map((r) => [r.id, r.questionTrack])).toEqual([
      ['reception', 'reception'],
      ['assistant', 'assistant'],
      ['dentist', 'dentist'],
      ['hygienist', 'hygienist'],
    ]);
    expect(shipped.questionIds).not.toContain('Q-S08-10');
  });

  it('draws 2 shared + 3 role questions for each role, every attempt', () => {
    for (const role of content.roles)
      for (const n of attempts) {
        const drawn = drawAssessment(shipped, content.questions, role, n);
        expect(drawn, `${role.id} attempt ${n}`).toHaveLength(5);
        expect(drawn.slice(0, 2).every((q) => q.track === 'common'), role.id).toBe(true);
        expect(drawn.slice(2).every((q) => questionTracks(q).includes(role.questionTrack)), role.id).toBe(true);
      }
  });

  it('draws reception and assistants 3 of their 4 questions, and over attempts all 4 come up', () => {
    const pools = { reception: ['Q-S08-03', 'Q-S08-04', 'Q-S08-05', 'Q-S08-12'], assistant: ['Q-S08-06', 'Q-S08-07', 'Q-S08-08', 'Q-S08-13'] };
    for (const [role, pool] of Object.entries(pools)) {
      const seen = new Set<string>();
      for (const n of attempts) {
        const ids = roleIds(role, n);
        expect(ids, `${role} attempt ${n}`).toHaveLength(3);
        for (const id of ids) expect(pool, role).toContain(id);
        ids.forEach((id) => seen.add(id));
      }
      expect([...seen].sort(), role).toEqual(pool);
    }
  });

  it('always gives dentists and hygienists their own question, with the two they share', () => {
    for (const n of attempts) {
      expect(roleIds('dentist', n), `attempt ${n}`).toEqual(['Q-S08-09', 'Q-S08-11', 'Q-S08-14']);
      expect(roleIds('hygienist', n), `attempt ${n}`).toEqual(['Q-S08-09', 'Q-S08-11', 'Q-S08-15']);
    }
    expect(content.questions['Q-S08-09']!.track).toEqual(['dentist', 'hygienist']);
    expect(content.questions['Q-S08-11']!.track).toEqual(['dentist', 'hygienist']);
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

  it('shuffles the comparison answers with a stable key: the correct one is not always first', () => {
    const ids = ['Q-S02-01', 'Q-S10-01', 'Q-S11-01', 'Q-S12-01'];
    const firstIsCorrect = ids.map((id) => {
      const q = content.questions[id]!;
      const shown = optionOrder(q.options, id);
      expect(shown.map((o) => o.id).sort(), id).toEqual(['A', 'B', 'C']);
      expect(optionOrder(q.options, id), id).toEqual(shown); // the same order on every visit and retry
      return shown[0]!.correct;
    });
    expect(firstIsCorrect.every(Boolean)).toBe(false);
    // And the files do not put it first either.
    expect(ids.map((id) => content.questions[id]!.options.findIndex((o) => o.correct)).every((i) => i === 0)).toBe(false);
  });

  it('shuffles the actions of the principles exercise with a stable key', () => {
    const s03 = content.screens.S03!.interaction!;
    if (s03.type !== 'valuesMatch') throw new Error('S03 must be the principles exercise');
    const shown = optionOrder(s03.items, 'S03:valuesMatch'); // the key ValuesScreen uses
    expect(shown.map((i) => i.id).sort()).toEqual(s03.items.map((i) => i.id).sort());
    expect(shown.map((i) => i.id)).not.toEqual(s03.items.map((i) => i.id));
    expect(optionOrder(s03.items, 'S03:valuesMatch')).toEqual(shown);
  });

  it('keeps every item when shuffling', () => {
    expect(shuffle([1, 2, 3, 4, 5], 42).sort()).toEqual([1, 2, 3, 4, 5]);
  });
});
