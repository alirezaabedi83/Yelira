import { useEffect, useState } from 'react';
import type { Data, Flashcard, StudySession } from './types/index';
import { decode, KEY, parseBackup, empty } from './lib/storage';
import { dueCards, searchCards } from './lib/leitner';
import { makeCloze } from './lib/cloze';
import { start, stats } from './lib/session';
import { Study } from './components/Study';
import { Quiz } from './components/Quiz';

const uid = () => crypto.randomUUID();

const date = (n: number) => new Date(n).toLocaleString('fa-IR');

type Page = 'home' | 'deck' | 'cards' | 'settings' | 'study' | 'result' | 'quiz';

function load() {
  try {
    return decode(localStorage.getItem(KEY));
  }
  catch {
    return { data: empty(), warning: 'دسترسی به حافظه مرورگر ممکن نیست.' };
  }
}

export default function App() {
  const [initial] = useState(load);
  const [data, setData] = useState(initial.data);
  const [notice, setNotice] = useState(initial.warning);
  const [page, setPage] = useState<Page>(initial.data.session ? 'study' : 'home');
  const [deckId, setDeckId] = useState('');
  const [now, setNow] = useState(Date.now());
  const [name, setName] = useState('');
  const [editingDeck, setEditingDeck] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [kind, setKind] = useState<'normal' | 'cloze'>('normal');
  const [editingCard, setEditingCard] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [result, setResult] = useState<ReturnType<typeof stats> | null>(null);
  const [resultTimed, setResultTimed] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    }
    catch {
      setNotice('ذخیره اطلاعات انجام نشد؛ فضای مرورگر را بررسی کنید.');
    }
  }, [data]);
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const active = data.decks.find(d => d.id === deckId);
  const deckCards = data.cards.filter(c => c.deckId === deckId);
  const due = dueCards(data.cards, now);
  function navigate(p: Page) {
    setPage(p);
    setNotice('');
  }
  function openDeck(id: string) {
    setDeckId(id);
    setEditingCard('');
    setQuestion('');
    setAnswer('');
    setKind('normal');
    navigate('deck');
  }
  function saveDeck() {
    const value = name.trim();
    if (!value || data.decks.some(d => d.id !== editingDeck && d.name.trim().toLowerCase() === value.toLowerCase())) {
      setNotice('نام مجموعه خالی یا تکراری است.');
      return;
    }
    setData(d => ({ ...d, decks: editingDeck ? d.decks.map(x => x.id === editingDeck ? { ...x, name: value } : x) : [...d.decks, { id: uid(), name: value }] }));
    setName('');
    setEditingDeck('');
    setNotice('مجموعه ذخیره شد.');
  }
  function removeDeck(id: string) {
    if (!confirm('مجموعه، کارت‌ها و جلسه مرتبط حذف شوند؟'))
      return;
    setData(d => ({
      ...d,
      decks: d.decks.filter(x => x.id !== id),
      cards: d.cards.filter(c => c.deckId !== id),
      session: d.session?.deckId === id ? null : d.session
    }));
    setNotice('مجموعه حذف شد.');
  }
  function resetCard() {
    setEditingCard('');
    setQuestion('');
    setAnswer('');
    setKind('normal');
  }
  function saveCard() {
    if (data.session?.deckId === deckId) {
      setNotice('ابتدا جلسه فعال این مجموعه را پایان دهید.');
      return;
    }
    try {
      if (kind === 'cloze') {
        const old = data.cards.find(c => c.id === editingCard);
        const group = old?.cloze?.group ?? uid();
        const cards = makeCloze(question.trim(), deckId, group, data.cards, Date.now(), uid);
        setData(d => ({ ...d, cards: [...d.cards.filter(c => c.cloze?.group !== group), ...cards] }));
      }
      else {
        if (!question.trim() || !answer.trim())
          throw new Error('سؤال و پاسخ نباید خالی باشند.');
        const old = data.cards.find(c => c.id === editingCard);
        const card: Flashcard = {
          id: old?.id ?? uid(),
          deckId,
          question: question.trim(),
          answer: answer.trim(),
          box: old?.box ?? 1,
          due: old?.due ?? Date.now()
        };
        setData(d => ({ ...d, cards: [...d.cards.filter(c => c.id !== card.id), card] }));
      }
      resetCard();
      setNotice('کارت ذخیره شد.');
    }
    catch (e) {
      setNotice(e instanceof Error ? e.message : 'خطا در ساخت کارت');
    }
  }
  function editCard(c: Flashcard) {
    setEditingCard(c.id);
    setKind(c.cloze ? 'cloze' : 'normal');
    setQuestion(c.cloze?.text ?? c.question);
    setAnswer(c.answer);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  function removeCard(c: Flashcard) {
    if (data.session?.deckId === c.deckId) {
      setNotice('ابتدا جلسه فعال را پایان دهید.');
      return;
    }
    if (!confirm(c.cloze ? 'تمام کارت‌های این متن جای خالی حذف شوند؟' : 'کارت حذف شود؟'))
      return;
    setData(d => ({ ...d, cards: d.cards.filter(x => c.cloze ? x.cloze?.group !== c.cloze.group : x.id !== c.id) }));
    if (editingCard === c.id)
      resetCard();
  }
  function begin(id: string) {
    if (data.session) {
      navigate('study');
      return;
    }
    const session = start(data, id, Date.now());
    if (!session) {
      const next = data.cards.filter(c => c.deckId === id).sort((a, b) => a.due - b.due)[0];
      setNotice(next ? 'کارت آماده نیست. مرور بعدی: ' + date(next.due) : 'هنوز کارتی وجود ندارد.');
      return;
    }
    setData(d => ({ ...d, session }));
    navigate('study');
  }
  function finish(s: StudySession) {
    setResult(stats(s, Date.now()));
    setResultTimed(s.timed);
    setData(d => ({ ...d, session: null }));
    navigate('result');
  }
  function exportData() {
    const blob = new Blob([JSON.stringify({ decks: data.decks, cards: data.cards }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'yelira-backup.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice('فایل خروجی ساخته شد.');
  }
  async function importData(file: File) {
    try {
      const backup = parseBackup(JSON.parse(await file.text()));
      if (!confirm('داده فعلی و جلسه فعال با فایل واردشده جایگزین شوند؟'))
        return;
      setData(d => ({ ...d, ...backup, session: null }));
      setNotice('اطلاعات وارد شد.');
    }
    catch (e) {
      setNotice('ورود ناموفق: ' + (e instanceof Error ? e.message : 'فایل نامعتبر'));
    }
  }
  function cardList(cards: Flashcard[], editable: boolean) {
    return cards.length ? <div className="card-list">
      {cards.map(c => <article className="panel" key={c.id}>
        <div className="section-head">
          <span className="tag">جعبه {c.box}</span>
          <span className={c.due <= now ? 'due' : 'muted'}>{c.due <= now ? 'آماده مرور' : date(c.due)}</span>
        </div>
        <h3 dir="auto">{c.question}</h3>
        <p className="muted" dir="auto">{c.answer}</p>
        {editable ? <div className="actions">
          <button className="secondary" onClick={() => editCard(c)}>ویرایش</button>
          <button className="text-danger" onClick={() => removeCard(c)}>حذف</button>
        </div> : <button className="secondary" onClick={() => openDeck(c.deckId)}>{data.decks.find(d => d.id === c.deckId)?.name}</button>}
      </article>)}
    </div> : <div className="empty">کارتی برای نمایش وجود ندارد.</div>;
  }
  return <div className="shell">
    <aside>
      <div className="brand" dir="ltr">Yelira<span>.</span></div>
      <p className="muted">یادگیری ماندگار</p>
      <nav aria-label="صفحات اصلی">
        {([{ p: 'home', label: 'مجموعه‌ها' }, { p: 'cards', label: 'همه کارت‌ها' }, { p: 'settings', label: 'تنظیمات' }] satisfies {
          p: Page;
          label: string;
        }[]).map(n => <button
          key={n.p}
          className={page === n.p ? 'nav active' : 'nav'}
          onClick={() => navigate(n.p)}
        >{n.label}</button>)}
        {data.session && <button className="nav" onClick={() => navigate('study')}>ادامه مطالعه</button>}
      </nav>
      <div className="side-note">هر مرور، یک قدم به یادگیری ماندگار نزدیک‌تر.</div>
    </aside>
    <main>
      {notice && <div className="notice" role="status">
        {notice}
        <button
          className="secondary"
          onClick={() => setNotice('')}
          aria-label="بستن پیام"
        >×</button>
      </div>}
      {page === 'home' && <>
        <header>
          <span className="eyebrow">فضای مطالعه من</span>
          <h1>مجموعه‌های من</h1>
          <p className="muted">کارت‌هایت را بساز و در زمان مناسب مرور کن.</p>
        </header>
        <div className="metrics">
          <div>
            <span>کل مجموعه‌ها</span>
            <strong>{data.decks.length}</strong>
          </div>
          <div>
            <span>کل کارت‌ها</span>
            <strong>{data.cards.length}</strong>
          </div>
          <div>
            <span>آماده مرور</span>
            <strong>{due.length}</strong>
          </div>
        </div>
        <form className="panel form" onSubmit={e => {
          e.preventDefault();
          saveDeck();
        }}>
          <label htmlFor="deckName">{editingDeck ? 'ویرایش مجموعه' : 'مجموعه جدید'}</label>
          <div className="actions">
            <input
              id="deckName"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="مثلاً زبان انگلیسی"
            />
            <button type="submit">{editingDeck ? 'ذخیره' : 'ساخت مجموعه'}</button>
            {editingDeck && <button
              type="button"
              className="secondary"
              onClick={() => {
                setEditingDeck('');
                setName('');
              }}
            >لغو</button>}
          </div>
        </form>
        <div className="card-list">
          {data.decks.map(d => {
            const cards = data.cards.filter(c => c.deckId === d.id);
            const ready = due.filter(c => c.deckId === d.id).length;
            return <article className="panel" key={d.id}>
              <div className="section-head">
                <span className="tag">مجموعه</span>
                <span className="muted">{cards.length} کارت</span>
              </div>
              <h2>{d.name}</h2>
              <p>{ready} آماده مرور</p>
              <div className="progress">
                <span style={{ width: `${cards.length ? ready / cards.length * 100 : 0}%` }} />
              </div>
              <div className="actions">
                <button onClick={() => begin(d.id)}>مطالعه</button>
                <button className="secondary" onClick={() => openDeck(d.id)}>کارت‌ها</button>
                <button className="secondary" onClick={() => {
                  setDeckId(d.id);
                  navigate('quiz');
                }}>آزمون</button>
              </div>
              <div className="actions">
                <button className="secondary" onClick={() => {
                  setEditingDeck(d.id);
                  setName(d.name);
                }}>ویرایش</button>
                <button className="text-danger" onClick={() => removeDeck(d.id)}>حذف</button>
              </div>
            </article>;
          })}
        </div>
        {!data.decks.length && <div className="empty">هنوز مجموعه‌ای نداری. اولین مجموعه را بساز.</div>}
      </>}
      {page === 'deck' && active && <>
        <div className="section-head">
          <h1>{active.name}</h1>
          <button className="secondary" onClick={() => navigate('home')}>بازگشت</button>
        </div>
        <form className="panel form" onSubmit={e => {
          e.preventDefault();
          saveCard();
        }}>
          <h2>{editingCard ? 'ویرایش کارت' : 'کارت جدید'}</h2>
          <label>نوع کارت<select
            value={kind}
            disabled={!!editingCard}
            onChange={e => setKind(e.target.value === 'cloze' ? 'cloze' : 'normal')}
          >
            <option value="normal">عادی</option>
            <option value="cloze">جای خالی</option>
          </select></label>
          <label>
            {kind === 'cloze' ? 'متن با [[جای خالی]]' : 'سؤال'}
            <textarea
              dir="auto"
              value={question}
              onChange={e => setQuestion(e.target.value)}
            />
          </label>
          {kind === 'normal' && <label>پاسخ<textarea
            dir="auto"
            value={answer}
            onChange={e => setAnswer(e.target.value)}
          /></label>}
          <div className="actions">
            <button type="submit">ذخیره کارت</button>
            {editingCard && <button
              type="button"
              className="secondary"
              onClick={resetCard}
            >لغو</button>}
          </div>
        </form>
        {cardList(deckCards, true)}
      </>}
      {page === 'cards' && <>
        <h1>همه کارت‌ها</h1>
        <div className="panel actions">
          <input
            aria-label="جست‌وجو"
            placeholder="جست‌وجوی سؤال یا پاسخ"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <select
            aria-label="فیلتر وضعیت"
            value={filter}
            onChange={e => setFilter(e.target.value)}
          >
            <option value="all">همه</option>
            <option value="due">آماده مرور</option>
            <option value="future">آماده‌نشده</option>
          </select>
        </div>
        {cardList(searchCards(data.cards, query, filter, now), false)}
      </>}
      {page === 'settings' && <>
        <h1>تنظیمات</h1>
        <div className="panel form">
          <h2>شیوه مرور</h2>
          <label className="check"><input
            type="checkbox"
            checked={data.settings.testMode}
            onChange={e => setData(d => ({ ...d, settings: { ...d.settings, testMode: e.target.checked } }))}
          />حالت آزمایشی (دقیقه)</label>
          <p className="muted">فقط مرورهای آینده با تنظیم جدید زمان‌بندی می‌شوند.</p>
          <label className="check"><input
            type="checkbox"
            checked={data.settings.timed}
            onChange={e => setData(d => ({ ...d, settings: { ...d.settings, timed: e.target.checked } }))}
          />حالت زمان‌دار (۱۵ ثانیه)</label>
          <p className="muted">تغییرات از جلسه بعدی اعمال می‌شوند.</p>
        </div>
        <div className="panel form">
          <h2>پشتیبان اطلاعات</h2>
          <button onClick={exportData}>خروجی JSON</button>
          <label>ورود فایل JSON<input
            type="file"
            accept=".json,application/json"
            onChange={e => {
              const file = e.target.files?.[0];
              if (file)
                void importData(file);
              e.target.value = '';
            }}
          /></label>
        </div>
      </>}
      {page === 'study' && <Study
        data={data}
        change={setData}
        finish={finish}
      />}
      {page === 'quiz' && <Quiz
        key={deckId}
        cards={deckCards}
        back={() => navigate('home')}
      />}
      {page === 'result' && result && <>
        <h1>نتیجه جلسه</h1>
        <div className="metrics">
          {[['درست', result.correct], ['غلط', result.wrong], ['موفقیت', result.percent + '٪'], ['مدت (ثانیه)', result.seconds], ['تغییر جعبه', result.changed], ...(resultTimed ? [['اتمام زمان', result.expired]] : [])].map(([label, v]) => <div key={label}>
            <span>{label}</span>
            <strong>{v}</strong>
          </div>)}
        </div>
        <button onClick={() => navigate('home')}>بازگشت به مجموعه‌ها</button>
      </>}
    </main>
  </div>;
}
