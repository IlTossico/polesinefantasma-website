(() => {
  const map = document.querySelector('.map-pins');
  if (!map) return;
  const pins = [...map.querySelectorAll('.map-pin')];
  const panel = document.createElement('section');
  panel.id = 'map-popup';
  panel.className = 'map-popup';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-labelledby', 'map-popup-title');
  panel.innerHTML = '<header class="map-popup-header"><div><h2 id="map-popup-title"></h2><p class="map-popup-count"></p></div><button type="button" class="map-popup-close" aria-label="Chiudi anteprime">×</button></header><div class="map-popup-content"></div>';
  document.body.append(panel);
  const closeButton = panel.querySelector('button');
  const content = panel.querySelector('.map-popup-content');
  const mobile = matchMedia('(max-width: 767px)');
  const hover = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)');
  const moving = new Set();
  let active = null, dataPromise, closeTimer, frame;
  function preparePins() {
    pins.forEach(pin => {
      const visual = pin.querySelector('.map-pin-motion');
      const box = visual.getBBox();
      // Origine locale (0,0): punta del pin anteriore, anche nei gruppi.
      visual.style.transformOrigin = `${-box.x}px ${-box.y}px`;
      const matrix = pin.getScreenCTM();
      if (matrix) pin.style.setProperty('--pin-unit', `${1 / Math.hypot(matrix.a, matrix.b)}px`);
    });
  }
  function foreground(pin) {
    if (map.lastElementChild !== pin) map.append(pin);
  }
  const node = (tag, className, value) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value) element.textContent = value;
    return element;
  };
  function position() {
    if (!active || panel.hidden) return;
    panel.style.removeProperty('max-height');
    if (mobile.matches) {
      panel.style.removeProperty('left');
      panel.style.removeProperty('top');
      panel.removeAttribute('data-side');
      return;
    }
    const visual = active.querySelector('.map-pin-motion');
    const anchor = new DOMPoint(0, Number(active.querySelector('.map-pin-target').getAttribute('cy')))
      .matrixTransform(visual.getScreenCTM());
    const {x, y} = anchor;
    const width = document.documentElement.clientWidth, height = window.innerHeight;
    const gap = 14, margin = 12;
    panel.style.maxHeight = `${height - margin * 2}px`;
    let box = panel.getBoundingClientRect();
    const above = y - gap - margin, below = height - y - gap - margin;
    let side = 'above', left = x - box.width / 2, top;
    if (box.height <= above) top = y - gap - box.height;
    else if (box.height <= below) { side = 'below'; top = y + gap; }
    else if (width - x - gap - margin >= box.width || x - gap - margin >= box.width) {
      side = width - x - gap - margin >= box.width ? 'right' : 'left';
      left = side === 'right' ? x + gap : x - gap - box.width;
      top = y - box.height / 2;
    } else {
      side = above >= below ? 'above' : 'below';
      panel.style.maxHeight = `${Math.max(80, side === 'above' ? above : below)}px`;
      box = panel.getBoundingClientRect();
      top = side === 'above' ? y - gap - box.height : y + gap;
    }
    left = Math.max(margin, Math.min(left, width - box.width - margin));
    top = Math.max(margin, Math.min(top, height - box.height - margin));
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
    panel.dataset.side = side;
    panel.style.setProperty('--arrow-x', `${Math.max(16, Math.min(x - left, box.width - 16))}px`);
    panel.style.setProperty('--arrow-y', `${Math.max(16, Math.min(y - top, box.height - 16))}px`);
  }
  function schedulePosition() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      position();
      if (moving.size && active) schedulePosition();
    });
  }
  function close(restoreFocus = false) {
    if (!active) return;
    const previous = active;
    previous.setAttribute('aria-expanded', 'false');
    active = null;
    panel.classList.remove('is-open');
    document.body.classList.remove('map-popup-open');
    closeTimer = setTimeout(() => { panel.hidden = true; content.replaceChildren(); }, 180);
    if (restoreFocus || panel.contains(document.activeElement)) previous.focus({preventScroll: true});
  }
  function render(location) {
    content.replaceChildren();
    const single = location.articles.length === 1;
    content.classList.toggle('is-single', single);
    [...location.articles].sort((a, b) => b.date.localeCompare(a.date)).forEach(article => {
      const link = node('a', 'map-popup-article');
      link.href = article.url;
      const image = node('img');
      image.width = 480; image.height = 320; image.alt = '';
      image.loading = 'lazy'; image.decoding = 'async'; image.src = article.thumbnail;
      link.append(image);
      const text = node('div', 'map-popup-text');
      text.append(node('h3', '', article.title));
      if (single && article.description) text.append(node('p', 'map-popup-description', article.description));
      const date = node('time', '', article.date_label || article.date);
      date.dateTime = article.date;
      text.append(date);
      if (single) text.append(node('span', 'map-popup-read', 'Leggi articolo'));
      link.append(text);
      if (!single) {
        const arrow = node('span', 'map-popup-chevron', '›');
        arrow.setAttribute('aria-hidden', 'true'); link.append(arrow);
      }
      content.append(link);
    });
    content.scrollTop = 0;
    position();
  }
  async function open(pin) {
    if (active === pin) { close(true); return; }
    if (active) close();
    clearTimeout(closeTimer);
    active = pin;
    foreground(pin);
    pin.setAttribute('aria-expanded', 'true');
    panel.hidden = false;
    panel.querySelector('h2').textContent = 'Esplorazioni';
    panel.querySelector('.map-popup-count').textContent = 'Caricamento…';
    content.replaceChildren();
    document.body.classList.add('map-popup-open');
    position();
    panel.getBoundingClientRect();
    panel.classList.add('is-open');
    closeButton.focus({preventScroll: true});
    try {
      if (!dataPromise) dataPromise = fetch(map.dataset.articlesSrc).then(response => {
        if (!response.ok) throw new Error('Dati non disponibili');
        return response.json();
      }).catch(error => { dataPromise = null; throw error; });
      const data = await dataPromise;
      if (active !== pin) return;
      const location = data.locations.find(item => item.id === pin.dataset.locationId);
      if (!location) throw new Error('Località non disponibile');
      panel.querySelector('h2').textContent = location.name;
      const count = location.articles.length;
      panel.querySelector('.map-popup-count').textContent = `${count} ${count === 1 ? 'esplorazione' : 'esplorazioni'}`;
      render(location);
    } catch {
      if (active !== pin) return;
      panel.querySelector('.map-popup-count').textContent = 'Anteprime non disponibili.';
      const fallback = node('a', 'map-popup-fallback', 'Vai agli articoli');
      fallback.href = pin.getAttribute('href'); content.append(fallback); position();
    }
  }
  pins.forEach(pin => {
    pin.querySelector('.map-pin-target').addEventListener('pointerenter', () => {
      if (hover.matches) foreground(pin);
    });
    const visual = pin.querySelector('.map-pin-motion');
    visual.addEventListener('transitionrun', event => {
      if (event.propertyName !== 'transform') return;
      moving.add(pin); schedulePosition();
    });
    const endMotion = event => {
      if (event.propertyName !== 'transform') return;
      moving.delete(pin); schedulePosition();
    };
    visual.addEventListener('transitionend', endMotion);
    visual.addEventListener('transitioncancel', endMotion);
    pin.setAttribute('aria-controls', panel.id);
    pin.setAttribute('aria-expanded', 'false');
    pin.setAttribute('aria-haspopup', 'dialog');
    pin.setAttribute('role', 'button');
    pin.setAttribute('aria-label', `Apri esplorazioni: ${pin.getAttribute('aria-label').replace('. Vai all\'archivio', '')}`);
    pin.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault(); open(pin);
    });
    pin.addEventListener('keydown', event => {
      if (event.key === ' ') { event.preventDefault(); open(pin); }
    });
  });
  closeButton.addEventListener('click', () => close(true));
  document.addEventListener('pointerdown', event => {
    if (active && !panel.contains(event.target) && !event.target.closest('.map-pin')) close();
  });
  document.addEventListener('keydown', event => {
    if (active && event.key === 'Escape') { event.preventDefault(); close(true); }
  });
  document.addEventListener('focusin', event => {
    if (active && !panel.contains(event.target) && !event.target.closest('.map-pin')) close();
  });
  preparePins();
  window.addEventListener('resize', () => { preparePins(); schedulePosition(); });
  document.addEventListener('scroll', schedulePosition, true);
  mobile.addEventListener('change', schedulePosition);
})();
