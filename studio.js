(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const intro = document.querySelector('#studio-intro');
  const header = document.querySelector('.header');
  const bound = value => Math.max(0, Math.min(value, 1));

  const assemblyGroups = [
    ['.atlas-heading, .section-head, .about-intro, .contact-copy, .case-hero-copy, .case-overview > div:first-child, .case-channels > h2', 'heading'],
    ['.atlas-console, .shelf-filters, .shelf-viewport, .shelf-caption, .shelf-controls, .about-portrait, .about-copy, .profile, .archive-tools, .archive-media-bar, .lab-projects, .lab-panel, .process > article, .contact-form, .case-stage, .case-overview-copy, .case-asset-filters, .case-channels > ul', 'panel'],
  ];
  const grids = document.querySelectorAll('#project-grid, #case-index-grid, #case-asset-groups, #case-related-grid');
  const pieces = Array.from(document.querySelectorAll(assemblyGroups.map(([selector]) => selector).join(', ')), node => {
    const group = assemblyGroups.find(([selector]) => node.matches(selector));
    return {node, kind: group[1], slot: 0, y: 0, stage: ''};
  });
  let cards = [];
  const readGrids = () => {
    cards = Array.from(grids).flatMap(grid => Array.from(grid.children, (node, index) => ({
      node, kind: 'panel', slot: index % 4, y: 0, stage: ''
    })));
  };
  readGrids();

  function reset(piece) {
    if (!piece.stage) return;
    piece.node.removeAttribute('data-assembling');
    for (const property of ['x', 'y', 'opacity', 'cut', 'rule']) {
      piece.node.style.removeProperty('--assembly-' + property);
    }
    piece.y = 0;
    piece.stage = '';
  }

  function assemble(piece, top, height, narrow) {
    const {node, kind, slot} = piece;
    const room = height * .25;
    const delay = kind === 'heading' ? 0 : 14 + slot * (narrow ? 8 : 18);
    const progress = bound((height * .97 - top - delay) / room);
    if (progress >= 1) {
      reset(piece);
      return;
    }
    const stage = progress.toFixed(3);
    if (stage === piece.stage) return;
    piece.stage = stage;
    const unsettled = 1 - progress * progress * (3 - 2 * progress);
    const direction = slot % 2 ? 1 : -1;
    piece.y = unsettled * (narrow ? 24 : 42);
    node.dataset.assembling = kind;
    node.style.setProperty('--assembly-x', (kind === 'panel' ? direction * unsettled * (narrow ? 9 : 21) : 0) + 'px');
    node.style.setProperty('--assembly-y', piece.y + 'px');
    node.style.setProperty('--assembly-opacity', (1 - unsettled * .79).toFixed(3));
    node.style.setProperty('--assembly-cut', unsettled * 34 + '%');
    node.style.setProperty('--assembly-rule', progress.toFixed(3));
  }

  let scheduled = false;
  function renderScroll() {
    scheduled = false;
    const height = innerHeight;
    const narrow = innerWidth < 680;
    const scrollLength = document.documentElement.scrollHeight - height;
    header?.style.setProperty('--reading-progress', bound(scrollY / Math.max(1, scrollLength)).toFixed(4));
    const finished = scrollY >= scrollLength - 4;
    const staticView = motion.matches || finished;
    if (intro) {
      const introHeight = intro.offsetHeight;
      const progress = bound(scrollY / Math.max(1, introHeight));
      intro.style.setProperty('--intro-zoom', (1 + progress * .17).toFixed(4));
    }
    const all = [...pieces, ...cards];
    const positions = staticView ? [] : all.map(({node, y}) => {
      if (!node.getClientRects().length) return null;
      return node.getBoundingClientRect().top - (node.contains(document.activeElement) ? 0 : y);
    });
    for (const [index, piece] of all.entries()) {
      const top = positions[index];
      if (top == null || top > height * 1.35) reset(piece);
      else assemble(piece, top, height, narrow);
    }
  }

  function queueScroll() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(renderScroll);
  }

  const gridObserver = new MutationObserver(() => {
    for (const piece of cards) reset(piece);
    readGrids();
    queueScroll();
  });
  for (const grid of grids) gridObserver.observe(grid, {childList: true});

  addEventListener('scroll', queueScroll, {passive: true});
  addEventListener('resize', queueScroll, {passive: true});
  addEventListener('pageshow', queueScroll);
  addEventListener('hashchange', queueScroll);
  motion.addEventListener('change', queueScroll);
  new ResizeObserver(queueScroll).observe(document.querySelector('main'));
  queueScroll();

  if (!intro) return;
  const film = intro.querySelector('#intro-video');
  const controls = intro.querySelector('#intro-playback');
  const pause = intro.querySelector('#intro-pause');
  const replay = intro.querySelector('#intro-replay');
  const reactor = typeof initIntroReactor === 'function' ? initIntroReactor(intro.querySelector('#intro-reactor')) : null;
  let wanted = !motion.matches;
  let visible = false;
  let request = 0;

  function entrance(restart = false) {
    if (motion.matches) return;
    if (restart) {
      intro.removeAttribute('data-entering');
      header.removeAttribute('data-entering');
      void intro.offsetWidth;
    }
    intro.setAttribute('data-entering', '');
    header.setAttribute('data-entering', '');
    reactor?.restart();
  }

  function label() {
    pause.textContent = film.paused ? (film.currentTime ? '继续片头' : '播放片头') : '暂停片头';
  }

  async function syncFilm() {
    const current = ++request;
    const active = wanted && visible && !document.hidden;
    reactor?.setRunning(active && !motion.matches);
    if (!active) {
      film.pause();
      label();
      return;
    }
    if (!film.hasAttribute('src')) film.src = film.dataset.src;
    try {
      await film.play();
    } catch {
      if (current !== request) return;
      wanted = false;
      reactor?.setRunning(false);
      label();
    }
  }

  function setFrame() {
    intro.setAttribute('data-film-ready', '');
    label();
  }

  film.addEventListener('playing', setFrame);
  film.addEventListener('pause', label);
  film.addEventListener('error', () => {
    intro.removeAttribute('data-film-ready');
    wanted = false;
    reactor?.setRunning(false);
    label();
  });
  pause.addEventListener('click', () => {
    wanted = film.paused;
    syncFilm();
  });
  replay.addEventListener('click', () => {
    entrance(true);
    if (film.readyState >= 1) film.currentTime = 0;
    wanted = true;
    syncFilm();
  });

  motion.addEventListener('change', () => {
    wanted = !motion.matches;
    if (motion.matches) {
      intro.removeAttribute('data-entering');
      header.removeAttribute('data-entering');
      reactor?.settle();
    }
    syncFilm();
  });
  document.addEventListener('visibilitychange', syncFilm);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= .15;
    syncFilm();
  }, {threshold: .15}).observe(intro);

  intro.addEventListener('pointermove', event => {
    if (!visible || motion.matches || event.pointerType !== 'mouse') return;
    const box = intro.getBoundingClientRect();
    intro.style.setProperty('--intro-x', ((event.clientX - box.left) / box.width - .5) * -12 + 'px');
    intro.style.setProperty('--intro-y', ((event.clientY - box.top) / box.height - .5) * -8 + 'px');
  });
  intro.addEventListener('pointerleave', () => {
    intro.style.removeProperty('--intro-x');
    intro.style.removeProperty('--intro-y');
  });

  controls.hidden = false;
  label();
  const params = new URLSearchParams(location.search);
  if (scrollY < 70 && (!location.hash || location.hash === '#home') && !params.has('nebula') && !params.has('work')) {
    entrance();
  }
})();
