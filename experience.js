const searchTags = {
  protocol: '11号 11号协议 科幻悬疑 实验室 实验基地 未来',
  mars: '太空 宇宙 火星 星际 远征 科幻',
  movement: '未来 都市 科幻 记忆 身份',
  fractal: '科幻 未来 意识 悬疑',
  plunder: '科幻 未来 荒漠 战斗',
  arcade: '复古 怀旧 游戏 互动 街机',
  redmoon: '古装 国风 奇幻 女主 中国 雪景',
  zombies: '末日 丧尸 灾变 漫剧',
  florist: '狼人 奇幻 短剧',
  frost: '狼人 奇幻 悬疑 短剧',
  seaking: '乡村 渔村 生活 短剧',
  daynesta: '广告 TVC 营养品 保健品 产品片',
  growpeak: '广告 TVC 营养品 保健品 产品片',
  petuate: '广告 TVC 宠物 狗 宠物毛巾',
  'brtc-mask': '护肤 美妆 面膜 带货 广告 竖屏 口播',
  'brtc-life': '护肤 美妆 面膜 带货 广告 竖屏 日常',
  'brtc-time': '护肤 美妆 面霜 带货 广告 竖屏',
  'elevate-embroidered': '广告 手包 刺绣 包包 配饰',
  'elevate-wrist': '广告 手包 包包 配饰 酒红',
  jeyu: '广告 睡眠 家居 枕头 记忆棉 颈枕',
  yotok: '广告 睡眠 家居 枕头 记忆棉 颈枕',
  starmark: '游戏 UI 界面 角色',
  laser: '游戏 科幻 动作 战斗',
  chillcha: '饮料 饮品 茶 品牌设计 包装',
  machi: '门店 品牌设计 空间',
  dunhuang: '国风 敦煌 舞蹈 角色 IP',
  qingcheng: '国风 文旅 角色 IP',
};

const searchAliases = {
  '科幻': ['sciencefiction', 'scifi', '科幻片'],
  '太空': ['宇宙', 'outerspace', 'space', '星际'],
  '剧集': ['短剧', 'series', 'drama'],
  '广告': ['commercial', 'advertising', '宣传片', '产品视频'],
  '种草': ['带货', '竖屏口播', '短视频推广'],
  '护肤': ['skincare', '美妆'],
  '面膜': ['sheetmask', 'skincaremask'],
  '枕头': ['pillow', '颈枕'],
  '国风': ['东方风格', '中式'],
  '品牌': ['branding', 'brandidentity', 'vi设计'],
  '游戏': ['game', 'gaming'],
};

const normalizeSearch = (value) => String(value ?? '').normalize('NFKC').toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const searchSegmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh', {granularity: 'word'}) : null;
const searchFillers = new Set(['想看', '想找', '看看', '题材', '相关', '推荐', '作品', '视频', '类型', '有没有', '有哪些']);

function createProjectSearch(projects, categories, zones) {
  const themes = new Map();
  for (const zone of Object.values(zones)) {
    for (const [label, ids] of zone.groups) for (const id of ids) themes.set(id, label);
  }
  const entries = projects.map((project) => ({
    project,
    title: normalizeSearch(project.title),
    id: normalizeSearch(project.id),
    terms: normalizeSearch([categories[project.category], themes.get(project.id), project.note, searchTags[project.id]].join(' ')),
    detail: normalizeSearch(project.description),
  }));
  const aliases = Object.entries(searchAliases).map(([key, values]) => [key, ...values].map(normalizeSearch));

  return (query, category = 'all') => {
    const normalized = normalizeSearch(query);
    const records = entries.filter(({project}) => category === 'all' || project.category === category);
    if (!normalized) return records.map(({project}) => project);
    const tokens = searchSegmenter ? [...searchSegmenter.segment(query)].filter(part => part.isWordLike).map(part => normalizeSearch(part.segment)) : [];
    const conceptMatches = aliases.filter(words => words.some(word => normalized.includes(word)));
    const terms = [...new Set(tokens.filter(token => token.length > 1 && !searchFillers.has(token) && !conceptMatches.some(words => words.includes(token))))].map(token => [token]);
    terms.push(...conceptMatches);
    const scored = records.map(({project, title, id, terms: keywords, detail}, index) => {
      const full = title === normalized || id === normalized ? 95 : title.includes(normalized) ? 70
        : id.includes(normalized) ? 57 : keywords.includes(normalized) ? 42 : detail.includes(normalized) ? 31 : 0;
      const weights = terms.map(words => Math.max(...words.map(word =>
        title.includes(word) || id.includes(word) ? 18 : keywords.includes(word) ? 12 : detail.includes(word) ? 6 : 0)));
      const covered = weights.filter(Boolean).length;
      return {project, index, full, covered, score: full + weights.reduce((a, b) => a + b, 0) + covered ** 2};
    });
    const exact = result => result.full > 0 || (terms.length > 1 && result.covered === terms.length);
    const qualifying = scored.some(exact) ? scored.filter(exact) : scored.filter(result => result.score > 0);
    return qualifying.sort((a, b) => b.score - a.score || a.index - b.index).map(({project}) => project);
  };
}

function createViewingState(projects) {
  const key = 'zhu-tao-viewing-v1';
  const ids = new Set(projects.map(project => project.id));
  const validIds = value => Array.isArray(value) ? [...new Set(value.filter(id => ids.has(id)))] : [];
  let saved = new Set();
  let recent = [];
  let progress = new Map();
  let autoplay = false;

  function sync() {
    try {
      const stored = JSON.parse(localStorage.getItem(key));
      if (!stored) return;
      saved = new Set(validIds(stored.saved));
      recent = validIds(stored.recent).slice(0, 16);
      progress = new Map(Object.entries(stored.progress ?? {}).filter(([id, time]) => ids.has(id) && Number.isFinite(time) && time > 1));
      autoplay = stored.autoplay === true;
    } catch { /* Keep the current tab state if storage is unavailable. */ }
  }
  sync();

  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify({saved: [...saved], recent, progress: Object.fromEntries(progress), autoplay}));
    } catch { /* The current tab still works if browser storage is unavailable. */ }
  }

  return {
    sync,
    isSaved: (id) => saved.has(id),
    saved: () => [...saved].reverse(),
    recent: () => [...recent],
    position: (id) => progress.get(id) || 0,
    queue: () => recent.filter(id => progress.has(id)),
    autoplay: () => autoplay,
    setAutoplay: (value) => { sync(); autoplay = value; persist(); },
    markRecent(id) {
      sync();
      const index = recent.indexOf(id);
      if (index >= 0) recent.splice(index, 1);
      recent.unshift(id);
      if (recent.length > 16) recent.pop();
      persist();
    },
    toggleSave(id) {
      sync();
      if (saved.has(id)) saved.delete(id);
      else saved.add(id);
      persist();
      return saved.has(id);
    },
    savePosition(id, time) {
      sync();
      if (time <= 1 || !Number.isFinite(time)) progress.delete(id);
      else progress.set(id, Math.round(time * 10) / 10);
      persist();
    },
  };
}

function formatViewingTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  return String(minutes) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}

async function copyPortfolioText(text, container = document.body) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const prior = document.activeElement;
    const field = document.createElement('textarea');
    field.value = text;
    field.className = 'portfolio-copy-field';
    field.readOnly = true;
    container.append(field);
    field.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch { /* Report unavailable copying. */ }
    field.remove();
    prior?.focus({preventScroll: true});
    return copied;
  }
}

function initDiscovery({projects, categories, featured, search, state, openProject}) {
  const dialog = document.querySelector('#discovery-dialog');
  const opener = document.querySelector('#find-works');
  const input = document.querySelector('#discovery-query');
  const list = document.querySelector('#discovery-results');
  const status = document.querySelector('#discovery-status');
  const tabs = [...dialog.querySelectorAll('[data-view]')];
  const map = new Map(projects.map(project => [project.id, project]));
  let view = 'search';
  let results = [];
  let restoreFocus = true;
  let origin = opener;

  if (/mac/i.test(navigator.platform)) opener.querySelector('kbd').textContent = '⌘ K';

  function render() {
    state.sync();
    const term = input.value.trim();
    const saved = state.saved();
    const continued = state.queue();
    const recent = state.recent();
    const fallback = [...new Set([...recent, ...featured])].slice(0, 6);
    const full = view === 'saved' ? saved.map(id => map.get(id))
      : view === 'continue' ? continued.map(id => map.get(id))
      : term ? search(term) : fallback.map(id => map.get(id));
    results = term && view === 'search' ? full : full.slice(0, 16);
    dialog.querySelector('#saved-count').textContent = saved.length || '';
    dialog.querySelector('#continue-count').textContent = continued.length || '';
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.view === view));
    status.textContent = view !== 'search' || term ? full.length + ' 个结果' : recent.length ? '最近浏览与精选' : '精选作品';
    list.replaceChildren(...results.map((project, index) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'discovery-row';
      row.dataset.result = index;
      const poster = document.createElement('img');
      poster.src = './assets/' + project.poster;
      poster.alt = '';
      poster.loading = 'lazy';
      const copy = document.createElement('span');
      const name = document.createElement('strong');
      name.textContent = project.title;
      const tag = document.createElement('small');
      const time = state.position(project.id);
      tag.textContent = time ? categories[project.category] + ' · 续看 ' + formatViewingTime(time) : categories[project.category] + ' · ' + project.note.split(' · ')[0];
      copy.append(name, tag);
      row.append(poster, copy);
      if (state.isSaved(project.id)) {
        const label = document.createElement('span');
        label.className = 'discovery-saved';
        label.textContent = '已收藏';
        row.append(label);
      }
      return row;
    }));
    if (!results.length) {
      const empty = document.createElement('p');
      empty.className = 'discovery-empty';
      empty.textContent = view === 'saved' ? '收藏过的作品会出现在这里。' : view === 'continue' ? '下次回来，可以从上次播放的位置继续。' : '没有匹配的作品。试试片名、题材或品牌。';
      list.append(empty);
    }
  }

  function show(trigger = document.activeElement) {
    if (dialog.open || document.querySelector('#project-dialog[open]')) return;
    origin = trigger instanceof HTMLElement && trigger !== document.body ? trigger : opener;
    view = 'search';
    input.value = '';
    render();
    dialog.showModal();
    input.focus();
  }

  function openResult(index) {
    const project = results[index];
    if (!project) return;
    restoreFocus = false;
    dialog.close();
    openProject(project.id, origin, {queue: results.map(item => item.id)});
  }

  opener.addEventListener('click', () => show(opener));
  dialog.querySelector('#discovery-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    if (restoreFocus) origin?.focus({preventScroll: true});
    restoreFocus = true;
  });
  input.addEventListener('input', () => { view = 'search'; render(); });
  for (const tab of tabs) tab.addEventListener('click', () => { view = tab.dataset.view; render(); });
  list.addEventListener('click', (event) => {
    const result = event.target.closest('button[data-result]');
    if (result) openResult(Number(result.dataset.result));
  });
  dialog.addEventListener('keydown', event => {
    if (event.isComposing) return;
    const active = document.activeElement;
    if (event.key === 'Enter' && active === input && results.length) {
      event.preventDefault();
      openResult(0);
    }
    if (!['ArrowUp', 'ArrowDown'].includes(event.key) || (active !== input && !list.contains(active))) return;
    if (!results.length) return;
    event.preventDefault();
    const index = active === input ? -1 : Number(active.dataset.result);
    const target = active === input && event.key === 'ArrowUp' ? results.length - 1 : index + (event.key === 'ArrowDown' ? 1 : -1);
    if (target < 0) input.focus();
    else list.children[Math.min(target, results.length - 1)]?.focus();
  });
  document.addEventListener('keydown', event => {
    const active = event.target;
    const editable = active instanceof HTMLElement && (active.matches('input, textarea, select') || active.isContentEditable);
    const command = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
    if (!command && !(event.key === '/' && !editable)) return;
    if (document.querySelector('#project-dialog[open]')) return;
    event.preventDefault();
    if (dialog.open) input.focus();
    else show();
  });
}
