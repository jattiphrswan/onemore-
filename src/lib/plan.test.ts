import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import exercises from '../data/exercises.json';
import { alternatives, dayItems, exercise, FOCUS_NAMES, planDays, planFor, today, WEEK } from './plan';

const goals = ['bulky', 'lean', 'thin'] as const;

describe('plans', () => {
  it('every exercise ID is known and has both images', () => {
    for (const g of goals) for (const d of WEEK) for (const { ex } of dayItems(g, d, false) ?? []) {
      for (const i of [0, 1]) expect(existsSync(`public/exercises/${ex.id}-${i}.jpg`), ex.id).toBe(true);
    }
  });
  it('lean Monday and rest days', () => {
    const mon = dayItems('lean', 'mon', false)!;
    expect(mon[0]).toMatchObject({ ex: { name: 'Bench press' }, sets: 4, min: 8, max: 8 });
    expect(dayItems('lean', 'sun', false)).toBeNull();
    expect(planDays('bulky')).toEqual(['mon', 'tue', 'thu', 'fri']);
  });
  it('fewer gym days than the plan uses the Thin full-body day', () => {
    expect(planFor('lean', 5)).toBe('lean');
    expect(planFor('lean', 3)).toBe('thin');
    expect(planFor('bulky', 4)).toBe('bulky');
    expect(dayItems('thin', 'wed', false)![0].ex.name).toBe('Squat');
  });
  it('beginner: 2 sets each', () => {
    expect(dayItems('bulky', 'mon', true)!.every((i) => i.sets <= 2)).toBe(true);
  });
  it('today maps Sunday to sun and Monday to mon', () => {
    expect(today(new Date(2026, 11, 20))).toBe('sun');
    expect(today(new Date(2026, 11, 21))).toBe('mon');
  });
});

describe('focus workouts', () => {
  it('every focus has exercises with images, and rest has none', () => {
    for (const k of Object.keys(FOCUS_NAMES).filter((k) => k !== 'rest')) {
      const items = dayItems('lean', k, false)!;
      expect(items.length, k).toBeGreaterThan(0);
      for (const { ex } of items) expect(existsSync(`public/exercises/${ex.id}-0.jpg`), ex.id).toBe(true);
    }
    expect(dayItems('lean', 'rest', false)).toBeNull();
    expect(dayItems('bulky', 'arms', false)!.map((i) => i.ex.name)).toContain('Hammer curl');
  });

  it('several focuses combine without repeats', () => {
    const ids = dayItems('lean', 'biceps+arms+abs', false)!.map((i) => i.ex.id);
    expect(ids).toContain('Plank');
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('exercise swaps', () => {
  it('every exercise has both images and 5+ options in its group', () => {
    for (const id of Object.keys(exercises)) {
      for (const i of [0, 1]) expect(existsSync(`public/exercises/${id}-${i}.jpg`), id).toBe(true);
      expect(alternatives(exercise(id)).length, id).toBeGreaterThanOrEqual(5);
    }
  });
  it('a swap keeps sets and reps, and changes the range when the unit changes', () => {
    const chest = dayItems('lean', 'chest', false, { 'Barbell_Bench_Press_-_Medium_Grip': 'Pushups' })!;
    expect(chest[0]).toMatchObject({ slot: 'Barbell_Bench_Press_-_Medium_Grip', ex: { name: 'Push-ups' }, sets: 4, min: 8 });
    const abs = dayItems('lean', 'abs', false, { Plank: 'Crunches' })!;
    expect(abs[0]).toMatchObject({ ex: { name: 'Crunches' }, min: 12, max: 15 });
    expect(dayItems('lean', 'abs', false, { Plank: 'Unknown_ID' })![0].ex.name).toBe('Plank');
  });
});
