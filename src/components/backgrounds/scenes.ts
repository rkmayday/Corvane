/**
 * Interactive background scenes. Each scene is plain canvas 2D, no React: `resize`, `step(dt, input)`, `draw(ctx)`.
 * Coordinates are CSS pixels; the host handles devicePixelRatio. Input: pointer in canvas space, plus clicks.
 */

export type SceneInput = { px: number; py: number; inside: boolean; clicks: { x: number; y: number }[]; t: number };

export interface Scene {
  /** Render this scene at a fraction of full resolution (cheap soft scenes). */
  readonly resolution: number;
  resize(w: number, h: number): void;
  step(dt: number, input: SceneInput): void;
  draw(ctx: CanvasRenderingContext2D): void;
}

const ICE = "207 233 255"; // rgb
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/* ---------------------------------------------------------------- Frost: ice dust that parts for the cursor */

type Mote = { x: number; y: number; z: number; vx: number; vy: number; phase: number };
type Wave = { x: number; y: number; r: number; life: number };

export class FrostScene implements Scene {
  readonly resolution = 1;
  private w = 0;
  private h = 0;
  private motes: Mote[] = [];
  private waves: Wave[] = [];
  private t = 0;

  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    const target = Math.min(260, Math.round((w * h) / 7000));
    while (this.motes.length < target) {
      this.motes.push({ x: rand(0, w), y: rand(0, h), z: Math.pow(Math.random(), 1.6) * 0.85 + 0.15, vx: 0, vy: 0, phase: rand(0, 6.28) });
    }
    this.motes.length = target;
  }

  step(dt: number, input: SceneInput) {
    this.t += dt;
    for (const c of input.clicks) this.waves.push({ x: c.x, y: c.y, r: 0, life: 1 });
    for (const wv of this.waves) {
      wv.r += 520 * dt;
      wv.life -= dt * 0.9;
    }
    this.waves = this.waves.filter((wv) => wv.life > 0);

    for (const m of this.motes) {
      // Ambient drift: slow, slightly upward, depth-scaled.
      const drift = 6 + 14 * m.z;
      let ax = Math.sin(this.t * 0.3 + m.phase) * 2;
      let ay = -drift * 0.25;
      // Cursor: a soft lens that parts the dust.
      if (input.inside) {
        const dx = m.x - input.px;
        const dy = m.y - input.py;
        const d2 = dx * dx + dy * dy;
        const R = 150 * (0.6 + m.z);
        if (d2 < R * R && d2 > 1) {
          const d = Math.sqrt(d2);
          const f = (1 - d / R) * 900 * m.z;
          ax += (dx / d) * f;
          ay += (dy / d) * f;
        }
      }
      // Click shockwaves push dust outward as the ring passes.
      for (const wv of this.waves) {
        const dx = m.x - wv.x;
        const dy = m.y - wv.y;
        const d = Math.hypot(dx, dy) || 1;
        const band = Math.abs(d - wv.r);
        if (band < 40) {
          const f = (1 - band / 40) * 2400 * wv.life * m.z;
          ax += (dx / d) * f;
          ay += (dy / d) * f;
        }
      }
      m.vx = (m.vx + ax * dt) * Math.exp(-dt * 2.2);
      m.vy = (m.vy + ay * dt) * Math.exp(-dt * 2.2);
      m.x += m.vx * dt;
      m.y += m.vy * dt - drift * dt * 0.4;
      if (m.y < -10) m.y = this.h + 10;
      if (m.y > this.h + 10) m.y = -10;
      if (m.x < -10) m.x = this.w + 10;
      if (m.x > this.w + 10) m.x = -10;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.clearRect(0, 0, this.w, this.h);
    for (const wv of this.waves) {
      ctx.strokeStyle = `rgb(${ICE} / ${0.18 * wv.life})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const m of this.motes) {
      const tw = 0.55 + 0.45 * Math.sin(this.t * (0.8 + m.z) + m.phase);
      const a = (0.12 + 0.55 * m.z) * tw;
      const r = 0.5 + 1.4 * m.z;
      ctx.fillStyle = `rgb(${ICE} / ${a})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, r, 0, Math.PI * 2);
      ctx.fill();
      // The nearest, brightest motes glint as tiny four-point stars.
      if (m.z > 0.82 && tw > 0.92) {
        ctx.strokeStyle = `rgb(${ICE} / ${a * 0.8})`;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(m.x - 4, m.y);
        ctx.lineTo(m.x + 4, m.y);
        ctx.moveTo(m.x, m.y - 4);
        ctx.lineTo(m.x, m.y + 4);
        ctx.stroke();
      }
    }
  }
}

/* ---------------------------------------------------------------- Aurora: ribbons of light that lean toward you */

export class AuroraScene implements Scene {
  // Drawn small and upscaled with a CSS blur: soft light for almost no cost.
  readonly resolution = 0.25;
  private w = 0;
  private h = 0;
  private t = 0;
  private bend = { x: 0.5, y: 0.5, k: 0 };
  private ribbons = [
    { base: 0.32, amp: 0.09, freq: 1.6, speed: 0.12, color: "127 217 204", alpha: 0.32, width: 0.16 },
    { base: 0.48, amp: 0.12, freq: 1.1, speed: -0.08, color: "142 160 255", alpha: 0.24, width: 0.2 },
    { base: 0.62, amp: 0.07, freq: 2.2, speed: 0.15, color: ICE, alpha: 0.16, width: 0.12 },
  ];

  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
  }

  step(dt: number, input: SceneInput) {
    this.t += dt;
    const k = 1 - Math.exp(-dt * 2);
    const tx = input.inside ? input.px / Math.max(1, this.w) : 0.5;
    const ty = input.inside ? input.py / Math.max(1, this.h) : 0.5;
    this.bend.x += (tx - this.bend.x) * k;
    this.bend.y += (ty - this.bend.y) * k;
    this.bend.k += ((input.inside ? 1 : 0) - this.bend.k) * k;
  }

  draw(ctx: CanvasRenderingContext2D) {
    const { w, h } = this;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    for (const r of this.ribbons) {
      const thick = r.width * h;
      ctx.beginPath();
      const steps = 48;
      const ys: number[] = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * w;
        const near = Math.exp(-((u - this.bend.x) ** 2) / 0.04) * this.bend.k;
        const y = (r.base + Math.sin(u * r.freq * Math.PI * 2 + this.t * r.speed * 6) * r.amp) * h * (1 - near * 0.5) + this.bend.y * h * near * 0.5;
        ys.push(y);
        if (i === 0) ctx.moveTo(x, y - thick);
        else ctx.lineTo(x, y - thick);
      }
      for (let i = steps; i >= 0; i--) ctx.lineTo((i / steps) * w, ys[i] + thick * 0.3);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, `rgb(${r.color} / 0)`);
      g.addColorStop(r.base, `rgb(${r.color} / ${r.alpha})`);
      g.addColorStop(Math.min(1, r.base + 0.25), `rgb(${r.color} / 0)`);
      ctx.fillStyle = g;
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }
}

/* ---------------------------------------------------------------- Ripple: a still obsidian pool */

type Ring = { x: number; y: number; r: number; max: number; life: number; strong: boolean };

export class RippleScene implements Scene {
  readonly resolution = 1;
  private w = 0;
  private h = 0;
  private rings: Ring[] = [];
  private lastX = -1;
  private lastY = -1;
  private travel = 0;
  private nextDrop = 1;

  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
  }

  private add(x: number, y: number, strong: boolean) {
    this.rings.push({ x, y, r: 0, max: strong ? 420 : rand(120, 220), life: 1, strong });
    if (this.rings.length > 40) this.rings.shift();
  }

  step(dt: number, input: SceneInput) {
    if (input.inside) {
      if (this.lastX >= 0) this.travel += Math.hypot(input.px - this.lastX, input.py - this.lastY);
      this.lastX = input.px;
      this.lastY = input.py;
      if (this.travel > 70) {
        this.travel = 0;
        this.add(input.px, input.py, false);
      }
    } else {
      this.lastX = -1;
    }
    for (const c of input.clicks) this.add(c.x, c.y, true);
    this.nextDrop -= dt;
    if (this.nextDrop <= 0) {
      this.nextDrop = rand(1.2, 2.6);
      this.add(rand(0.1, 0.9) * this.w, rand(0.15, 0.85) * this.h, false);
    }
    for (const r of this.rings) {
      r.r += (r.strong ? 240 : 110) * dt;
      r.life = Math.max(0, 1 - r.r / r.max);
    }
    this.rings = this.rings.filter((r) => r.life > 0);
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.clearRect(0, 0, this.w, this.h);
    for (const r of this.rings) {
      for (let k = 0; k < 3; k++) {
        const rr = r.r - k * 14;
        if (rr <= 0) continue;
        ctx.strokeStyle = `rgb(${ICE} / ${(r.strong ? 0.3 : 0.16) * r.life * (1 - k * 0.3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, rr, rr * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
}

/* ---------------------------------------------------------------- Feathers: a few raven feathers drifting down */

type Plume = { x: number; y: number; z: number; rot: number; vr: number; vx: number; vy: number; len: number; phase: number };

export class FeatherScene implements Scene {
  readonly resolution = 1;
  private w = 0;
  private h = 0;
  private t = 0;
  private plumes: Plume[] = [];

  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    const target = Math.max(5, Math.min(14, Math.round(w / 140)));
    while (this.plumes.length < target) this.plumes.push(this.spawn(true));
    this.plumes.length = target;
  }

  private spawn(anywhere: boolean): Plume {
    const z = rand(0.35, 1);
    return { x: rand(0, this.w), y: anywhere ? rand(0, this.h) : -60, z, rot: rand(-1, 1), vr: 0, vx: 0, vy: 0, len: 34 + 40 * z, phase: rand(0, 6.28) };
  }

  step(dt: number, input: SceneInput) {
    this.t += dt;
    this.plumes = this.plumes.map((p) => {
      const sway = Math.sin(this.t * 0.9 + p.phase);
      let ax = sway * 10 * p.z;
      let ar = sway * 0.6;
      if (input.inside) {
        const dx = p.x - input.px;
        const dy = p.y - input.py;
        const d = Math.hypot(dx, dy);
        if (d < 160 && d > 1) {
          const f = (1 - d / 160) * 600;
          ax += (dx / d) * f;
          p.vy += (dy / d) * f * dt * 0.5;
          ar += (dx > 0 ? 1 : -1) * 6 * (1 - d / 160);
        }
      }
      p.vx = (p.vx + ax * dt) * Math.exp(-dt * 1.6);
      p.vy = (p.vy + (18 + 22 * p.z) * dt) * Math.exp(-dt * 1.2);
      p.vr = (p.vr + ar * dt) * Math.exp(-dt * 2);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.y > this.h + 80 || p.x < -120 || p.x > this.w + 120) return this.spawn(false);
      return p;
    });
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.clearRect(0, 0, this.w, this.h);
    for (const p of [...this.plumes].sort((a, b) => a.z - b.z)) {
      const L = p.len;
      const W = L * 0.17;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot + Math.sin(this.t * 1.3 + p.phase) * 0.15);
      ctx.globalAlpha = 0.35 + 0.6 * p.z;
      ctx.beginPath();
      ctx.moveTo(0, -L / 2);
      ctx.bezierCurveTo(W, -L * 0.25, W * 0.8, L * 0.3, 0, L / 2);
      ctx.bezierCurveTo(-W * 0.6, L * 0.25, -W * 0.9, -L * 0.2, 0, -L / 2);
      ctx.fillStyle = "#0b1017";
      ctx.fill();
      ctx.strokeStyle = `rgb(${ICE} / 0.35)`;
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -L / 2);
      ctx.lineTo(0, L / 2 + 6);
      ctx.strokeStyle = `rgb(${ICE} / 0.22)`;
      ctx.stroke();
      ctx.restore();
    }
  }
}

export const SCENES = {
  frost: () => new FrostScene(),
  aurora: () => new AuroraScene(),
  ripple: () => new RippleScene(),
  feathers: () => new FeatherScene(),
};

export type SceneName = keyof typeof SCENES;
