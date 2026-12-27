// Tests for the switch that turns the whole site into the goodbye page. It
// fires once, unattended, on the day the domain expires.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CLOSES_AT, goodbyeLocale, isClosed } from '../src/lib/sunset.ts';

const LOCALES = ['en', 'es', 'pt'];
const at = (path: string, now: number) => goodbyeLocale(path, LOCALES, 'en', now);

test('it closes as January 15 starts in New York', () => {
  assert.equal(new Date(CLOSES_AT).toISOString(), '2027-01-15T05:00:00.000Z');
  assert.equal(isClosed(CLOSES_AT - 1), false);
  assert.equal(isClosed(CLOSES_AT), true);
});

test('before closing, only /goodbye shows the goodbye page', () => {
  assert.equal(at('/browse', CLOSES_AT - 1), null);
  assert.equal(at('/', CLOSES_AT - 1), null);
  assert.equal(at('/store/goodbye', CLOSES_AT - 1), null);
  assert.equal(at('/goodbye', CLOSES_AT - 1), 'en');
  assert.equal(at('/es/goodbye', CLOSES_AT - 1), 'es');
});

test('after closing, every page shows it in the language of its URL', () => {
  assert.equal(at('/', CLOSES_AT), 'en');
  assert.equal(at('/browse', CLOSES_AT), 'en');
  assert.equal(at('/store/auad.bsky.social', CLOSES_AT), 'en');
  assert.equal(at('/pt/mall', CLOSES_AT), 'pt');
  assert.equal(at('/es', CLOSES_AT), 'es');
});
