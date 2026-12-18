import { useEffect, useRef, useState } from 'react';
import type { Data, Review, StudySession } from '../types/index';
import { apply, undo, redo, stats } from '../lib/session';

interface Props {
  data: Data;
  change: (d: Data) => void;
  finish: (s: StudySession) => void;
}

export function Study({ data, change, finish }: Props) {
  const s = data.session;
  const current = s?.queue[s.reviews.length];
  const card = data.cards.find(c => c.id === current);
  const [revealed, setRevealed] = useState(false);
  const [remaining, setRemaining] = useState(15);
  const [future, setFuture] = useState<Review[]>([]);
  const lock = useRef(false);
  const deadline = useRef(0);
  const latest = useRef(data);
  latest.current = data;
  function grade(correct: boolean, expired = false) {
    const d = latest.current;
    const id = d.session?.queue[d.session.reviews.length];
    if (!id || lock.current)
      return;
    lock.current = true;
    const timeout = !!d.session?.timed && Date.now() >= deadline.current;
    const next = apply(d, id, correct && !timeout, expired || timeout, Date.now());
    setFuture([]);
    change(next);
  }
  const gradeRef = useRef(grade);
  gradeRef.current = grade;
  useEffect(() => {
    lock.current = false;
    setRevealed(false);
    setRemaining(15);
    deadline.current = Date.now() + 15000;
    if (!s?.timed || !current)
      return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0)
        gradeRef.current(false, true);
    };
    const timer = window.setInterval(tick, 100);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [current, s?.timed]);
  if (!s)
    return <p>جلسه فعالی وجود ندارد.</p>;
  const result = stats(s, Date.now());
  return <section className="study">
    <div className="section-head">
      <h1>جلسه مطالعه</h1>
      <button className="secondary" onClick={() => finish(s)}>پایان جلسه</button>
    </div>
    <div className="progress">
      <span style={{ width: `${s.reviews.length / s.queue.length * 100}%` }} />
    </div>
    <p>{s.reviews.length} از {s.queue.length} کارت · درست {result.correct} · غلط {result.wrong}</p>
    {card ? <>
      <div className="flash">
        <div className="section-head">
          <span className="tag">جعبه {card.box}</span>
          {s.timed && <strong className={remaining <= 5 ? 'danger-text' : ''}>{remaining} ثانیه</strong>}
        </div>
        <h2 dir="auto">{card.question}</h2>
        {revealed && <div className="answer" dir="auto">{card.answer}</div>}
      </div>
      {!revealed ? <button className="wide" onClick={() => setRevealed(true)}>نمایش پاسخ</button> : <div className="actions">
        <button className="wrong" onClick={() => grade(false)}>بلد نبودم</button>
        <button onClick={() => grade(true)}>بلد بودم</button>
      </div>}
    </> : <div className="panel">
      <h2>همه کارت‌ها مرور شدند</h2>
      <button onClick={() => finish(s)}>مشاهده نتیجه</button>
    </div>}
    {!s.timed && <div className="actions">
      <button
        className="secondary"
        disabled={!s.reviews.length}
        onClick={() => {
          const u = undo(latest.current);
          if (u.entry) {
            const entry = u.entry;
            setFuture(f => [entry, ...f]);
            change(u.data);
          }
        }}
      >بازگردانی ↶</button>
      <button
        className="secondary"
        disabled={!future.length}
        onClick={() => {
          const entry = future[0];
          if (entry) {
            change(redo(latest.current, entry));
            setFuture(f => f.slice(1));
          }
        }}
      >اجرای دوباره ↷</button>
    </div>}
  </section>;
}
