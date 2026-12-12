(() => {
  const canvas = document.querySelector('#animation');
  const context = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const darkMode = window.matchMedia('(prefers-color-scheme: dark)');

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let animationFrame = 0;
  let pointerX = 0.5;
  let pointerY = 0.5;
  let easedPointerX = 0.5;
  let easedPointerY = 0.5;

  const palette = () => darkMode.matches
    ? [
        [217, 119, 87],
        [232, 190, 160],
        [151, 169, 145],
        [240, 238, 230],
      ]
    : [
        [194, 92, 62],
        [217, 119, 87],
        [112, 132, 108],
        [25, 25, 25],
      ];

  const resize = () => {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  };

  const pointOnRibbon = (progress, ribbon, time) => {
    const centreX = width * (0.5 + (easedPointerX - 0.5) * 0.08);
    const centreY = height * (0.46 + (easedPointerY - 0.5) * 0.08);
    const scale = Math.min(width, height);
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

  const draw = (time = 0) => {
    context.clearRect(0, 0, width, height);
    easedPointerX += (pointerX - easedPointerX) * 0.035;
    easedPointerY += (pointerY - easedPointerY) * 0.035;

    const colours = palette();
    const ribbons = width < 640 ? 18 : 26;

    context.lineCap = 'round';
    context.lineJoin = 'round';

    for (let ribbon = 0; ribbon < ribbons; ribbon += 1) {
      const colour = colours[ribbon % colours.length];
      const alpha = 0.10 + (ribbon / ribbons) * 0.34;
      context.beginPath();

      for (let step = 0; step <= 220; step += 1) {
        const point = pointOnRibbon(step / 220, ribbon, time);
        if (step === 0) context.moveTo(point.x, point.y);
        else context.lineTo(point.x, point.y);
      }

      context.closePath();
      context.strokeStyle = `rgba(${colour[0]}, ${colour[1]}, ${colour[2]}, ${alpha})`;
      context.lineWidth = ribbon % 7 === 0 ? 1.7 : 1;
      context.stroke();
    }

    const particles = width < 640 ? 42 : 72;
    for (let particle = 0; particle < particles; particle += 1) {
      const ribbon = (particle * 7) % ribbons;
      const progress = ((particle / particles) + time * 0.000018 * (1 + (particle % 5) * 0.16)) % 1;
      const point = pointOnRibbon(progress, ribbon, time);
      const colour = colours[particle % colours.length];
      const radius = particle % 9 === 0 ? 2.4 : 1.25;

      context.beginPath();
      context.arc(point.x, point.y, radius, 0, Math.PI * 2);
      context.fillStyle = `rgba(${colour[0]}, ${colour[1]}, ${colour[2]}, 0.72)`;
      context.fill();
    }

    if (!reducedMotion.matches) {
      animationFrame = window.requestAnimationFrame(draw);
    }
  };

  const start = () => {
    window.cancelAnimationFrame(animationFrame);
    resize();
    draw(performance.now());
  };

  window.addEventListener('resize', start, { passive: true });
  window.addEventListener('pointermove', (event) => {
    pointerX = event.clientX / Math.max(width, 1);
    pointerY = event.clientY / Math.max(height, 1);
  }, { passive: true });
  reducedMotion.addEventListener?.('change', start);
  darkMode.addEventListener?.('change', start);

  start();
})();
