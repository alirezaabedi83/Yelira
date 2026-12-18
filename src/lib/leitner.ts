import type { Box, Flashcard } from '../types/index.js';

const intervals: Record<Box, number> = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 };

export function nextBox(box: Box, correct: boolean): Box {
  if (!correct)
    return 1;
  switch (box) {
    case 1:
      return 2;
    case 2:
      return 3;
    case 3:
      return 4;
    default:
      return 5;
  }
}

export function review(card: Flashcard, correct: boolean, testMode: boolean, now: number): Flashcard {
  const box = nextBox(card.box, correct);
  return { ...card, box, due: now + intervals[box] * (testMode ? 60000 : 86400000) };
}

export const dueCards = (cards: Flashcard[], now: number) => cards.filter(c => c.due <= now).sort((a, b) => a.due - b.due);

export function searchCards(cards: Flashcard[], query: string, filter: string, now: number) {
  const q = query.trim().toLowerCase();
  return cards.filter(c => (c.question.toLowerCase().includes(q) || c.answer.toLowerCase().includes(q))
    && (filter === 'all' || (filter === 'due' ? c.due <= now : c.due > now)));
}
