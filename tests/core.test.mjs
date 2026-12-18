import { test } from 'node:test';
import assert from 'node:assert/strict';
import { review, searchCards } from '../.test-build/lib/leitner.js';
import { makeCloze, parseCloze } from '../.test-build/lib/cloze.js';
import { empty, decode, parseBackup } from '../.test-build/lib/storage.js';
import { start, apply, undo, redo, stats } from '../.test-build/lib/session.js';

const card = { id: 'a', deckId: 'd', question: 'Hello', answer: 'World', box: 1, due: 0 };

const fixture = () => ({ ...empty(), decks: [{ id: 'd', name: 'English' }], cards: [card, { ...card, id: 'b', due: 1 }] });

for (const box of [1, 2, 3, 4, 5])
  for (const correct of [true, false])
    for (const testMode of [true, false])
      test(`box ${box}, correct ${correct}, minutes ${testMode}`, () => {
        const expected = correct ? Math.min(5, box + 1) : 1;
        const next = review({ ...card, box }, correct, testMode, 1000);
        assert.equal(next.box, expected);
        assert.equal(next.due, 1000 + [1, 2, 4, 8, 16][expected - 1] * (testMode ? 60000 : 86400000));
      });

test('cloze preserves state on reorder and creates only new blanks', () => {
  let n = 0;
  const id = () => String(++n);
  const old = makeCloze('[[A]] and [[B]]', 'd', 'g', [], 0, id);
  old[0].box = 4;
  old[0].due = 99;
  const next = makeCloze('[[B]] then [[A]] and [[C]]', 'd', 'g', old, 2, id);
  assert.equal(next[1].id, old[0].id);
  assert.equal(next[1].box, 4);
  assert.equal(next[1].due, 99);
  assert.equal(next[2].box, 1);
  assert.equal(next[2].due, 2);
});

test('cloze duplicates and invalid input', () => {
  assert.equal(parseCloze('[[A]] [[A]]')[1].occurrence, 1);
  for (const s of ['plain', '[[ ]]', '[[A', '[[A]] [[B', '[[[A]]]'])
    assert.throws(() => parseCloze(s));
});

test('storage rejects malformed and dangling cards', () => {
  assert.equal(decode('{').data.cards.length, 0);
  assert.throws(() => parseBackup({ decks: [], cards: [card] }));
  assert.throws(() => parseBackup({ ...fixture(), cards: [{ ...card, box: 9 }] }));
  assert.throws(() => parseBackup({ ...fixture(), cards: [card, card] }));
  assert.equal(parseBackup(fixture()).cards.length, 2);
});

test('session ordering, resume, duplicate rejection and undo redo', () => {
  let d = fixture();
  d.session = start(d, 'd', 2);
  assert.deepEqual(d.session.queue, ['a', 'b']);
  assert.equal(start(d, 'd', 2), null);
  d = apply(d, 'a', true, false, 2);
  assert.equal(apply(d, 'a', false, false, 3), d);
  const resumed = decode(JSON.stringify(d)).data;
  assert.equal(resumed.session.reviews.length, 1);
  const u = undo(resumed);
  assert.equal(u.data.cards[0].box, 1);
  assert.equal(redo(u.data, u.entry).cards[0].box, 2);
  assert.equal(stats(d.session, 1002).correct, 1);
  assert.equal(d.cards[1].due, 1);
});

test('timed expiry and no undo', () => {
  let d = fixture();
  d.settings.timed = true;
  d.session = start(d, 'd', 2);
  d = apply(d, 'a', false, true, 15002);
  assert.equal(stats(d.session, 15002).expired, 1);
  assert.equal(undo(d).entry, null);
});

test('search and due filter combined', () => {
  assert.equal(searchCards(fixture().cards, 'WORLD', 'due', 0).length, 1);
  assert.equal(searchCards(fixture().cards, 'HELLO', 'future', 0).length, 1);
  assert.equal(searchCards(fixture().cards, 'missing', 'all', 0).length, 0);
});

test('no due cards', () => {
  assert.equal(start(fixture(), 'd', -1), null);
});

test('completed session survives reload before results', () => {
  let d = fixture();
  d.session = start(d, 'd', 2);
  d = apply(d, 'a', true, false, 2);
  d = apply(d, 'b', false, false, 3);
  assert.equal(decode(JSON.stringify(d)).data.session.reviews.length, 2);
});
