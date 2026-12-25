import { Euler, Matrix4, Vector3 } from 'three';
import { damp } from '../../Hero/motion';
import { BALLS, CORES, FORMS, GONE, RINGS, RIPPLES, type DropUniforms } from './dropShader';
import type { WaitPhase, WaitProps } from './types';

/** Radius of the big drop with all the liquid in it. */
const FULL = 0.55;
/** How near two drops are when they start to pull towards each other. */
const MELT = { thinking: 0.27, building: 0.1, off: 0.17 };
/** Droplets that part from the big drop while Claude thinks: when each sets off first, seconds. */
const DEPARTURES = [1.2, 2.5, 4.3, 7.2];
/** Every so many trips a big one leaves, and the drop nearly splits in two. */
const BIG_EVERY = 4;
/**
 * While it thinks, the drop tries on the shapes models are made of: when the first one begins,
 * how long one lasts, the rest between two, seconds; and how much of a shape shows at most.
 */
const FORM = { first: 2.6, hold: 3, rest: 2.4, much: 0.84 };
/** The ring of droplets around the model: radius, radians per second, lean towards the visitor. */
const ORBIT = { radius: 0.86, pace: 0.6, lean: 0.55 };
/** How long the big drop takes to run out into the droplets. */
const DRAIN = 0.9;
const FLIGHT = 0.42;
/** How long a droplet that splashed stays away. */
const AWAY = 0.3;
const SPLASH = 0.75;
/** The farewell: when the light winks, when the glass starts to go, and when all is over. */
const FAREWELL = { gather: 0.42, wink: 0.42, shrink: 0.64, end: 1.15 };
/** The last droplets meet here, in front of the finished model and to the side... */
const MEETING = new Vector3(0.66, 0.54, 0.9);
/** ...after running along their ring to the point nearest to it, not across the model. */
const EXIT = 0.35;
const RIPPLE_LIFE = 2.4;
/** Pointer speed that makes waves, and the shortest time between two of them. */
const STIR = { speed: 2.4, pause: 0.28 };
const DROPLETS = BALLS - 1;
/** Reduced motion: length of a fade, pace of the turning, how many go with the big one. */
const STILL = { fade: 0.5, pace: 0.16, company: 3 };

/** home: in the big drop, or on the way there; roam: a trip around it; orbit: around the model. */
type Mode = 'home' | 'roam' | 'orbit' | 'fly' | 'away';

type Droplet = {
  mode: Mode;
  /** Seconds in this mode, or before it starts when below zero. */
  clock: number;
  size: number;
  at: Vector3;
  speed: Vector3;
  r: number;
  /** The light it carries. */
  light: number;
  /** The trip: its plane, where it starts, how fast it turns, how far it goes, how long it is. */
  u: Vector3;
  w: Vector3;
  start: number;
  spin: number;
  reach: number;
  span: number;
  /** The flight to a new part, and the part it goes for. */
  from: Vector3;
  push: Vector3;
  hit: Vector3;
  out: Vector3;
  n: number;
  splash: number;
};

const UP = new Vector3(0, 1, 0);
const REST = { x: 0, y: 0, active: false };

const clamp = (x: number, low = 0, high = 1) => Math.min(high, Math.max(low, x));

const smooth = (x: number) => {
  const t = clamp(x);

  return t * t * (3 - 2 * t);
};

/** mulberry32: small, and the same on every visit. */
const seeded = (seed: number) => {
  let a = seed;

  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);

    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const droplet = (): Droplet => ({
  mode: 'home',
  clock: 0,
  size: 0.1,
  at: new Vector3(),
  speed: new Vector3(),
  r: GONE,
  light: 0,
  u: new Vector3(1, 0, 0),
  w: new Vector3(0, 0, 1),
  start: 0,
  spin: 0.7,
  reach: 0.75,
  span: 6,
  from: new Vector3(),
  push: new Vector3(),
  hit: new Vector3(),
  out: new Vector3(0, 0, 1),
  n: 0,
  splash: 0.2,
});

/**
 * The liquid's motion. Everything is pulled towards where it should be now, never placed there, so
 * a phase can change at any moment and the drops go on from where they are.
 */
export const createLiquid = (uniforms: DropUniforms) => {
  const random = seeded(7);
  const between = (low: number, high: number) => low + (high - low) * random();
  const droplets = Array.from({ length: DROPLETS }, droplet);
  const body = { at: new Vector3(), speed: new Vector3(), r: GONE, grow: 0 };
  const rings = Array.from({ length: RINGS }, () => ({ age: SPLASH, size: 0.2 }));
  /** Stretch of the big drop along each axis, as it springs back into shape. */
  const jelly = { at: new Vector3(), speed: new Vector3() };
  const pull = { to: new Vector3(0, 0, 1), much: 0, speed: 0 };
  const last = { x: 0, y: 0, active: false, speed: 0, rest: 0 };
  /** From the middle of the big drop to its surface under the pointer. */
  const under = new Vector3(0, 0, 1);
  const goal = new Vector3();
  const step = new Vector3();
  const form = { kind: 0, much: 0, clock: 0 };
  const euler = new Euler();
  const matrix = new Matrix4();
  let shown: WaitPhase = 'off';
  let since = 0;
  let time = 3;
  let turn = 0;
  let trips = 0;
  let served = 0;
  let spark = 0;
  /** Time inside the liquid; it starts where the threads of light look their best. */
  let flow = 3;
  let fade = 1;
  /** Whether there was any liquid when the wait ended, and whether it was in the ring. */
  let wet = false;
  let gathering = false;
  let nextRipple = 0;
  let nextRing = 0;
  let splashing = false;

  /** Solved for the end of the frame, so long frames on slow phones don't shake it. */
  const spring = (
    at: Vector3, speed: Vector3, to: Vector3, pace: number, drag: number, dt: number,
  ) => {
    const force = pace * pace * dt;

    speed.addScaledVector(step.subVectors(to, at), force)
      .divideScalar(1 + 2 * drag * pace * dt + force * dt);
    at.addScaledVector(speed, dt);
  };

  /** Squeezes the big drop along a direction; it swings back by itself. */
  const kick = ({ x, y, z }: Vector3, force: number) => {
    jelly.speed.x += force * (x * x - 1 / 3);
    jelly.speed.y += force * (y * y - 1 / 3);
    jelly.speed.z += force * (z * z - 1 / 3);
  };

  /** A wave from where a direction meets the surface of the big drop. */
  const ripple = (to: Vector3, force: number) => {
    uniforms.uRipple.value[nextRipple].set(to.x, to.y, to.z, 0);
    uniforms.uForce.value[nextRipple] = force;
    nextRipple = (nextRipple + 1) % RIPPLES;
  };

  const splash = (drop: Droplet) => {
    const ring = uniforms.uRing.value[nextRing];
    const axis = uniforms.uAxis.value[nextRing];

    ring.set(drop.hit.x, drop.hit.y, drop.hit.z, 0.02);
    axis.set(drop.out.x, drop.out.y, drop.out.z, 1);
    rings[nextRing].age = 0;
    rings[nextRing].size = drop.splash;
    nextRing = (nextRing + 1) % RINGS;
  };

  /** Begins a droplet within other liquid, out of sight, so it parts from it as it grows. */
  const bud = (drop: Droplet, { at, speed }: { at: Vector3; speed: Vector3 }) => {
    drop.at.copy(at);
    drop.speed.copy(speed);
    drop.r = 0;
  };

  const depart = (drop: Droplet) => {
    trips += 1;
    bud(drop, body);
    drop.mode = 'roam';
    drop.clock = 0;
    drop.size = trips % BIG_EVERY === 0 ? between(0.22, 0.25) : between(0.1, 0.17);
    drop.reach = 0.93 - drop.size;
    drop.span = between(5.4, 7.6);
    drop.spin = between(0.55, 0.85) * (random() < 0.5 ? -1 : 1);
    drop.start = between(0, Math.PI * 2);
    // Leaning circles: seen neither edge-on nor flat.
    goal.set(between(-0.6, 0.6), between(0.35, 1), between(0.4, 0.9)).normalize();
    drop.u.set(1, 0, 0).addScaledVector(goal, -goal.x).normalize();
    drop.w.crossVectors(goal, drop.u);
  };

  /** Goes for the newest part from wherever it is. */
  const launch = (drop: Droplet, n: number) => {
    drop.mode = 'fly';
    drop.clock = 0;
    drop.n = n;
    drop.r = Math.max(drop.r, 0);
    drop.from.copy(drop.at);
    drop.push.copy(drop.speed);
  };

  /** Where a droplet meets a part: on the side that looks at the visitor. */
  const aim = (drop: Droplet, { at, size }: { at: Vector3; size: number }) => {
    const low = smooth(-0.15 - at.y);

    // Low parts lie on the floor more often than not: the splash there runs out over it.
    drop.out.set(at.x * 0.4, 0.15 + 0.85 * low, 0.95 - 0.45 * low).normalize();
    drop.hit.copy(at).addScaledVector(drop.out, Math.min(size, 0.4) * 0.7);
    drop.splash = clamp(size * 0.7, 0.16, 0.3);
  };

  const enter = (phase: WaitPhase) => {
    since = 0;

    if (phase === 'thinking') {
      form.clock = -FORM.first;
      // The prompt has just gone in: the drop is born with its light on.
      spark = 1;
      droplets.forEach((drop, i) => {
        drop.mode = 'home';
        drop.clock = -(DEPARTURES[i] ?? Infinity);
      });
    } else if (phase === 'building') {
      droplets.forEach((drop, i) => {
        drop.mode = 'orbit';
        drop.clock = drop.r > 0 ? 0 : -0.11 * i;
        drop.size = 0.085 + 0.012 * ((i * 2) % 4);
      });
    } else {
      wet = body.r > 0 || droplets.some(drop => drop.r > 0);
      gathering = body.r < 0.15;
      droplets.forEach((drop) => {
        drop.mode = 'home';
        drop.clock = -Infinity;
      });
    }

    shown = phase;
  };

  /** After the farewell nothing is left for the next wait to start from. */
  const dry = () => {
    wet = false;
    body.r = GONE;
    droplets.forEach((drop) => {
      drop.r = GONE;
    });
    form.much = 0;
    rings.forEach((ring) => {
      ring.age = SPLASH;
    });
    uniforms.uForce.value.fill(0);
    jelly.at.set(0, 0, 0);
    jelly.speed.set(0, 0, 0);
  };

  /** The place of a droplet in the ring around the model; close: how far the ring has closed. */
  const slot = (
    i: number, { x, y, active }: { x: number; y: number; active: boolean }, close = 0,
  ) => {
    const own = turn + (i * Math.PI * 2) / DROPLETS + 0.16 * Math.sin(time * 0.5 + i * 2.1);
    const around = Math.atan2(Math.sin(EXIT - own), Math.cos(EXIT - own));
    const angle = own + around * close;
    const radius = ORBIT.radius + 0.05 * Math.sin(time * 0.37 + i * 1.7);
    const lean = ORBIT.lean + 0.08 * Math.sin(time * 0.21);
    const roll = 0.22 * Math.sin(time * 0.17 + 0.6);

    goal.set(Math.cos(angle), 0, Math.sin(angle)).multiplyScalar(radius);
    goal.set(
      goal.x,
      -goal.z * Math.sin(lean) + goal.x * roll + 0.05 * Math.sin(time * 0.9 + i * 2.6),
      goal.z * Math.cos(lean),
    );

    if (active) {
      const near = 0.3 * Math.exp(-3 * ((x - goal.x) ** 2 + (y - goal.y) ** 2));

      goal.x += (x - goal.x) * near;
      goal.y += (y - goal.y) * near;
    }
  };

  const stepDroplet = (drop: Droplet, i: number, { landed, pointer }: WaitProps, dt: number) => {
    drop.clock += dt;

    if (drop.mode === 'fly') {
      if (landed.current.n === drop.n) {
        aim(drop, landed.current);
      }

      const s = clamp(drop.clock / FLIGHT);
      const s2 = s * s;
      const s3 = s2 * s;

      // A Hermite curve: leaves the way it was going and comes in head-on.
      goal.copy(drop.from).multiplyScalar(2 * s3 - 3 * s2 + 1)
        .addScaledVector(drop.push, (s3 - 2 * s2 + s) * FLIGHT)
        .addScaledVector(drop.hit, 3 * s2 - 2 * s3)
        .addScaledVector(drop.out, -1.5 * (s3 - s2));
      drop.speed.subVectors(goal, drop.at).divideScalar(dt);
      drop.at.copy(goal);
      drop.r = damp(drop.r, drop.size, 6, dt);
      drop.light = damp(drop.light, 1.3, 8, dt);

      if (s === 1) {
        splash(drop);
        drop.mode = 'away';
        drop.clock = 0;
        drop.speed.set(0, 0, 0);
      }

      return;
    }

    if (drop.mode === 'away') {
      drop.r = damp(drop.r, GONE, 16, dt);

      if (drop.clock > AWAY) {
        // Comes back by parting from the next droplet in the ring, or from the big drop.
        const other = droplets[(i + 1) % DROPLETS];
        const source = body.r > 0.15 ? body : other.mode === 'orbit' && other.r > 0 ? other : null;

        if (source) {
          bud(drop, source);
        } else {
          slot(i, pointer.current);
          drop.at.copy(goal);
          drop.r = 0;
        }

        drop.light = 0.2;

        drop.mode = 'orbit';
        drop.clock = 0;
      }

      return;
    }

    if (drop.mode === 'orbit') {
      const out = drop.clock > 0;

      if (!out && drop.r < 0) {
        // Waits its turn inside the big drop.
        drop.at.copy(body.at);
        drop.speed.copy(body.speed);
        drop.light = 0;

        return;
      }

      slot(i, pointer.current);

      if (drop.r < 0) {
        drop.r = 0;

        // With no big drop to part from, it condenses where it belongs.
        if (body.r < 0.15) {
          drop.at.copy(goal);
          drop.speed.set(0, 0, 0);
        }
      }

      spring(drop.at, drop.speed, goal, 5, 0.9, dt);
      drop.r = damp(drop.r, drop.size, 5, dt);
      // The lights go round the ring in turn.
      drop.light = damp(drop.light, 0.6 + 0.35 * Math.sin(time * 1.7 - i * 1.05), 3, dt);

      return;
    }

    const distance = drop.at.distanceTo(body.at);

    if (drop.mode === 'home') {
      goal.copy(body.at);

      if (shown === 'off' && gathering) {
        const s = since / FAREWELL.gather;

        slot(i, REST, smooth(s * 1.15));
        goal.lerp(body.at, smooth(s * 1.6 - 0.7));
      }

      if (drop.r <= GONE + 0.03) {
        drop.at.copy(body.at);
        drop.speed.copy(body.speed);
      }

      const inside = distance < Math.max(body.r, 0.1) * 0.75;
      const late = shown === 'off' && since > FAREWELL.shrink;

      spring(drop.at, drop.speed, goal, shown === 'off' ? 14 : 6, 1, dt);
      // One that has just splashed doesn't grow again only to go home.
      drop.r = damp(drop.r, inside || late || drop.r <= 0 ? GONE : drop.size, late ? 14 : 7, dt);
      drop.light = damp(drop.light, 0.4, 3, dt);

      if (shown === 'thinking' && drop.clock > 0 && drop.r <= GONE + 0.03) {
        depart(drop);
      }

      return;
    }

    const s = drop.clock / drop.span;
    const lift = smooth(s / 0.36) * (1 - smooth((s - 0.68) / 0.32));
    const angle = drop.start + drop.spin * drop.clock;

    goal.copy(body.at)
      .addScaledVector(drop.u, Math.cos(angle) * lift * drop.reach)
      .addScaledVector(drop.w, Math.sin(angle) * lift * drop.reach);
    spring(drop.at, drop.speed, goal, 7, 1, dt);

    const leaving = s < 0.5;

    drop.r = damp(drop.r, leaving || distance > body.r * 0.6 ? drop.size : GONE, 4, dt);
    drop.light = damp(drop.light, 0.75, 2, dt);

    if (s > 0.6 && drop.splash > 0 && distance < body.r + drop.size * 0.2) {
      // Back in the big drop: it swallows, and a wave runs from there.
      goal.subVectors(drop.at, body.at).normalize();
      ripple(goal, 0.008 + drop.size * 0.05);
      kick(goal, 6 * drop.size);
      spark = Math.min(1, spark + 0.5);
      drop.splash = 0;
    } else if (leaving) {
      drop.splash = 1;
    }

    if (s >= 1) {
      drop.mode = 'home';
      drop.clock = -between(0.5, 2.6);
    }
  };

  const stepBody = ({ pointer }: WaitProps, dt: number) => {
    const { x, y, active } = pointer.current;
    const off = shown === 'off';
    let away = 0;
    let volume = 0;

    goal.set(0, 0, 0);

    for (const drop of droplets) {
      const mass = Math.max(drop.r, 0) ** 3;

      volume += mass;

      // What parts pushes the rest the other way.
      if (drop.mode === 'roam') {
        goal.addScaledVector(drop.at, -mass / FULL ** 3);
      }

      away += drop.mode === 'home' && drop.r > 0 ? 1 : 0;
    }

    const reach = Math.hypot(x - body.at.x, y - body.at.y);
    const near = active && !off ? 1 - smooth((reach - FULL) / 1.1) : 0;

    if (shown === 'thinking') {
      goal.x += 0.03 * Math.sin(time * 0.61) + clamp(x, -1, 1) * near * 0.1;
      goal.y += 0.035 * Math.sin(time * 0.83 + 1) + clamp(y, -1, 1) * near * 0.1;
    } else if (off) {
      goal.copy(MEETING);
    }

    if (body.r <= GONE + 0.02) {
      body.at.copy(goal);
      body.speed.set(0, 0, 0);
    }

    spring(body.at, body.speed, goal, off ? 6 : 4, 0.9, dt);

    const grown = shown === 'thinking'
      ? Math.cbrt(FULL ** 3 - Math.min(volume, 0.06)) * (1 + 0.025 * Math.sin(time * 1.1))
      : GONE;

    if (shown === 'thinking' && since > 0.12) {
      // Swells up past its size and swings back.
      body.grow += ((grown - body.r) * 36 - body.grow * 6.6) * dt;
      body.r += body.grow * dt;
    } else if (off) {
      const gathered = since < FAREWELL.shrink && (body.r > 0 || away < DROPLETS)
        ? 0.14 - 0.01 * away : GONE;

      body.grow = 0;
      body.r = damp(body.r, gathered, since < FAREWELL.shrink ? 7 : 3, dt);
    } else {
      // Runs out at an even rate: hardly smaller at first, then quickly gone.
      const left = Math.cbrt(Math.max(0, body.r) ** 3 - (FULL ** 3 * dt) / DRAIN);

      body.grow = 0;
      body.r = Math.max(GONE, left, body.r - 1.3 * dt);
    }

    // It bulges under the pointer, or towards it when it is beside.
    const inside = Math.sqrt(Math.max(0.03, body.r * body.r - reach * reach));

    under.set(x - body.at.x, y - body.at.y, inside).normalize();
    pull.to.lerp(under, near > 0 ? 1 - Math.exp(-7 * dt) : 0).normalize();
    pull.speed += ((near * 0.2 - pull.much) * 70 - pull.speed * 7) * dt;
    pull.much += pull.speed * dt;

    return near;
  };

  /** The visitor's hand: a tap or a quick stroke runs through the liquid as waves. */
  const stir = ({ pointer }: WaitProps, tapped: boolean, near: number, dt: number) => {
    const { x, y, active } = pointer.current;
    const speed = active && last.active ? Math.hypot(x - last.x, y - last.y) / dt : 0;

    last.speed = damp(last.speed, speed, 14, dt);
    last.rest = Math.max(0, last.rest - dt);

    if (near > 0.45 && body.r > 0.1) {
      if (tapped) {
        ripple(under, 0.03);
        kick(under, -4.5);
        spark = 1;
      } else if (last.speed > STIR.speed && last.rest === 0) {
        const force = Math.min(1, last.speed / 7);

        last.rest = STIR.pause;
        ripple(under, 0.008 + 0.014 * force);
        kick(under, 2.2 * force);
      }
    }

    if (tapped && shown !== 'off') {
      for (const drop of droplets) {
        const [dx, dy] = [drop.at.x - x, drop.at.y - y];
        const push = 2.2 * Math.exp(-5 * (dx * dx + dy * dy));

        drop.speed.x += dx * push * 3;
        drop.speed.y += dy * push * 3;
      }
    }

    last.x = x;
    last.y = y;
    last.active = active;
  };

  /** Tries on one shape after another, always through the plain drop. */
  const shape = (dt: number) => {
    form.clock += dt;

    if (form.clock > FORM.hold) {
      form.clock = -FORM.rest;
      // It lets go of the shape and swings back into a drop.
      kick(UP, 1.6);
    }

    const on = shown === 'thinking' && form.clock > 0;

    if (on && form.much < 0.01) {
      form.kind = (form.kind + 1) % FORMS;
    }

    // When the parts come, the shape has to go quickly.
    form.much = damp(form.much, on ? FORM.much : 0, shown === 'thinking' ? 2.4 : 7, dt);
  };

  const settle = (dt: number) => {
    const { uRipple, uForce, uRing, uAxis } = uniforms;

    // A liquid of this size swings about once in a second.
    jelly.speed.addScaledVector(jelly.at, -52 * dt).multiplyScalar(Math.exp(-2.6 * dt));
    jelly.at.addScaledVector(jelly.speed, dt);

    for (let i = 0; i < RIPPLES; i += 1) {
      const wave = uRipple.value[i];

      wave.w += dt;
      uForce.value[i] = wave.w > RIPPLE_LIFE ? 0 : uForce.value[i] * Math.exp(-1.5 * dt);
    }

    splashing = false;

    for (let i = 0; i < RINGS; i += 1) {
      const ring = rings[i];

      ring.age = Math.min(SPLASH, ring.age + dt);
      const s = ring.age / SPLASH;

      uRing.value[i].w = 0.02 + ring.size * (1 - (1 - s) ** 2.4);
      uAxis.value[i].w = smooth(s * 7) * (1 - s) ** 1.5;
      splashing ||= s < 1;
    }
  };

  /** Hands the state over to the shader. */
  const write = () => {
    const { uForm, uFormed, uTurn, uBall, uTail, uJelly, uPull, uCore, uWink } = uniforms;
    const { uTime, uGlow, uWobble, uFade } = uniforms;
    const round = Math.max(body.r, 0) / FULL;

    uTime.value = flow;
    uFade.value = fade;
    uBall.value[0].set(body.at.x, body.at.y, body.at.z, body.r);
    uWobble.value = 0.065 + 0.02 * Math.sin(time * 0.43);
    uPull.value.set(pull.to.x, pull.to.y, pull.to.z, pull.much * round);

    for (let i = 0; i < DROPLETS; i += 1) {
      const { at, speed, r, light } = droplets[i];

      uBall.value[i + 1].set(at.x, at.y, at.z, r);
      // The tail is part of the drop: a small one has a short one.
      step.copy(speed).multiplyScalar(-0.07).clampLength(0, clamp(r * 1.5, 0, 0.17));
      uTail.value[i + 1].set(step.x, step.y, step.z, light);
    }

    uForm.value = form.kind;
    uFormed.value = form.much;
    euler.set(0.42 + 0.16 * Math.sin(time * 0.31), time * 0.42, 0.2 * Math.sin(time * 0.23));
    // The shader turns the point, not the shape: the other way round.
    uTurn.value.setFromMatrix4(matrix.makeRotationFromEuler(euler)).transpose();

    const { at } = jelly;
    const mean = (at.x + at.y + at.z) / 3;

    uJelly.value.set(
      Math.exp(clamp(at.x - mean, -0.3, 0.3) + 0.022 * Math.sin(time * 1.3)),
      Math.exp(clamp(at.y - mean, -0.3, 0.3) - 0.022 * Math.sin(time * 1.3)),
      Math.exp(clamp(at.z - mean, -0.3, 0.3)),
    );

    // Two thoughts wander inside and light up in turn.
    for (let i = 0; i < CORES; i += 1) {
      const phase = time * (0.7 + 0.13 * i) + i * Math.PI;
      const beat = 0.5 + 0.5 * Math.sin(time * 1.55 + i * Math.PI);

      uCore.value[i].set(
        body.at.x + body.r * 0.4 * Math.sin(phase),
        body.at.y + body.r * 0.3 * Math.sin(phase * 1.31 + 0.8),
        body.at.z + body.r * 0.4 * Math.cos(phase),
        (0.4 + 0.75 * beat * beat + 0.45 * spark) * smooth(round * 1.4 - 0.3),
      );
    }

    uGlow.value = (0.2 + 0.1 * Math.sin(time * 1.55) + 0.2 * spark) * smooth(round * 1.3 - 0.3);

    const wink = shown === 'off'
      ? clamp((since - FAREWELL.wink) / (FAREWELL.end - FAREWELL.wink)) : 0;

    uWink.value.set(
      body.at.x - 0.05,
      body.at.y + 0.07,
      body.at.z + 0.1,
      Math.sin(Math.PI * wink ** 0.6) ** 2,
    );
  };

  /** A new part is in: the nearest droplet goes for it. */
  const serve = ({ landed }: WaitProps) => {
    let best: Droplet | null = null;
    let shortest = Infinity;

    for (const drop of droplets) {
      // One that has only begun to grow is the last choice.
      const way = drop.at.distanceTo(landed.current.at) + (drop.r > 0.04 ? 0 : 2);

      if (drop.mode === 'orbit' && way < shortest) {
        best = drop;
        shortest = way;
      }
    }

    if (best) {
      launch(best, landed.current.n);
    }
  };

  /** Reduced motion: the drops stand in their places, turn slowly and fade from phase to phase. */
  const pose = ({ phase }: WaitProps, dt: number) => {
    if (phase === 'off' && shown === 'off') {
      fade = 0;
      dry();

      return false;
    }

    fade = clamp(fade + (phase === shown && phase !== 'off' ? dt : -dt) / STILL.fade);

    if (phase !== shown && (fade === 0 || shown === 'off')) {
      fade = 0;
      enter(phase);
    }

    time += dt * 0.5;
    flow += dt * 0.5;
    turn += STILL.pace * dt;
    body.at.set(0, 0, 0);
    body.speed.set(0, 0, 0);
    body.r = shown === 'thinking' ? FULL : GONE;
    pull.much = 0;
    form.much = 0;
    spark = 0;
    uniforms.uMelt.value = MELT[shown];

    for (let i = 0; i < DROPLETS; i += 1) {
      const drop = droplets[i];

      if (shown === 'thinking') {
        const angle = turn + (i * Math.PI * 2) / STILL.company;

        drop.r = i < STILL.company ? 0.1 + 0.025 * i : GONE;
        goal.set(Math.cos(angle) * 0.8, Math.sin(angle + 0.5) * 0.42, Math.sin(angle) * 0.7);
      } else {
        drop.r = drop.size;
        slot(i, REST);
      }

      drop.at.copy(goal);
      drop.speed.set(0, 0, 0);
      drop.light = 0.6;
    }

    settle(dt);
    write();

    return shown !== 'off' && fade > 0;
  };

  return {
    /** Whether any splash is still running over the model. */
    splashing: () => splashing,
    /** Moves on by one frame; false when there is nothing to draw. */
    step: (props: WaitProps, tapped: boolean, delta: number) => {
      const { phase, landed, speed, still } = props;
      const dt = delta * speed;

      if (dt <= 0) {
        return shown !== 'off' || wet;
      }

      if (still) {
        served = landed.current.n;

        return pose(props, dt);
      }

      if (phase !== shown) {
        // Parts of the model before don't count.
        served = phase === 'thinking' ? landed.current.n : served;
        enter(phase);
      }

      if (shown === 'off' && wet && since > FAREWELL.end) {
        dry();
      }

      if (shown === 'off' && !wet) {
        return false;
      }

      since += dt;
      time += dt;
      flow += dt * (1 + spark);
      turn += ORBIT.pace * dt;
      spark = damp(spark, 0, 1.6, dt);
      fade = Math.min(1, fade + dt / STILL.fade);
      uniforms.uMelt.value = damp(uniforms.uMelt.value, MELT[shown], 3, dt);
      shape(dt);
      stir(props, tapped, stepBody(props, dt), dt);

      if (landed.current.n !== served) {
        served = landed.current.n;

        if (shown === 'building') {
          serve(props);
        }
      }

      for (let i = 0; i < DROPLETS; i += 1) {
        stepDroplet(droplets[i], i, props, dt);
      }

      settle(dt);
      write();

      return true;
    },
  };
};
