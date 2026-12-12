(() => {
  const canvas = document.querySelector('#animation');
  const context = canvas.getContext('2d');
  const dots = [...document.querySelectorAll('.mode-dot')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const lightColours = [
    [194, 92, 62],
    [217, 119, 87],
    [112, 132, 108],
    [25, 25, 25],
    [169, 145, 111],
  ];
  const darkColours = [
    [232, 140, 108],
    [240, 178, 143],
    [166, 190, 158],
    [240, 238, 230],
    [205, 184, 145],
  ];
  let colours = document.documentElement.dataset.theme === 'dark'
    ? darkColours
    : lightColours;
  const themeToggle = document.querySelector('.theme-toggle');

  const syncThemeToggle = () => {
    const isDark = document.documentElement.dataset.theme === 'dark';
    colours = isDark ? darkColours : lightColours;
    if (themeToggle) {
      themeToggle.setAttribute('aria-pressed', String(isDark));
      themeToggle.setAttribute('aria-label',
        isDark ? 'Switch to light mode' : 'Switch to dark mode');
    }
  };

  themeToggle?.addEventListener('click', (event) => {
    event.stopPropagation();
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('theme', next);
    syncThemeToggle();
    if (reducedMotion.matches) draw(performance.now());
  });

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

  const modeCount = 12;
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


  const flowParticles = Array.from({ length: 420 }, (_, index) => ({
    x: seeded(index, 11),
    y: seeded(index, 12),
    speed: 0.00035 + seeded(index, 13) * 0.00075,
    colourIndex: index,
    size: index % 13 === 0 ? 2.1 : 1.15,
  }));

  const drawFlowField = (time, opacity) => {
    context.lineCap = 'round';
    for (const particle of flowParticles) {
      const angle = Math.sin(particle.x * 7.3 + time * 0.00022)
        + Math.cos(particle.y * 6.1 - time * 0.00018)
        + Math.sin((particle.x + particle.y) * 4.2 + time * 0.00013);
      const previousX = particle.x * width;
      const previousY = particle.y * height;
      particle.x += Math.cos(angle * Math.PI) * particle.speed;
      particle.y += Math.sin(angle * Math.PI) * particle.speed * 0.72;

      if (particle.x < -0.03) particle.x = 1.03;
      if (particle.x > 1.03) particle.x = -0.03;
      if (particle.y < -0.03) particle.y = 1.03;
      if (particle.y > 1.03) particle.y = -0.03;

      const x = particle.x * width;
      const y = particle.y * height;
      if (Math.abs(x - previousX) < width * 0.2 && Math.abs(y - previousY) < height * 0.2) {
        context.beginPath();
        context.moveTo(previousX, previousY);
        context.lineTo(x, y);
        context.strokeStyle = rgba(colours[particle.colourIndex % colours.length], 0.42 * opacity);
        context.lineWidth = particle.size;
        context.stroke();
      }
      context.beginPath();
      context.arc(x, y, particle.size * 0.72, 0, Math.PI * 2);
      context.fillStyle = rgba(colours[particle.colourIndex % colours.length], 0.58 * opacity);
      context.fill();
    }
  };

  const drawAurora = (time, opacity) => {
    const blobs = [
      { colour: [217, 119, 87], x: 0.30, y: 0.34, radius: 0.46, speed: 0.00021 },
      { colour: [151, 169, 145], x: 0.68, y: 0.30, radius: 0.42, speed: 0.00017 },
      { colour: [232, 190, 160], x: 0.52, y: 0.62, radius: 0.52, speed: 0.00013 },
      { colour: [141, 162, 190], x: 0.78, y: 0.68, radius: 0.36, speed: 0.00019 },
      { colour: [194, 92, 62], x: 0.20, y: 0.72, radius: 0.34, speed: 0.00015 },
    ];
    const scale = Math.max(width, height);

    for (let index = 0; index < blobs.length; index += 1) {
      const blob = blobs[index];
      const x = width * (blob.x + Math.sin(time * blob.speed + index * 1.7) * 0.10
        + (easedPointerX - 0.5) * 0.04);
      const y = height * (blob.y + Math.cos(time * blob.speed * 0.82 + index) * 0.09);
      const radius = scale * blob.radius * (1 + Math.sin(time * 0.00028 + index) * 0.08);
      const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, rgba(blob.colour, 0.34 * opacity));
      gradient.addColorStop(0.55, rgba(blob.colour, 0.16 * opacity));
      gradient.addColorStop(1, rgba(blob.colour, 0));
      context.fillStyle = gradient;
      context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    for (let band = 0; band < 7; band += 1) {
      context.beginPath();
      for (let step = 0; step <= 160; step += 1) {
        const progress = step / 160;
        const x = progress * width;
        const y = height * (0.24 + band * 0.075)
          + Math.sin(progress * Math.PI * 3 + time * 0.00045 + band) * height * 0.045
          + Math.cos(progress * Math.PI * 7 - time * 0.00028 + band * 0.6) * height * 0.018;
        if (step === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.strokeStyle = rgba(colours[band % colours.length], 0.20 * opacity);
      context.lineWidth = 1.2;
      context.stroke();
    }
  };

  const drawKaleidoscope = (time, opacity) => {
    const { x: centreX, y: centreY, scale } = centre();
    const segments = 12;

    context.save();
    context.translate(centreX, centreY);
    context.rotate(time * 0.00006);

    for (let segment = 0; segment < segments; segment += 1) {
      context.save();
      context.rotate((segment / segments) * Math.PI * 2);
      if (segment % 2) context.scale(1, -1);

      for (let ring = 1; ring <= 7; ring += 1) {
        const radius = scale * ring * 0.052;
        const wobble = Math.sin(time * 0.0007 + ring * 0.8 + segment) * scale * 0.008;
        context.beginPath();
        context.arc(radius * 0.72, 0, radius * 0.42 + wobble,
          -Math.PI * 0.42, Math.PI * 0.42);
        context.strokeStyle = rgba(colours[(ring + segment) % colours.length],
          0.30 * opacity);
        context.lineWidth = ring % 3 === 0 ? 1.7 : 1;
        context.stroke();
      }

      context.beginPath();
      context.moveTo(scale * 0.05, 0);
      context.bezierCurveTo(scale * 0.20, -scale * 0.10,
        scale * 0.30, scale * 0.08, scale * 0.44, 0);
      context.strokeStyle = rgba(colours[segment % colours.length], 0.36 * opacity);
      context.lineWidth = 1.2;
      context.stroke();
      context.restore();
    }

    context.beginPath();
    context.arc(0, 0, scale * 0.035 + Math.sin(time * 0.001) * 3, 0, Math.PI * 2);
    context.fillStyle = rgba(colours[1], 0.80 * opacity);
    context.fill();
    context.restore();
  };

  const drawGalaxy = (time, opacity) => {
    const { x: centreX, y: centreY, scale } = centre();
    const glow = context.createRadialGradient(centreX, centreY, 0,
      centreX, centreY, scale * 0.42);
    glow.addColorStop(0, rgba(colours[1], 0.28 * opacity));
    glow.addColorStop(0.45, rgba(colours[4], 0.12 * opacity));
    glow.addColorStop(1, rgba(colours[1], 0));
    context.fillStyle = glow;
    context.fillRect(centreX - scale * 0.42, centreY - scale * 0.42,
      scale * 0.84, scale * 0.84);

    const particles = width < 640 ? 520 : 820;
    for (let index = 0; index < particles; index += 1) {
      const arm = index % 3;
      const distance = Math.pow(seeded(index, 21), 0.68);
      const angle = arm * (Math.PI * 2 / 3)
        + distance * 5.4
        + time * (0.00016 + (1 - distance) * 0.00022)
        + seeded(index, 22) * 0.34;
      const radius = scale * (0.035 + distance * 0.43);
      const x = centreX + Math.cos(angle) * radius;
      const y = centreY + Math.sin(angle) * radius * 0.58
        + Math.sin(time * 0.0005 + index) * 2;
      const size = (index % 17 === 0 ? 2.5 : 1.15) * (1.25 - distance * 0.55);
      context.beginPath();
      context.arc(x, y, size, 0, Math.PI * 2);
      context.fillStyle = rgba(colours[index % colours.length],
        (0.30 + (1 - distance) * 0.58) * opacity);
      context.fill();
    }

    for (let ring = 1; ring <= 4; ring += 1) {
      context.beginPath();
      context.ellipse(centreX, centreY, scale * ring * 0.105,
        scale * ring * 0.061, -0.08, 0, Math.PI * 2);
      context.strokeStyle = rgba(colours[ring % colours.length], 0.16 * opacity);
      context.lineWidth = 1;
      context.stroke();
    }
  };


  const drawMetaballs = (time, opacity) => {
    const { x: centreX, y: centreY, scale } = centre();
    const balls = Array.from({ length: 7 }, (_, index) => {
      const angle = time * (0.00016 + index * 0.000018) + index * 2.39996;
      const orbit = scale * (0.10 + (index % 3) * 0.075);
      return {
        x: centreX + Math.cos(angle) * orbit * 1.35,
        y: centreY + Math.sin(angle * 1.23) * orbit * 0.82,
        radius: scale * (0.075 + (index % 4) * 0.018),
        colour: colours[index % colours.length],
      };
    });

    for (const ball of balls) {
      const gradient = context.createRadialGradient(ball.x, ball.y, 0,
        ball.x, ball.y, ball.radius * 2.5);
      gradient.addColorStop(0, rgba(ball.colour, 0.30 * opacity));
      gradient.addColorStop(0.55, rgba(ball.colour, 0.13 * opacity));
      gradient.addColorStop(1, rgba(ball.colour, 0));
      context.fillStyle = gradient;
      context.fillRect(ball.x - ball.radius * 2.5, ball.y - ball.radius * 2.5,
        ball.radius * 5, ball.radius * 5);
    }

    const step = width < 640 ? 13 : 11;
    for (let x = step / 2; x < width; x += step) {
      for (let y = step / 2; y < height * 0.92; y += step) {
        let field = 0;
        let nearest = balls[0];
        let nearestDistance = Infinity;
        for (const ball of balls) {
          const distance = Math.hypot(x - ball.x, y - ball.y);
          field += (ball.radius * ball.radius) / Math.max(distance * distance, 1);
          if (distance < nearestDistance) {
            nearestDistance = distance;
            nearest = ball;
          }
        }
        const contour = Math.abs(field - 0.72);
        if (contour < 0.16) {
          const strength = 1 - contour / 0.16;
          context.beginPath();
          context.arc(x, y, 0.8 + strength * 1.9, 0, Math.PI * 2);
          context.fillStyle = rgba(nearest.colour, (0.18 + strength * 0.62) * opacity);
          context.fill();
        }
      }
    }
  };

  const drawVoronoi = (time, opacity) => {
    const seeds = Array.from({ length: 20 }, (_, index) => ({
      x: width * (0.08 + seeded(index, 31) * 0.84
        + Math.sin(time * 0.00022 + index * 1.9) * 0.035),
      y: height * (0.08 + seeded(index, 32) * 0.76
        + Math.cos(time * 0.00019 + index * 2.4) * 0.035),
      colour: colours[index % colours.length],
    }));
    const cell = width < 640 ? 16 : 14;

    for (let x = 0; x < width; x += cell) {
      for (let y = 0; y < height * 0.94; y += cell) {
        let nearest = seeds[0];
        let nearestDistance = Infinity;
        let secondDistance = Infinity;
        for (const seed of seeds) {
          const distance = Math.hypot(x + cell / 2 - seed.x, y + cell / 2 - seed.y);
          if (distance < nearestDistance) {
            secondDistance = nearestDistance;
            nearestDistance = distance;
            nearest = seed;
          } else if (distance < secondDistance) {
            secondDistance = distance;
          }
        }
        const edge = Math.max(0, 1 - (secondDistance - nearestDistance) / 18);
        context.fillStyle = rgba(nearest.colour, (0.045 + edge * 0.30) * opacity);
        context.fillRect(x, y, cell - 1, cell - 1);
        if (edge > 0.72) {
          context.beginPath();
          context.arc(x + cell / 2, y + cell / 2, 1.15, 0, Math.PI * 2);
          context.fillStyle = rgba(nearest.colour, 0.58 * opacity);
          context.fill();
        }
      }
    }

    for (const seed of seeds) {
      context.beginPath();
      context.arc(seed.x, seed.y, 2.6, 0, Math.PI * 2);
      context.fillStyle = rgba(seed.colour, 0.82 * opacity);
      context.fill();
    }
  };

  const drawHelix = (time, opacity) => {
    const { x: centreX, y: centreY, scale } = centre();
    const turns = 3.2;
    const points = 150;
    const strandPoints = [[], []];

    for (let strand = 0; strand < 2; strand += 1) {
      for (let index = 0; index <= points; index += 1) {
        const progress = index / points;
        const angle = progress * Math.PI * 2 * turns
          + time * 0.00075 + strand * Math.PI;
        const depth = Math.sin(angle);
        const x = centreX + (progress - 0.5) * Math.min(width * 0.82, scale * 1.55);
        const y = centreY + Math.cos(angle) * scale * 0.20;
        strandPoints[strand].push({ x, y, depth });
      }
    }

    for (let index = 0; index <= points; index += 5) {
      const first = strandPoints[0][index];
      const second = strandPoints[1][index];
      context.beginPath();
      context.moveTo(first.x, first.y);
      context.lineTo(second.x, second.y);
      context.strokeStyle = rgba(colours[index % colours.length], 0.20 * opacity);
      context.lineWidth = 1;
      context.stroke();
    }

    strandPoints.forEach((strand, strandIndex) => {
      context.beginPath();
      strand.forEach((point, index) => {
        if (index === 0) context.moveTo(point.x, point.y);
        else context.lineTo(point.x, point.y);
      });
      context.strokeStyle = rgba(colours[strandIndex === 0 ? 1 : 2], 0.62 * opacity);
      context.lineWidth = 2;
      context.stroke();

      strand.forEach((point, index) => {
        if (index % 3 !== 0) return;
        const radius = 1.4 + (point.depth + 1) * 1.15;
        context.beginPath();
        context.arc(point.x, point.y, radius, 0, Math.PI * 2);
        context.fillStyle = rgba(colours[(index + strandIndex) % colours.length],
          (0.38 + (point.depth + 1) * 0.26) * opacity);
        context.fill();
      });
    });
  };

  const drawChladni = (time, opacity) => {
    const { x: centreX, y: centreY, scale } = centre();
    const step = width < 640 ? 15 : 13;
    const extent = scale * 0.46;

    for (let x = centreX - extent; x <= centreX + extent; x += step) {
      for (let y = centreY - extent; y <= centreY + extent; y += step) {
        const nx = (x - centreX) / extent;
        const ny = (y - centreY) / extent;
        const radius = Math.hypot(nx, ny);
        if (radius > 1) continue;
        const value = Math.sin(nx * 7.2 + time * 0.00042)
          * Math.cos(ny * 6.4 - time * 0.00034)
          + Math.sin((nx + ny) * 5.1 + time * 0.00026)
          + Math.cos(radius * 11 - time * 0.00055);
        const intensity = Math.max(0, 1 - Math.abs(value) * 1.45);
        if (intensity < 0.08) continue;
        const colour = colours[Math.abs(Math.round(value * 3)) % colours.length];
        context.beginPath();
        context.arc(x, y, 0.8 + intensity * 2.6, 0, Math.PI * 2);
        context.fillStyle = rgba(colour, (0.14 + intensity * 0.68) * opacity);
        context.fill();
      }
    }

    context.beginPath();
    context.arc(centreX, centreY, extent, 0, Math.PI * 2);
    context.strokeStyle = rgba(colours[3], 0.18 * opacity);
    context.lineWidth = 1;
    context.stroke();
  };

  const drawMode = (selectedMode, time, opacity) => {
    if (opacity <= 0) return;
    if (selectedMode === 0) drawRibbons(time, opacity);
    else if (selectedMode === 1) drawConstellation(time, opacity);
    else if (selectedMode === 2) drawContours(time, opacity);
    else if (selectedMode === 3) drawBloom(time, opacity);
    else if (selectedMode === 4) drawFlowField(time, opacity);
    else if (selectedMode === 5) drawAurora(time, opacity);
    else if (selectedMode === 6) drawKaleidoscope(time, opacity);
    else if (selectedMode === 7) drawGalaxy(time, opacity);
    else if (selectedMode === 8) drawMetaballs(time, opacity);
    else if (selectedMode === 9) drawVoronoi(time, opacity);
    else if (selectedMode === 10) drawHelix(time, opacity);
    else drawChladni(time, opacity);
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

  syncThemeToggle();
  syncDots();
  start();
})();
