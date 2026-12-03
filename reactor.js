function initIntroReactor(canvas) {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return null;

  const turn = Math.PI * 2;
  const cycle = 1.92;
  const settledTime = 1.65;
  let elapsed = settledTime;
  let animation = 0;
  let previous = null;
  let running = false;

  function smooth(from, to, value) {
    const ratio = Math.max(0, Math.min(1, (value - from) / (to - from)));
    return ratio * ratio * (3 - 2 * ratio);
  }

  function circle(radius) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, turn);
  }

  function outline(radius, color, width, begin = 0, end = turn) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, begin, end);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function sector(inner, outer, start, end, color) {
    ctx.beginPath();
    ctx.arc(0, 0, outer, start, end);
    ctx.arc(0, 0, inner, end, start, true);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function gradient(radius, stops) {
    const light = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    for (const [position, color] of stops) light.addColorStop(position, color);
    return light;
  }

  function heartbeat(time) {
    const phase = Math.max(0, time - .64) % cycle;
    const beat = (center, width) => Math.exp(-Math.pow((phase - center) / width, 2));
    return {phase, power: beat(.1, .092) + .64 * beat(.32, .1)};
  }

  function drawHalo(phase, power, charge) {
    ctx.fillStyle = gradient(233, [
      [0, 'rgba(94,218,255,.24)'],
      [.47, 'rgba(37,143,220,.16)'],
      [.75, 'rgba(36,158,228,.14)'],
      [1, 'rgba(35,144,216,0)']
    ]);
    ctx.globalAlpha = charge * (.7 + power * .3);
    circle(233);
    ctx.fill();
    for (const start of [.1, .32]) {
      const age = (phase - start) / .64;
      if (age >= 0 && age < 1) {
        ctx.globalAlpha = charge * (1 - age) ** 2 * .42;
        outline(142 + age * 91, '#78dfff', 2 - age);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawChassis(time, charge, power) {
    ctx.save();
    ctx.globalAlpha = charge * .98;
    ctx.translate(0, 5);
    circle(168);
    const housing = gradient(171, [
      [0, '#07141c'], [.45, '#06121c'], [.73, '#142935'],
      [.88, '#12222c'], [.965, '#2b4551'], [1, '#09141b']
    ]);
    ctx.fillStyle = housing;
    ctx.fill();
    outline(168, '#060f16', 5);
    outline(165, '#64808c', 1);
    outline(151, '#07121a', 2);
    outline(140, '#436773', 1);
    ctx.restore();

    ctx.save();
    ctx.rotate(time * .24 - .56);
    const segments = 10;
    const step = turn / segments;
    for (let index = 0; index < segments; index++) {
      ctx.save();
      ctx.rotate(index * step);
      const lock = smooth(.1 + index * .035, .83 + index * .035, time);
      ctx.translate((1 - lock) * 46, 0);
      ctx.globalAlpha = .08 + lock * .92;
      const alloy = ctx.createLinearGradient(146, -33, 180, 38);
      alloy.addColorStop(0, '#091923');
      alloy.addColorStop(.35, '#243f4b');
      alloy.addColorStop(.53, '#547784');
      alloy.addColorStop(.72, '#182e39');
      alloy.addColorStop(1, '#0a1820');
      sector(152, 176, -.28, .28, '#07131c');
      sector(153, 173, -.25, .25, alloy);
      outline(172, '#82a6b1', .9, -.22, .22);
      outline(154, '#0c202c', 1.1, -.22, .22);
      outline(165, '#39606f', 1, -.18, .18);
      ctx.shadowColor = '#4ac8fb';
      ctx.shadowBlur = 5 + power * 10;
      outline(169, '#83e3ff', 1.5 + power * .55, -.142, -.022);
      ctx.shadowBlur = 0;
      for (const angle of [-.193, .193]) {
        ctx.beginPath();
        ctx.arc(161 * Math.cos(angle), 161 * Math.sin(angle), 1.8, 0, turn);
        ctx.fillStyle = '#8aa4ad';
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawCoils(time, charge, power) {
    ctx.save();
    ctx.globalAlpha = charge;
    ctx.rotate(-time * .67 + .2);
    outline(143, '#486c7a', 1);
    outline(137, '#193746', 6);
    outline(106, '#5baec2', .9);
    const count = 8;
    const step = turn / count;
    for (let index = 0; index < count; index++) {
      const angle = index * step;
      sector(110, 135, angle - .28, angle + .28, '#233b47');
      sector(114, 132, angle - .23, angle + .23, '#122d40');
      outline(134, '#587984', 1, angle - .22, angle + .22);
      for (let rib = 0; rib < 7; rib++) {
        const ray = angle - .202 + rib * .067;
        ctx.beginPath();
        ctx.moveTo(113 * Math.cos(ray), 113 * Math.sin(ray));
        ctx.lineTo(131 * Math.cos(ray), 131 * Math.sin(ray));
        ctx.lineWidth = rib === 3 ? 2 : 1.4;
        ctx.strokeStyle = rib === 3 ? '#c5f3fa' : '#52a3b8';
        ctx.stroke();
      }
      ctx.shadowColor = '#00a9fa';
      ctx.shadowBlur = 5 + power * 8;
      outline(108, '#73daf9', 2, angle - .21, angle + .21);
      ctx.shadowBlur = 0;
    }
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = charge * (.62 + power * .25);
    ctx.rotate(time * 1.07);
    outline(100, '#315763', 1);
    for (let index = 0; index < 48; index++) {
      const angle = index * turn / 48;
      outline(95, index % 4 === 0 ? '#a9eaff' : '#4c8297', index % 4 === 0 ? 2.8 : 1.25, angle, angle + .026);
    }
    ctx.restore();
  }

  function triangle(radius) {
    ctx.beginPath();
    for (let corner = 0; corner < 3; corner++) {
      const angle = Math.PI / 2 + corner * turn / 3;
      ctx.lineTo(radius * Math.cos(angle), radius * Math.sin(angle));
    }
    ctx.closePath();
  }

  function drawHeart(time, charge, power) {
    ctx.save();
    ctx.globalAlpha = charge;
    ctx.scale(1 + power * .105, 1 + power * .105);
    circle(83);
    ctx.fillStyle = gradient(83, [[0, '#20648c'], [.33, '#163e5b'], [.59, '#0c2031'], [1, '#0c1721']]);
    ctx.fill();
    outline(83, '#5799ae', 1.3);
    ctx.save();
    ctx.rotate(time * -.32);
    for (let index = 0; index < 3; index++) {
      const angle = turn * index / 3;
      outline(76, '#255d77', 8, angle, angle + 1.04);
      outline(78, '#81deff', 2 + power, angle + .1, angle + .94);
    }
    ctx.restore();
    ctx.rotate(Math.sin(time * .53) * .12);
    ctx.lineJoin = 'round';
    triangle(60);
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#172e42';
    ctx.stroke();
    ctx.shadowColor = '#35c9ff';
    ctx.shadowBlur = 14 + power * 13;
    triangle(54);
    ctx.lineWidth = 3.5 + power * 1.4;
    ctx.strokeStyle = '#acfbff';
    ctx.stroke();
    ctx.shadowBlur = 0;
    triangle(47);
    ctx.lineWidth = .8;
    ctx.strokeStyle = '#58aaca';
    ctx.stroke();
    circle(42);
    ctx.fillStyle = gradient(42, [
      [0, '#f0fcff'], [.16, '#a8edff'], [.38, 'rgba(61,199,255,.76)'],
      [.66, 'rgba(23,119,208,.31)'], [1, 'rgba(11,67,152,0)']
    ]);
    ctx.fill();
    ctx.restore();
  }

  function paint() {
    const size = canvas.width;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, size, canvas.height);
    const {phase, power} = heartbeat(elapsed);
    const charge = smooth(.02, .98, elapsed);
    const scale = size / 500;
    ctx.setTransform(scale, 0, 0, scale, size / 2, canvas.height / 2);
    ctx.save();
    const arrival = smooth(0, 1.33, elapsed);
    const sway = Math.sin(elapsed * .42);
    const sizeFactor = .78 + arrival * .22 + power * .024;
    ctx.rotate(-.16 * (1 - arrival) + sway * .025);
    ctx.scale(sizeFactor, sizeFactor * (.91 + sway * .017));
    drawHalo(phase, power, charge);
    drawChassis(elapsed, charge, power);
    drawCoils(elapsed, charge, power);
    drawHeart(elapsed, charge, power);
    ctx.restore();
  }

  function resize() {
    const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 1.6));
    if (!size || canvas.width === size && canvas.height === size) return;
    canvas.width = size;
    canvas.height = size;
    paint();
  }

  function tick(now) {
    if (previous !== null) elapsed += Math.min(.064, (now - previous) / 1000);
    previous = now;
    paint();
    animation = requestAnimationFrame(tick);
  }

  function setRunning(next) {
    if (next === running) return;
    running = next;
    previous = null;
    if (running) animation = requestAnimationFrame(tick);
    else cancelAnimationFrame(animation);
  }

  function restart() {
    previous = null;
    elapsed = 0;
    paint();
  }

  function settle() {
    previous = null;
    elapsed = settledTime;
    paint();
  }

  new ResizeObserver(resize).observe(canvas);
  resize();
  return {restart, setRunning, settle};
}
