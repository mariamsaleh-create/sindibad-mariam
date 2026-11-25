import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useSettings } from "../../context/SettingsContext";

const demoBookings = [
  { id: "DEMO-101", name: ["سارة أحمد", "Sara Ahmad"], guests: 2, trip: ["ليلة تحت نجوم وادي رم", "Wadi Rum under the stars"], date: ["5 ديسمبر 2026", "5 December 2026"] },
  { id: "DEMO-102", name: ["آدم خالد", "Adam Khaled"], guests: 3, trip: ["جولة بين جبال وادي رم", "Wadi Rum mountain tour"], date: ["8 ديسمبر 2026", "8 December 2026"] },
];

export default function GuideOverview() {
  const { isArabic, language } = useSettings();
  const { hash } = useLocation();
  const index = isArabic ? 0 : 1;
  const text = (ar, en) => (isArabic ? ar : en);
  const [selected, setSelected] = useState(demoBookings[0].id);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState([]);
  const inputRef = useRef(null);
  const active = demoBookings.find((booking) => booking.id === selected);
  const visibleMessages = messages.filter((message) => message.bookingId === selected);
  const number = (value) => new Intl.NumberFormat(language).format(value);

  useEffect(() => {
    const target = {
      "#guide-trips": "guide-trips",
      "#guide-bookings": "guide-bookings",
      "#guide-messages": "guide-messages",
    }[hash];
    if (target) document.getElementById(target)?.scrollIntoView();
  }, [hash]);

  function openConversation(bookingId) {
    setSelected(bookingId);
    setDraft("");
    document.getElementById("guide-messages")?.scrollIntoView();
    inputRef.current?.focus({ preventScroll: true });
  }

  function send(event) {
    event.preventDefault();
    const content = draft.trim();
    if (!content) return;
    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), bookingId: selected, content },
    ]);
    setDraft("");
  }

  return (
    <>
      <header className="go-intro">
        <h1>{text("أهلًا بك في لوحة المرشد", "Welcome to your guide workspace")}</h1>
        <p>{text("تابع رحلاتك وحجوزاتك، ونسّق مع مسافريك من مكان واحد.", "Keep track of your trips and bookings, and coordinate with your travelers.")}</p>
      </header>
      <p className="go-demo">
        {text("نسخة تجريبية ببيانات محلية. الرسائل للتجربة وتختفي عند تحديث الصفحة.", "Local demo data. Messages are for testing and reset when you refresh.")}
      </p>
      <div className="go-stats">
        <div><span>{text("الرحلات القادمة", "Upcoming trips")}</span><strong>{number(demoBookings.length)}</strong></div>
        <div><span>{text("الحجوزات", "Bookings")}</span><strong>{number(demoBookings.length)}</strong></div>
        <div><span>{text("المسافرون", "Travelers")}</span><strong>{number(demoBookings.reduce((sum, item) => sum + item.guests, 0))}</strong></div>
      </div>

      <section id="guide-trips" className="go-section">
        <h2>{text("رحلاتي القادمة", "My upcoming trips")}</h2>
        <div className="go-trips">
          {demoBookings.map((booking) => (
            <article key={booking.id}>
              <img src="/images/wadirum.jpg" alt="" />
              <div>
                <h3>{booking.trip[index]}</h3>
                <p>{booking.date[index]}</p>
                <button type="button" className="go-link" onClick={() => openConversation(booking.id)}>
                  {text("التواصل مع المسافر", "Contact traveler")}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="guide-bookings" className="go-section">
        <h2>{text("الحجوزات", "Bookings")}</h2>
        <div className="go-table-wrap">
          <table>
            <caption className="go-sr-only">{text("الحجوزات التجريبية", "Demo bookings")}</caption>
            <thead><tr>
              <th>{text("رقم الحجز", "Reference")}</th>
              <th>{text("المسافر", "Traveler")}</th>
              <th>{text("الرحلة", "Trip")}</th>
              <th>{text("عدد المسافرين", "Guests")}</th>
              <th>{text("التواصل", "Contact")}</th>
            </tr></thead>
            <tbody>{demoBookings.map((booking) => (
              <tr key={booking.id}>
                <td><bdi>{booking.id}</bdi></td>
                <td>{booking.name[index]}</td>
                <td>{booking.trip[index]}</td>
                <td>{number(booking.guests)}</td>
                <td><button type="button" className="go-link" onClick={() => openConversation(booking.id)}>{text("مراسلة", "Message")}</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      <section id="guide-messages" className="go-section">
        <h2>{text("الرسائل", "Messages")}</h2>
        <div className="go-inbox">
          <div className="go-threads" role="group" aria-label={text("المحادثات", "Conversations")}>
            {demoBookings.map((booking) => (
              <button key={booking.id} type="button" aria-pressed={selected === booking.id} onClick={() => { setSelected(booking.id); setDraft(""); }}>
                <strong>{booking.name[index]}</strong>
                <span><bdi>{booking.id}</bdi></span>
              </button>
            ))}
          </div>
          <div className="go-conversation">
            <h3>{active.name[index]}</h3>
            <p className="go-context">{active.trip[index]} · <bdi>{active.id}</bdi></p>
            <div className="go-chat" role="log" aria-label={text("رسائل المحادثة", "Conversation messages")} aria-relevant="additions text">
              {visibleMessages.length === 0 && <p className="go-context">{text("ابدأ بتنسيق موعد اللقاء ومكانه مع المسافر.", "Start by coordinating the meeting time and place.")}</p>}
              {visibleMessages.map((message) => (
                <div className="go-bubble" key={message.id}>
                  <span>{text("أنت", "You")}</span>
                  <p dir="auto">{message.content}</p>
                </div>
              ))}
            </div>
            <form onSubmit={send} className="go-compose">
              <label htmlFor="guide-draft">{text("رسالتك", "Your message")}</label>
              <textarea id="guide-draft" ref={inputRef} value={draft} maxLength={2000} rows={3} onChange={(event) => setDraft(event.target.value)} />
              <button type="submit" disabled={!draft.trim()}>{text("إرسال تجريبي", "Send demo message")}</button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
