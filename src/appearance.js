import { themeOptions } from "../shared/theme-options.js";

const storageKey = "mermaid-studio-page-theme-v1";
const themes = new Set(themeOptions.pageTheme);

export function setupAppearance({ initialTheme, onChange } = {}) {
  const menu = document.getElementById("page-theme");
  let selected = "studio";
  try {
    const saved = initialTheme ?? localStorage.getItem(storageKey);
    if (themes.has(saved)) selected = saved;
  } catch {
    // The chooser still works when browser storage is unavailable.
  }
  function apply(value) {
    document.documentElement.dataset.pageTheme = value;
    menu.value = value;
  }
  apply(selected);
  menu.addEventListener("change", () => {
    if (!themes.has(menu.value)) return;
    apply(menu.value);
    if (onChange) {
      onChange(menu.value);
      return;
    }
    try {
      localStorage.setItem(storageKey, menu.value);
    } catch {}
  });
}
