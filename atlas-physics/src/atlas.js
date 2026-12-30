/** A small, deterministic-order disc simulator. Units are pixels and seconds. */
export const HZ = 60;
export const preset = Object.freeze({
  restitution: 0.9, wall: 0.85, maxSpeed: 15 * HZ,
  disc: Object.freeze({ mass: 2.0, drag: 0.96 }),
  ball: Object.freeze({ mass: 1.0, drag: 0.985 })
});
const EPS = 1e-9;
const MAX_CONTACTS = 128;

function valid(value, label, min = -1e9, max = 1e9) {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(label + ' must be finite and in [' + min + ', ' + max + ']');
  }
  return value;
}

function advance(bodies, time) {
  for (const b of bodies) {
    b.x += b.vx * time;
    b.y += b.vy * time;
  }
}

// Find the first positive root of |relative position + relative velocity * t|² = R².
// Rationalize the numerator for nearly touching pairs.
function impactTime(a, b) {
  const x = b.x - a.x, y = b.y - a.y;
  const u = b.vx - a.vx, v = b.vy - a.vy;
  const dot = x * u + y * v;
  if (dot >= -EPS) return Infinity;
  const gap = x * x + y * y - (a.r + b.r) ** 2;
  if (gap <= 0) return 0;
  const discriminant = dot * dot - (u * u + v * v) * gap;
  if (discriminant <= 0) return Infinity;
  return gap / (Math.sqrt(discriminant) - dot);
}

function bounce(a, b, e) {
  const x = b.x - a.x, y = b.y - a.y;
  const length = Math.hypot(x, y);
  const nx = x / length, ny = y / length;
  const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (closing <= 0) return;
  const impulse = (1 + e) * closing / (1 / a.mass + 1 / b.mass);
  a.vx -= impulse * nx / a.mass;
  a.vy -= impulse * ny / a.mass;
  b.vx += impulse * nx / b.mass;
  b.vy += impulse * ny / b.mass;
}

export class Arena {
  #bodies = [];
  #time = 0;
  #tick = 0;
  #settings;

  constructor({ width = 900, height = 500, wall = preset.wall,
    restitution = preset.restitution, maxSpeed = preset.maxSpeed, stop = 1 } = {}) {
    this.#settings = Object.freeze({
      width: valid(width, 'width', 1, 1e6), height: valid(height, 'height', 1, 1e6),
      wall: valid(wall, 'wall', 0, 1), restitution: valid(restitution, 'restitution', 0, 1),
      maxSpeed: valid(maxSpeed, 'maxSpeed', 0, 1e6), stop: valid(stop, 'stop', 0, 1e6)
    });
  }

  get settings() { return this.#settings; }
  get tick() { return this.#tick; }
  get bodies() { return this.#bodies.map(b => ({ ...b })); }

  add({ id, x, y, r = 20, mass = 1, drag = 1, vx = 0, vy = 0 }) {
    if (typeof id !== 'string' || !id.trim() || this.#bodies.some(b => b.id === id)) {
      throw new TypeError('Expected a unique, nonempty string id');
    }
    const { width, height } = this.settings;
    valid(r, 'radius', 0.01, Math.min(width, height) * 0.499999);
    valid(x, 'x', r, width - r);
    valid(y, 'y', r, height - r);
    valid(mass, 'mass', 0.001, 1e6);
    valid(drag, 'drag', 0, 1);
    valid(vx, 'vx', -1e6, 1e6);
    valid(vy, 'vy', -1e6, 1e6);
    if (this.#bodies.some(b => Math.hypot(b.x - x, b.y - y) < r + b.r - EPS)) {
      throw new RangeError('Bodies must start without overlap');
    }
    this.#bodies.push({ id, x, y, vx, vy, r, mass, drag });
    return this;
  }

  /** Set launch velocity. Calling launch twice on different discs before step simulates simultaneous shots. */
  launch(id, vx, vy) {
    const b = this.#bodies.find(item => item.id === id);
    if (!b) throw new RangeError('Unknown body ' + id);
    const speed = Math.hypot(valid(vx, 'vx'), valid(vy, 'vy'));
    const factor = speed ? Math.min(1, this.settings.maxSpeed / speed) : 0;
    b.vx = vx * factor;
    b.vy = vy * factor;
    return this;
  }

  clone() {
    const copy = new Arena(this.settings);
    copy.#bodies = this.bodies;
    copy.#tick = this.#tick;
    copy.#time = this.#time;
    return copy;
  }

  /** Advance exactly one tick. Resolve equal-time contacts in insertion order. */
  step() {
    const { width, height, wall, restitution, stop } = this.settings;
    const bodies = this.#bodies;
    const events = [];
    let left = 1 / HZ;
    while (true) {
      let hit, time = left;
      const consider = (t, a, b, axis) => {
        if (t <= time && (!hit || t < time)) {
          time = Math.max(0, t);
          hit = { a, b, axis };
        }
      };
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i];
        if (a.vx) consider(((a.vx > 0 ? width - a.r : a.r) - a.x) / a.vx, a, null, 'x');
        if (a.vy) consider(((a.vy > 0 ? height - a.r : a.r) - a.y) / a.vy, a, null, 'y');
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j];
          consider(impactTime(a, b), a, b, null);
        }
      }
      if (hit && events.length === MAX_CONTACTS) {
        throw new RangeError('Too many collisions in one tick. Reduce velocity or crowding.');
      }
      advance(bodies, time);
      left -= time;
      if (!hit) break;
      const { a, b, axis } = hit;
      if (b) bounce(a, b, restitution);
      else {
        const key = 'v' + axis;
        a[axis] = a[key] > 0 ? (axis === 'x' ? width : height) - a.r : a.r;
        a[key] *= -wall;
      }
      events.push({ tick: this.tick + 1, a: a.id, b: b?.id ?? null, axis, x: a.x, y: a.y });
    }
    for (const b of bodies) {
      b.vx *= b.drag;
      b.vy *= b.drag;
      if (Math.hypot(b.vx, b.vy) < stop) b.vx = b.vy = 0;
    }
    this.#tick++;
    return events;
  }

  /** Accumulate fractional ticks across render frames. Clamp long pauses in the host. */
  update(seconds) {
    this.#time += valid(seconds, 'seconds', 0, 1) * HZ;
    const events = [];
    while (this.#time >= 1 - EPS) {
      events.push(...this.step());
      this.#time = Math.max(0, this.#time - 1);
    }
    return events;
  }
}
