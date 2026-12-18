import type { Data, Deck, Flashcard, StudySession, Review } from '../types/index.js';
import { parseCloze } from './cloze.js';

export const KEY = 'yelira.v1';

export const empty = (): Data => ({ decks: [], cards: [], session: null, settings: { testMode: false, timed: false } });

const obj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

const str = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0;

const time = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 8640000000000000;

const deck = (x: unknown): x is Deck => obj(x) && str(x.id) && str(x.name);

export function card(x: unknown): x is Flashcard {
  if (!obj(x) || !str(x.id) || !str(x.deckId) || !str(x.question) || !str(x.answer) || !time(x.due)
    || !(x.box === 1 || x.box === 2 || x.box === 3 || x.box === 4 || x.box === 5))
    return false;
  if (x.cloze === undefined)
    return true;
  const c = x.cloze;
  if (!obj(c) || !str(c.group) || !str(c.text) || !str(c.blank) || typeof c.occurrence !== 'number'
    || !Number.isInteger(c.occurrence)
    || c.occurrence < 0)
    return false;
  try {
    return parseCloze(c.text).some(p => p.blank === c.blank && p.occurrence === c.occurrence && p.question === x.question && p.answer === x.answer);
  }
  catch {
    return false;
  }
}

const unique = (items: string[]) => new Set(items).size === items.length;

export function parseBackup(x: unknown): {
  decks: Deck[];
  cards: Flashcard[];
} {
  if (!obj(x) || !Array.isArray(x.decks) || !Array.isArray(x.cards) || !x.decks.every(deck) || !x.cards.every(card))
    throw new Error('ساختار فایل معتبر نیست');
  const decks: Deck[] = x.decks, cards: Flashcard[] = x.cards;
  if (!unique(decks.map(d => d.id)) || !unique(decks.map(d => d.name.trim().toLowerCase()))
    || !unique(cards.map(c => c.id))
    || cards.some(c => !decks.some(d => d.id === c.deckId)))
    throw new Error('شناسه یا ارتباط مجموعه نامعتبر است');
  for (const c of cards) {
    if (c.cloze) {
      const group = cards.filter(k => k.cloze?.group === c.cloze?.group);
      if (group.some(k => k.deckId !== c.deckId || k.cloze?.text !== c.cloze?.text)
        || !unique(group.map(k => JSON.stringify([k.cloze?.blank, k.cloze?.occurrence]))))
        throw new Error('گروه جای خالی نامعتبر است');
    }
  }
  return { decks, cards };
}

function validReview(x: unknown): x is Review {
  return obj(x) && card(x.before) && card(x.after) && x.before.id === x.after.id && typeof x.correct === 'boolean'
    && typeof x.expired === 'boolean';
}

function validSession(x: unknown, data: Pick<Data, 'decks' | 'cards'>): x is StudySession {
  if (!obj(x) || !str(x.deckId) || !data.decks.some(d => d.id === x.deckId) || !Array.isArray(x.queue)
    || !x.queue.every(str)
    || !unique(x.queue)
    || !Array.isArray(x.reviews)
    || !x.reviews.every(validReview)
    || x.queue.length === 0
    || x.reviews.length > x.queue.length
    || !time(x.started)
    || typeof x.timed !== 'boolean'
    || typeof x.testMode !== 'boolean')
    return false;
  const queue: string[] = x.queue;
  const reviews: Review[] = x.reviews;
  return queue.every(id => data.cards.some(c => c.id === id && c.deckId === x.deckId))
    && reviews.every((r, i) => r.before.id === queue[i] && r.before.deckId === x.deckId && r.after.deckId === x.deckId
      && data.cards.some(c => c.id === r.after.id && c.box === r.after.box && c.due === r.after.due));
}

export function decode(raw: string | null): {
  data: Data;
  warning: string;
} {
  if (raw === null)
    return { data: empty(), warning: '' };
  try {
    const x: unknown = JSON.parse(raw);
    const base = parseBackup(x);
    if (!obj(x))
      throw new Error();
    const settings = obj(x.settings) && typeof x.settings.testMode === 'boolean' && typeof x.settings.timed === 'boolean' ? { testMode: x.settings.testMode, timed: x.settings.timed } : empty().settings;
    const session = validSession(x.session, base) ? x.session : null;
    return { data: { ...base, settings, session }, warning: x.session !== null && !session ? 'جلسه نامعتبر بازیابی نشد' : '' };
  }
  catch {
    return { data: empty(), warning: 'داده ذخیره‌شده نامعتبر بود؛ برنامه با داده خالی آغاز شد.' };
  }
}
