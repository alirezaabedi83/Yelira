import { useState } from 'react';
import type { Flashcard } from '../types/index';

export function Quiz({ cards, back }: {
  cards: Flashcard[];
  back: () => void;
}) {
  const [answers, setAnswers] = useState<string[]>([]);
  const [value, setValue] = useState('');
  const [checked, setChecked] = useState(false);
  const current = cards[answers.length];
  const correct = answers.filter((a, i) => a.trim() === cards[i].answer.trim()).length;
  return <section className="study">
    <div className="section-head">
      <h1>آزمون نوشتاری</h1>
      <button className="secondary" onClick={back}>بازگشت</button>
    </div>
    {current ? <>
      <p>سؤال {answers.length + 1} از {cards.length}</p>
      <div className="flash">
        <h2 dir="auto">{current.question}</h2>
        <textarea
          dir="auto"
          aria-label="پاسخ شما"
          value={value}
          disabled={checked}
          onChange={e => setValue(e.target.value)}
        />
        {checked && <div className="answer">{value.trim() === current.answer.trim() ? 'درست' : 'نادرست'} · پاسخ صحیح: {current.answer}</div>}
      </div>
      <button
        className="wide"
        onClick={() => {
          if (!checked)
            setChecked(true);
          else {
            setAnswers(a => [...a, value]);
            setValue('');
            setChecked(false);
          }
        }}
      >{checked ? 'ادامه' : 'بررسی پاسخ'}</button>
    </> : <div className="panel">
      <h2>نتیجه آزمون</h2>
      <p>درست: {correct} · غلط: {answers.length - correct}</p>
      {answers.map((a, i) => a.trim() !== cards[i].answer.trim() && <div className="error-item" key={cards[i].id}>
        <b>{cards[i].question}</b>
        <p>پاسخ شما: {a || 'بدون پاسخ'}</p>
        <p>پاسخ صحیح: {cards[i].answer}</p>
      </div>)}
      {!cards.length && <p>کارت موجود نیست.</p>}
    </div>}
  </section>;
}
