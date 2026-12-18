export type Box = 1 | 2 | 3 | 4 | 5;

export interface Deck {
  id: string;
  name: string;
}

export interface Cloze {
  group: string;
  text: string;
  blank: string;
  occurrence: number;
}

export interface Flashcard {
  id: string;
  deckId: string;
  question: string;
  answer: string;
  box: Box;
  due: number;
  cloze?: Cloze;
}

export interface Review {
  before: Flashcard;
  after: Flashcard;
  correct: boolean;
  expired: boolean;
}

export interface StudySession {
  deckId: string;
  queue: string[];
  reviews: Review[];
  started: number;
  timed: boolean;
  testMode: boolean;
}

export interface Settings {
  testMode: boolean;
  timed: boolean;
}

export interface Data {
  decks: Deck[];
  cards: Flashcard[];
  session: StudySession | null;
  settings: Settings;
}
