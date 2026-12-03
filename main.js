const projects = window.PORTFOLIO;
const categories = portfolioCategories;
const featured = ['protocol', 'arcade', 'redmoon'];
const asset = (name) => `./assets/${name}`;
const lookup = new Map(projects.map((project) => [project.id, project]));
const searchProjects = createProjectSearch(projects, categories, nebulaZones);
const viewing = createViewingState(projects);
const find = (selector) => document.querySelector(selector);
const nav = find('#primary-nav');
const navLinks = [...nav.querySelectorAll('a')];
const sections = navLinks.map((link) => find(link.hash));
const menu = find('.menu');
const grid = find('#project-grid');
const filters = find('#filters');
const search = find('#search');
const archiveMedia = find('#archive-media');
const loadMore = find('#load-more');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const archiveTitle = find('#archive-title');
let currentCategory = categoryFromAddress();
let currentFormat = formatFromAddress();
let pageLimit = 9;
let scheduled = false;

function element(tag, classes, text) {
  const node = document.createElement(tag);
  if (classes) node.className = classes;
  if (text) node.textContent = text;
  return node;
}

function button(classes, text) {
  const node = element('button', classes, text);
  node.type = 'button';
  return node;
}

function categoryFromAddress() {
  const category = new URLSearchParams(location.search).get('category');
  return Object.hasOwn(categories, category) ? category : 'all';
}

function categoryAddress(category, clearQuery = false) {
  const url = new URL(location.href);
  if (category === 'all') url.searchParams.delete('category');
  else url.searchParams.set('category', category);
  if (clearQuery) {
    url.searchParams.delete('q');
    url.searchParams.delete('format');
  }
  url.hash = 'portfolio';
  return url.href;
}

function makeCard(project) {
  const card = button('case-card');
  card.dataset.project = project.id;
  if (project.clip) {
    card.classList.add('video-card');
    card.dataset.videoCategory = project.category;
  }
  const media = element('span', 'card-media');
  const image = element('img');
  image.src = asset(project.poster);
  image.alt = '';
  image.loading = 'lazy';
  image.decoding = 'async';
  const type = element('span', 'card-kind', project.reference ? '参考案例' : categories[project.category]);
  const control = element('span', 'card-control', project.clip ? '' : '+');
  control.setAttribute('aria-hidden', 'true');
  if (project.clip) control.append(element('span', 'play-icon'));
  media.append(image, type, control);
  const copy = element('span', 'card-copy');
  const name = element('span', 'card-name', project.title);
  if (project.clip) {
    const heading = element('span', 'cover-heading');
    heading.append(name);
    media.append(heading);
  } else {
    copy.append(name);
  }
  copy.append(element('span', 'card-sub', project.note));
  card.append(media, copy);
  return card;
}

const filmShelf = initFilmShelf(projects, categories, featured);
for (const [id, notes] of Object.entries(portfolioCaseNotes)) {
  const project = lookup.get(id);
  const card = element('a', 'case-index-card');
  card.href = casePageHref(id, 'cases');
  const cover = element('img');
  cover.src = asset(project.poster);
  cover.alt = '';
  cover.loading = 'lazy';
  cover.width = 960;
  cover.height = 540;
  const copy = element('div', 'case-index-copy');
  copy.append(element('p', 'case-index-kind', categories[project.category]), element('h3', '', project.title), element('p', 'case-index-line', notes.line));
  card.append(cover, copy);
  find('#case-index-grid').append(card);
}
for (const [id, label] of Object.entries(categories)) {
  const filter = button('', label);
  filter.dataset.category = id;
  const count = element('span', 'filter-count', id === 'all' ? projects.length : projects.filter(project => project.category === id).length);
  count.setAttribute('aria-hidden', 'true');
  filter.append(count);
  filters.append(filter);
}

function archiveQuery() {
  return new URLSearchParams(location.search).get('q')?.slice(0, 90) || '';
}

function formatFromAddress() {
  const format = new URLSearchParams(location.search).get('format');
  return format === 'video' || format === 'visual' ? format : 'all';
}

function renderArchive() {
  const found = searchProjects(search.value.trim(), currentCategory);
  const videoCount = found.filter(project => project.clip).length;
  const counts = {all: found.length, video: videoCount, visual: found.length - videoCount};
  const matches = found.filter(project => currentFormat === 'all' || Boolean(project.clip) === (currentFormat === 'video'));
  for (const filter of archiveMedia.children) {
    const format = filter.dataset.format;
    filter.setAttribute('aria-pressed', String(format === currentFormat));
    filter.querySelector('span').textContent = counts[format];
  }
  filters.querySelectorAll('button').forEach((filter) => filter.setAttribute('aria-pressed', String(filter.dataset.category === currentCategory)));
  archiveTitle.textContent = currentCategory === 'all' ? '作品档案' : `${categories[currentCategory]} · 作品档案`;
  grid.replaceChildren(...matches.slice(0, pageLimit).map((project) => makeCard(project)));
  if (!matches.length) grid.append(element('p', 'empty', '没有找到匹配作品。试试片名、题材、品牌，或切换分类。'));
  find('#results').textContent = matches.length > pageLimit ? `已显示 ${pageLimit} / ${matches.length} 个项目` : `共 ${matches.length} 个项目`;
  loadMore.hidden = matches.length <= pageLimit;
}

function selectCategory(category, clearSearch = false) {
  currentCategory = category;
  pageLimit = 9;
  if (clearSearch) {
    search.value = '';
    currentFormat = 'all';
  }
  renderArchive();
}

filters.addEventListener('click', (event) => {
  const filter = event.target.closest('button[data-category]');
  if (!filter) return;
  const category = filter.dataset.category;
  selectCategory(category);
  const address = new URL(categoryAddress(category), location.href);
  address.hash = location.hash;
  try { history.replaceState(null, '', address.href); } catch { /* Local files can reject query changes. */ }
});

for (const link of document.querySelectorAll('a[data-archive-all]')) link.href = categoryAddress('all', true);
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[data-archive-all]');
  if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const address = categoryAddress('all', true);
  if (location.href !== address) {
    try { history.pushState(null, '', address); } catch { location.assign(address); return; }
  }
  selectCategory('all', true);
  archiveTitle.focus({ preventScroll: true });
  find('#portfolio').scrollIntoView({ behavior: motion.matches ? 'auto' : 'smooth' });
});
addEventListener('popstate', () => {
  const query = archiveQuery();
  const category = categoryFromAddress();
  const format = formatFromAddress();
  if (query === search.value && category === currentCategory && format === currentFormat) return;
  search.value = query;
  currentFormat = format;
  selectCategory(category);
});
archiveMedia.addEventListener('click', event => {
  const filter = event.target.closest('button[data-format]');
  if (!filter || filter.dataset.format === currentFormat) return;
  currentFormat = filter.dataset.format;
  pageLimit = 9;
  const address = new URL(location.href);
  if (currentFormat === 'all') address.searchParams.delete('format');
  else address.searchParams.set('format', currentFormat);
  try { history.replaceState(history.state, '', address); } catch { /* Local files still support filtering. */ }
  renderArchive();
});
search.addEventListener('input', () => {
  pageLimit = 9;
  const address = new URL(location.href);
  if (search.value.trim()) address.searchParams.set('q', search.value.trim().slice(0, 90));
  else address.searchParams.delete('q');
  try { history.replaceState(history.state, '', address); } catch { /* The query still works on local files. */ }
  renderArchive();
});
loadMore.addEventListener('click', () => {
  const newStart = pageLimit;
  pageLimit += 9;
  renderArchive();
  grid.children[newStart]?.focus({ preventScroll: true });
});
search.value = archiveQuery();
renderArchive();

function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
  nav.classList.toggle('open', open);
}
menu.addEventListener('click', () => showMenu(menu.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', (event) => { if (event.target.closest('a')) showMenu(false); });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});

function updateNavigation() {
  let active = sections[0];
  const readingLine = Math.min(innerHeight * 0.34, 260);
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= readingLine) active = section;
  }
  if (window.scrollY > 0 && window.scrollY + innerHeight >= document.documentElement.scrollHeight - 4) active = sections.at(-1);
  for (const link of navLinks) {
    if (link.hash === `#${active.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  scheduled = false;
}
function scheduleNavigation() {
  if (!scheduled) {
    scheduled = true;
    requestAnimationFrame(updateNavigation);
  }
}
addEventListener('scroll', scheduleNavigation, { passive: true });
addEventListener('resize', scheduleNavigation);
updateNavigation();

initNebulaAtlas(projects, categories, makeCard);

const labProjects = find('#lab-projects');
const labTabs = find('#lab-tabs');
function showLab(project) {
  const choices = [['镜头', '影片封面', project.poster], ...project.gallery.slice(0, 4).map(([caption, file]) => [caption, caption, file])];
  function showAsset(index) {
    const [, caption, file] = choices[index];
    const image = find('#lab-image');
    image.src = asset(file);
    image.alt = project.title + ' · ' + caption;
    find('#lab-caption').textContent = caption;
    for (const [value, tab] of [...labTabs.children].entries()) tab.setAttribute('aria-pressed', String(index === value));
  }
  find('#lab-project-title').textContent = project.title;
  find('#lab-project-copy').textContent = project.description;
  find('#lab-project-action').dataset.project = project.id;
  for (const tab of labProjects.children) tab.setAttribute('aria-pressed', String(tab.dataset.lab === project.id));
  labTabs.replaceChildren(...choices.map(([label], index) => {
    const tab = button('', label);
    tab.addEventListener('click', () => showAsset(index));
    return tab;
  }));
  showAsset(0);
}
for (const id of featured) {
  const project = lookup.get(id);
  const tab = button('', project.title);
  tab.dataset.lab = id;
  tab.addEventListener('click', () => showLab(project));
  labProjects.append(tab);
}
showLab(lookup.get(featured[0]));

const dialog = find('#project-dialog');
const detail = find('#project-detail');
const closeProject = find('#project-close');
let watchGallery;
let focusedCard;
let currentProject = null;
let projectQueue = [];
let flushVideo = null;
let playback = null;
let disposeVideo = null;

function makeGallery(project) {
  const section = element('section', 'gallery');
  const title = element('h3', 'gallery-title', '视觉图集');
  const image = element('img', 'gallery-frame');
  const footer = element('div', 'gallery-footer');
  const caption = element('span');
  caption.setAttribute('aria-live', 'polite');
  const controls = element('div', 'gallery-buttons');
  const fullImage = element('a', 'text-link gallery-full', '查看大图');
  fullImage.target = '_blank';
  fullImage.rel = 'noopener noreferrer';
  const prev = button('icon-button', '‹');
  const next = button('icon-button', '›');
  prev.setAttribute('aria-label', '上一张图');
  next.setAttribute('aria-label', '下一张图');
  controls.append(fullImage, prev, next);
  if (project.gallery.length === 1) prev.hidden = next.hidden = true;
  footer.append(caption, controls);
  const strip = element('div', 'gallery-strip');
  strip.setAttribute('aria-label', '选择图集图片');
  let index = 0;
  const show = (position) => {
    index = (position + project.gallery.length) % project.gallery.length;
    const [label, file] = project.gallery[index];
    image.src = asset(file);
    image.alt = `${project.title} · ${label}`;
    fullImage.href = asset(file);
    caption.textContent = `${label}  ·  ${index + 1} / ${project.gallery.length}`;
    [...strip.children].forEach((thumb, position) => thumb.setAttribute('aria-pressed', String(index === position)));
    const thumb = strip.children[index];
    if (thumb.offsetLeft < strip.offsetLeft + strip.scrollLeft || thumb.offsetLeft + thumb.offsetWidth > strip.offsetLeft + strip.scrollLeft + strip.clientWidth) {
      strip.scrollLeft = thumb.offsetLeft - strip.offsetLeft;
    }
  };
  project.gallery.forEach(([label, file], position) => {
    const thumb = button();
    thumb.setAttribute('aria-label', `${label}，第 ${position + 1} 张`);
    const thumbnail = element('img');
    thumbnail.src = asset(file);
    thumbnail.alt = '';
    thumbnail.loading = 'lazy';
    thumb.append(thumbnail);
    thumb.addEventListener('click', () => show(position));
    strip.append(thumb);
  });
  prev.addEventListener('click', () => show(index - 1));
  next.addEventListener('click', () => show(index + 1));
  watchGallery = (step) => show(index + step);
  section.append(title, image, footer, strip);
  show(0);
  return section;
}

function addPlayer(project, parent) {
  const media = buildPortfolioPlayer(project, viewing, () => {
    if (viewing.autoplay()) stepProject(1, true);
  });
  playback = media.video;
  flushVideo = media.flush;
  disposeVideo = media.dispose;
  parent.append(media.video, media.note, makePlaybackBar());
}

function makePlaybackBar() {
  const bar = element('div', 'detail-playbar');
  const previous = button('detail-action', '上一部');
  const next = button('detail-action', '下一部');
  const autoplay = button('detail-action autoplay-switch', '连续播放');
  const index = projectQueue.indexOf(currentProject.id);
  previous.disabled = index <= 0;
  next.disabled = index >= projectQueue.length - 1;
  previous.addEventListener('click', () => stepProject(-1));
  next.addEventListener('click', () => stepProject(1));
  autoplay.setAttribute('aria-pressed', String(viewing.autoplay()));
  autoplay.disabled = projectQueue.length < 2;
  autoplay.addEventListener('click', () => {
    const active = !viewing.autoplay();
    viewing.setAutoplay(active);
    autoplay.setAttribute('aria-pressed', String(active));
  });
  const queue = element('span', 'detail-queue-count', index + 1 + ' / ' + projectQueue.length);
  queue.setAttribute('aria-label', '播放列表第 ' + (index + 1) + ' 部，共 ' + projectQueue.length + ' 部');
  bar.append(previous, queue, next, autoplay);
  return bar;
}

function projectAddress(id) {
  const address = new URL(location.href);
  if (id) address.searchParams.set('work', id);
  else address.searchParams.delete('work');
  return address;
}

function writeProjectAddress(id) {
  try { history.replaceState(history.state, '', projectAddress(id)); } catch { /* The dialog still works on local files. */ }
}

function sourceQueue(project, trigger, requested) {
  if (!project.clip) return [];
  const source = trigger?.closest('.atlas-card-grid, #project-grid, #featured-grid');
  const group = nebulaZones[project.category]?.groups.find(([, ids]) => ids.includes(project.id))?.[1] ?? [project.id];
  const visible = source?.id === 'featured-grid' ? filmShelf.order() : [...(source?.querySelectorAll('[data-project]') ?? [])].map(card => card.dataset.project);
  const order = requested ?? (visible.length ? visible : group);
  return [...new Set(order.includes(project.id) ? order : [project.id, ...order])].filter(id => lookup.get(id)?.clip);
}

function stepProject(direction, play = false) {
  const index = projectQueue.indexOf(currentProject?.id);
  const project = lookup.get(projectQueue[index + direction]);
  if (!project || !dialog.open) return;
  renderProject(project);
  closeProject.focus({preventScroll: true});
  if (play) playback?.play().catch(() => { /* Native controls remain available. */ });
}

function makeProjectActions(project) {
  const actions = element('div', 'detail-actions');
  const fullCase = element('a', 'detail-action project-full-case', '阅读完整案例');
  const origin = focusedCard?.closest('#featured, #lab, #portfolio, #home')?.id;
  fullCase.href = casePageHref(project.id, origin);
  const save = button('detail-action');
  const share = button('detail-action', '复制作品链接');
  const status = element('span', 'detail-action-status');
  status.setAttribute('role', 'status');
  function updateSave(active) {
    save.textContent = active ? '已收藏' : '收藏作品';
    save.setAttribute('aria-pressed', String(active));
  }
  updateSave(viewing.isSaved(project.id));
  save.addEventListener('click', () => {
    const active = viewing.toggleSave(project.id);
    updateSave(active);
    status.textContent = active ? '已加入收藏片单' : '已从收藏片单移除';
  });
  share.addEventListener('click', async () => {
    const url = projectAddress(project.id).href;
    const copied = await copyPortfolioText(url, dialog);
    status.textContent = copied ? '已复制作品链接' : '可从地址栏复制当前作品链接';
  });
  actions.append(fullCase, save, share, status);
  return actions;
}

function releasePlayer() {
  flushVideo?.();
  playback?.pause();
  disposeVideo?.();
  playback = null;
  flushVideo = null;
  disposeVideo = null;
}

function renderProject(project) {
  releasePlayer();
  currentProject = project;
  viewing.markRecent(project.id);
  writeProjectAddress(project.id);
  watchGallery = null;
  const heading = element('div', 'detail-head');
  heading.append(element('p', 'eyebrow', project.reference ? '参考案例' : categories[project.category]));
  const title = element('h2', '', project.title);
  title.id = 'project-title';
  heading.append(title, makeProjectActions(project));
  const layout = element('div', 'detail-layout');
  const media = element('div', 'detail-media');
  if (project.clip) addPlayer(project, media);
  if (project.gallery.length) media.append(makeGallery(project));
  const info = element('div', 'detail-copy');
  const introduction = element('section');
  introduction.append(element('h3', '', '项目简介'), element('p', '', project.description));
  info.append(introduction);
  if (project.links.length) {
    const linksSection = element('section');
    const linksTitle = portfolioShopping.has(project.category) ? '购物渠道' : '观看与来源';
    linksSection.append(element('h3', '', linksTitle));
    const list = element('ul');
    for (const [label, url] of project.links) {
      const item = element('li');
      const link = element('a', '', label);
      link.href = url;
      link.rel = 'noopener noreferrer';
      link.target = '_blank';
      item.append(link);
      list.append(item);
    }
    linksSection.append(list);
    info.append(linksSection);
  }
  if (['series','film'].includes(project.category) || project.id === 'arcade') {
    const section = element('section');
    section.append(element('h3', '', '视觉资产说明'), element('p', '', '人物、场景和道具资料包含根据影片片段整理的 AI 概念重构。'));
    info.append(section);
  }
  layout.append(media, info);
  detail.replaceChildren(heading, layout);
  dialog.scrollTop = 0;
}

function openProject(id, trigger = null, options = {}) {
  const project = lookup.get(id);
  if (!project || dialog.open) return;
  focusedCard = trigger;
  projectQueue = sourceQueue(project, trigger, options.queue);
  renderProject(project);
  dialog.showModal();
  closeProject.focus({ preventScroll: true });
}

document.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-project]');
  if (trigger) openProject(trigger.dataset.project, trigger);
});
closeProject.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => {
  releasePlayer();
  detail.replaceChildren();
  watchGallery = null;
  currentProject = null;
  projectQueue = [];
  if (new URLSearchParams(location.search).has('work')) writeProjectAddress('');
  focusedCard?.focus({ preventScroll: true });
});
dialog.addEventListener('keydown', (event) => {
  if (!watchGallery || event.target instanceof HTMLVideoElement) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    watchGallery(event.key === 'ArrowRight' ? 1 : -1);
  }
});
addEventListener('pagehide', () => flushVideo?.());
addEventListener('popstate', () => {
  const id = new URLSearchParams(location.search).get('work');
  if (!id && dialog.open) dialog.close();
  else if (id && !dialog.open) openProject(id);
});
initDiscovery({projects, categories, featured, search: searchProjects, state: viewing, openProject});
openProject(new URLSearchParams(location.search).get('work'));

const email = '19092334939@163.com';
const copyStatus = find('#copy-status');
find('#copy-email').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(email);
    copyStatus.textContent = '已复制邮箱地址。';
  } catch {
    const selection = getSelection();
    const range = document.createRange();
    range.selectNodeContents(find('.contact-links a'));
    selection.removeAllRanges();
    selection.addRange(range);
    copyStatus.textContent = '已选中邮箱地址，可手动复制。';
  }
});
const contactForm = find('#contact-form');
function contactBrief() {
  const fields = new FormData(contactForm);
  return {
    subject: '项目合作 · ' + fields.get('type'),
    body: ['你好，朱韬！', '项目方向：' + fields.get('type'), fields.get('details').trim(), '联系称呼：' + fields.get('name').trim()].join('\n\n'),
  };
}
contactForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const {subject, body} = contactBrief();
  location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});
find('#copy-brief').addEventListener('click', async () => {
  if (!contactForm.reportValidity()) return;
  const {subject, body} = contactBrief();
  const copied = await copyPortfolioText(subject + '\n\n' + body);
  find('#brief-status').textContent = copied ? '已复制合作简报。' : '复制暂不可用，可以在邮箱中撰写。';
});
