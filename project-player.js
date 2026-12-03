function buildPortfolioPlayer(project, viewing, onEnded = () => {}) {
  const vertical = Boolean(project.portraitPoster);
  const player = document.createElement('video');
  player.className = `detail-player${vertical ? ' portrait' : ''}`;
  player.src = './assets/' + project.clip;
  player.poster = './assets/' + (project.portraitPoster ?? project.poster);
  player.controls = true;
  player.playsInline = true;
  player.preload = 'metadata';
  player.setAttribute('aria-label', `${project.title}视频`);
  const label = project.full ? '站内正片' : `${project.episode ? `第 ${Number(project.episode)} 集 · ` : ''}站内静音片段`;
  const status = document.createElement('p');
  status.className = 'detail-note';
  status.textContent = label;
  const savedTime = viewing.position(project.id);
  const file = './assets/' + project.clip;
  const resumeRequest = new AbortController();
  let localSource;
  let restored = !savedTime;
  let lastWrite = 0;
  let started = false;
  const save = () => {
    if (!restored) return;
    if (player.ended) viewing.savePosition(project.id, 0);
    else if (started && Number.isFinite(player.duration)) viewing.savePosition(project.id, player.currentTime);
  };
  function seekToSaved() {
    player.addEventListener('seeked', () => {
      restored = true;
      status.textContent = Math.abs(player.currentTime - savedTime) < .7
        ? label + ' · 从 ' + formatViewingTime(savedTime) + ' 继续' : label;
    }, {once: true});
    player.currentTime = savedTime;
  }
  async function restorePosition() {
    if (!Number.isFinite(player.duration) || savedTime >= player.duration - .5) {
      restored = true;
      return;
    }
    const ranges = player.seekable;
    for (let index = 0; index < ranges.length; index++) {
      if (savedTime >= ranges.start(index) && savedTime <= ranges.end(index)) {
        seekToSaved();
        return;
      }
    }
    status.textContent = label + ' · 正在恢复播放位置';
    try {
      const response = await fetch(file, {signal: resumeRequest.signal});
      if (!response.ok) throw Error('Video unavailable');
      const media = await response.blob();
      if (resumeRequest.signal.aborted) return;
      if (player.currentTime >= savedTime) {
        restored = true;
        status.textContent = label;
        return;
      }
      const wasPlaying = !player.paused;
      localSource = URL.createObjectURL(media);
      player.addEventListener('loadedmetadata', () => {
        seekToSaved();
        if (wasPlaying) player.play().catch(() => { /* Native controls remain available. */ });
      }, {once: true});
      player.src = localSource;
    } catch {
      if (resumeRequest.signal.aborted) return;
      restored = true;
      status.textContent = label;
    }
  }
  if (savedTime) player.addEventListener('loadedmetadata', restorePosition, {once: true});
  player.addEventListener('play', () => { started = true; });
  player.addEventListener('timeupdate', () => {
    if (performance.now() - lastWrite < 4000) return;
    lastWrite = performance.now();
    save();
  });
  player.addEventListener('seeked', save);
  player.addEventListener('pause', save);
  player.addEventListener('ended', () => {
    restored = true;
    save();
    onEnded();
  });
  player.addEventListener('error', () => {
    if (localSource && player.getAttribute('src') === localSource) {
      URL.revokeObjectURL(localSource);
      localSource = null;
      restored = true;
      status.textContent = label;
      player.src = file;
      return;
    }
    status.textContent = project.links.length && !portfolioShopping.has(project.category)
      ? '站内视频暂时无法播放，可继续浏览图集或查看下方的观看来源。'
      : '站内视频暂时无法播放。';
  });
  return {
    video: player,
    note: status,
    flush: save,
    dispose() {
      resumeRequest.abort();
      if (localSource) URL.revokeObjectURL(localSource);
    },
  };
}
