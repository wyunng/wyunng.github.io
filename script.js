(() => {
  const canvas = document.querySelector('#animation');
  const context = canvas.getContext('2d');
  const dots = [...document.querySelectorAll('.mode-dot')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const colours = [
    [194, 92, 62],
    [217, 119, 87],
    [112, 132, 108],
    [25, 25, 25],
    [169, 145, 111],
  ];

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let animationFrame = 0;
  let mode = 0;
  let previousMode = 0;
  let transitionStarted = 0;
  let lastAutoChange = performance.now();
  let pointerX = 0.5;
  let pointerY = 0.5;
  let easedPointerX = 0.5;
  let easedPointerY = 0.5;

  const modeCount = 4;
  const autoChangeMs = 12000;
  const transitionMs = 1400;

  const rgba = (colour, alpha) =>
    `rgba(${colour[0]}, ${colour[1]}, ${colour[2]}, ${alpha})`;

  const resize = () => {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  };

  const centre = () => ({
    x: width * (0.5 + (easedPointerX - 0.5) * 0.07),
    y: height * (0.45 + (easedPointerY - 0.5) * 0.07),
    scale: Math.min(width, height),
  });

  const ribbonPoint = (progress, ribbon, time) => {
    const { x: centreX, y: centreY, scale } = centre();
    const angle = progress * Math.PI * 2;
    const breathing = Math.sin(time * 0.00042 + ribbon * 0.72) * 0.035;
    const radiusX = scale * (0.16 + ribbon * 0.018 + breathing);
    const radiusY = scale * (0.11 + ribbon * 0.014 - breathing * 0.55);
    const wave = Math.sin(angle * 3 + time * 0.00065 + ribbon * 0.9) * scale * 0.018;
    const waveTwo = Math.cos(angle * 5 - time * 0.00038 + ribbon * 0.45) * scale * 0.008;

    return {
      x: centreX + Math.cos(angle) * (radiusX + wave),
      y: centreY + Math.sin(angle) * (radiusY + waveTwo)
        + Math.sin(angle * 2 + time * 0.0005 + ribbon) * scale * 0.012,
    };
  };

  const drawRibbons = (time, opacity) => {
    const ribbons = width < 640 ? 18 : 26;
    context.lineCap = 'round';
    context.lineJoin = 'round';

    for (let ribbon = 0; ribbon < ribbons; ribbon += 1) {
      const colour = colours[ribbon % colours.length];
      const alpha = (0.10 + (ribbon / ribbons) * 0.34) * opacity;
      context.beginPath();
      for (let step = 0; step <= 220; step += 1) {
        const point = ribbonPoint(step / 220, ribbon, time);
        if (step === 0) context.moveTo(point.x, point.y);
        else context.lineTo(point.x, point.y);
      }
      context.closePath();
      context.strokeStyle = rgba(colour, alpha);
      context.lineWidth = ribbon % 7 === 0 ? 1.7 : 1;
      context.stroke();
    }

    const particles = width < 640 ? 42 : 72;
    for (let particle = 0; particle < particles; particle += 1) {
      const ribbon = (particle * 7) % ribbons;
      const progress = ((particle / particles)
        + time * 0.000018 * (1 + (particle % 5) * 0.16)) % 1;
      const point = ribbonPoint(progress, ribbon, time);
      context.beginPath();
      context.arc(point.x, point.y, particle % 9 === 0 ? 2.4 : 1.25, 0, Math.PI * 2);
      context.fillStyle = rgba(colours[particle % colours.length], 0.72 * opacity);
      context.fill();
    }
  };

  const seeded = (index, salt) => {
    const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
    return value - Math.floor(value);
  };

  const drawConstellation = (time, opacity) => {
    const count = width < 640 ? 54 : 84;
    const points = [];

    for (let index = 0; index < count; index += 1) {
      const baseX = seeded(index, 1);
      const baseY = seeded(index, 2);
      const drift = 0.018 + seeded(index, 3) * 0.028;
      const speed = 0.00008 + seeded(index, 4) * 0.00012;
      const point = {
        x: width * (0.08 + baseX * 0.84
          + Math.sin(time * speed + index) * drift
          + (easedPointerX - 0.5) * seeded(index, 5) * 0.035),
        y: height * (0.10 + baseY * 0.72
          + Math.cos(time * speed * 0.83 + index * 1.7) * drift),
        colour: colours[index % colours.length],
        radius: index % 11 === 0 ? 3 : 1.45,
      };
      points.push(point);
    }

    const maxDistance = Math.min(width, height) * 0.24;
    for (let first = 0; first < points.length; first += 1) {
      for (let second = first + 1; second < points.length; second += 1) {
        const dx = points[first].x - points[second].x;
        const dy = points[first].y - points[second].y;
        const distance = Math.hypot(dx, dy);
        if (distance < maxDistance) {
          const strength = 1 - distance / maxDistance;
          context.beginPath();
          context.moveTo(points[first].x, points[first].y);
          context.lineTo(points[second].x, points[second].y);
          context.strokeStyle = rgba(colours[(first + second) % colours.length],
            strength * 0.28 * opacity);
          context.lineWidth = 1;
          context.stroke();
        }
      }
    }

    for (const point of points) {
      context.beginPath();
      context.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
      context.fillStyle = rgba(point.colour, 0.78 * opacity);
      context.fill();
    }
  };

  const drawContours = (time, opacity) => {
    const lines = width < 640 ? 30 : 42;
    const { x: centreX, y: centreY, scale } = centre();

    for (let line = 0; line < lines; line += 1) {
      const offset = (line - lines / 2) / lines;
      const colour = colours[line % colours.length];
      context.beginPath();

      for (let step = 0; step <= 180; step += 1) {
        const progress = step / 180;
        const x = width * (0.04 + progress * 0.92);
        const distanceFromCentre = Math.abs(progress - 0.5) * 2;
        const envelope = Math.exp(-Math.pow(distanceFromCentre * 1.35, 2));
        const wave = Math.sin(progress * Math.PI * 5
          + time * 0.00055 + line * 0.42) * scale * 0.045 * envelope;
        const waveTwo = Math.cos(progress * Math.PI * 9
          - time * 0.00034 + line * 0.18) * scale * 0.016 * envelope;
        const y = centreY + offset * scale * 0.72 + wave + waveTwo
          + Math.sin(progress * Math.PI) * offset * scale * 0.10;

        if (step === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }

      context.strokeStyle = rgba(colour,
        (0.12 + (1 - Math.abs(offset * 2)) * 0.38) * opacity);
      context.lineWidth = line % 8 === 0 ? 1.6 : 1;
      context.stroke();
    }

    const pulse = 0.5 + Math.sin(time * 0.0012) * 0.5;
    context.beginPath();
    context.arc(centreX, centreY, 4 + pulse * 3, 0, Math.PI * 2);
    context.fillStyle = rgba(colours[1], 0.82 * opacity);
    context.fill();
  };

  const drawBloom = (time, opacity) => {
    const { x: centreX, y: centreY, scale } = centre();
    const petals = 18;

    context.save();
    context.translate(centreX, centreY);
    context.rotate(time * 0.000045);

    for (let petal = 0; petal < petals; petal += 1) {
      const angle = (petal / petals) * Math.PI * 2;
      const colour = colours[petal % colours.length];
      const length = scale * (0.24 + Math.sin(time * 0.0006 + petal) * 0.025);
      const widthPetal = scale * (0.055 + (petal % 3) * 0.012);

      context.save();
      context.rotate(angle);
      context.beginPath();
      context.ellipse(length * 0.52, 0, length * 0.52, widthPetal, 0, 0, Math.PI * 2);
      context.strokeStyle = rgba(colour, 0.34 * opacity);
      context.lineWidth = petal % 6 === 0 ? 1.7 : 1;
      context.stroke();
      context.restore();
    }

    for (let ring = 1; ring <= 5; ring += 1) {
      context.beginPath();
      context.arc(0, 0, scale * ring * 0.075
        + Math.sin(time * 0.0008 + ring) * 4, 0, Math.PI * 2);
      context.strokeStyle = rgba(colours[ring % colours.length], 0.20 * opacity);
      context.lineWidth = 1;
      context.stroke();
    }

    context.restore();

    for (let particle = 0; particle < 54; particle += 1) {
      const angle = particle * 2.39996 + time * 0.00012;
      const radius = scale * (0.08 + (particle % 18) * 0.018);
      const x = centreX + Math.cos(angle) * radius;
      const y = centreY + Math.sin(angle) * radius * 0.78;
      context.beginPath();
      context.arc(x, y, particle % 8 === 0 ? 2.3 : 1.2, 0, Math.PI * 2);
      context.fillStyle = rgba(colours[particle % colours.length], 0.70 * opacity);
      context.fill();
    }
  };

  const drawMode = (selectedMode, time, opacity) => {
    if (opacity <= 0) return;
    if (selectedMode === 0) drawRibbons(time, opacity);
    else if (selectedMode === 1) drawConstellation(time, opacity);
    else if (selectedMode === 2) drawContours(time, opacity);
    else drawBloom(time, opacity);
  };

  const syncDots = () => {
    dots.forEach((dot, index) => {
      dot.classList.toggle('is-active', index === mode);
      dot.setAttribute('aria-pressed', String(index === mode));
    });
  };

  const setMode = (nextMode, time = performance.now()) => {
    const normalised = ((nextMode % modeCount) + modeCount) % modeCount;
    if (normalised === mode) return;
    previousMode = mode;
    mode = normalised;
    transitionStarted = time;
    lastAutoChange = time;
    syncDots();
    if (reducedMotion.matches) draw(time);
  };

  const draw = (time = performance.now()) => {
    context.clearRect(0, 0, width, height);
    easedPointerX += (pointerX - easedPointerX) * 0.035;
    easedPointerY += (pointerY - easedPointerY) * 0.035;

    if (!reducedMotion.matches && time - lastAutoChange >= autoChangeMs) {
      setMode(mode + 1, time);
    }

    const transition = Math.min(1, (time - transitionStarted) / transitionMs);
    const eased = transition * transition * (3 - 2 * transition);

    if (transition < 1 && previousMode !== mode) {
      drawMode(previousMode, time, 1 - eased);
      drawMode(mode, time, eased);
    } else {
      drawMode(mode, time, 1);
    }

    if (!reducedMotion.matches) {
      animationFrame = window.requestAnimationFrame(draw);
    }
  };

  const start = () => {
    window.cancelAnimationFrame(animationFrame);
    resize();
    transitionStarted = performance.now() - transitionMs;
    draw(performance.now());
  };

  canvas.addEventListener('pointerdown', () => setMode(mode + 1));
  dots.forEach((dot, index) => {
    dot.addEventListener('click', (event) => {
      event.stopPropagation();
      setMode(index);
    });
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight' || event.key === ' ') setMode(mode + 1);
    if (event.key === 'ArrowLeft') setMode(mode - 1);
  });

  window.addEventListener('resize', start, { passive: true });
  window.addEventListener('pointermove', (event) => {
    pointerX = event.clientX / Math.max(width, 1);
    pointerY = event.clientY / Math.max(height, 1);
  }, { passive: true });
  reducedMotion.addEventListener?.('change', start);

  syncDots();
  start();
})();
