// This document script arms the cover before the landing renders.
(() => {
  const root = document.documentElement;
  const landing = `/${root.lang}`;
  if (location.pathname !== landing && location.pathname !== `${landing}/`) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData)
    return;

  try {
    if (sessionStorage.getItem('rah-seen') === '1') return;
  } catch {
    // Leave the cover off when session storage is unavailable.
    return;
  }

  root.classList.add('pl-on');
  // Release the cover even if the application fails to load.
  setTimeout(() => root.classList.remove('pl-on'), 2400);
})();
