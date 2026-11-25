export const themeOptions = {
  pageTheme: ["studio", "ocean", "forest", "sand", "midnight", "darcula"],
  previewTheme: ["studio", "default", "forest", "dark"],
};

export function themePreferences(values) {
  return Object.fromEntries(
    Object.entries(themeOptions).map(([key, options]) => [
      key,
      options.includes(values?.[key]) ? values[key] : "studio",
    ]),
  );
}
