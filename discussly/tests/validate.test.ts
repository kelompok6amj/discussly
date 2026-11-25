import { describe, it, expect } from 'vitest';
import { isValidUsername, isValidEmail, isValidPassword, isValidUrl, sanitizeDisplayName, sanitizeBio, sanitizePostContent, trimString } from '@/lib/validate';

describe('validate', () => {
  it('validates usernames', () => {
    expect(isValidUsername('abc')).toBe(true);
    expect(isValidUsername('user_123')).toBe(true);
    expect(isValidUsername('ab')).toBe(false);
    expect(isValidUsername('Bad-Name')).toBe(false);
    expect(isValidUsername('a'.repeat(31))).toBe(false);
  });

  it('validates emails', () => {
    expect(isValidEmail('user@example.com')).toBe(true);
    expect(isValidEmail('bad@')).toBe(false);
    expect(isValidEmail('no-at.example.com')).toBe(false);
    expect(isValidEmail('a'.repeat(250) + '@x.com')).toBe(false);
  });

  it('validates password length boundaries', () => {
    expect(isValidPassword('12345678')).toBe(true);
    expect(isValidPassword('1234567')).toBe(false);
    expect(isValidPassword('a'.repeat(128))).toBe(true);
    expect(isValidPassword('a'.repeat(129))).toBe(false);
  });

  it('validates http/https URLs only', () => {
    expect(isValidUrl('https://example.com')).toBe(true);
    expect(isValidUrl('http://example.com/path')).toBe(true);
    expect(isValidUrl('javascript:alert(1)')).toBe(false);
    expect(isValidUrl('ftp://example.com')).toBe(false);
    expect(isValidUrl('not a url')).toBe(false);
  });

  it('sanitizes display names and bios', () => {
    expect(sanitizeDisplayName('  Jane   Doe  ')).toBe('Jane Doe');
    expect(sanitizeDisplayName('A'.repeat(80)).length).toBe(50);
    expect(sanitizeBio('hello\r\nworld')).toBe('hello\nworld');
    expect(sanitizeBio('x'.repeat(200)).length).toBe(160);
  });

  it('sanitizes post content and trims strings', () => {
    expect(sanitizePostContent(' hello \r\nworld ')).toBe('hello \nworld');
    expect(sanitizePostContent('x'.repeat(600)).length).toBe(500);
    expect(trimString('  abcdef  ', 3)).toBe('abc');
  });
});
