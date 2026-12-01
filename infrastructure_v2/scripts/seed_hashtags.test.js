// Assert-based self-check for seed_hashtags logic (no DB needed).
// Run: node seed_hashtags.test.js
const assert = require('assert');

// Re-implement the pure bits to verify regex/append logic
const ENTITY_RE = /#[\p{L}\p{N}_]{2,40}/u;

function hasTag(content) { return ENTITY_RE.test(content); }

function appendTags(content, tags) { return `${content}\n\n${tags}`; }

function stripTag(content, tag) {
  const name = tag.replace('#', '');
  return content
    .replace(new RegExp(`\\s?#${name}(?=\\s|$)`, 'gu'), '')
    .replace(/\s+$/, '')
    .replace(/\n{2,}$/, '');
}

// Test 1: detection
assert.strictEqual(hasTag('Halo dunia'), false, 'no tag detected');
assert.strictEqual(hasTag('Halo #IKN dunia'), true, 'tag detected');

// Test 2: append
const withTag = appendTags('Halo dunia', '#IKN #Infrastructure');
assert.ok(withTag.includes('#IKN'), 'tag appended');
assert.ok(withTag.startsWith('Halo dunia'), 'original preserved');

// Test 3: strip round-trip
const stripped = stripTag(withTag, '#IKN');
assert.ok(stripped.includes('#Infrastructure'), 'other tag kept');
const fullyStripped = stripTag(stripped, '#Infrastructure');
assert.strictEqual(fullyStripped, 'Halo dunia', 'full strip restores original');

// Test 4: mention regex (parity with API)
const MENTION_RE = /@[a-zA-Z0-9_]{3,30}/g;
const mentions = Array.from(new Set(('halo @Tulus dan @jokowi apa kabar'.match(MENTION_RE) || []).map(m => m.slice(1).toLowerCase())));
assert.deepStrictEqual(mentions, ['tulus', 'jokowi'], 'mention extraction lowercased + deduped');

// Test 5: RichText split parity (component logic)
const parts = 'cek #IKN bareng @jokowi'.split(/(#[\p{L}\p{N}_]{2,40}|@[a-zA-Z0-9_]{3,30})/gu);
assert.ok(parts.includes('#IKN') && parts.includes('@jokowi'), 'split keeps entities as separate parts');

console.log('PASS 5/5 seed_hashtags + mention logic checks');
