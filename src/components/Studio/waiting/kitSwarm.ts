import { Euler, MathUtils, Quaternion, Vector3 } from 'three';
import { damp } from '../../Hero/motion';
import { GROUND, IDEAS, SOLIDS, type Idea, type SolidName } from './kitShapes';
import type { WaitPhase, WaitProps } from './types';

const { clamp, lerp, smoothstep, degToRad } = MathUtils;

/** Three orbits, one inside the other: how wide, how steep towards the visitor, how far rolled. */
type Orbit = { radius: number; tilt: number; roll: number };

const ORBITS: Record<'thinking' | 'building', Orbit>[] = [
  {
    thinking: { radius: 0.74, tilt: 0.86, roll: 0.14 },
    building: { radius: 0.92, tilt: 0.78, roll: 0.1 },
  },
  {
    thinking: { radius: 0.88, tilt: 0.96, roll: 0.04 },
    building: { radius: 1, tilt: 0.88, roll: 0 },
  },
  {
    thinking: { radius: 1.02, tilt: 1.04, roll: -0.06 },
    building: { radius: 1.08, tilt: 0.98, roll: -0.1 },
  },
];
/** Radians per second, the same for all three: the solids stay spread out and never bunch up. */
const PACE = { thinking: 0.5, building: 0.4 };
/** The orbits' axes wander together, each a little behind the last: how far, radians per second. */
const PRECESSION = { tilt: 0.12, roll: 0.26, pace: 0.4, lag: 0.5 };
/** Size of a solid of the kit in orbit; smaller around a model, so they don't hide it. */
const GIRTH = { thinking: 0.205, building: 0.13 };
/** Nearer solids are bigger by more than the camera makes them: the stage looks deeper. */
const DEPTH = 0.45;

/** One after another out of the middle, seconds. */
const SPAWN = { delay: 0.06, step: 0.036 };
/** The rhythm of the ideas, seconds. `rest` is the pause between them. */
const RHYTHM = { first: 1.25, step: 0.085, land: 0.26, hold: 1.08, wobble: 0.5, rest: 0.32 };
/** From its orbit into the new part, seconds: gone just as the part has popped open. */
const DIVE = 0.34;
/** The swarm thins out as parts arrive: how many stay to the end, how fast the others go. */
const CROWD = { last: 7, parts: 14 };
/** However fast the parts come, no more solids dive at a time, and so many always stay in orbit. */
const DIVERS = { most: 3, spare: 4 };
/** The last lap: its speed, when the first and the last solid shrink away. */
const FAREWELL = { pace: 6.2, first: 0.4, last: 0.8 };

/** Reduced motion, at its own slower time: how long an idea stays, and how things fade. */
const CALM = { idea: 3.3, leave: 0.24, enter: 0.8, lamp: 0.7 };

/** How far the pointer reaches and how hard it pushes. */
const PUSH = { reach: 0.4, force: 34, spin: 46 };
/** Solids thrown or pushed out turn around this far above and below the middle. */
const CEILING = 0.92;
/** The orbits flatten from here on towards the top and the bottom, and never reach the text. */
const SQUEEZE = { knee: 0.62, room: 0.27 };
/**
 * Solids that pass in front keep below what stands in the middle, like a curtain held aside: how
 * low they go under an idea and under a model (`tall`: one that fills a narrow stage from top to
 * bottom), how far apart the orbits stay there, and how far to the sides that begins.
 */
const CURTAIN = { idea: -0.86, model: -0.92, tall: -1.24, step: 0.05, from: 1, to: 0.3 };
const SUBSTEP = 1 / 90;
/** Where the ring of light of a finished idea opens, and the lamp that backs the stage. */
const BEHIND = { ring: new Vector3(0, 0.06, -0.45), lamp: new Vector3(0, 0.04, -1) };
/** The lamp behind the stage: always a little on while Claude thinks, brighter with every piece. */
const LAMP = { size: 1.5, idle: 0.3, whole: 1 };
/** Size of the ideas as a whole. */
const SCALE = 1.22;

export type Flash = { at: Vector3; size: number; age: number; strength: number };

export type Solid = {
  name: SolidName;
  orbit: number;
  angle: number;
  /** 0…1, its place in every queue. */
  order: number;
  /** Its own small deviations, so that the orbits stay loose. */
  loose: Vector3;
  tumble: Vector3;
  girth: number;
  at: Vector3;
  turn: Quaternion;
  size: Vector3;
  swell: Vector3;
  /** Distance from its place and speed relative to it: its place may move as it likes. */
  off: Vector3;
  speed: Vector3;
  spin: Vector3;
  /** Its place in orbit and how fast that moves. */
  place: Vector3;
  flow: Vector3;
  /** On the stage. */
  out: boolean;
  /** Seconds until it may come out. */
  rest: number;
  /** How firmly the orbit holds it, 0…1. */
  grip: number;
  /** Its piece of the current idea, or −1. */
  piece: number;
  held: boolean;
  /** Progress of a dive into a new part, or −1. */
  dive: number;
  from: Vector3;
  push: Vector3;
  goal: Vector3;
};

export type Stage = Pick<WaitProps, 'phase'> & {
  landed: { n: number; at: Vector3; size: number };
  pointer: { x: number; y: number; active: boolean };
  /** How high the ground is that the model stands on. */
  ground: number;
  /** From the middle of the stage to the nearer side of the panel. */
  room: number;
  /** Where the camera is in the stage's space. */
  eye: Vector3;
};

/** A small seeded generator (mulberry32): every visitor gets the same good-looking swarm. */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);

  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const makeSolids = (): Solid[] => {
  const random = seeded(11);
  const either = (reach: number) => (random() * 2 - 1) * reach;
  const names = Object.keys(SOLIDS) as SolidName[];
  const perOrbit = names.length / ORBITS.length;

  return names.map((name, i) => {
    const orbit = i % ORBITS.length;
    const nth = Math.floor(i / ORBITS.length);

    return {
      name,
      orbit,
      angle: ((nth + orbit / ORBITS.length + either(0.06)) / perOrbit) * Math.PI * 2,
      order: ((i * 5) % names.length) / (names.length - 1),
      loose: new Vector3(either(0.05), either(0.05), random() * Math.PI * 2),
      tumble: new Vector3(either(1), either(1), either(0.7)).normalize().multiplyScalar(0.8),
      girth: 0.92 + random() * 0.24,
      at: new Vector3(),
      turn: new Quaternion().setFromEuler(new Euler(either(3), either(3), either(3))),
      size: new Vector3(),
      swell: new Vector3(),
      off: new Vector3(),
      speed: new Vector3(),
      spin: new Vector3(),
      place: new Vector3(),
      flow: new Vector3(),
      out: false,
      rest: Infinity,
      grip: 1,
      piece: -1,
      held: false,
      dive: -1,
      from: new Vector3(),
      push: new Vector3(),
      goal: new Vector3(),
    };
  });
};

/** A value on a spring. */
type Spring = { at: number; speed: number };

const pull = (spring: Spring, stiffness: number, friction: number, h: number) => {
  spring.speed += (-stiffness * spring.at - friction * spring.speed) * h;
  spring.at += spring.speed * h;
};

/**
 * The toy box: solids in orbit that click together into Claude's ideas, dive into the parts of the
 * model and part before the pointer. Everything hangs on springs and is measured from wherever it
 * is, so the phase may change at any moment. Nothing is allocated after the start.
 */
export const createSwarm = () => {
  const solids = makeSolids();
  const flashes: Flash[] = Array.from({ length: 6 }, () => (
    { at: new Vector3(), size: 0, age: Infinity, strength: 0 }
  ));
  const lamp: Flash = { at: BEHIND.lamp, size: LAMP.size, age: 0, strength: 0 };
  const orbits = ORBITS.map(({ thinking }) => ({ ...thinking }));

  let time = 0;
  let phase: WaitPhase = 'off';
  /** Seconds since the phase began. */
  let since = 0;
  /** How far the orbits have turned. */
  let turned = 0;
  /** 0: around the ideas, 1: around the model. */
  let wide = 0;
  /** How far the orbits stretch sideways, on wide panels further than the stage. */
  let spread = 1;
  /** 1 while something stands in the middle. */
  let focus = 0;
  /** How low solids go in front of the model: under what it stands on. */
  let sole = CURTAIN.model;
  /** The speed of the last lap. */
  let rush = 0;
  /** Nothing is on the stage. */
  let empty = false;
  let seen = 0;
  let arrived = 0;
  let due = false;
  let flashed = 0;
  /** On its way into the newest part, and the ring of light waiting there: both follow the part. */
  let bringer: Solid | null = null;
  let light: Flash | null = null;

  const breath: Spring = { at: 0, speed: 0 };
  const idea = {
    next: 0,
    is: IDEAS[0] as Idea,
    on: false,
    age: 0,
    /** Pieces that have clicked in so far. */
    landed: 0,
    wobbled: false,
    pause: RHYTHM.first,
    yaw: 0,
    leanX: { at: 0, speed: 0 } as Spring,
    leanZ: { at: 0, speed: 0 } as Spring,
    squash: { at: 0, speed: 0 } as Spring,
  };

  /** The frame an idea stands in. */
  const frame = new Quaternion();
  const bend = new Quaternion();
  const own = new Quaternion();
  const twist = new Quaternion();
  const goalTurn = new Quaternion();
  const euler = new Euler();
  const spot = new Vector3();
  const want = new Vector3();
  const force = new Vector3();
  const UP = new Vector3(0, 1, 0);

  const flash = (at: Vector3, size: number, strength: number, delay = 0) => {
    const next = flashes[flashed % flashes.length];

    flashed += 1;
    next.at.copy(at);
    next.size = size;
    next.strength = strength;
    next.age = -delay;

    return next;
  };

  /** A narrow stage is taller than ±1, and a model as wide as that hangs its near edge lower. */
  const soleOf = ({ ground, room }: Stage) => {
    const broad = smoothstep(room, 1.18, 1.3);

    return clamp(
      ground - lerp(0.26, 0.16, broad), lerp(CURTAIN.tall, CURTAIN.model, broad), CURTAIN.model,
    );
  };

  /** The widest orbit ends just inside the panel. */
  const spreadOf = ({ room }: Stage, most: number) =>
    clamp((room - 0.14) / lerp(1.06, 1.12, wide), 0.8, most);

  /** Where the solid belongs in its orbit right now. */
  const toOrbit = (solid: Solid, to: Vector3) => {
    const orbit = orbits[solid.orbit];
    const swing = time * PRECESSION.pace - solid.orbit * PRECESSION.lag;
    const tilt = orbit.tilt + PRECESSION.tilt * Math.sin(swing * 0.7);
    const roll = orbit.roll + PRECESSION.roll * Math.cos(swing);
    const angle = solid.angle + turned + 0.06 * Math.sin(time * 0.7 + solid.loose.z);
    const radius = orbit.radius * (1 + solid.loose.x + breath.at);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = solid.loose.y + 0.025 * Math.sin(time * 1.1 + solid.loose.z);
    const high = y * Math.cos(tilt) - z * Math.sin(tilt);

    to.set(
      (x * Math.cos(roll) - high * Math.sin(roll)) * spread,
      x * Math.sin(roll) + high * Math.cos(roll),
      y * Math.sin(tilt) + z * Math.cos(tilt),
    );

    const over = Math.abs(to.y) - SQUEEZE.knee;

    if (over > 0) {
      const { knee, room } = SQUEEZE;

      to.y = Math.sign(to.y) * (knee + room * (1 - Math.exp(-over / room)));
    }

    const inner = ORBITS.length - 1 - solid.orbit;
    const low = lerp(CURTAIN.idea, sole, wide) + inner * CURTAIN.step + solid.loose.y * 0.5;

    if (to.z > 0 && to.y > low) {
      const near = 1 - smoothstep(Math.abs(to.x), CURTAIN.to, CURTAIN.from);

      to.y = lerp(to.y, low, focus * near * smoothstep(to.z, 0, 0.3));
    }
  };

  /** Where the piece belongs in the idea, which stands, sways and gives like a wobbly tower. */
  const toIdea = (index: number, to: Vector3, turn: Quaternion) => {
    const { at, turn: angles } = idea.is.pieces[index];
    const height = (at[1] - GROUND) * SCALE;
    // It comes in from a little above its place.
    const drop = 0.2 * (1 - smoothstep(idea.age - index * RHYTHM.step, 0.05, RHYTHM.land));

    to.set(at[0] * SCALE, 0, at[2] * SCALE).applyAxisAngle(UP, idea.yaw);
    to.x += idea.leanX.at * height * height;
    to.z += idea.leanZ.at * height * height;
    to.y = GROUND * SCALE + height * (1 - idea.squash.at) + drop;
    to.applyQuaternion(frame);

    euler.set(2 * idea.leanZ.at * height, 0, -2 * idea.leanX.at * height);
    turn.copy(frame).multiply(bend.setFromEuler(euler));
    turn.multiply(own.setFromAxisAngle(UP, idea.yaw));

    if (angles) {
      euler.set(degToRad(angles[0]), degToRad(angles[1]), degToRad(angles[2]));
      turn.multiply(own.setFromEuler(euler));
    }
  };

  const sizeOf = ({ girth, place }: Solid) =>
    girth * lerp(GIRTH.thinking, GIRTH.building, wide) * (1 + DEPTH * place.z);

  const sizeInIdea = (solid: Solid, to: Vector3) => {
    const { size } = idea.is.pieces[solid.piece];

    if (typeof size === 'number') {
      to.setScalar(size * SCALE);
    } else {
      to.set(size[0], size[1], size[2]).multiplyScalar(SCALE);
    }
  };

  const begin = (next: WaitPhase) => {
    phase = next;
    since = 0;
    arrived = 0;
    idea.on = false;
    idea.pause = RHYTHM.first;

    // The model leaves: no more light for parts that were about to arrive, and what follows the
    // newest part lets go, or it would drag the light of the next ideas along.
    if (next === 'thinking') {
      light = null;
      bringer = null;
      flashes.forEach((one) => {
        one.age = one.age < 0 ? Infinity : one.age;
      });
    }

    solids.forEach((solid) => {
      // Those still here just go on.
      if (!solid.out && next !== 'off') {
        const turnToCome = SPAWN.delay + solid.order * SPAWN.step * solids.length;

        solid.rest = next === 'thinking' ? turnToCome : Math.min(solid.rest, turnToCome);
      }
    });
  };

  const startIdea = () => {
    idea.is = IDEAS[idea.next % IDEAS.length];
    idea.next += 1;
    idea.on = true;
    idea.age = 0;
    idea.landed = 0;
    idea.wobbled = false;
    // Alternately from the left and from the right, never flat from the front.
    idea.yaw = idea.next % 2 ? -0.72 : 0.72;

    solids.forEach((solid) => {
      solid.piece = solid.dive < 0
        ? idea.is.pieces.findIndex(piece => piece.solid === solid.name)
        : -1;
    });
  };

  /** Every piece that clicks in shakes the others a little; the last one lights the whole. */
  const think = (dt: number) => {
    const { pieces, spark, tilt = 0 } = idea.is;

    pull(idea.leanX, 95, 4.4, dt);
    pull(idea.leanZ, 95, 4.4, dt);
    pull(idea.squash, 280, 15, dt);

    if (!idea.on) {
      idea.pause -= dt;

      if (phase === 'thinking' && idea.pause <= 0) {
        startIdea();
      }

      return;
    }

    idea.age += dt;
    idea.yaw -= Math.sign(idea.yaw) * dt * 0.34;
    euler.set(0.2, 0, degToRad(tilt));
    frame.setFromEuler(euler);

    const whole = (pieces.length - 1) * RHYTHM.step + RHYTHM.land;

    if (idea.landed < pieces.length && idea.age > idea.landed * RHYTHM.step + RHYTHM.land) {
      const side = idea.landed % 2 ? 1 : -1;

      idea.landed += 1;
      idea.squash.speed += 1.1;
      idea.leanX.speed += side * 0.55;
      idea.leanZ.speed += 0.3;

      if (idea.landed === pieces.length) {
        breath.speed += 0.8;
        // A halo behind the idea, unless it is the kind that lights up itself.
        if (spark) {
          spot.set(spark[0], spark[1], spark[2]).applyQuaternion(frame);
          flash(spot, 0.62, 0.95);
        } else {
          flash(BEHIND.ring, 1.08, 0.6);
        }
      }
    }

    // Not convinced: it sways, ducks and flies apart.
    if (!idea.wobbled && idea.age > whole + RHYTHM.hold - RHYTHM.wobble) {
      idea.wobbled = true;
      idea.leanX.speed += idea.next % 2 ? 3.1 : -3.1;
    }

    if (idea.age > whole + RHYTHM.hold - 0.09) {
      idea.squash.speed += 26 * dt;
    }

    if (idea.age > whole + RHYTHM.hold) {
      idea.on = false;
      idea.pause = RHYTHM.rest;
      breath.speed += 1.1;
    }
  };

  /** The nearest free solid brings the new part. */
  const deliver = ({ landed: { at: target, size } }: Stage) => {
    let best: Solid | null = null;
    let shortest = Infinity;
    let free = 0;
    let diving = 0;

    for (const solid of solids) {
      const distance = solid.at.distanceToSquared(target);

      if (solid.dive >= 0) {
        diving += 1;
      } else if (solid.out) {
        free += 1;

        if (distance < shortest) {
          best = solid;
          shortest = distance;
        }
      }
    }

    if (diving >= DIVERS.most || free <= DIVERS.spare) {
      best = null;
    }

    if (best) {
      best.dive = 0;
      best.held = false;
      best.from.copy(best.at);
      best.push.copy(best.speed).add(best.flow).multiplyScalar(DIVE);
      best.goal.copy(target);
      // Nothing swells on the way, so this keeps the size it left with.
      best.swell.copy(best.size);
    }

    bringer = best;
    light = flash(target, clamp(size, 0.13, 0.28), 0.7, DIVE * 0.8);
  };

  /** Pushes a solid out of the pointer's way, and spins it. */
  const shove = (solid: Solid, stage: Stage, h: number) => {
    const { eye, pointer } = stage;
    const seenAt = eye.z / (eye.z - solid.at.z);
    const dx = eye.x + (solid.at.x - eye.x) * seenAt - pointer.x;
    const dy = eye.y + (solid.at.y - eye.y) * seenAt - pointer.y;
    const distance = Math.hypot(dx, dy);

    if (distance > PUSH.reach) {
      return;
    }

    const near = (1 - distance / PUSH.reach) * (solid.held ? 0.7 : 1);
    const hard = (near * PUSH.force * h) / Math.max(distance, 0.02);

    solid.speed.x += dx * hard;
    solid.speed.y += dy * hard;
    solid.speed.z -= near * 5 * h;
    solid.spin.x -= (dy / Math.max(distance, 0.02)) * near * PUSH.spin * h;
    solid.spin.y += (dx / Math.max(distance, 0.02)) * near * PUSH.spin * h;
  };

  /** Soft walls: nothing flies into the text below or off the panel. */
  const contain = ({ at, speed }: Solid, room: number, h: number) => {
    const floor = Math.max(CEILING, lerp(CEILING, 0.06 - sole, wide));
    const high = Math.abs(at.y) - (at.y < 0 ? floor : CEILING);
    const far = Math.abs(at.x) - Math.max(room - 0.1, 0.9);

    if (high > 0) {
      speed.y -= Math.sign(at.y) * high * 420 * h;
      speed.y *= Math.exp(-14 * h);
    }

    if (far > 0) {
      speed.x -= Math.sign(at.x) * far * 420 * h;
      speed.x *= Math.exp(-14 * h);
    }
  };

  /** Solids in orbit nudge each other aside instead of passing through one another. */
  const jostle = (dt: number) => {
    for (let i = 0; i < solids.length; i += 1) {
      const one = solids[i];

      for (let j = i + 1; j < solids.length && one.out && !one.held; j += 1) {
        const other = solids[j];
        const gap = (one.size.x + other.size.x) * 0.68;

        // Depth counts less: one right behind another looks like a clump, too.
        force.copy(one.at).sub(other.at);
        force.z *= 0.45;
        const distance = force.length();

        if (other.out && !other.held && distance < gap && distance > 0.001) {
          force.multiplyScalar(((gap - distance) / distance) * 90 * dt);
          one.speed.add(force);
          other.speed.sub(force);
        }
      }
    }
  };

  /** One solid, one frame: towards its place, its angle and its size, each on a spring. */
  const move = (solid: Solid, stage: Stage, dt: number) => {
    want.copy(solid.place);
    toOrbit(solid, solid.place);
    solid.flow.copy(solid.place).sub(want).divideScalar(dt);

    if (!solid.out) {
      solid.rest -= dt;

      const wanted = phase === 'thinking'
        || (phase === 'building' && (since < 1 || solid.order < crowd()));

      if (solid.rest > 0 || !wanted) {
        return;
      }

      solid.out = true;
      solid.grip = 0.25;
      solid.size.setScalar(0);
      solid.swell.setScalar(0);
      solid.spin.copy(solid.tumble).multiplyScalar(9);

      if (phase === 'thinking') {
        // Out of the middle, as if the old model fell to pieces.
        solid.at.copy(solid.place).multiplyScalar(0.16);
        solid.speed.copy(solid.place).multiplyScalar(2.6).sub(solid.flow);
      } else {
        solid.at.copy(solid.place);
        solid.speed.setScalar(0);
      }

      solid.off.copy(solid.at).sub(solid.place);
    }

    if (solid.dive >= 0) {
      const t = Math.min(1, solid.dive + dt / DIVE);
      const t2 = t * t;
      const t3 = t2 * t;

      solid.dive = t;
      // A Hermite curve: leaves as it was flying, arrives at speed.
      solid.at.copy(solid.from).multiplyScalar(2 * t3 - 3 * t2 + 1)
        .addScaledVector(solid.push, t3 - 2 * t2 + t)
        .addScaledVector(solid.goal, 3 * t2 - 2 * t3)
        .addScaledVector(force.copy(solid.goal).sub(solid.from), (t3 - t2) * 1.3);
      solid.size.copy(solid.swell).multiplyScalar(1 - t3);

      if (t === 1) {
        bringer = bringer === solid ? null : bringer;
        solid.dive = -1;
        solid.out = false;
        solid.rest = 1.2;
        solid.size.setScalar(0);
      }

      return;
    }

    const held = idea.on && solid.piece >= 0 && idea.age >= solid.piece * RHYTHM.step;
    const leaving = phase === 'off' && since > lerp(FAREWELL.first, FAREWELL.last, solid.order);

    if (held) {
      toIdea(solid.piece, spot, goalTurn);
    }

    if (held !== solid.held) {
      if (held) {
        solid.speed.add(solid.flow);
      } else {
        const kick = phase === 'off' ? 0.5 : 2.2;

        // Out of the idea, each its own way.
        force.copy(solid.at).setZ(solid.at.z + solid.loose.x * 3).normalize();
        force.x += solid.loose.x * 5;
        force.y += 0.25 + solid.loose.y * 4;
        solid.speed.addScaledVector(force, kick).sub(solid.flow);
        solid.spin.addScaledVector(solid.tumble, kick * 7);
        solid.grip = phase === 'off' ? 0.5 : 0;
      }

      solid.held = held;
      solid.off.copy(solid.at).sub(held ? spot : solid.place);
    }

    solid.grip = Math.min(1, solid.grip + dt * 1.25);

    const { grip } = solid;
    const stiffness = held ? 125 : 26 * grip;
    const friction = held ? 17.5 : 1.6 + 3.6 * grip;
    const steps = Math.ceil(dt / SUBSTEP);
    const h = dt / steps;

    if (held) {
      sizeInIdea(solid, want);
    } else {
      want.setScalar(leaving ? 0 : sizeOf(solid));
    }

    for (let i = 0; i < steps; i += 1) {
      if (stage.pointer.active) {
        shove(solid, stage, h);
      }

      contain(solid, stage.room, h);

      solid.speed.addScaledVector(solid.off, -stiffness * h);
      solid.speed.multiplyScalar(Math.exp(-friction * h));
      solid.off.addScaledVector(solid.speed, h);
      solid.at.copy(held ? spot : solid.place).add(solid.off);

      if (held) {
        // The shortest way round to its angle in the idea.
        own.copy(solid.turn).conjugate().premultiply(goalTurn);
        force.set(own.x, own.y, own.z).multiplyScalar(own.w < 0 ? -2 : 2);
        solid.spin.addScaledVector(force, 170 * h).multiplyScalar(Math.exp(-20 * h));
      } else {
        const ease = 1 - Math.exp(-1.7 * h);

        solid.spin.lerp(solid.tumble, ease);
      }

      const pace = solid.spin.length();

      if (pace > 0.0001) {
        twist.setFromAxisAngle(force.copy(solid.spin).divideScalar(pace), pace * h);
        solid.turn.premultiply(twist);
      }

      force.copy(want).sub(solid.size);
      solid.swell.addScaledVector(force, 170 * h);
      solid.swell.multiplyScalar(Math.exp(-(leaving ? 26 : 17) * h));
      solid.size.addScaledVector(solid.swell, h).clampScalar(0, 2);
    }

    solid.turn.normalize();

    if (leaving && solid.size.x < 0.006) {
      solid.out = false;
      solid.size.setScalar(0);
    }
  };

  /** The lamp comes up as an idea takes shape and goes down when it is dropped. */
  const glowOf = () => {
    if (phase !== 'thinking') {
      return 0;
    }

    return idea.on
      ? lerp(LAMP.idle, LAMP.whole, idea.landed / idea.is.pieces.length)
      : LAMP.idle;
  };

  /** Share of the solids that stay around the model. */
  const crowd = () => {
    const last = CROWD.last / solids.length;

    return last + (1 - last) * Math.exp(-arrived / CROWD.parts);
  };

  /** Reduced motion: which of its pictures is up, how long already, and how much of it shows. */
  let picture: WaitPhase = 'off';
  let shown = 0;
  let veil = 0;

  /**
   * Reduced motion: an idea with the swarm around it, now and then another one, or the small swarm
   * around the model. All only turn slowly, and one fades out before the next fades in. Returns the
   * opacity.
   */
  const calm = (stage: Stage, dt: number) => {
    time += dt;
    shown += dt;

    if (picture !== stage.phase || (picture === 'thinking' && shown > CALM.idea)) {
      veil = Math.max(0, veil - dt / CALM.leave);

      if (veil === 0) {
        picture = stage.phase;
        shown = 0;
        wide = picture === 'building' ? 1 : 0;

        if (picture === 'thinking') {
          startIdea();
          idea.age = Infinity;
        }
      }
    } else if (picture !== 'off') {
      veil = Math.min(1, veil + dt / CALM.enter);
    }

    lamp.strength = picture === 'thinking' ? veil * CALM.lamp : 0;

    if (picture === 'off') {
      return 0;
    }

    idea.yaw = -0.3 + Math.sin(time * 0.3) * 0.35;
    frame.setFromEuler(euler.set(0.2, 0, degToRad(idea.is.tilt ?? 0)));
    spread = spreadOf(stage, 1.1);
    focus = 1;
    sole = soleOf(stage);
    settleOrbits(dt * 0.3);

    for (const solid of solids) {
      if (picture === 'thinking' && solid.piece >= 0) {
        toIdea(solid.piece, solid.at, solid.turn);
        sizeInIdea(solid, solid.size);
      } else {
        toOrbit(solid, solid.place);
        solid.at.copy(solid.place);
        twist.setFromAxisAngle(force.copy(solid.tumble).normalize(), dt * 0.2);
        solid.turn.premultiply(twist).normalize();
        solid.size.setScalar(picture === 'building' && solid.order > 0.6 ? 0 : sizeOf(solid));
      }
    }

    return veil;
  };

  /** Turns the orbits and brings them to where the phase wants them. */
  const settleOrbits = (dt: number) => {
    turned += dt * (lerp(PACE.thinking, PACE.building, wide) + rush);

    for (let i = 0; i < orbits.length; i += 1) {
      const orbit = orbits[i];
      const { thinking, building } = ORBITS[i];

      orbit.radius = lerp(thinking.radius, building.radius, wide);
      orbit.tilt = lerp(thinking.tilt, building.tilt, wide);
      orbit.roll = lerp(thinking.roll, building.roll, wide);
    }
  };

  /** Returns false once there is nothing left to show. */
  const step = (stage: Stage, dt: number) => {
    const { landed } = stage;

    if (stage.phase !== phase) {
      begin(stage.phase);
    } else if (phase === 'off' && empty) {
      // Saved models play meanwhile; their parts are not for this kit.
      seen = landed.n;

      return false;
    }

    if (due) {
      // One frame later: only now the part's place is known.
      due = false;
      deliver(stage);
    }

    if (landed.n !== seen) {
      due = phase === 'building';
      arrived += 1;
      seen = landed.n;
    } else {
      bringer?.goal.copy(landed.at);

      if (light) {
        // In front of the part, or the part would hide it.
        force.copy(stage.eye).sub(landed.at).setLength(landed.size + 0.06);
        light.at.copy(landed.at).add(force);
      }
    }

    time += dt;
    since += dt;

    const building = phase === 'building' || (phase === 'off' && wide > 0.5);

    wide = damp(wide, building ? 1 : 0, 2.6, dt);
    rush = damp(rush, phase === 'off' ? FAREWELL.pace : 0, phase === 'off' ? 7 : 3, dt);
    spread = damp(spread, spreadOf(stage, lerp(1.1, 1.22, wide)), 4, dt);
    focus = damp(focus, idea.on || building ? 1 : 0, 3.2, dt);
    sole = damp(sole, soleOf(stage), 3, dt);
    pull(breath, 60, 9, dt);

    settleOrbits(dt);
    think(dt);
    lamp.strength = damp(lamp.strength, glowOf(), 4.5, dt);
    jostle(dt);

    let left = false;

    for (const solid of solids) {
      move(solid, stage, dt);
      left ||= solid.out;
    }

    for (const one of flashes) {
      one.age += dt;
      left ||= one.age < 1;
    }

    left ||= lamp.strength > 0.01;
    empty = !left;

    return left || phase !== 'off';
  };

  return { solids, flashes, lamp, step, calm };
};
