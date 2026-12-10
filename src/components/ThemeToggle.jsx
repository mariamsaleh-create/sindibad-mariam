import { useSettings } from "../context/SettingsContext";

export default function ThemeToggle({ isDark, onToggle }) {
  const { isArabic } = useSettings();
  const themeLabel = isArabic
    ? isDark
      ? "تفعيل الوضع الفاتح"
      : "تفعيل الوضع الداكن"
    : isDark
      ? "Switch to light mode"
      : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={themeLabel}
      title={themeLabel}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: "38px",
        height: "38px",
        flexShrink: 0,
        borderRadius: "50%",
        border: "1px solid var(--ad-line, var(--line))",
        background: "var(--ad-card, var(--card))",
        color: "var(--ad-text, var(--ink))",
      }}
    >
      {isDark ? (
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
  );
}
