function initFilmShelf(projects, categories, featured) {
  const find = id => document.getElementById(id);
  const viewport = find('screening-reel');
  const filters = find('shelf-filters');
  const title = find('screening-title');
  const description = find('screening-description');
  const meta = find('screening-meta');
  const play = find('screening-play');
  const caseLink = find('screening-case');
  const position = find('shelf-position');
  const count = find('shelf-count');
  const root = find('featured-grid');
  const videos = projects.filter(project => project.clip);
  const byId = new Map(videos.map(project => [project.id, project]));
  const ordered = [...new Set([...featured, ...byId.keys()])].map(id => byId.get(id)).filter(Boolean);
  const available = ['all', ...Object.keys(categories).filter(category => ordered.some(project => project.category === category))];
  const storageKey = 'zhu-tao-film-shelf';
  let category = 'all';
  let active = 0;
  let collection = ordered;
  let tiles = [];
  let drag = null;
  let suppressClickUntil = 0;

  function savedSelection() {
    try { return JSON.parse(sessionStorage.getItem(storageKey)); }
    catch { return null; }
  }

  function persistSelection() {
    try { sessionStorage.setItem(storageKey, JSON.stringify({category, id: collection[active].id})); }
    catch { /* Navigation still works when session storage is unavailable. */ }
  }

  function relativeIndex(index) {
    const distance = (index - active + collection.length) % collection.length;
    return distance > collection.length / 2 ? distance - collection.length : distance;
  }

  function makeTile(project, index) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'shelf-tile';
    tile.dataset.index = index;
    tile.dataset.category = project.category;
    const image = document.createElement('img');
    image.alt = '';
    image.draggable = false;
    image.decoding = 'async';
    const spine = document.createElement('span');
    spine.className = 'shelf-spine';
    spine.setAttribute('aria-hidden', 'true');
    spine.textContent = project.title;
    tile.append(image, spine);
    return {tile, image, project};
  }

  function show(index) {
    active = (index + collection.length) % collection.length;
    const project = collection[active];
    title.textContent = project.title;
    description.textContent = project.description;
    meta.textContent = categories[project.category] + ' · ' + project.note;
    root.dataset.shelfCategory = project.category;
    play.dataset.project = project.id;
    play.setAttribute('aria-label', '观看作品：' + project.title);
    caseLink.href = casePageHref(project.id, 'featured');
    position.max = collection.length;
    position.value = active + 1;
    position.setAttribute('aria-valuetext', (active + 1) + ' / ' + collection.length + ' · ' + project.title);
    count.value = (active + 1) + ' / ' + collection.length;
    for (const [slot, {tile, image, project: item}] of tiles.entries()) {
      const offset = relativeIndex(slot);
      const distance = Math.abs(offset);
      const selected = distance === 0;
      tile.hidden = distance > 5;
      tile.classList.toggle('is-front', selected);
      tile.dataset.distance = distance;
      tile.style.setProperty('--shelf-layer', 20 - distance);
      tile.style.setProperty('--shelf-direction', Math.sign(offset));
      tile.style.setProperty('--shelf-step', Math.max(0, distance - 1));
      tile.style.setProperty('--shelf-y', (distance * distance * 1.55) + 'px');
      tile.style.setProperty('--shelf-turn', (Math.sign(offset) * (19 + distance * 4)) + 'deg');
      tile.style.setProperty('--shelf-scale', 1 - Math.max(0, distance - 1) * .105);
      tile.style.setProperty('--shelf-depth', distance);
      tile.setAttribute('aria-label', (selected ? '打开视频预览：' : '切换精选：') + item.title);
      if (selected) {
        tile.dataset.project = item.id;
        image.id = 'screening-image';
      } else {
        delete tile.dataset.project;
        image.removeAttribute('id');
      }
      if (distance <= 5 && !image.hasAttribute('src')) image.src = './assets/' + item.poster;
    }
    persistSelection();
  }

  function selectCategory(next, requestedId = '') {
    category = next;
    collection = ordered.filter(project => category === 'all' || project.category === category);
    tiles = collection.map(makeTile);
    viewport.replaceChildren(...tiles.map(({tile}) => tile));
    for (const button of filters.children) button.setAttribute('aria-pressed', String(button.dataset.category === category));
    show(Math.max(0, collection.findIndex(project => project.id === requestedId)));
  }

  for (const key of available) {
    const filter = document.createElement('button');
    filter.type = 'button';
    filter.dataset.category = key;
    filter.textContent = key === 'all' ? '全部视频' : categories[key];
    filter.addEventListener('click', () => {
      if (key !== category) selectCategory(key);
    });
    filters.append(filter);
  }

  function step(offset, restoreTileFocus = false) {
    show(active + offset);
    if (restoreTileFocus) tiles[active].tile.focus({preventScroll: true});
  }

  find('shelf-previous').addEventListener('click', () => step(-1));
  find('shelf-next').addEventListener('click', () => step(1));
  position.addEventListener('input', () => show(Number(position.value) - 1));
  viewport.addEventListener('keydown', event => {
    const offset = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    if (!offset) return;
    event.preventDefault();
    step(offset, true);
  });
  viewport.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.button === 0) drag = {x: event.clientX, y: event.clientY, id: event.pointerId};
  });
  viewport.addEventListener('pointerup', event => {
    if (event.pointerId !== drag?.id) return;
    const deltaX = event.clientX - drag.x;
    const deltaY = event.clientY - drag.y;
    drag = null;
    if (Math.abs(deltaX) > 36 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
      suppressClickUntil = performance.now() + 350;
      step(deltaX < 0 ? 1 : -1);
    }
  });
  viewport.addEventListener('pointercancel', () => { drag = null; });
  viewport.addEventListener('click', event => {
    if (event.detail !== 0 && performance.now() < suppressClickUntil) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const tile = event.target.closest('.shelf-tile');
    if (!tile) return;
    const index = Number(tile.dataset.index);
    if (index !== active) {
      event.stopPropagation();
      show(index);
    }
  });

  const saved = savedSelection();
  selectCategory(available.includes(saved?.category) ? saved.category : 'all', saved?.id);
  return {order: () => collection.map(project => project.id)};
}
