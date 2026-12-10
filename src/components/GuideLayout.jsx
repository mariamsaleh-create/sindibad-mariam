import { useState } from "react";
import { Link, Navigate, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useSettings } from "../context/SettingsContext";
import { useTheme } from "../context/useTheme";
import ThemeToggle from "./ThemeToggle";
import "../pages/admin/Admin.css";

function readGuideSession() {
  try {
    for (const storage of [localStorage, sessionStorage]) {
      const token = storage.getItem("token");
      const user = JSON.parse(storage.getItem("user") || "null");
      if (user?.role === "guide" && token && !token.startsWith("mock-token-"))
        return { token, user };
    }
  } catch {
    return null;
  }
  return null;
}

export default function GuideLayout() {
  const [session] = useState(readGuideSession);
  const [open, setOpen] = useState(false);
  const { isArabic } = useSettings();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const t = (ar, en) => (isArabic ? ar : en);

  if (!session) return <Navigate to="/login" replace />;

  function signOut() {
    for (const storage of [localStorage, sessionStorage]) {
      storage.removeItem("token");
      storage.removeItem("user");
    }
    navigate("/login", { replace: true });
  }

  return (
    <div
      className="ad-root"
      data-theme={isDark ? "dark" : "light"}
      dir={isArabic ? "rtl" : "ltr"}
    >
      <aside className={open ? "ad-side open" : "ad-side"}>
        <Link to="/guide" className="ad-logo">
          <img
            src={isDark ? "/images/logo-dark.png" : "/images/logo-light.png"}
            alt="Sindibad"
          />
        </Link>
        <nav
          className="ad-nav"
          aria-label={t("قائمة المرشد", "Guide navigation")}
        >
          <NavLink end to="/guide" onClick={() => setOpen(false)}>
            {t("نظرة عامة", "Overview")}
          </NavLink>
          <NavLink to="/guide/profile" onClick={() => setOpen(false)}>
            {t("الملف الشخصي", "My profile")}
          </NavLink>
        </nav>
      </aside>
      <div className="ad-main">
        <header className="ad-top">
          <button
            type="button"
            className="ad-icon ad-menu"
            aria-expanded={open}
            aria-label={t("قائمة المرشد", "Toggle guide menu")}
            onClick={() => setOpen(!open)}
          >
            ☰
          </button>
          <strong>{session.user.name}</strong>
          <div className="ad-top-actions">
            <ThemeToggle isDark={isDark} onToggle={toggleTheme} />
            <button type="button" className="ad-ghost" onClick={signOut}>
              {t("تسجيل الخروج", "Sign out")}
            </button>
          </div>
        </header>
        <main className="ad-content">
          <Outlet context={{ token: session.token }} />
        </main>
      </div>
    </div>
  );
}
