import { describe, expect, it } from 'vitest';

import { plural } from './common';

describe('plural', () => {
  it('counts one of something in the singular, anything else in the plural', () => {
    expect(plural(1, 'album')).toBe('1 album');
    expect(plural(0, 'album')).toBe('0 albums');
    expect(plural(14, 'track')).toBe('14 tracks');
  });
});
