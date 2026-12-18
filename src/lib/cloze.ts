import type { Flashcard } from '../types/index.js';

export function parseCloze(text: string) {
  const matches = [...text.matchAll(/\[\[([^\[\]]+)\]\]/g)];
  if (!matches.length || /[\[\]]/.test(text.replace(/\[\[([^\[\]]+)\]\]/g, '')) || matches.some(m => !m[1].trim()))
    throw new Error('متن جای خالی معتبر نیست');
  const seen = new Map<string, number>();
  return matches.map((m, i) => {
    const blank = m[1].trim();
    const occurrence = seen.get(blank) ?? 0;
    seen.set(blank, occurrence + 1);
    let index = 0;
    const question = text.replace(/\[\[([^\[\]]+)\]\]/g, (_, v: string) => index++ === i ? '[…]' : v);
    return { blank, occurrence, question, answer: blank };
  });
}

export function makeCloze(text: string, deckId: string, group: string, old: Flashcard[], now: number, id: () => string): Flashcard[] {
  return parseCloze(text).map(p => {
    const previous = old.find(c => c.cloze?.group === group && c.cloze.blank === p.blank && c.cloze.occurrence === p.occurrence);
    return {
      id: previous?.id ?? id(),
      deckId,
      question: p.question,
      answer: p.answer,
      box: previous?.box ?? 1,
      due: previous?.due ?? now,
      cloze: { group, text, blank: p.blank, occurrence: p.occurrence }
    };
  });
}
