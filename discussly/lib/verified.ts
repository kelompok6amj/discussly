// Static verification allowlist — badges show only for these usernames.
// Add or remove a username here to grant/revoke the badge (no DB change).
export const VERIFIED_USERNAMES: readonly string[] = [
  'jokowi',
  'prabowo',
  'gibran',
  'puan',
  'ahok',
  'ridwankamil',
  'ganjar',
  'anies',
] as const;

export function isVerified(username: string | null | undefined): boolean {
  if (!username) return false;
  return VERIFIED_USERNAMES.includes(username.toLowerCase());
}
