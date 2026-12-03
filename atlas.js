const nebulaZones = {
  film: {
    at: [18, 38], mobile: [17, 26], color: '#8deaff', title: '短片星云',
    description: '从深空远征到城市异变，按故事主题探索短片。',
    groups: [
      ['未来与远征', ['protocol', 'plunder', 'mars']],
      ['悬疑与异变', ['guixu', 'movement', 'fractal']],
      ['音乐与传说', ['controtempo', 'uchirok']],
    ],
  },
  series: {
    at: [42, 23], mobile: [48, 17], color: '#c4b0ff', title: '剧集星云',
    description: '从东方奇幻、灾变悬疑到现实题材，按故事世界选集。',
    groups: [
      ['古装与奇幻', ['redmoon', 'florist', 'frost']],
      ['灾变与悬疑', ['zombies', 'inevitable', 'tapes']],
      ['职场与生活', ['zero', 'seaking']],
    ],
  },
  game: {
    at: [70, 26], mobile: [81, 29], color: '#7df5da', title: '游戏星云',
    description: '查看互动叙事、角色界面与战斗演出。',
    groups: [
      ['互动影像', ['arcade']],
      ['角色与界面', ['starmark']],
      ['战斗演出', ['laser']],
    ],
  },
  tvc: {
    at: [86, 49], mobile: [79, 48], color: '#ffd59b', title: 'TVC 星云',
    description: '按产品类别浏览商业广告片与商品视觉。',
    groups: [
      ['营养品', ['daynesta', 'growpeak']],
      ['宠物用品', ['petuate']],
    ],
  },
  commerce: {
    at: [53, 48], mobile: [47, 43], color: '#ffb3da', title: '种草星云',
    description: '按护肤品类浏览口播、产品展示与日常使用场景。',
    groups: [
      ['面膜', ['brtc-mask', 'brtc-life']],
      ['面霜', ['brtc-time']],
    ],
  },
  feed: {
    at: [76, 75], mobile: [78, 72], color: '#eea6ff', title: '信息流星云',
    description: '按商品类型查看配饰与家居的推广视频。',
    groups: [
      ['服饰配件', ['elevate-embroidered', 'elevate-wrist']],
      ['家居与睡眠', ['jeyu', 'yotok']],
    ],
  },
  brand: {
    at: [47, 76], mobile: [46, 72], color: '#fac6ff', title: '品牌星云',
    description: '浏览包装、门店和传播物料中的品牌视觉。',
    groups: [
      ['品牌识别与包装', ['frankie', 'chillcha']],
      ['门店与空间', ['machi']],
    ],
  },
  ip: {
    at: [21, 69], mobile: [17, 54], color: '#9eb8ff', title: '角色 IP 星云',
    description: '按原创角色与文旅主题浏览形象及其视觉延展。',
    groups: [
      ['原创角色', ['googa']],
      ['文旅与国风', ['dunhuang', 'qingcheng']],
    ],
  },
};

const nebulaConnections = [
  ['film', 'series'], ['film', 'ip'], ['series', 'game'], ['series', 'commerce'],
  ['game', 'tvc'], ['tvc', 'commerce'], ['tvc', 'feed'], ['commerce', 'ip'],
  ['commerce', 'feed'], ['commerce', 'brand'], ['brand', 'feed'], ['brand', 'ip'],
];

function initNebulaAtlas(projects, categories, makeCard) {
  const root = document.querySelector('#nebula-atlas');
  const byId = (id) => root.querySelector('#' + id);
  const consolePanel = root.querySelector('.atlas-console');
  const map = root.querySelector('.atlas-map');
  const scene = root.querySelector('.atlas-scene');
  const flight = byId('atlas-flight-video');
  const flightControl = byId('atlas-flight-control');
  const canvas = byId('atlas-paths');
  const nodes = byId('atlas-nodes');
  const rail = byId('atlas-rail');
  const summary = byId('atlas-summary');
  const viewLabel = byId('atlas-view');
  const back = byId('atlas-return');
  const focusView = byId('atlas-focus');
  const zoneTitle = byId('atlas-zone-title');
  const zoneDescription = byId('atlas-zone-description');
  const filters = byId('atlas-filters');
  const results = byId('atlas-groups');
  const resultStatus = byId('atlas-result');
  const compactMap = matchMedia('(max-width: 720px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const lookup = new Map(projects.map((project) => [project.id, project]));
  const zones = Object.entries(nebulaZones);
  let selected = '';
  let groupIndex = -1;
  let flightVisible = false;
  let flightAvailable = true;
  let flightRequested = !reducedMotion.matches && !navigator.connection?.saveData;

  function syncFlight() {
    flightControl.hidden = !flightAvailable || Boolean(selected);
    flightControl.textContent = flightRequested ? '暂停飞行' : '播放飞行';
    if (!flightAvailable || !flightRequested || selected || !flightVisible || document.hidden) {
      flight.pause();
      return;
    }
    if (!flight.getAttribute('src')) flight.src = './assets/voyage.mp4';
    flight.play().catch((error) => {
      if (error.name === 'AbortError' || !flightRequested || selected) return;
      flightRequested = false;
      syncFlight();
    });
  }

  flight.addEventListener('loadeddata', () => flight.classList.add('is-ready'));
  flight.addEventListener('error', () => {
    flightAvailable = false;
    flight.classList.remove('is-ready');
    syncFlight();
  });
  flightControl.addEventListener('click', () => {
    flightRequested = !flightRequested;
    syncFlight();
  });
  reducedMotion.addEventListener('change', () => {
    flightRequested = !reducedMotion.matches;
    syncFlight();
  });
  document.addEventListener('visibilitychange', syncFlight);
  new IntersectionObserver(([entry]) => {
    flightVisible = entry.isIntersecting;
    map.classList.toggle('is-visible', flightVisible);
    syncFlight();
  }).observe(map);

  function address(id) {
    const url = new URL(location.href);
    if (id) url.searchParams.set('nebula', id);
    else url.searchParams.delete('nebula');
    url.hash = 'nebula-atlas';
    return url;
  }

  function readAddress() {
    const id = new URLSearchParams(location.search).get('nebula');
    return Object.hasOwn(nebulaZones, id) ? id : '';
  }

  function makeLink(id, zone, mapLink) {
    const link = document.createElement('a');
    link.className = mapLink ? 'atlas-node' : 'atlas-rail-link';
    link.dataset.nebula = id;
    link.href = address(id);
    link.style.setProperty('--nebula-color', zone.color);
    const pin = document.createElement('span');
    pin.className = mapLink ? 'atlas-pin' : 'atlas-rail-dot';
    pin.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.className = mapLink ? 'atlas-node-label' : 'atlas-rail-label';
    label.textContent = categories[id];
    link.append(pin, label);
    if (mapLink) {
      link.setAttribute('aria-label', '探索' + zone.title);
      const [x, y] = zone.at;
      const [mobileX, mobileY] = zone.mobile;
      link.style.setProperty('--atlas-x', x + '%');
      link.style.setProperty('--atlas-y', y + '%');
      link.style.setProperty('--atlas-mobile-x', mobileX + '%');
      link.style.setProperty('--atlas-mobile-y', mobileY + '%');
    } else {
      const count = document.createElement('span');
      count.className = 'atlas-rail-count';
      count.textContent = zone.groups.reduce((sum, [, ids]) => sum + ids.length, 0);
      count.setAttribute('aria-label', count.textContent + ' 个项目');
      link.append(count);
    }
    return link;
  }

  for (const [id, zone] of zones) {
    nodes.append(makeLink(id, zone, true));
    rail.append(makeLink(id, zone, false));
  }

  function positionFor(id) {
    const zone = nebulaZones[id];
    return compactMap.matches ? zone.mobile : zone.at;
  }

  function drawMap() {
    const context = canvas.getContext('2d');
    if (!context) return;
    const { width, height } = canvas.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.scale(ratio, ratio);
    const point = (id) => {
      const [x, y] = positionFor(id);
      return [x * width / 100, y * height / 100];
    };
    context.lineWidth = 1;
    context.setLineDash([3, 6]);
    context.strokeStyle = 'rgba(166, 207, 255, .52)';
    context.beginPath();
    for (const [from, to] of nebulaConnections) {
      context.moveTo(...point(from));
      context.lineTo(...point(to));
    }
    context.stroke();
    context.setLineDash([]);
    for (const [id] of zones) {
      const [x, y] = point(id);
      context.strokeStyle = 'rgba(182, 215, 255, .22)';
      context.beginPath();
      context.arc(x, y, compactMap.matches ? 18 : 26, 0, Math.PI * 2);
      context.stroke();
    }
  }

  function aimCamera() {
    if (!selected) return;
    const [x, y] = positionFor(selected);
    const zoom = 2.1;
    map.style.setProperty('--atlas-zoom', zoom);
    map.style.setProperty('--atlas-region', x + '%');
    map.style.setProperty('--atlas-pan-x', ((50 - x) * zoom) + '%');
    map.style.setProperty('--atlas-pan-y', ((50 - y) * zoom) + '%');
  }

  function renderGroups() {
    const zone = nebulaZones[selected];
    let count = 0;
    const sections = [];
    zone.groups.forEach(([label, ids], index) => {
      if (groupIndex !== -1 && index !== groupIndex) return;
      const items = ids.map((id) => lookup.get(id));
      const section = document.createElement('section');
      section.className = 'atlas-group';
      const heading = document.createElement('h3');
      heading.textContent = label;
      const grid = document.createElement('div');
      grid.className = 'atlas-card-grid';
      grid.append(...items.map((project) => makeCard(project)));
      section.append(heading, grid);
      sections.push(section);
      count += items.length;
    });
    results.replaceChildren(...sections);
    resultStatus.textContent = '当前显示 ' + count + ' 个项目';
    for (const filter of filters.children) {
      filter.setAttribute('aria-pressed', String(Number(filter.dataset.group) === groupIndex));
    }
  }

  function renderFilters(zone) {
    const allCount = zone.groups.reduce((sum, [, ids]) => sum + ids.length, 0);
    const labels = [['全部', allCount], ...zone.groups.map(([label, ids]) => [label, ids.length])];
    filters.replaceChildren(...labels.map(([label, count], index) => {
      const filter = document.createElement('button');
      filter.type = 'button';
      filter.dataset.group = index - 1;
      filter.setAttribute('aria-controls', 'atlas-groups');
      const number = document.createElement('span');
      number.textContent = count;
      filter.append(label, number);
      return filter;
    }));
    return allCount;
  }

  function showZone(id) {
    selected = id;
    groupIndex = -1;
    const zone = nebulaZones[id];
    back.hidden = !zone;
    focusView.hidden = !zone;
    nodes.inert = Boolean(zone);
    consolePanel.toggleAttribute('data-zoomed', Boolean(zone));
    syncFlight();
    for (const link of rail.children) {
      if (link.dataset.nebula === id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    if (!zone) {
      viewLabel.textContent = '星云总览';
      summary.textContent = zones.length + ' 个星云 · ' + projects.length + ' 个项目';
      consolePanel.style.removeProperty('--active-nebula');
      results.replaceChildren();
      return;
    }
    aimCamera();
    consolePanel.style.setProperty('--active-nebula', zone.color);
    viewLabel.textContent = '星云特写';
    zoneTitle.textContent = zone.title;
    zoneDescription.textContent = zone.description;
    summary.textContent = zone.groups.length + ' 个主题 · ' + renderFilters(zone) + ' 个项目';
    renderGroups();
  }

  let returnTarget = null;
  function navigate(id) {
    if (id === selected) return;
    const url = address(id);
    try {
      history.pushState(null, '', url);
    } catch {
      location.assign(url);
      return;
    }
    showZone(id);
    if (id) {
      zoneTitle.focus({ preventScroll: true });
      const top = map.getBoundingClientRect().top;
      const headerBottom = document.querySelector('#header').getBoundingClientRect().bottom;
      if (top < headerBottom || top > innerHeight * .65) {
        map.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      }
    } else {
      (returnTarget || nodes.firstElementChild)?.focus({ preventScroll: true });
    }
  }

  root.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-nebula]');
    if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!selected) returnTarget = link;
    navigate(link.dataset.nebula);
  });
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && selected) {
      event.preventDefault();
      navigate('');
    }
  });
  back.addEventListener('click', () => navigate(''));
  filters.addEventListener('click', (event) => {
    const filter = event.target.closest('button[data-group]');
    if (!filter) return;
    groupIndex = Number(filter.dataset.group);
    renderGroups();
  });
  addEventListener('popstate', () => {
    const id = readAddress();
    if (id !== selected) showZone(id);
  });
  new ResizeObserver(drawMap).observe(scene);
  compactMap.addEventListener('change', () => {
    aimCamera();
    drawMap();
  });
  showZone(readAddress());
  if (selected && (!location.hash || location.hash === '#home')) {
    try { history.replaceState(history.state, '', address(selected)); }
    catch { /* The requested zone is already available. */ }
    const placeLegacyLink = () => requestAnimationFrame(() => root.scrollIntoView({block: 'start', behavior: 'instant'}));
    if (document.readyState === 'complete') placeLegacyLink();
    else addEventListener('load', placeLegacyLink, {once: true});
  }
}
