import { describe, it, expect } from 'vitest';
import { isVerified, VERIFIED_USERNAMES } from '@/lib/verified';

describe('isVerified', () => {
  it('returns true for allowlisted usernames', () => {
    expect(isVerified('jokowi')).toBe(true);
    expect(isVerified('prabowo')).toBe(true);
    expect(isVerified('gibran')).toBe(true);
  });

  it('is case-insensitive', () => {
    expect(isVerified('Jokowi')).toBe(true);
    expect(isVerified('RidwanKamil')).toBe(true);
  });

  it('returns false for regular users', () => {
    expect(isVerified('tyu')).toBe(false);
    expect(isVerified('synth_123456')).toBe(false);
  });

  it('handles null, undefined, and empty string', () => {
    expect(isVerified(null)).toBe(false);
    expect(isVerified(undefined)).toBe(false);
    expect(isVerified('')).toBe(false);
  });

  it('allowlist contains all 39 verified accounts', () => {
    expect(VERIFIED_USERNAMES).toHaveLength(39);
    expect(VERIFIED_USERNAMES).toContain('anies');
    expect(VERIFIED_USERNAMES).toContain('ganjar');
    expect(VERIFIED_USERNAMES).toContain('tulus');
    expect(VERIFIED_USERNAMES).toContain('kompas');
    expect(VERIFIED_USERNAMES).toContain('gojek');
  });
});
