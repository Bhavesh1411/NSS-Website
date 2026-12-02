/* The original NSS curtain plays once on a direct homepage visit in this tab. */
(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches || (location.hash && location.hash !== '#home')) return;

  try {
    if (sessionStorage.getItem('nss_tsec_intro_v1')) return;
    sessionStorage.setItem('nss_tsec_intro_v1', '1');
  } catch { return; }
  if (document.documentElement.hasAttribute('data-nss-navigation')) return;

  const intro = document.createElement('div');
  intro.id = 'nss-intro';
  intro.setAttribute('aria-hidden', 'true');
  intro.innerHTML = `
    <div class="intro-logo-wrap"><img class="intro-logo" src="assets/web/nss_logo-nav.webp" alt=""></div>
    <div class="intro-text-block">
      <div class="intro-line1"><span></span></div>
      <div class="intro-line2"><span></span></div>
    </div>
    <div class="intro-line-decor"></div>`;

  const lines = [
    { element: intro.querySelector('.intro-line1 span'), text: 'TSEC NSS UNIT', start: 540, step: 26 },
    { element: intro.querySelector('.intro-line2 span'), text: 'MH09SB39', start: 900, step: 28 }
  ];
  const cursor = document.createElement('span');
  cursor.className = 'intro-cursor';

  let frame;
  let started;
  const listeners = new AbortController();
  function finish() {
    cancelAnimationFrame(frame);
    clearTimeout(deadline);
    listeners.abort();
    intro.remove();
  }

  // A deliberate interaction can dismiss the decorative curtain immediately.
  for (const event of ['pointerdown', 'keydown', 'wheel', 'pagehide']) {
    window.addEventListener(event, finish, { capture: true, passive: true, signal: listeners.signal });
  }
  motion.addEventListener('change', finish, { signal: listeners.signal });
  intro.addEventListener('animationend', event => {
    if (event.target === intro) finish();
  });
  const emblem = intro.querySelector('.intro-logo-wrap');
  emblem.addEventListener('animationstart', event => {
    if (event.animationName !== 'intro-roll') return;
    const roll = emblem.getAnimations?.().find(animation => animation.animationName === 'intro-roll');
    started = roll?.startTime ?? performance.now();
    frame = requestAnimationFrame(type);
  });

  document.body.prepend(intro);
  const deadline = setTimeout(finish, 2600);
  function type(now) {
    let typing = false;
    for (const { element, text, start, step } of lines) {
      const elapsed = now - started - start;
      const length = Math.max(0, Math.min(text.length, Math.floor(elapsed / step) + 1));
      const visible = text.slice(0, length);
      if (element.textContent !== visible) element.textContent = visible;
      if (elapsed >= 0 && elapsed < text.length * step) {
        if (element.parentElement.lastChild !== cursor) element.after(cursor);
        typing = true;
      }
    }
    if (!typing) cursor.remove();
    if (now - started < 1140) frame = requestAnimationFrame(type);
  }
})();
