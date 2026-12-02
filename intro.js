/* First visit in a tab: a brief unit signature above the hero title. */
(() => {
  const hero = document.querySelector('.hero-content');
  if (!hero || (location.hash && location.hash !== '#home') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try {
    if (sessionStorage.getItem('nss_tsec_intro_v1')) return;
    sessionStorage.setItem('nss_tsec_intro_v1', '1');
  } catch { return; }

  const intro = document.createElement('div');
  intro.id = 'nss-intro';
  intro.innerHTML = '<img src="assets/web/nss_logo-nav.webp" alt=""><span>TSEC NSS UNIT<br>MH09SB39</span>';
  hero.prepend(intro);
  intro.addEventListener('animationend', () => intro.remove(), { once: true });
  setTimeout(() => intro.remove(), 1400);
})();
