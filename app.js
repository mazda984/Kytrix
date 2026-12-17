const inkCanvas = document.querySelector('.ink-canvas');
const ink = inkCanvas?.getContext('2d');
if (inkCanvas && ink) {
  const drops = [];
  const palette = [
    [80, 165, 255],
    [190, 222, 255],
    [255, 177, 72]
  ];
  let width = 0;
  let height = 0;
  let ratio = 1;
  let lastTime = performance.now();
  let lastPoint = null;
  let lastStamp = null;
  let colorIndex = 0;
  const maxDrops = 620;

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    inkCanvas.width = Math.round(width * ratio);
    inkCanvas.height = Math.round(height * ratio);
    ink.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  window.addEventListener('resize', resize, { passive: true });
  resize();

  const pour = (x, y, dirX, dirY) => {
    const mainColor = palette[colorIndex++ % palette.length];
    const sideColor = palette[(colorIndex + 1) % palette.length];
    for (let i = 0; i < 4; i++) {
      const angle = Math.random() * Math.PI * 2;
      const offset = Math.random() * 27;
      const color = i === 3 && Math.random() < .62 ? sideColor : mainColor;
      const drift = 9 + Math.random() * 21;
      drops.push({
        x: x + Math.cos(angle) * offset,
        y: y + Math.sin(angle) * offset,
        anchorX: x,
        anchorY: y,
        vx: dirX * drift + (Math.random() - .5) * 13,
        vy: dirY * drift + (Math.random() - .5) * 13,
        radius: 35 + Math.random() * 38,
        rgb: color,
        spin: Math.random() < .5 ? -1 : 1,
        swirl: 13 + Math.random() * 22,
        life: 9 + Math.random() * 5,
        age: 0,
        phase: Math.random() * Math.PI * 2
      });
    }
    if (drops.length > maxDrops) drops.splice(0, drops.length - maxDrops);
  };

  window.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    const point = { x: event.clientX, y: event.clientY };
    if (!lastStamp) {
      pour(point.x, point.y, 0, 0);
      lastPoint = point;
      lastStamp = point;
      return;
    }

    const dx = point.x - lastStamp.x;
    const dy = point.y - lastStamp.y;
    const distance = Math.hypot(dx, dy);
    const spacing = 38;
    if (distance >= spacing) {
      const count = Math.floor(distance / spacing);
      const dirX = dx / distance;
      const dirY = dy / distance;
      for (let i = 1; i <= count; i++) {
        const progress = i * spacing / distance;
        pour(lastStamp.x + dx * progress, lastStamp.y + dy * progress, dirX, dirY);
      }
      lastStamp = {
        x: lastStamp.x + dx * (count * spacing / distance),
        y: lastStamp.y + dy * (count * spacing / distance)
      };
    }
    lastPoint = point;
  }, { passive: true });

  const drawDrop = (drop) => {
    const fadeIn = Math.min(1, drop.age / .55);
    const fadeProgress = Math.max(0, Math.min(1, (drop.life - drop.age) / 5.5));
    const fadeOut = fadeProgress * fadeProgress * (3 - 2 * fadeProgress);
    const opacity = fadeIn * fadeOut;
    if (opacity < .006) return;

    const spread = 1 + Math.min(.9, drop.age / 5.5);
    const radius = drop.radius * spread;
    const rgb = drop.rgb.join(', ');
    const gradient = ink.createRadialGradient(0, 0, radius * .04, 0, 0, radius);
    gradient.addColorStop(0, 'rgba(' + rgb + ', ' + (.5 * opacity) + ')');
    gradient.addColorStop(.36, 'rgba(' + rgb + ', ' + (.38 * opacity) + ')');
    gradient.addColorStop(.76, 'rgba(' + rgb + ', ' + (.16 * opacity) + ')');
    gradient.addColorStop(1, 'rgba(' + rgb + ', 0)');

    const speed = Math.hypot(drop.vx, drop.vy);
    const angle = Math.atan2(drop.vy, drop.vx) + Math.sin(drop.phase) * .18;
    ink.save();
    ink.translate(drop.x, drop.y);
    ink.rotate(angle);
    ink.scale(1.15 + Math.min(.45, speed / 65), .78);
    ink.fillStyle = gradient;
    ink.beginPath();
    ink.arc(0, 0, radius, 0, Math.PI * 2);
    ink.fill();
    ink.restore();
  };

  const animate = (now) => {
    const dt = Math.min((now - lastTime) / 1000, .04);
    lastTime = now;
    ink.clearRect(0, 0, width, height);

    for (let i = drops.length - 1; i >= 0; i--) {
      const drop = drops[i];
      drop.age += dt;
      drop.phase += dt * (1.1 + drop.swirl * .025);
      const dx = drop.x - drop.anchorX;
      const dy = drop.y - drop.anchorY;
      const distance = Math.hypot(dx, dy) || 1;
      const influence = Math.max(0, 1 - distance / 230);
      drop.vx += (-dy / distance) * drop.swirl * influence * drop.spin * dt;
      drop.vy += (dx / distance) * drop.swirl * influence * drop.spin * dt;
      drop.vx += Math.sin(drop.phase + drop.anchorY * .01) * 2.2 * dt;
      drop.vy += Math.cos(drop.phase + drop.anchorX * .01) * 2.2 * dt;
      drop.vx *= Math.pow(.988, dt * 60);
      drop.vy *= Math.pow(.988, dt * 60);
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      drop.anchorX += (drop.x - drop.anchorX) * dt * .08;
      drop.anchorY += (drop.y - drop.anchorY) * dt * .08;
      drawDrop(drop);
      if (drop.age >= drop.life) drops.splice(i, 1);
    }
    requestAnimationFrame(animate);
  };
  requestAnimationFrame(animate);
}

// Uygulama arama (Türkçe karakterlere duyarsız)
const search = document.querySelector('#search');
const empty = document.querySelector('#empty');
if (search) {
  const items = [...document.querySelectorAll('.apps li')];
  const norm = (s) => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  search.addEventListener('input', () => {
    const query = norm(search.value.trim());
    let shown = 0;
    items.forEach((li) => {
      const match = norm(li.textContent).includes(query);
      li.hidden = !match;
      if (match) shown++;
    });
    empty.hidden = shown > 0;
  });
}
