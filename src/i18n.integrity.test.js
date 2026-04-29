import { describe, expect, it } from 'vitest';
import { T } from './i18n.js';

describe('i18n integrity', () => {
  it('pl/en have the same translation keys', () => {
    const plKeys = Object.keys(T.pl || {});
    const enKeys = Object.keys(T.en || {});
    expect(new Set(plKeys)).toEqual(new Set(enKeys));
  });
});

