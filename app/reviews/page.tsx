"use client";
import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp } from "firebase/firestore";
import Icon from "@/components/Icon";
import { KZ_CITIES } from "@/components/CitySelector";
import { KEYS, loadJSON, saveJSON, Prefs, defaultPrefs } from "@/lib/storage";

interface Review {
  id: string;
  text: string;
  rating: number;
  userName: string;
  city?: string;
  local?: boolean;
}

const LOCAL_KEY = "aylan_reviews_local";

export default function ReviewsPage() {
  const [remote, setRemote] = useState<Review[]>([]);
  const [local, setLocal] = useState<Review[]>([]);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [text, setText] = useState("");
  const [rating, setRating] = useState(5);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("");

  useEffect(() => {
    setName(loadJSON<Prefs>(KEYS.prefs, defaultPrefs).name);
    setLocal(loadJSON<Review[]>(LOCAL_KEY, []));
    try {
      const q = query(collection(db, "reviews"), orderBy("createdAt", "desc"));
      return onSnapshot(
        q,
        (snap) => setRemote(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))),
        () => setNotice("Не удалось загрузить общие отзывы. Показаны только ваши."),
      );
    } catch {
      setNotice("Общие отзывы сейчас недоступны.");
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (clean.length < 10) {
      setNotice("Напишите хотя бы пару предложений — минимум 10 символов.");
      return;
    }
    setSending(true);
    setNotice("");
    const review = { text: clean.slice(0, 1000), rating, userName: name.trim().slice(0, 40) || "Путешественник", city };
    try {
      await addDoc(collection(db, "reviews"), { ...review, createdAt: serverTimestamp() });
      setNotice("Спасибо! Отзыв опубликован.");
    } catch {
      // База не приняла запись (например, из-за правил доступа) — сохраняем у пользователя
      const next = [{ ...review, id: `local-${Date.now()}`, local: true }, ...local];
      setLocal(next);
      saveJSON(LOCAL_KEY, next);
      setNotice("Общая база отзывов сейчас недоступна, поэтому отзыв сохранён в этом браузере.");
    } finally {
      setText("");
      setRating(5);
      setSending(false);
    }
  };

  const all = [...local, ...remote].filter((r) => !filter || r.city === filter);
  const avg = all.length ? all.reduce((s, r) => s + (Number(r.rating) || 0), 0) / all.length : 0;

  return (
    <main className="max-w-4xl mx-auto px-4 md:px-6 pb-10 pt-10 space-y-8">
      <header className="space-y-2">
        <h1 className="font-serif text-4xl font-semibold text-forest">Отзывы путешественников</h1>
        <p className="text-muted">Расскажите, как прошла поездка и уложились ли вы в бюджет. Это помогает другим.</p>
      </header>

      <form onSubmit={handleSubmit} className="bg-paper border border-sand rounded-2xl p-6 space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <label className="text-sm">
            <span className="block text-xs font-semibold text-muted mb-1.5">Ваше имя</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Путешественник"
              className="w-full bg-cream border border-sand-dark rounded-lg px-3 py-2.5 outline-none focus:border-forest" />
          </label>
          <label className="text-sm">
            <span className="block text-xs font-semibold text-muted mb-1.5">Город поездки</span>
            <select value={city} onChange={(e) => setCity(e.target.value)}
              className="w-full bg-cream border border-sand-dark rounded-lg px-3 py-2.5 outline-none focus:border-forest">
              <option value="">Не указан</option>
              {KZ_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>
        <div className="flex items-center gap-1" role="radiogroup" aria-label="Оценка">
          {[1, 2, 3, 4, 5].map((s) => (
            <button key={s} type="button" onClick={() => setRating(s)} aria-label={`${s} из 5`}
              className={rating >= s ? "text-ochre" : "text-sand-dark"}>
              <Icon name="star" className="w-7 h-7" strokeWidth={1.4} />
            </button>
          ))}
        </div>
        <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000}
          placeholder="Что понравилось, что нет, сколько потратили..."
          className="w-full bg-cream border border-sand-dark rounded-xl p-4 text-sm outline-none focus:border-forest h-32" />
        <div className="flex flex-wrap items-center gap-4">
          <button disabled={sending} className="px-6 py-2.5 bg-forest hover:bg-forest-dark text-paper rounded-xl font-semibold disabled:opacity-50">
            {sending ? "Отправка..." : "Опубликовать"}
          </button>
          {notice && <p className="text-sm text-muted">{notice}</p>}
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {all.length ? <>Отзывов: <b className="text-ink">{all.length}</b> · средняя оценка <b className="text-ink">{avg.toFixed(1)}</b></> : "Отзывов пока нет"}
        </p>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}
          className="bg-paper border border-sand-dark rounded-lg px-3 py-2 text-sm outline-none">
          <option value="">Все города</option>
          {KZ_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="space-y-4">
        {all.map((rev) => (
          <article key={rev.id} className="bg-paper border border-sand rounded-2xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <span className="w-10 h-10 rounded-full bg-sand text-forest flex items-center justify-center font-semibold">
                {(rev.userName || "?").charAt(0).toUpperCase()}
              </span>
              <div className="flex-1">
                <p className="font-semibold">{rev.userName}{rev.city && <span className="text-muted font-normal"> · {rev.city}</span>}</p>
                <div className="flex text-ochre">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Icon key={i} name="star" className={`w-3.5 h-3.5 ${i < rev.rating ? "" : "text-sand-dark"}`} />
                  ))}
                </div>
              </div>
              {rev.local && <span className="text-xs text-muted border border-sand-dark rounded-full px-2 py-0.5">только у вас</span>}
            </div>
            <p className="leading-relaxed">{rev.text}</p>
          </article>
        ))}
      </div>
    </main>
  );
}
