import { describe, expect, it } from 'vitest';
import * as c from './calc';

const man: c.Person = { sex: 'male', kg: 70, cm: 175, age: 25, activity: c.ACTIVITY.moderate, goal: 'bulky' };

describe('FORMULAS.md test case', () => {
  it('BMI, BMR, maintenance', () => {
    expect(c.bmi(70, 175).toFixed(1)).toBe('22.9');
    expect(Math.round(c.bmr('male', 70, 175, 25))).toBe(1674);
    expect(Math.round(c.maintenance(man))).toBe(2594);
  });
  it('goal calories', () => {
    expect(c.targetKcal(man)).toBe(2854);
    expect(c.targetKcal({ ...man, goal: 'lean' })).toBe(2335);
    expect(c.targetKcal({ ...man, goal: 'thin' })).toBe(2075);
  });
  it('workout burn and water', () => {
    expect(c.workoutKcal(c.MET.heavy, 70, 60)).toBe(350);
    expect(c.waterMl(70, 60)).toBe(2950);
  });
});

describe('rules', () => {
  it('calories never go below the floor', () => {
    const woman: c.Person = { sex: 'female', kg: 45, cm: 150, age: 40, activity: c.ACTIVITY.none, goal: 'thin' };
    expect(c.targetKcal(woman)).toBe(1200);
  });
  it('protein uses BMI 25 weight when BMI is over 25', () => {
    expect(c.proteinG('bulky', 70, 175)).toBe(126);
    expect(c.proteinG('lean', 100, 175)).toBe(153);
  });
  it('no negative numbers when weight goes up in the gym', () => {
    expect(c.weightLost(70, 70.4)).toBe(0);
    expect(c.drinkAfterMl(70, 70.4)).toEqual([0, 0]);
    expect(c.sweatL(70, 70.4, 0.2)).toBe(0);
  });
  it('sweat and drink after', () => {
    expect(c.sweatL(70, 69, 0.5)).toBe(1.5);
    expect(c.drinkAfterMl(70, 69)).toEqual([1250, 1500]);
  });
  it('age and weight-loss safety', () => {
    expect(c.ageOn('2000-06-15', new Date(2025, 5, 14))).toBe(24);
    expect(c.ageOn('2000-06-15', new Date(2025, 5, 15))).toBe(25);
    expect(c.canLoseWeight(17, 22)).toBe(false);
    expect(c.canLoseWeight(25, 18)).toBe(false);
    expect(c.canLoseWeight(25, 22)).toBe(true);
  });
});

describe('WORKOUTS.md weights', () => {
  it('first weight guess', () => {
    expect(c.firstKg(0.35, 'male', 70)).toBe(25);
    expect(c.firstKg(0.5, 'female', 70)).toBe(25);
    expect(c.firstKg(0.6, 'male', 63.5)).toBe(37.5);
    expect(c.firstKg(undefined, 'male', 70)).toBe(0);
  });
  it('progression', () => {
    const top = [8, 8, 8, 8].map((reps) => ({ reps, kg: 40 }));
    const short = [{ reps: 5, kg: 40 }, { reps: 8, kg: 40 }];
    expect(c.nextKg([], 4, 6, 8, false)).toBeNull();
    expect(c.nextKg([top], 4, 6, 8, false)).toBe(42.5);
    expect(c.nextKg([top], 4, 6, 8, true)).toBe(45);
    expect(c.nextKg([top.slice(0, 3)], 4, 6, 8, false)).toBe(40);
    expect(c.nextKg([short], 4, 6, 8, false)).toBe(40);
    expect(c.nextKg([short, short], 4, 6, 8, false)).toBe(35);
  });
  it('workout MET', () => {
    expect(c.workoutMet([{ heavy: true }, {}])).toBe(5);
    expect(c.workoutMet([{}, { unit: 's' }])).toBe(3.5);
    expect(c.workoutMet([{ unit: 's' }, { unit: 'min' }])).toBe(3);
  });
});

describe('phase 3: logs, charts and summary', () => {
  const today = new Date(2026, 11, 23, 12);
  const at = (d: number, h = 9) => new Date(2026, 11, d, h).toISOString();

  it('daily sums and averages, null on empty days', () => {
    const rows = [{ at: at(21), v: 500 }, { at: at(23), v: 300 }, { at: at(23, 20), v: 200 }];
    expect(c.daily(rows, 3, false, today)).toEqual([500, null, 500]);
    expect(c.daily(rows, 3, true, today)).toEqual([500, null, 250]);
  });
  it('7-day rolling average skips empty days', () => {
    expect(c.rollingAvg([70, null, 72])).toEqual([70, 70, 71]);
    expect(c.rollingAvg([null])).toEqual([null]);
    expect(c.rollingAvg([1, 1, 1, 1, 1, 1, 1, 8])[7]).toBe(2);
  });
  it('new records only when beating earlier best', () => {
    const before = [{ exercise_id: 'Squat', kg: 40 }, { exercise_id: 'Bench', kg: 30 }];
    const now = [{ exercise_id: 'Squat', kg: 45 }, { exercise_id: 'Bench', kg: 30 }, { exercise_id: 'Plank', kg: 0 }];
    expect(c.newRecords(now, before)).toEqual([{ id: 'Squat', kg: 45 }]);
  });
  it('before/after weights around a workout', () => {
    const ws = [
      { kg: 71, tag: 'before', measured_at: at(23, 5) },
      { kg: 70, tag: 'before', measured_at: at(23, 8) },
      { kg: 69.4, tag: 'after', measured_at: at(23, 11) },
      { kg: 69, tag: 'after', measured_at: at(23, 16) },
    ];
    expect(c.workoutWeights(ws, at(23, 9), at(23, 10))).toEqual({ before: 70, after: 69.4 });
    expect(c.workoutWeights([], at(23, 9), at(23, 10))).toEqual({ before: null, after: null });
  });
  it('after-gym weight higher than before: no negative numbers', () => {
    expect(c.weightLost(70, 70.3)).toBe(0);
    expect(c.drinkAfterMl(70, 70.3)).toEqual([0, 0]);
  });
});

it('beer units and calories', () => {
  expect(c.units(330, 5)).toBe(1.7);
  expect(c.units(650, 8)).toBe(5.2);
  expect(c.beerKcal(330, 5)).toBe(137);
  expect(c.beerKcal(650, 8)).toBe(378);
});

it('alcohol level per day', () => {
  expect(c.alcoholLevel(0, 'male')).toBe(0);
  expect(c.alcoholLevel(1.7, 'male')).toBe(1);
  expect(c.alcoholLevel(3.4, 'male')).toBe(2);
  expect(c.alcoholLevel(5.2, 'male')).toBe(3);
  expect(c.alcoholLevel(5.2, 'female')).toBe(3);
  expect(c.alcoholLevel(7, 'female')).toBe(4);
  expect(c.alcoholLevel(9, 'male')).toBe(4);
});

it('smoking level per day', () => {
  expect([0, 1, 2, 3, 9, 10, 19, 20].map(c.smokeLevel)).toEqual([0, 1, 1, 2, 2, 3, 3, 4]);
});

it('minutes to burn beer calories', () => {
  expect(c.burnMinutes(c.workoutKcal(6, 70, 30), 6, 70)).toBe(30);
  expect(c.burnMinutes(137, 6, 70)).toBe(20);
});

it('birth date from age', () => {
  const t = new Date(2026, 11, 23);
  expect(c.birthFromAge(30, t)).toBe('1996-12-23');
  expect(c.ageOn(c.birthFromAge(30, t), t)).toBe(30);
  expect(c.birthFromAge(25, new Date(2028, 1, 29))).toBe('2003-02-28');
});

it('walk distance and calories', () => {
  expect(Math.round(c.metres([0, 0], [0.009, 0]))).toBe(1001);
  expect(Math.round(c.routeMetres([[0, 0], [0.009, 0], [0.009, 0.009]]))).toBe(2002);
  expect(c.routeMetres([[1, 1]])).toBe(0);
  expect(c.walkMet(3)).toBe(2.8);
  expect(c.walkMet(5)).toBe(3.5);
  expect(c.walkMet(9)).toBe(8.3);
  expect(c.walkKcal(2.5, 30, 70)).toBe(c.workoutKcal(3.5, 70, 30));
  expect(c.walkKcal(1, 0, 70)).toBe(0);
});

it('weight entry modes convert to and from total kg', () => {
  expect(c.totalKg('total', 40, 20)).toBe(40);
  expect(c.totalKg('dumbbell', 12.5, 20)).toBe(25);
  expect(c.totalKg('plates', 10, 20)).toBe(40);
  expect(c.entryKg('plates', 40, 20)).toBe(10);
  expect(c.entryKg('plates', 15, 20)).toBe(0);
  expect(c.entryKg('dumbbell', 25, 20)).toBe(12.5);
});

it('treadmill MET from speed and incline', () => {
  expect(c.treadmillMet(5, 0).toFixed(1)).toBe('3.4');
  expect(c.treadmillMet(5, 10).toFixed(1)).toBe('7.7');
  expect(c.treadmillMet(10, 0).toFixed(1)).toBe('10.5');
});
