import { useState } from "react";
import { Link, Navigate, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useSettings } from "../context/SettingsContext";
import SiteSettings from "./SiteSettings";
import "./GuideLayout.css";

function readGuide() {
  for (const store of [localStorage, sessionStorage]) {
    try {
      const user = JSON.parse(store.getItem("user") || "null");
      if (store.getItem("token") && user?.role === "guide") return user;
    } catch {
      // Ignore an unreadable saved session.
    }
  }
  return null;
}

export default function GuideLayout() {
  const { isArabic } = useSettings();
  const [guide] = useState(readGuide);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const text = (ar, en) => (isArabic ? ar : en);

  if (!guide) return <Navigate to="/login" replace />;

  function logout() {
    for (const store of [localStorage, sessionStorage]) {
      store.removeItem("token");
      store.removeItem("user");
    }
    navigate("/login", { replace: true });
  }

  return (
    <div className="gl-shell">
      <aside className={menuOpen ? "gl-sidebar gl-open" : "gl-sidebar"}>
        <Link to="/" className="logo gl-logo">
          <img className="logo-light" src="/images/logo-light.png" alt={text("سندباد", "Sindibad")} />
          <img className="logo-dark" src="/images/logo-dark.png" alt={text("سندباد", "Sindibad")} />
        </Link>
        <p className="gl-label">{text("لوحة المرشد", "Guide workspace")}</p>
        <nav aria-label={text("قائمة المرشد", "Guide navigation")} onClick={() => setMenuOpen(false)}>
          <NavLink to="/guide" end>{text("نظرة عامة", "Overview")}</NavLink>
          <Link to="/guide#guide-trips">{text("رحلاتي", "My trips")}</Link>
          <Link to="/guide#guide-bookings">{text("الحجوزات", "Bookings")}</Link>
          <Link to="/guide#guide-messages">{text("الرسائل", "Messages")}</Link>
        </nav>
        <div className="gl-account">
          <strong><bdi>{guide.name}</bdi></strong>
          <span><bdi>{guide.email}</bdi></span>
          <button type="button" onClick={logout}>{text("تسجيل الخروج", "Sign out")}</button>
        </div>
      </aside>

      <div className="gl-main">
        <header className="gl-top">
          <button
            type="button"
            className="gl-menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((current) => !current)}
          >
            {text("القائمة", "Menu")}
          </button>
          <Link to="/">{text("زيارة الموقع", "Visit website")}</Link>
          <SiteSettings />
        </header>
        <main className="gl-content">
          <Outlet context={{ guide }} />
        </main>
      </div>
    </div>
  );
}
