import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { SAFETY } from '../../supabase/functions/ai/safety';

test('AI safety text matches docs/SAFETY.md', () => {
  expect(SAFETY.replace(/\r/g, '')).toBe(readFileSync('docs/SAFETY.md', 'utf8').replace(/\r/g, ''));
});
