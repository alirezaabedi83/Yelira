import type { Data, StudySession, Review } from '../types/index.js';
import { dueCards, review } from './leitner.js';

export function start(data: Data, deckId: string, now: number): StudySession | null {
  if (data.session)
    return null;
  const queue = dueCards(data.cards.filter(c => c.deckId === deckId), now).map(c => c.id);
  return queue.length ? { deckId, queue, reviews: [], started: now, ...data.settings } : null;
}

export function apply(data: Data, id: string, correct: boolean, expired: boolean, now: number): Data {
  const s = data.session;
  if (!s || s.queue[s.reviews.length] !== id)
    return data;
  const before = data.cards.find(c => c.id === id);
  if (!before)
    return data;
  const after = review(before, correct, s.testMode, now);
  return { ...data, cards: data.cards.map(c => c.id === id ? after : c), session: { ...s, reviews: [...s.reviews, { before, after, correct, expired }] } };
}

export function undo(data: Data): {
  data: Data;
  entry: Review | null;
} {
  const s = data.session;
  const entry = s?.reviews.at(-1);
  if (!s || s.timed || !entry)
    return { data, entry: null };
  return { data: { ...data, cards: data.cards.map(c => c.id === entry.before.id ? entry.before : c), session: { ...s, reviews: s.reviews.slice(0, -1) } }, entry };
}

export function redo(data: Data, entry: Review): Data {
  const s = data.session;
  if (!s || s.timed || s.queue[s.reviews.length] !== entry.before.id)
    return data;
  return { ...data, cards: data.cards.map(c => c.id === entry.after.id ? entry.after : c), session: { ...s, reviews: [...s.reviews, entry] } };
}

export function stats(s: StudySession, now: number) {
  const correct = s.reviews.filter(r => r.correct).length;
  return {
    correct,
    wrong: s.reviews.length - correct,
    percent: s.reviews.length ? Math.round(correct / s.reviews.length * 100) : 0,
    seconds: Math.max(0, Math.floor((now - s.started) / 1000)),
    changed: s.reviews.filter(r => r.before.box !== r.after.box).length,
    expired: s.reviews.filter(r => r.expired).length
  };
}
