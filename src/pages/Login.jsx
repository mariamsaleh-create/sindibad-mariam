import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login, redirectByRole } from "../services/authService";
import { useSettings } from "../context/SettingsContext";
import { showSindibadAlert } from "../utils/sindibadAlert";
import "./Login.css";

const T = {
  en: {
    back: "Back to Home",
    portal: "SINDIBAD",
    title: "Welcome back",
    sub: "Sign in to continue your journey.",
    email: "Email",
    emailPh: "you@example.com",
    pass: "Password",
    remember: "Keep me signed in on this device",
    signin: "Sign In",
    signing: "Signing in...",
    newTo: "New to Sindibad?",
    create: "Create an account",
    head: "Your Next Great Adventure Begins in Jordan.",
    text: "Sign in to discover ancient wonders, hidden gems and private expeditions curated with certified local guides.",
    chips: ["Verified Guides", "Secure Booking", "Authentic Experiences"],
    eEmpty: "Please enter your email",
    eBad: "Enter a valid email address",
    pRequired: "Please enter your password",
    wrong:
      "Email or password is incorrect, or this account is not approved or active yet.",
    pending: "Your guide application is awaiting approval.",
    unavailable:
      "Sign-in could not be completed. Check the server connection and try again.",
  },
  ar: {
    back: "العودة للرئيسية",
    portal: "سندباد",
    title: "مرحباً بعودتك",
    sub: "سجّل دخولك لتكمل رحلتك.",
    email: "البريد الإلكتروني",
    emailPh: "you@example.com",
    pass: "كلمة المرور",
    remember: "ابقني مسجّلاً على هذا الجهاز",
    signin: "تسجيل الدخول",
    signing: "جارٍ الدخول...",
    newTo: "جديد على سندباد؟",
    create: "أنشئ حساباً",
    head: "مغامرتك العظيمة القادمة تبدأ في الأردن.",
    text: "سجّل دخولك لتكتشف العجائب القديمة والكنوز المخفية ورحلات خاصة مع مرشدين محليين معتمدين.",
    chips: ["مرشدون موثّقون", "حجز آمن", "تجارب أصيلة"],
    eEmpty: "الرجاء إدخال البريد الإلكتروني",
    eBad: "أدخل بريداً إلكترونياً صحيحاً",
    pRequired: "أدخل كلمة المرور",
    wrong:
      "راجع البريد وكلمة المرور، وتأكد أن الحساب نشط وطلب المرشد موافق عليه.",
    pending: "طلب انضمامك كمرشد بانتظار موافقة الإدارة.",
    unavailable: "تعذّر تسجيل الدخول. تأكد من الاتصال بالسيرفر وجرّب مجددًا.",
  },
};

export default function Login() {
  const navigate = useNavigate();
  const submitLock = useRef(false);
  const { language: lang, changeLanguage: setLang } = useSettings();
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem("theme") === "dark";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const theme = dark ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("theme", theme);
    } catch {
      // Theme still works when storage is unavailable.
    }
  }, [dark]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const t = T[lang];

  async function submit(e) {
    e.preventDefault();
    if (submitLock.current) return;
    const errs = {};
    if (!email.trim()) errs.email = t.eEmpty;
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) errs.email = t.eBad;
    if (!password.trim()) errs.password = t.pRequired;
    setErrors(errs);
    if (Object.keys(errs).length) return;

    submitLock.current = true;
    setLoading(true);
    try {
      const { token, user } = await login(email.trim(), password);
      const store = remember ? localStorage : sessionStorage;
      const otherStore = remember ? sessionStorage : localStorage;
      otherStore.removeItem("token");
      otherStore.removeItem("user");
      store.setItem("token", token);
      store.setItem("user", JSON.stringify(user));
      navigate(redirectByRole[user.role] || "/");
    } catch (error) {
      const message =
        error.code === "PENDING"
          ? t.pending
          : error.code === "CREDENTIALS"
            ? t.wrong
            : t.unavailable;
      void showSindibadAlert({
        icon: "error",
        title: lang === "ar" ? "فشل تسجيل الدخول" : "Sign-in failed",
        text: message,
        isArabic: lang === "ar",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="lg-root"
      data-theme={dark ? "dark" : "light"}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      <section className="lg-hero">
        <Link to="/" className="lg-logo">
          <img
            src="/images/logo-dark.png"
            alt={lang === "ar" ? "سندباد" : "Sindibad"}
          />
        </Link>
        <div>
          <span className="lg-badge">JORDAN HERITAGE & LUXURY EXPEDITIONS</span>
          <h1>{t.head}</h1>
          <p>{t.text}</p>
          <div className="lg-chips">
            {t.chips.map((c) => (
              <span key={c}>✓ {c}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="lg-panel">
        <div className="lg-bar">
          <Link to="/">
            {lang === "ar" ? "→" : "←"} {t.back}
          </Link>
          <div className="lg-actions">
            <div className="lg-seg">
              <button
                type="button"
                className={lang === "en" ? "on" : ""}
                onClick={() => setLang("en")}
              >
                EN
              </button>
              <button
                type="button"
                className={lang === "ar" ? "on" : ""}
                onClick={() => setLang("ar")}
              >
                AR
              </button>
            </div>
            <button
              type="button"
              className="lg-theme-toggle"
              onClick={() => setDark(!dark)}
              aria-label={
                lang === "ar"
                  ? dark
                    ? "تفعيل الوضع الفاتح"
                    : "تفعيل الوضع الداكن"
                  : dark
                    ? "Switch to light mode"
                    : "Switch to dark mode"
              }
            >
              {dark ? (
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42" />
                </svg>
              ) : (
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20.9 13.1A9 9 0 0 1 10.9 3.1a9 9 0 1 0 10 10Z" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <form className="lg-card " onSubmit={submit} noValidate>
          <span className="lg-eyebrow">{t.portal}</span>
          <h2>{t.title}</h2>
          <p className="lg-sub">{t.sub}</p>

          <div className="lg-field">
            <label htmlFor="lg-email">{t.email}</label>
            <div className="lg-input">
              <input
                id="lg-email"
                type="email"
                autoComplete="email"
                placeholder={t.emailPh}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!errors.email}
              />
            </div>
            {errors.email && (
              <p className="lg-err" role="alert">
                {errors.email}
              </p>
            )}
          </div>

          <div className="lg-field">
            <label htmlFor="lg-pass">{t.pass}</label>
            <div className="lg-input">
              <input
                id="lg-pass"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={!!errors.password}
              />
              <button
                type="button"
                className="lg-eye"
                onClick={() => setShow(!show)}
                aria-label={
                  lang === "ar"
                    ? show
                      ? "إخفاء كلمة المرور"
                      : "إظهار كلمة المرور"
                    : show
                      ? "Hide password"
                      : "Show password"
                }
              >
                {show ? "🙈" : "👁"}
              </button>
            </div>
            {errors.password && (
              <p className="lg-err" role="alert">
                {errors.password}
              </p>
            )}
          </div>

          <div className="lg-row">
            <label>
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />{" "}
              {t.remember}
            </label>
          </div>

          <button className="lg-submit" disabled={loading}>
            {loading ? t.signing : t.signin}
          </button>

          <p className="lg-new">
            {t.newTo} <Link to="/register">{t.create}</Link>
          </p>
        </form>
      </section>
    </div>
  );
}
