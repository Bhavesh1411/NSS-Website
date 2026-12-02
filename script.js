/* Shared navigation and progressive motion for the static pages. */
(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const header = document.querySelector('#navbar');
  const menu = header.querySelector('.menu-toggle');
  const links = header.querySelector('.nav-links');
  const compact = matchMedia('(max-width: 800px)');

  function closeMenu() {
    menu.setAttribute('aria-expanded', 'false');
  }

  menu.hidden = false;
  menu.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
  });
  links.addEventListener('click', closeMenu);
  header.addEventListener('focusout', event => {
    if (!header.contains(event.relatedTarget)) closeMenu();
  });
  document.addEventListener('pointerdown', event => {
    if (!header.contains(event.target)) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menu.focus();
    }
  });
  compact.addEventListener('change', closeMenu);

  const hero = document.querySelector('#hero');
  if (hero) {
    const syncHeader = () => header.classList.toggle('scrolled', scrollY > 40);
    syncHeader();
    window.addEventListener('scroll', syncHeader, { passive: true });
    initHero(hero);
  }

  // Start the first visible reveals when the intro or navigation curtain clears.
  const curtain = document.querySelector('#nss-intro, #nss-preloader');
  if (curtain) {
    const removal = new MutationObserver(() => {
      if (curtain.isConnected) return;
      removal.disconnect();
      initReveals();
    });
    removal.observe(document.body, { childList: true });
  } else {
    initReveals();
  }

  function initReveals() {
    if (motion.matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
    const pending = new Map();
    const active = new Set();
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        const play = pending.get(target);
        pending.delete(target);
        if (!motion.matches) play();
      }
    }, { rootMargin: '0px 0px -6% 0px' });

    motion.addEventListener('change', () => {
      if (motion.matches) active.forEach(animation => animation.cancel());
    });

    function animate(element, from, duration, delay = 0) {
      const animation = element.animate([from, {}], {
        duration, delay, fill: 'backwards', easing: 'cubic-bezier(.22,.61,.36,1)'
      });
      active.add(animation);
      const forget = () => active.delete(animation);
      animation.finished.then(forget, forget);
      return animation;
    }

    function watch(selector, play) {
      document.querySelectorAll(selector).forEach((element, index) => {
        pending.set(element, () => play(element, index));
        observer.observe(element);
      });
    }

    function letters(heading) {
      const original = [...heading.childNodes];
      const text = heading.textContent.trim();
      const visual = document.createElement('span');
      visual.setAttribute('aria-hidden', 'true');
      const glyphs = [];
      for (const part of text.split(/(\s+)/)) {
        if (/^\s+$/.test(part)) {
          visual.append(part);
          continue;
        }
        const word = document.createElement('span');
        word.className = 'reveal-word';
        for (const character of part) {
          const glyph = document.createElement('span');
          glyph.className = 'reveal-letter';
          glyph.textContent = character;
          word.append(glyph);
          glyphs.push(glyph);
        }
        visual.append(word);
      }
      if (!glyphs.length) return;
      const label = heading.getAttribute('aria-label');
      heading.setAttribute('aria-label', label ?? text);
      heading.replaceChildren(visual);

      const stagger = Math.min(13, 215 / Math.max(1, glyphs.length - 1));
      const animations = glyphs.map((glyph, index) =>
        animate(glyph, { opacity: .34, translate: '0 14px' }, 225, index * stagger));
      const restore = () => {
        heading.replaceChildren(...original);
        if (label === null) heading.removeAttribute('aria-label');
      };
      animations.at(-1).finished.then(restore, restore);
    }

    watch('.who-we-are-title, .objectives-title, .events-title, .team-title, .magazine-title', letters);
    watch('.who-we-are-text, .objectives-text, .magazine-subtitle', (element, index) =>
      animate(element, { opacity: .57, translate: '0 18px' }, 250, 25 + index % 3 * 22));
    watch('.objective-card, #events .event-card, .magazine-card, .team-card:not([data-copy]), .testimonial-card',
      (element, index) => animate(element, { opacity: .66, translate: '0 19px', scale: .98 }, 275, index % 4 * 32));
    watch('.logo-wrapper', element => animate(element, { opacity: .65, scale: .85 }, 300));
    watch('.section-header .divider', element => animate(element, { scale: '.04 1' }, 280, 44));
    watch('.footer-main-grid', element => animate(element, { opacity: .74, translate: '0 18px' }, 270));
    watch('.hero-title', element => animate(element, { opacity: .65, scale: .94 }, 300));
    watch('.hero-quote', element => animate(element, { opacity: .62, translate: '0 10px' }, 240, 54));
    watch('.testimonials-title', element => animate(element, { opacity: .60, translate: '0 -12px' }, 275));
    watch('.testimonials-subtitle', element => animate(element, { opacity: .65, translate: '0 10px' }, 230, 48));
  }

  function initHero(section) {
    const slides = [...section.querySelectorAll('.slide')];
    const pagination = section.querySelector('.slider-dots');
    const toggle = section.querySelector('.slider-toggle');
    let current = 0;
    let requested = 0;
    let timer;
    let loading = false;
    let visible = true;
    let paused = false;
    let playWhileFocused = false;

    const dots = slides.map((slide, index) => {
      const dot = document.createElement('button');
      dot.className = 'dot';
      dot.setAttribute('aria-label', 'Show slide ' + (index + 1));
      dot.setAttribute('aria-pressed', String(index === 0));
      dot.onclick = () => show(index);
      pagination.append(dot);
      return dot;
    });

    async function show(index) {
      requested = (index + slides.length) % slides.length;
      const next = requested;
      const image = slides[next].querySelector('img');
      if (!image.src) image.src = image.dataset.src;
      loading = true;
      try {
        await image.decode();
      } catch {
        return;
      } finally {
        if (next === requested) loading = false;
      }
      if (next !== requested) return;
      slides[current].classList.remove('active');
      dots[current].setAttribute('aria-pressed', 'false');
      current = next;
      slides[current].classList.add('active');
      dots[current].setAttribute('aria-pressed', 'true');
    }

    function sync() {
      clearInterval(timer);
      toggle.hidden = motion.matches;
      toggle.textContent = paused ? '▶' : 'Ⅱ';
      toggle.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
      if (visible && !paused && !motion.matches && !document.hidden &&
          (playWhileFocused || !section.matches(':hover, :focus-within'))) {
        timer = setInterval(() => {
          if (!loading) show(requested + 1);
        }, 5000);
      }
    }
    toggle.onclick = () => {
      paused = !paused;
      playWhileFocused = !paused;
      sync();
    };
    section.querySelector('#prev-slide').onclick = () => show(requested - 1);
    section.querySelector('#next-slide').onclick = () => show(requested + 1);
    ['mouseenter', 'mouseleave', 'focusin'].forEach(type => section.addEventListener(type, () => {
      playWhileFocused = false;
      sync();
    }));
    section.addEventListener('focusout', () => requestAnimationFrame(sync));
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(section);
    }
    section.querySelector('.slider-controls').hidden = false;
    pagination.parentElement.hidden = false;
    sync();
  }

  const council = document.querySelector('#council-marquee-container');
  if (council) initCouncil(council);

  function initCouncil(viewport) {
    const track = viewport.firstElementChild;
    const toggle = document.querySelector('.council-toggle');
    let animation;
    let visible = false;
    let paused = false;
    // In manual mode the original row scrolls natively by touch or keyboard.
    function sync() {
      const manual = paused || motion.matches;
      toggle.hidden = motion.matches;
      toggle.textContent = paused ? 'Play council slideshow' : 'Pause council slideshow';
      if (manual) {
        animation?.cancel();
        animation = null;
        track.querySelectorAll('[data-copy]').forEach(copy => copy.remove());
        return;
      }
      if (!animation) {
        const cards = [...track.children];
        for (const card of cards) {
          const copy = card.cloneNode(true);
          copy.dataset.copy = '';
          copy.inert = true;
          copy.setAttribute('aria-hidden', 'true');
          track.append(copy);
        }
        const distance = cards.length * (cards[0].offsetWidth + parseFloat(getComputedStyle(track).gap));
        animation = track.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-' + distance + 'px)' }],
          { duration: 35000, iterations: Infinity });
      }
      if (visible && !document.hidden && !viewport.matches(':hover, :focus-within')) animation.play();
      else animation.pause();
    }
    if (!track.animate || !('IntersectionObserver' in window)) return;
    toggle.onclick = () => { paused = !paused; viewport.scrollLeft = 0; sync(); };
    viewport.addEventListener('focusin', () => { paused = true; sync(); });
    viewport.addEventListener('touchstart', () => { paused = true; sync(); }, { passive: true });
    ['mouseenter', 'mouseleave'].forEach(type => viewport.addEventListener(type, sync));
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(viewport);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
  }

  const accents = document.querySelectorAll('lottie-player');
  if (accents.length && 'IntersectionObserver' in window) {
    const enabled = matchMedia('(min-width: 769px) and (prefers-reduced-motion: no-preference)');
    let playerScript;
    const requested = new WeakSet();
    const ready = new WeakSet();
    const inView = new Set();
    function update() {
      accents.forEach(player => {
        if (!enabled.matches || document.hidden || !inView.has(player)) {
          player.pause?.();
          return;
        }
        if (!playerScript) {
          playerScript = document.createElement('script');
          playerScript.src = 'https://unpkg.com/@lottiefiles/lottie-player@2.0.8/dist/lottie-player.js';
          customElements.whenDefined('lottie-player').then(update);
          document.head.append(playerScript);
        }
        if (!player.load) return;
        if (!requested.has(player)) {
          requested.add(player);
          player.addEventListener('ready', () => {
            ready.add(player);
            update();
          }, { once: true });
          player.updateComplete.then(() => player.load(player.dataset.src));
        } else if (ready.has(player)) player.play();
      });
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) inView.add(entry.target);
        else inView.delete(entry.target);
      }
      update();
    });
    accents.forEach(el => observer.observe(el));
    enabled.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
  }
})();
