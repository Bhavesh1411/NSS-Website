/* Carry the NSS loader across native same-tab navigation. */
(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'nss_page_navigation';
  const visibleMs = 460;
  let overlay;
  let timer;

  const status = document.createElement('div');
  status.id = 'nss-offline';
  status.setAttribute('role', 'status');
  document.body.append(status);
  function syncConnection() {
    status.hidden = navigator.onLine;
    status.textContent = navigator.onLine ? '' : 'Check your internet connection';
  }
  window.addEventListener('online', syncConnection);
  window.addEventListener('offline', syncConnection);
  syncConnection();

  function reset() {
    clearTimeout(timer);
    overlay?.remove();
    overlay = null;
  }

  function show(started, outgoing = false) {
    reset();
    overlay = document.createElement('div');
    overlay.id = 'nss-preloader';
    overlay.setAttribute('role', 'status');
    overlay.classList.toggle('is-outgoing', outgoing);
    overlay.style.setProperty('--loader-phase', `-${Math.max(0, Date.now() - started)}ms`);
    overlay.innerHTML = `
      <div class="preloader-logo-wrap"><img src="assets/web/nss_logo-nav.webp" alt=""></div>
      <div class="preloader-bar-track" aria-hidden="true"><div class="preloader-bar-fill"></div></div>
      <span class="preloader-text">Loading…</span>`;
    document.body.prepend(overlay);
  }

  function leave() {
    if (!overlay || overlay.classList.contains('is-leaving')) return;
    clearTimeout(timer);
    overlay.classList.add('is-leaving');
    overlay.addEventListener('transitionend', reset, { once: true });
    timer = setTimeout(reset, 180);
  }

  let pending;
  const pagePath = url => url.pathname.replace(/\/index(?:\.html)?$/i, '/').replace(/\.html$/i, '');
  try {
    pending = JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
  } catch { /* Native navigation still works with storage disabled. */ }

  const here = new URL(location.href);
  if (pending?.page === pagePath(here) && pending.search === here.search &&
      pending.hash === here.hash && Date.now() - pending.started < 10000) {
    document.documentElement.setAttribute('data-nss-navigation', '');
    if (!motion.matches) {
      show(pending.started);
      // DOM readiness ends the loading state. This deadline also covers stalled scripts.
      timer = setTimeout(leave, 1200);
      document.addEventListener('DOMContentLoaded', () => {
        if (!overlay || overlay.classList.contains('is-leaving')) return;
        clearTimeout(timer);
        timer = setTimeout(leave, Math.max(0, visibleMs - (Date.now() - pending.started)));
      }, { once: true });
    }
  }

  window.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target.toLowerCase() !== '_self')) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || !/\/(?:index|events|teams|testimonials)(?:\.html)?$|\/$/i.test(url.pathname) ||
        (pagePath(url) === pagePath(here) && url.search === here.search)) return;

    const started = Date.now();
    try {
      sessionStorage.setItem(key, JSON.stringify({ page: pagePath(url), search: url.search, hash: url.hash, started }));
    } catch { /* The link is still followed normally. */ }
    if (motion.matches) return;
    show(started, true);
    timer = setTimeout(leave, 1200);
  });

  motion.addEventListener('change', reset);
  window.addEventListener('pagehide', reset);
  window.addEventListener('pageshow', event => { if (event.persisted) reset(); });
})();
