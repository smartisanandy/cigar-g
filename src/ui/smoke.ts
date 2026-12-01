import type { Pace } from "../types";

export interface CigarLook {
  wrapper: [string, string, string];
  band: [string, string, string];
  bandText: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  seed: number;
  puff: boolean;
}

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  landed: boolean;
}

export interface Sim {
  progress: number;
  ash: number;
  lastProgress: number;
  particles: Particle[];
  bits: Bit[];
  pile: Bit[];
  lit: boolean;
  puffUntil: number;
  lastPuff: number;
  noise: HTMLCanvasElement | null;
}

export function createSim(): Sim {
  return {
    progress: 0,
    ash: 0,
    lastProgress: 0,
    particles: [],
    bits: [],
    pile: [],
    lit: false,
    puffUntil: 0,
    lastPuff: 0,
    noise: null,
  };
}

export function puffInterval(pace: Pace): number {
  if (pace === "slow") return 70;
  if (pace === "fast") return 24;
  return 42;
}

export interface Layout {
  len: number;
  thick: number;
  angle: number;
  footX: number;
  footY: number;
  bowlX: number;
  bowlY: number;
  bowlRx: number;
  bowlRy: number;
}

export function layoutOf(width: number, height: number): Layout {
  const footX = Math.max(56, width * 0.12);
  const len = Math.min(width - footX - 48, height * 0.95, 460);
  const thick = Math.max(30, Math.min(44, width * 0.046));
  return {
    len,
    thick,
    angle: -0.035,
    footX,
    footY: height * 0.46,
    bowlX: width * 0.5,
    bowlY: height * 0.76,
    bowlRx: Math.min(width * 0.24, 200),
    bowlRy: Math.max(34, height * 0.12),
  };
}

function along(layout: Layout, distance: number): { x: number; y: number } {
  return {
    x: layout.footX + Math.cos(layout.angle) * distance,
    y: layout.footY + Math.sin(layout.angle) * distance,
  };
}

export function step(sim: Sim, dt: number, now: number, width: number, height: number, durationMin: number, pace: Pace, speed: number, paused: boolean): boolean {
  const layout = layoutOf(width, height);
  if (sim.lit && !paused && sim.progress < 1) {
    const total = (durationMin * 60 * 1000) / Math.max(speed, 0.25);
    sim.progress = Math.min(1, sim.progress + dt / total);
    const burned = sim.progress * layout.len;
    const previous = sim.lastProgress * layout.len;
    sim.ash += Math.max(0, burned - previous);
    sim.lastProgress = sim.progress;
    while (sim.ash > 72) {
      dropAsh(sim, layout, burned);
      sim.ash -= 72;
    }
    const simSeconds = sim.progress * durationMin * 60;
    const interval = puffInterval(pace);
    while (simSeconds - sim.lastPuff >= interval && sim.progress < 1) {
      sim.lastPuff += interval;
      sim.puffUntil = now + 780;
      burst(sim, along(layout, burned), true);
    }
  }
  const puffing = now < sim.puffUntil;
  if (sim.lit && sim.progress < 1 && sim.particles.length < 150 && Math.random() < (puffing ? 0.85 : 0.45)) {
    const burned = Math.max(8, sim.progress * layout.len);
    spawn(sim, along(layout, burned), puffing);
  }
  const bowlFloor = layout.bowlY + layout.bowlRy * 0.35;
  for (const bit of sim.bits) {
    if (bit.landed) continue;
    bit.vy += 0.035 * dt;
    bit.x += bit.vx * dt * 0.06;
    bit.y += bit.vy * dt * 0.06;
    bit.rot += bit.vr * dt;
    if (bit.y > bowlFloor) {
      bit.landed = true;
      bit.y = bowlFloor - Math.random() * 10;
      bit.x = layout.bowlX + (Math.random() - 0.5) * layout.bowlRx * 1.1;
      sim.pile.push(bit);
      if (sim.pile.length > 28) sim.pile.shift();
    }
  }
  sim.bits = sim.bits.filter((bit) => !bit.landed);
  for (const particle of sim.particles) {
    if (paused) continue;
    particle.age += dt;
    const sway = Math.sin(now * 0.0015 + particle.seed) * 14;
    particle.vx += sway * dt * 0.0008;
    particle.vy -= dt * (particle.puff ? 0.018 : 0.012);
    particle.x += particle.vx * dt * 0.05;
    particle.y += particle.vy * dt * 0.05;
    particle.size *= 1 + dt * 0.00015;
  }
  sim.particles = sim.particles.filter((particle) => particle.age < particle.life);
  return sim.progress >= 1 && sim.lit;
}

function spawn(sim: Sim, point: { x: number; y: number }, puff: boolean) {
  sim.particles.push({
    x: point.x + (Math.random() - 0.5) * 8,
    y: point.y - 8,
    vx: (Math.random() - 0.5) * (puff ? 16 : 6),
    vy: puff ? -18 - Math.random() * 16 : -8 - Math.random() * 8,
    age: 0,
    life: puff ? 2600 + Math.random() * 1600 : 3200 + Math.random() * 1800,
    size: puff ? 10 + Math.random() * 14 : 6 + Math.random() * 8,
    seed: Math.random() * 10,
    puff,
  });
}

function burst(sim: Sim, point: { x: number; y: number }, puff: boolean) {
  for (let i = 0; i < 16; i += 1) spawn(sim, point, puff);
}

function dropAsh(sim: Sim, layout: Layout, burned: number) {
  const point = along(layout, Math.max(0, burned - 30));
  for (let i = 0; i < 5; i += 1) {
    sim.bits.push({
      x: point.x + (Math.random() - 0.5) * 10,
      y: point.y + 8,
      vx: (Math.random() - 0.5) * 10,
      vy: 8 + Math.random() * 8,
      w: 7 + Math.random() * 8,
      h: 4 + Math.random() * 5,
      rot: Math.random() * 3,
      vr: (Math.random() - 0.5) * 0.01,
      landed: false,
    });
  }
}

export function knockAsh(sim: Sim, width: number, height: number) {
  if (!sim.lit || sim.ash < 8) return;
  const layout = layoutOf(width, height);
  dropAsh(sim, layout, sim.progress * layout.len);
  sim.ash = 6;
}

function roundEnd(ctx: CanvasRenderingContext2D, x0: number, x1: number, radius: number) {
  ctx.beginPath();
  ctx.moveTo(x0, -radius);
  ctx.lineTo(x1 - radius, -radius);
  ctx.arc(x1 - radius, 0, radius, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(x0, radius);
  ctx.closePath();
}

function ensureNoise(sim: Sim) {
  if (sim.noise) return sim.noise;
  const canvas = document.createElement("canvas");
  canvas.width = 140;
  canvas.height = 90;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const image = ctx.createImageData(canvas.width, canvas.height);
  for (let i = 0; i < image.data.length; i += 4) {
    const shade = 90 + Math.random() * 90;
    image.data[i] = shade;
    image.data[i + 1] = shade - 16;
    image.data[i + 2] = shade - 32;
    image.data[i + 3] = 55;
  }
  ctx.putImageData(image, 0, 0);
  sim.noise = canvas;
  return canvas;
}

export function draw(ctx: CanvasRenderingContext2D, width: number, height: number, sim: Sim, look: CigarLook, now: number) {
  const layout = layoutOf(width, height);
  ctx.clearRect(0, 0, width, height);
  const leather = ctx.createLinearGradient(0, 0, 0, height);
  leather.addColorStop(0, "#24160f");
  leather.addColorStop(0.55, "#140d09");
  leather.addColorStop(1, "#090705");
  ctx.fillStyle = leather;
  ctx.fillRect(0, 0, width, height);
  const noise = ensureNoise(sim);
  if (noise) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.drawImage(noise, 0, 0, width, height);
    ctx.restore();
  }
  const glow = ctx.createRadialGradient(width * 0.5, height * 0.15, 10, width * 0.5, 0, width * 0.7);
  glow.addColorStop(0, "rgba(255, 186, 96, 0.16)");
  glow.addColorStop(1, "rgba(255, 186, 96, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  drawBowl(ctx, layout, now < sim.puffUntil);
  for (const bit of sim.pile) drawBit(ctx, bit);

  ctx.save();
  ctx.translate(layout.footX, layout.footY);
  ctx.rotate(layout.angle);
  drawCigar(ctx, layout, sim, look, now);
  ctx.restore();

  for (const bit of sim.bits) drawBit(ctx, bit);
  const burned = sim.progress * layout.len;
  const ember = along(layout, sim.lit ? Math.max(burned, 4) : 0);
  if (sim.lit) {
    const light = ctx.createRadialGradient(ember.x, ember.y + layout.thick, 4, ember.x, ember.y + layout.thick * 1.4, layout.thick * 3.2);
    const hot = now < sim.puffUntil;
    light.addColorStop(0, hot ? "rgba(255, 120, 40, 0.55)" : "rgba(180, 40, 16, 0.28)");
    light.addColorStop(1, "rgba(255, 80, 20, 0)");
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(ember.x, ember.y + layout.thick, layout.thick * 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const particle of sim.particles) {
    const alpha = (1 - particle.age / particle.life) * (particle.puff ? 0.28 : 0.18);
    const radius = particle.size * (0.7 + particle.age / particle.life);
    const smoke = ctx.createRadialGradient(particle.x, particle.y, 0, particle.x, particle.y, radius);
    smoke.addColorStop(0, `rgba(226, 232, 230, ${alpha * 1.35})`);
    smoke.addColorStop(1, "rgba(180, 188, 186, 0)");
    ctx.fillStyle = smoke;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBowl(ctx: CanvasRenderingContext2D, layout: Layout, hot: boolean) {
  ctx.save();
  ctx.translate(layout.bowlX, layout.bowlY);
  ctx.fillStyle = "#d9d3cb";
  ctx.beginPath();
  ctx.ellipse(0, 8, layout.bowlRx * 1.05, layout.bowlRy * 1.15, 0, 0, Math.PI * 2);
  ctx.fill();
  const gold = ctx.createLinearGradient(0, -layout.bowlRy, 0, layout.bowlRy);
  gold.addColorStop(0, "#f8e7b8");
  gold.addColorStop(0.45, "#b89045");
  gold.addColorStop(1, "#7a5a28");
  ctx.strokeStyle = gold;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(0, 0, layout.bowlRx, layout.bowlRy, 0, 0, Math.PI * 2);
  ctx.stroke();
  const well = ctx.createRadialGradient(0, 0, 10, 0, 8, layout.bowlRx);
  well.addColorStop(0, hot ? "#3a1a12" : "#120c0a");
  well.addColorStop(1, "#050403");
  ctx.fillStyle = well;
  ctx.beginPath();
  ctx.ellipse(0, 0, layout.bowlRx * 0.9, layout.bowlRy * 0.86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(248, 231, 184, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-layout.bowlRx * 0.15, -layout.bowlRy * 0.25, layout.bowlRx * 0.35, layout.bowlRy * 0.18, -0.4, Math.PI, 0);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = "#d7b56a";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  const restX = layout.footX + layout.len * 0.48;
  const restY = layout.footY + 18;
  ctx.beginPath();
  ctx.arc(restX - 16, restY, 12, Math.PI * 0.05, Math.PI * 0.95);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(restX + 18, restY, 12, Math.PI * 0.05, Math.PI * 0.95);
  ctx.stroke();
}

function drawBit(ctx: CanvasRenderingContext2D, bit: Bit) {
  ctx.save();
  ctx.translate(bit.x, bit.y);
  ctx.rotate(bit.rot);
  const ash = ctx.createLinearGradient(0, -bit.h, 0, bit.h);
  ash.addColorStop(0, "#f4f1ea");
  ash.addColorStop(1, "#b7b1a6");
  ctx.fillStyle = ash;
  ctx.fillRect(-bit.w / 2, -bit.h / 2, bit.w, bit.h);
  ctx.restore();
}

function drawCigar(ctx: CanvasRenderingContext2D, layout: Layout, sim: Sim, look: CigarLook, now: number) {
  const { len, thick } = layout;
  const radius = thick / 2;
  const burned = sim.lit ? sim.progress * len : 0;
  const ashStart = Math.max(0, burned - sim.ash);
  if (sim.lit && sim.ash > 2) {
    const ashPaint = ctx.createLinearGradient(0, -radius, 0, radius);
    ashPaint.addColorStop(0, "#f7f4ee");
    ashPaint.addColorStop(0.45, "#d4cdc2");
    ashPaint.addColorStop(1, "#9c958b");
    ctx.fillStyle = ashPaint;
    ctx.beginPath();
    ctx.rect(ashStart, -radius * 0.92, Math.max(1, burned - ashStart), radius * 1.84);
    ctx.fill();
    ctx.strokeStyle = "rgba(70, 64, 58, 0.45)";
    ctx.lineWidth = 1;
    for (let x = ashStart + 6; x < burned; x += 7) {
      ctx.beginPath();
      ctx.moveTo(x, -radius * 0.82);
      ctx.lineTo(x + 1.5, radius * 0.82);
      ctx.stroke();
    }
  }
  if (!sim.lit) {
    ctx.fillStyle = "#c4a06a";
    ctx.beginPath();
    ctx.ellipse(1, 0, 3, radius * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#6b4228";
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * radius * 0.35, Math.sin(angle) * radius * 0.45, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const body = ctx.createLinearGradient(0, -radius, 0, radius);
  body.addColorStop(0, look.wrapper[0]);
  body.addColorStop(0.42, look.wrapper[1]);
  body.addColorStop(1, look.wrapper[2]);
  ctx.fillStyle = body;
  roundEnd(ctx, burned, len, radius * 0.96);
  ctx.fill();
  ctx.save();
  roundEnd(ctx, burned, len, radius * 0.96);
  ctx.clip();
  ctx.strokeStyle = "rgba(70, 36, 16, 0.28)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(burned, -radius + i * (thick / 5));
    ctx.bezierCurveTo(burned + len * 0.3, -radius + i * 6, burned + len * 0.6, radius - i * 4, len, -radius + i * 5);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(40, 18, 8, 0.35)";
  ctx.beginPath();
  for (let x = burned; x < len; x += 8) {
    const y = Math.sin(x * 0.08) * radius * 0.55;
    if (x === burned) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  const oil = ctx.createLinearGradient(0, -radius, 0, 0);
  oil.addColorStop(0, "rgba(255,255,255,0.28)");
  oil.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = oil;
  ctx.fillRect(burned, -radius, len - burned, radius * 0.55);
  ctx.restore();

  const bandAt = len * 0.72;
  const fade = sim.progress < 0.62 ? 1 : Math.max(0, 1 - (sim.progress - 0.62) / 0.16);
  if (fade > 0.02 && bandAt > burned) {
    ctx.save();
    ctx.globalAlpha = fade;
    const band = ctx.createLinearGradient(0, -radius, 0, radius);
    band.addColorStop(0, look.band[0]);
    band.addColorStop(0.5, look.band[1]);
    band.addColorStop(1, look.band[2]);
    ctx.fillStyle = band;
    ctx.fillRect(bandAt, -radius - 1, thick * 0.95, thick + 2);
    ctx.strokeStyle = "rgba(248, 231, 184, 0.8)";
    ctx.strokeRect(bandAt + 2, -radius + 2, thick * 0.95 - 4, thick - 4);
    ctx.fillStyle = "#f8f1de";
    ctx.font = `600 ${Math.max(8, thick * 0.22)}px "Cormorant Garamond", serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(look.bandText, bandAt + thick * 0.48, 1);
    ctx.restore();
  }

  ctx.strokeStyle = "rgba(40, 20, 10, 0.55)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 3; i += 1) {
    const x = len - 8 - i * 5;
    ctx.beginPath();
    ctx.arc(x, 0, radius * 0.92, -1.1, 1.1);
    ctx.stroke();
  }

  if (sim.lit) {
    const hot = now < sim.puffUntil;
    const pulse = 0.85 + Math.sin(now * 0.008) * 0.15;
    ctx.fillStyle = "#140e0c";
    ctx.beginPath();
    ctx.ellipse(burned, 0, thick * 0.16, radius * 0.98, 0, 0, Math.PI * 2);
    ctx.fill();
    const ember = ctx.createRadialGradient(burned, 0, 2, burned, 0, radius * (hot ? 1.15 : 0.85) * pulse);
    ember.addColorStop(0, hot ? "#fff1c2" : "#ffb15a");
    ember.addColorStop(0.35, hot ? "#ff5a18" : "#c42812");
    ember.addColorStop(1, "rgba(80, 10, 4, 0)");
    ctx.fillStyle = ember;
    ctx.beginPath();
    ctx.arc(burned, 0, radius * 1.15, 0, Math.PI * 2);
    ctx.fill();
  }
}
