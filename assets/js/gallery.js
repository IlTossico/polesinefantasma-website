(() => {
  const dialog = document.querySelector('.pol-lightbox');
  if (!dialog || !dialog.showModal) return;
  const links = [...document.querySelectorAll('[data-gallery-image]')];
  const image = dialog.querySelector('img');
  const caption = dialog.querySelector('figcaption');
  let current = 0;
  let opener;
  let scrollPosition;
  let swipeStart;
  function positionArrows() {
    if (!dialog.open || !image.naturalWidth) return;
    const box = image.getBoundingClientRect();
    const reserve = parseFloat(dialog.style.getPropertyValue('--mobile-photo-reserve')) || 0;
    const availableHeight = box.height + reserve;
    const fullScale = Math.min(box.width / image.naturalWidth, availableHeight / image.naturalHeight);
    const fullWidth = image.naturalWidth * fullScale;
    const fullBottom = box.top + (availableHeight + image.naturalHeight * fullScale) / 2;
    const controlsTop = dialog.clientHeight - parseFloat(getComputedStyle(dialog).paddingBottom) - 44;
    const needsReserve = fullWidth > box.width - 104 && fullBottom > controlsTop - 8;
    dialog.style.setProperty('--mobile-photo-reserve', needsReserve ? '52px' : '0px');
    const scale = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
    const width = image.naturalWidth * scale;
    dialog.style.setProperty('--photo-letterbox', `${(box.height - image.naturalHeight * scale) / 2}px`);
    dialog.style.setProperty('--photo-left', `${box.left + (box.width - width) / 2}px`);
    dialog.style.setProperty('--photo-right', `${box.left + (box.width + width) / 2}px`);
    dialog.style.setProperty('--photo-center-y', `${box.top + box.height / 2}px`);
  }
  image.addEventListener('load', positionArrows);
  new ResizeObserver(positionArrows).observe(image);
  function show(index) {
    current = (index + links.length) % links.length;
    image.src = links[current].href;
    const data = links[current].dataset;
    image.alt = data.alt || '';
    caption.textContent = [`${current + 1} / ${links.length}`, data.caption, data.credits, data.galleryCredits].filter(Boolean).join(' — ');
  }
  links.forEach((link, index) => link.addEventListener('click', event => {
    event.preventDefault();
    opener = link;
    scrollPosition = { left: window.scrollX, top: window.scrollY };
    document.documentElement.style.setProperty('--gallery-scroll-top', `-${scrollPosition.top}px`);
    document.documentElement.classList.add('pol-gallery-open');
    show(index);
    dialog.showModal();
  }));
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-previous]').addEventListener('click', () => show(current - 1));
  dialog.querySelector('[data-next]').addEventListener('click', () => show(current + 1));
  const figure = dialog.querySelector('figure');
  figure.addEventListener('pointerdown', event => {
    swipeStart = event.pointerType === 'touch' && event.isPrimary
      ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
  });
  figure.addEventListener('pointercancel', () => { swipeStart = null; });
  figure.addEventListener('pointerup', event => {
    if (!swipeStart || event.pointerId !== swipeStart.id) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1));
  });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(current + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('pol-gallery-open');
    document.documentElement.style.removeProperty('--gallery-scroll-top');
    image.removeAttribute('src');
    swipeStart = null;
    opener?.focus({ preventScroll: true });
    window.scrollTo({ ...scrollPosition, behavior: 'instant' });
  });
})();
