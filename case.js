const caseProjects = window.PORTFOLIO;
const caseId = new URLSearchParams(location.search).get('project');
const caseProject = caseProjects.find(project => project.id === caseId);
const getCase = id => document.getElementById(id);
const caseAsset = file => './assets/' + file;

function caseNode(tag, classes, text) {
  const node = document.createElement(tag);
  if (classes) node.className = classes;
  if (text) node.textContent = text;
  return node;
}

function caseGroups(project, notes) {
  const images = project.gallery.map(([label, file]) => ({label, file}));
  if (notes) {
    const used = new Set(notes.sections.flatMap(([, , indices]) => indices));
    const groups = notes.sections.map(([title, description, indices]) => ({
      title, description, images: indices.map(index => images[index]).filter(Boolean),
    })).filter(group => group.images.length);
    const rest = images.filter((image, index) => !used.has(index));
    if (rest.length) groups.push({title: '更多设定', images: rest});
    return groups;
  }
  const grouped = new Map();
  for (const [index, image] of images.entries()) {
    const title = caseAssetType(image.label, index, project.category);
    if (!grouped.has(title)) grouped.set(title, []);
    grouped.get(title).push(image);
  }
  return Array.from(grouped, ([title, group]) => ({title, images: group}));
}

function buildCaseGallery(project, notes) {
  const groups = caseGroups(project, notes);
  const filters = getCase('case-asset-filters');
  const target = getCase('case-asset-groups');
  const overlay = getCase('case-lightbox');
  const lightboxImage = getCase('case-lightbox-image');
  const close = getCase('case-lightbox-close');
  const previous = getCase('case-lightbox-prev');
  const next = getCase('case-lightbox-next');
  let visibleImages = [];
  let active = 0;
  let source = null;

  function showLarge(index) {
    active = (index + visibleImages.length) % visibleImages.length;
    const {label, file} = visibleImages[active];
    lightboxImage.src = caseAsset(file);
    lightboxImage.alt = project.title + ' · ' + label;
    getCase('case-lightbox-caption').textContent = label;
    getCase('case-lightbox-count').textContent = (active + 1) + ' / ' + visibleImages.length;
    previous.disabled = next.disabled = visibleImages.length < 2;
  }

  function render(selected) {
    const view = selected < 0 ? groups : [groups[selected]];
    visibleImages = view.flatMap(group => group.images);
    for (const [index, filter] of [...filters.children].entries()) filter.setAttribute('aria-pressed', String(index - 1 === selected));
    target.replaceChildren(...view.map(group => {
      const section = caseNode('section', 'case-asset-group');
      const heading = caseNode('div', 'case-asset-heading');
      heading.append(caseNode('h3', '', group.title));
      if (group.description) heading.append(caseNode('p', '', group.description));
      const grid = caseNode('div', 'case-assets-grid');
      grid.append(...group.images.map(item => {
        const card = caseNode('button', 'case-asset-card');
        card.type = 'button';
        card.setAttribute('aria-label', '放大查看：' + item.label);
        const image = caseNode('img');
        image.src = caseAsset(item.file);
        image.alt = '';
        image.loading = 'lazy';
        image.decoding = 'async';
        card.append(image, caseNode('span', '', item.label));
        card.addEventListener('click', () => {
          source = card;
          showLarge(visibleImages.indexOf(item));
          overlay.showModal();
          close.focus({preventScroll:true});
        });
        return card;
      }));
      section.append(heading, grid);
      return section;
    }));
  }

  filters.hidden = groups.length < 2;
  if (groups.length > 1) {
    const markers = [{title:'全部', images:groups.flatMap(group => group.images)}, ...groups];
    filters.append(...markers.map(({title, images}, index) => {
      const tab = caseNode('button', 'detail-action', title);
      tab.type = 'button';
      tab.append(caseNode('span', '', String(images.length)));
      tab.addEventListener('click', () => render(index - 1));
      return tab;
    }));
  }
  close.addEventListener('click', () => overlay.close());
  overlay.addEventListener('click', event => { if (event.target === overlay) overlay.close(); });
  overlay.addEventListener('close', () => source?.focus({preventScroll:true}));
  previous.addEventListener('click', () => showLarge(active - 1));
  next.addEventListener('click', () => showLarge(active + 1));
  overlay.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    showLarge(active + (event.key === 'ArrowRight' ? 1 : -1));
  });
  render(-1);
}

function renderCaseChapters(project) {
  const links = [
    ['overview','项目概览'],
    ...(project.gallery.length ? [['visuals','视觉资产']] : []),
    ...(project.links.length ? [['channels', portfolioShopping.has(project.category) ? '购物渠道' : '观看与来源']] : []),
    ['related','接着看'],
  ];
  const entries = links.map(([id, label]) => {
    const link = caseNode('a', '', label);
    link.href = '#' + id;
    return [link, getCase(id)];
  });
  getCase('case-chapter-links').append(...entries.map(([link]) => link));
  function sync() {
    let active = entries[0][0];
    for (const [link, section] of entries) {
      if (section.getBoundingClientRect().top <= Math.min(innerHeight * .27, 215)) active = link;
    }
    for (const [link] of entries) {
      if (link === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  let queued = false;
  addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; sync(); });
  }, {passive:true});
  sync();
}

function renderRelatedCases(project) {
  const map = new Map(caseProjects.map(item => [item.id, item]));
  const neighbors = nebulaZones[project.category]?.groups.find(([, ids]) => ids.includes(project.id))?.[1] ?? [];
  const sameCategory = caseProjects.filter(item => item.category === project.category).map(item => item.id);
  const related = [...new Set([...neighbors, ...sameCategory])].filter(id => id !== project.id).slice(0, 3);
  for (const relatedId of related) {
    const item = map.get(relatedId);
    const link = caseNode('a', 'case-index-card');
    link.href = casePageHref(relatedId);
    const image = caseNode('img');
    image.src = caseAsset(item.poster);
    image.alt = '';
    image.loading = 'lazy';
    const copy = caseNode('div', 'case-index-copy');
    copy.append(caseNode('p', 'case-index-kind', portfolioCategories[item.category]), caseNode('h3', '', item.title), caseNode('p','case-index-line',item.note));
    link.append(image, copy);
    getCase('case-related-grid').append(link);
  }
}

function renderPortfolioCase(project) {
  const notes = portfolioCaseNotes[project.id];
  const state = createViewingState(caseProjects);
  state.markRecent(project.id);
  document.title = project.title + ' · 朱韬影像档案';
  const type = portfolioCategories[project.category] + (project.reference ? ' · 参考案例' : '');
  getCase('case-type').textContent = type;
  getCase('case-title').textContent = project.title;
  getCase('case-tagline').textContent = notes?.line || project.note;
  getCase('case-description').textContent = project.description;
  getCase('case-context').textContent = notes?.context || '';
  getCase('case-context').hidden = !notes;
  const details = [
    ['分类', type],
    ['作品形式', project.clip ? (project.full ? '站内正片' : '站内片段') : '图文案例'],
    ...(project.gallery.length ? [['视觉资产', project.gallery.length + ' 张']] : []),
  ];
  getCase('case-meta').append(...details.map(([title, value]) => {
    const item = caseNode('div');
    item.append(caseNode('dt', '', title), caseNode('dd', '', value));
    return item;
  }));
  const poster = getCase('case-poster');
  poster.src = caseAsset(project.poster);
  poster.alt = project.title + ' · 封面';
  getCase('case-stage').classList.toggle('is-art', !project.clip);
  getCase('case-stage').hidden = false;

  const save = getCase('case-save');
  const share = getCase('case-share');
  const status = getCase('case-action-status');
  function showSaved(active) {
    save.textContent = active ? '已收藏' : '收藏项目';
    save.setAttribute('aria-pressed', String(active));
  }
  save.hidden = share.hidden = false;
  showSaved(state.isSaved(project.id));
  save.addEventListener('click', () => {
    const active = state.toggleSave(project.id);
    showSaved(active);
    status.textContent = active ? '已加入收藏片单' : '已从收藏片单移除';
  });
  share.addEventListener('click', async () => {
    const url = new URL('./case.html', location.href);
    url.searchParams.set('project', project.id);
    status.textContent = await copyPortfolioText(url.href) ? '已复制案例链接' : '可从地址栏复制案例链接';
  });

  if (project.clip) {
    const launch = getCase('case-play');
    const player = getCase('case-player');
    const previousTime = state.position(project.id);
    launch.hidden = false;
    getCase('case-play-label').textContent = previousTime > 1 ? '继续观看 ' + formatViewingTime(previousTime) : '播放站内' + (project.full ? '正片' : '片段');
    launch.addEventListener('click', () => {
      const media = buildPortfolioPlayer(project, state);
      player.append(media.video, media.note);
      poster.hidden = launch.hidden = true;
      player.hidden = false;
      media.video.focus({preventScroll:true});
      media.video.play().catch(() => { /* Native video controls remain available. */ });
      addEventListener('pagehide', (event) => {
        media.flush();
        if (event.persisted) media.video.pause();
        else media.dispose();
      });
    }, {once:true});
  } else if (project.gallery.length) {
    getCase('case-visual-jump').hidden = false;
  }
  if (project.gallery.length) {
    getCase('visuals').hidden = false;
    getCase('case-assets-note').textContent = ['film', 'series'].includes(project.category) || project.id === 'arcade'
      ? '部分人物、场景和道具是根据影片片段整理的 AI 概念重构。点击图片可放大查看。'
      : '点击图片可放大查看。';
    buildCaseGallery(project, notes);
  }
  if (project.links.length) {
    getCase('channels').hidden = false;
    if (portfolioShopping.has(project.category)) getCase('case-channels-heading').textContent = '购物渠道';
    getCase('case-channel-links').append(...project.links.map(([label, href]) => {
      const listItem = caseNode('li');
      const link = caseNode('a', '', label);
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      listItem.append(link);
      return listItem;
    }));
  }
  getCase('case-content-body').hidden = getCase('case-chapters').hidden = false;
  renderRelatedCases(project);
  renderCaseChapters(project);
}

const back = getCase('case-return');
back.href = caseReturnHref();
const where = new URLSearchParams(location.search).get('return');
if (where === 'home' && new URLSearchParams(location.search).has('nebula')) back.textContent = '返回星云';
else if (where === 'cases') back.textContent = '返回精选案例';
if (caseProject) renderPortfolioCase(caseProject);
else {
  getCase('case-title').textContent = '找不到该案例';
  getCase('case-unavailable').hidden = false;
}
