import { useEffect, useId, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useSettings } from "../context/SettingsContext";
import { getNotifications, deleteNotification, getNotificationUser } from "../services/notificationService";
import { showSindibadAlert } from "../utils/sindibadAlert";
import "./NotificationBell.css";

export default function NotificationBell() {
  const { isArabic, language } = useSettings();
  const location = useLocation();
  const user = getNotificationUser();
  const accountKey = user?.email || "";
  const text = (ar, en) => isArabic ? ar : en;
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const root = useRef(null);
  const trigger = useRef(null);
  const panelId = useId();
  const deleteLock = useRef(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const localized = (ar, en) => (isArabic ? ar : en);
    function refresh() {
      getNotifications().then((data) => {
        if (active) { setItems(data); setError(false); }
      }).catch(() => {
        if (active) {
          setError(true);
          void showSindibadAlert({
            icon: "error",
            title: localized("تعذّر تحديث الإشعارات", "Notifications could not be updated"),
            text: localized("جرّب تحديث الإشعارات مرة أخرى.", "Try refreshing the notifications."),
            isArabic,
          });
        }
      });
    }
    refresh();
    window.addEventListener("notifications-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      active = false;
      window.removeEventListener("notifications-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [accountKey, attempt, isArabic]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, accountKey]);

  useEffect(() => {
    function close(event) {
      if (!root.current?.contains(event.target)) setOpen(false);
    }
    function escape(event) {
      if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); }
    }
    if (open) {
      document.addEventListener("pointerdown", close);
      document.addEventListener("keydown", escape);
    }
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  async function remove(id) {
    if (deleteLock.current) return;
    deleteLock.current = true;
    setBusyId(id);
    try {
      await deleteNotification(id);
      setItems((current) => current.filter((item) => item.notificationId !== id));
      setError(false);
    } catch {
      setError(true);
      void showSindibadAlert({
        icon: "error",
        title: text("تعذّر حذف الإشعار", "Could not delete notification"),
        text: text("جرّب مرة أخرى.", "Please try again."),
        isArabic,
      });
    }
    finally { setBusyId(null); deleteLock.current = false; }
  }

  if (!user) return null;
  return (
    <div className="nb-root" ref={root}>
      <button type="button" className="nb-trigger" ref={trigger}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open} aria-controls={panelId}
        aria-label={text("الإشعارات", "Notifications")}
      >
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
        </svg>
        {items.length > 0 && <b className="nb-count">{new Intl.NumberFormat(language).format(items.length)}</b>}
      </button>
      {open && (
        <section className="nb-panel" id={panelId} aria-label={text("الإشعارات", "Notifications")}>
          <header><h2>{text("الإشعارات", "Notifications")}</h2><button type="button" onClick={() => setOpen(false)}>{text("إغلاق", "Close")}</button></header>
          <p className="nb-note">{text("إشعارات تجريبية محفوظة على هذا الجهاز.", "Demo notifications saved on this device.")}</p>
          {error && <div role="alert">{text("تعذّر تحديث الإشعارات.", "Notifications could not be updated.")} <button type="button" onClick={() => setAttempt((value) => value + 1)}>{text("إعادة المحاولة", "Try again")}</button></div>}
          {!error && items.length === 0 && <p role="status">{text("ما عندك إشعارات حاليًا.", "No notifications right now.")}</p>}
          <ul>{items.map((item) => (
            <li key={item.notificationId}>
              <h3 dir="auto">{item.title}</h3><p dir="auto">{item.message}</p>
              <button type="button" disabled={busyId !== null} onClick={() => remove(item.notificationId)} aria-label={text("حذف الإشعار", "Delete notification") + " " + item.title}>
                {busyId === item.notificationId ? text("جارٍ الحذف…", "Deleting…") : text("حذف", "Delete")}
              </button>
            </li>
          ))}</ul>
        </section>
      )}
    </div>
  );
}
