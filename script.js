(() => {
  const root = document.documentElement;
  const toggle = document.querySelector('.theme-toggle');
  const year = document.querySelector('#year');

  if (year) year.textContent = String(new Date().getFullYear());

  const currentTheme = () => {
    if (root.dataset.theme) return root.dataset.theme;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };

  const syncToggle = () => {
    if (toggle) toggle.setAttribute('aria-pressed', String(currentTheme() === 'dark'));
  };

  toggle?.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    localStorage.setItem('theme', next);
    syncToggle();
  });

  syncToggle();
})();
