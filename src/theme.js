// Light or dark theme: your saved choice, else your device's setting. Applied as data-theme on <html>.
const KEY = 'tb_theme';

export function currentTheme() {
    try {
        const saved = localStorage.getItem(KEY);
        if (saved === 'light' || saved === 'dark') return saved;
    } catch { /* ignore */ }
    return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function applyTheme(theme = currentTheme(), save = false) {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f3f4f7' : '#1f2024');
    if (save) { try { localStorage.setItem(KEY, theme); } catch { /* ignore */ } }
}
