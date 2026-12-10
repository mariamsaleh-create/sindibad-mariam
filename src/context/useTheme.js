import { useEffect, useState } from "react";

export function useTheme() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("theme") === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;

    try {
      localStorage.setItem("theme", theme);
    } catch {
      // يظل الزر يعمل إذا كان المتصفح لا يسمح بالحفظ.
    }
  }, [theme]);

  const isDark = theme === "dark";

  function toggleTheme() {
    setTheme((current) => current === "dark" ? "light" : "dark");
  }

  return { isDark, toggleTheme };
}
