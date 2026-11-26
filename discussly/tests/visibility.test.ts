import { describe, it, expect } from 'vitest';
import { excludeBlockedAuthorWhere } from '../lib/visibility';

describe('visibility helpers', () => {
  it('returns empty object when no blocked ids', () => {
    expect(excludeBlockedAuthorWhere([])).toEqual({});
  });

  it('returns notIn filter for blocked ids', () => {
    expect(excludeBlockedAuthorWhere(['u1', 'u2'])).toEqual({ authorId: { notIn: ['u1', 'u2'] } });
  });
});
