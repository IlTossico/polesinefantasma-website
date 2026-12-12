(() => {
  const headings = document.querySelectorAll('.articles-story h1:not(.sr-only)');
  if (!headings.length) return;
  const measure = () => headings.forEach((heading) => {
    const lines = [];
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      range.selectNodeContents(walker.currentNode);
      for (const rect of range.getClientRects()) {
        if (!rect.width || !rect.height) continue;
        const line = lines.find((item) => Math.min(item.bottom, rect.bottom) - Math.max(item.top, rect.top) > Math.min(item.height, rect.height) / 2);
        if (line) {
          line.left = Math.min(line.left, rect.left);
          line.right = Math.max(line.right, rect.right);
        } else lines.push({ top: rect.top, bottom: rect.bottom, height: rect.height, left: rect.left, right: rect.right });
      }
    }
    const width = Math.max(0, ...lines.map((line) => line.right - line.left));
    heading.style.setProperty('--heading-line-width', `${width}px`);
  });
  let frame;
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
  };
  const observer = new ResizeObserver(schedule);
  headings.forEach((heading) => observer.observe(heading));
  measure();
  document.fonts.ready.then(schedule);
  window.addEventListener('resize', schedule);
})();

(() => {
  const button = document.querySelector('.back-to-top');
  if (!button) return;
  const hero = document.querySelector('.hero');
  const footer = document.querySelector('.site-footer');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let previousY = window.scrollY;
  let direction = 0;
  let distance = 0;
  let returningToTop = false;
  let frame;

  const show = (value) => {
    button.inert = !value;
    button.classList.toggle('is-visible', value);
  };
  const update = () => {
    frame = null;
    // Limita il rimbalzo dello scroll su touch ai confini del documento.
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const y = Math.max(0, Math.min(window.scrollY, maxY));
    const delta = y - previousY;
    previousY = y;
    const pastHero = hero ? hero.getBoundingClientRect().bottom <= 0 : y > Math.min(450, window.innerHeight / 2);
    if (y <= 1) returningToTop = false;
    if (!pastHero || returningToTop) {
      direction = 0;
      distance = 0;
      show(false);
    } else if (delta) {
      const nextDirection = Math.sign(delta);
      distance = nextDirection === direction ? distance + Math.abs(delta) : Math.abs(delta);
      direction = nextDirection;
      // I piccoli assestamenti non invertono la visibilita del controllo.
      if (distance >= (direction < 0 ? 12 : 8)) show(direction < 0);
    }
    const overlap = footer ? Math.max(0, window.innerHeight - footer.getBoundingClientRect().top) : 0;
    button.style.setProperty('--footer-overlap', `${overlap}px`);
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  const observer = new ResizeObserver(schedule);
  if (hero) observer.observe(hero);
  if (footer) observer.observe(footer);
  const interruptReturn = () => { returningToTop = false; };
  window.addEventListener('wheel', interruptReturn, { passive: true });
  window.addEventListener('touchstart', interruptReturn, { passive: true });
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) interruptReturn();
  });
  button.addEventListener('click', () => {
    returningToTop = true;
    show(false);
    document.querySelector('.brand')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: motion.matches ? 'instant' : 'smooth' });
  });
  update();
})();

(() => {
  const root = document.documentElement;
  const heading = document.querySelector('[data-fit-title]');
  if (heading) {
    const mobile = window.matchMedia('(max-width: 767px)');
    const words = heading.querySelector('.title-ink').textContent.match(/\S+/g) || [];
    const fit = () => {
      heading.style.removeProperty('font-size');
      if (!mobile.matches || !words.length) return;
      const style = getComputedStyle(heading);
      const available = heading.clientWidth;
      if (!available) return;
      // Misura parole intere con il font reale, senza alterare l'animazione del titolo.
      const probe = document.createElement('span');
      probe.style.cssText = 'position:fixed;visibility:hidden;white-space:nowrap;pointer-events:none;';
      probe.style.font = style.font;
      probe.style.letterSpacing = style.letterSpacing;
      probe.setAttribute('aria-hidden', 'true');
      document.body.append(probe);
      const fits = (size) => {
        probe.style.fontSize = `${size}px`;
        return words.every((word) => {
          probe.textContent = word;
          return probe.getBoundingClientRect().width <= available;
        });
      };
      const original = parseFloat(style.fontSize);
      if (!fits(original)) {
        let low = 0;
        let high = original;
        while (high - low > .1) {
          const middle = (low + high) / 2;
          if (fits(middle)) low = middle;
          else high = middle;
        }
        heading.style.fontSize = `${low}px`;
      }
      probe.remove();
    };
    fit();
    document.fonts.ready.then(fit);
    window.addEventListener('resize', fit);
  }
  if (root.dataset.typewriter !== 'pending') return;

  const title = document.querySelector('.hero .title-ink');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!title?.textContent.trim()) {
    delete root.dataset.typewriter;
    return;
  }

  const text = title.textContent;
  let timer;
  const finish = () => {
    clearTimeout(timer);
    delete root.dataset.typewriter;
    title.textContent = text;
    motion.removeEventListener('change', onMotionChange);
  };
  const onMotionChange = () => { if (motion.matches) finish(); };
  motion.addEventListener('change', onMotionChange);
  if (motion.matches) {
    finish();
    return;
  }

  const letters = Array.from(text, (letter) => {
    const span = document.createElement('span');
    span.textContent = letter;
    return span;
  });
  title.replaceChildren(...letters);
  let index = 0;
  const type = () => {
    if (root.dataset.typewriter !== 'pending') return;
    letters[index].classList.add('is-typed');
    index += 1;
    if (index === letters.length) {
      finish();
      return;
    }
    // Battute secche e piccole esitazioni, soprattutto tra le due parole.
    const pause = letters[index - 1].textContent === ' ' || index === 3 || index === 12;
    timer = setTimeout(type, pause ? 300 : 100 + Math.random() * 54);
  };
  const start = () => {
    if (root.dataset.typewriter === 'pending') timer = setTimeout(type, 450);
  };
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
})();

(() => {
  const navigation = document.querySelector('#navigation');
  const mobile = window.matchMedia('(max-width: 1199px)');

  document.addEventListener('click', (event) => {
    if (mobile.matches && !navigation.contains(event.target)) navigation.open = false;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (mobile.matches && navigation.open) {
      navigation.open = false;
      navigation.querySelector('summary').focus();
    }
  });
  navigation.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      if (mobile.matches) navigation.open = false;
    });
  });
  // Allinea lo stato nativo di details alla versione desktop, anche dopo un resize.
  const syncNavigation = () => { navigation.open = !mobile.matches; };
  syncNavigation();
  mobile.addEventListener('change', syncNavigation);
  const emailButton = document.querySelector('#email-feedback');
  if (emailButton && navigator.clipboard?.writeText) {
    const status = emailButton.parentElement.querySelector('.copy-status');
    const tooltip = document.querySelector('#email-tooltip');
    const email = emailButton.getAttribute('href').slice('mailto:'.length);
    let statusTimeout;
    emailButton.setAttribute('role', 'button');
    emailButton.setAttribute('aria-label', `Copia ${email} negli appunti`);
    emailButton.setAttribute('aria-describedby', tooltip.id);
    tooltip.hidden = false;
    emailButton.addEventListener('focus', () => { tooltip.hidden = false; });
    emailButton.parentElement.addEventListener('pointerleave', () => { tooltip.hidden = false; });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') tooltip.hidden = true;
    });
    emailButton.addEventListener('keydown', (event) => {
      if (event.key === ' ') {
        event.preventDefault();
        emailButton.click();
      }
    });
    emailButton.addEventListener('click', async (event) => {
      event.preventDefault();
      tooltip.hidden = true;
      clearTimeout(statusTimeout);
      status.textContent = '';
      try {
        await navigator.clipboard.writeText(email);
        status.textContent = 'Copiato!';
      } catch {
        status.textContent = 'Copia non riuscita';
      }
      statusTimeout = setTimeout(() => { status.textContent = ''; }, 2000);
    });
  }
})();
