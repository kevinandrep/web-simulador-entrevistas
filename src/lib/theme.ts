export const THEME_STORAGE_KEY = "ensayo-theme";

/** Runs before the page paints, including when storage is unavailable. */
export const themeBootstrap = `(() => {
  let preference;
  try { preference = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)}); } catch {}
  const systemDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = preference === 'dark' || (preference !== 'light' && systemDark) ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
})();`;
