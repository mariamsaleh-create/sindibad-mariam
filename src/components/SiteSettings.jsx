import ThemeToggle from "./ThemeToggle";
import { useTheme } from "../context/useTheme";
import { useSettings } from "../context/SettingsContext";
import { CURRENCIES } from "../services/currency";

export default function SiteSettings() {
  const { language, changeLanguage, isArabic, currency, changeCurrency } =
    useSettings();

  const { isDark, toggleTheme } = useTheme();

  const selectStyle = {
    height: "38px",
    maxWidth: "100%",
    padding: "0 8px",
    borderRadius: "8px",
    border: "1px solid var(--line)",
    background: "var(--card)",
    color: "var(--ink)",
    font: "inherit",
    cursor: "pointer",
  };

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
        flexWrap: "nowrap",
        flexShrink: 0,
      }}
    >
      <ThemeToggle isDark={isDark} onToggle={toggleTheme} />

      <select
        value={language}
        onChange={(event) => changeLanguage(event.target.value)}
        aria-label={isArabic ? "لغة الموقع" : "Site language"}
        style={selectStyle}
      >
        <option value="en">English</option>
        <option value="ar">العربية</option>
      </select>

      <select
        value={currency}
        onChange={(event) => changeCurrency(event.target.value)}
        aria-label={isArabic ? "عملة عرض الأسعار" : "Display currency"}
        title={isArabic ? "عملة عرض الأسعار" : "Display currency"}
        style={selectStyle}
      >
        {CURRENCIES.map((code) => (
          <option key={code} value={code}>
            {code}
          </option>
        ))}
      </select>
    </div>
  );
}
