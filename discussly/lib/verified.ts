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
  // Musicians / entertainers
  'rvmawar',
  'nadin',
  'hindia',
  'pamungkas',
  'tulus',
  'dewa19',
  'sheilaon7',
  'wanaseq',
  // Sports / institutions
  'pssi',
  'timnas_id',
  'jonathan_christie',
  'greedy',
  'kompas',
  'detikcom',
  'cnbc_id',
  'kemenkeu',
  'kemendikbud',
  'bpjs_kesehatan',
  // Tech / startups
  'gojek',
  'tokopedia',
  'shopee_id',
  'traveloka',
  'bukalapak',
  // Campus personas
  'rektor_ugm',
  'rektor_ui',
  'rektor_itb',
  'dosen_rektor',
  // Others
  'chef_juna',
  'rasyah',
  'attna',
  'pratama_arif',
] as const;

export function isVerified(username: string | null | undefined): boolean {
  if (!username) return false;
  return VERIFIED_USERNAMES.includes(username.toLowerCase());
}
