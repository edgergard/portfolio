import type { Matrix4 } from 'three';
import { damp } from '../../Hero/motion';
import { FORMS, formOf, ROWS, seeded, type Cloud } from './stardustForms';
import type { WaitPhase } from './types';

export const GRAINS = 4800;
/** One more point: the haze the dust floats in, drawn like a very big grain. */
const HAZE = GRAINS;

export const POINTS = GRAINS + 1;
/** Places on a new part for the grains that dive into it. */
export const SPARKS = 240;
/** How many parts can have grains on the way or still glowing at once, also when they pour in. */
const SLOTS = 24;

/** Seconds from one form to the next, and more for the first: the old model crumbles into it. */
const FORM = 2.5;
const FIRST = 0.9;
/** Under reduced motion, where time runs slower as well. */
const FORM_STILL = 2.8;
/** Radians per second; a form shows its best side this long after it was called. */
const TURN = 0.42;
const FRONT = 1.6;
/** Seen a little from above, like the model. */
const PITCH = 0.2;
/** How long the last grains wait before they follow the first ones, seconds. */
const WAVE = 0.42;
const LOOSEN = 0.5;
const CRUMBLE = 0.7;
/** Where the scene's lights come from: the white key light, and the pink one from behind. */
const LIGHT = { x: 0.409, y: 0.701, z: 0.584 };
const RIM = { x: -0.811, y: 0.324, z: -0.487 };

/** How far around the pointer the dust parts, how hard, and how much a stroke takes along. */
const FINGER = { reach: 0.34, push: 26, drag: 5.5, fastest: 5 };
/** A pointer that moves takes hold at once; one that rests lets the dust flow back over it. */
const STIR = { up: 14, down: 1.3, least: 0.05 };

/** The pace is how far its dust flies in a second; it goes round the same way as the forms turn. */
const RING = { tilt: 0.3, roll: -0.2, y: -0.12, pace: -0.55 };
/** The share of the ring that goes into each part, and what always stays for the next ones. */
const SHARE = 0.055;
const LEAST = 20;
const FLOOR = 0.42;
/** Half the arc a ribbon peels off from, radians, and how long after its head its tail sets off. */
const RIBBON = { arc: 0.95, delay: 0.26 };
/** The golden angle: each ribbon starts somewhere new on the ring. */
const GOLDEN = 2.39996;

/* What a grain is doing: waiting unseen, following its home, diving, glowing on a part, leaving. */
const OUT = 0;
const FOLLOW = 1;
const DIVE = 2;
const EMBER = 3;
const GONE = 4;

/* Homes besides the forms 0, 1, 2…: the ring, and the place in the model a grain comes from. */
const ORBIT = 254;
const MODEL = 255;

/** Soft light wraps around: from a surface's angle to it (cosine) to how bright it is, 0…1. */
const lit = (cosine: number) => (0.5 + 0.5 * cosine) ** 2;
/** The light from behind only catches what faces it. */
const kissed = (cosine: number) => (cosine > 0 ? cosine * cosine : 0);

export type DustInput = {
  phase: WaitPhase;
  /** From the model's space to the dust's. */
  frame: Matrix4;
  pointer: { x: number; y: number; active: boolean };
  still: boolean;
};

/**
 * The dust as plain numbers on springs: whatever the wait does next, every grain goes on from
 * where it is and as fast as it flies. One loop over typed arrays, nothing allocated per frame.
 */
export class Dust {
  /** x, y, z, how much light it catches (for the haze: its size) */
  readonly place = new Float32Array(POINTS * 4);
  /** opacity, sparkle, how loose it flies, 0 the model's colour … 1 its own */
  readonly look = new Float32Array(POINTS * 4);
  /** How much of the pink light from behind it catches. */
  readonly rim = new Float32Array(POINTS);
  /** The colour it had in the model. */
  readonly tint = new Float32Array(POINTS * 3);
  /** Seconds since the current form was called. */
  clock = 0;

  private readonly forms: Cloud[] = [];
  private readonly speed = new Float32Array(GRAINS * 3);
  private readonly doing = new Uint8Array(GRAINS);
  private readonly home = new Uint8Array(GRAINS);
  /** Seconds until it follows to the new home. */
  private readonly lag = new Float32Array(GRAINS);
  /** How firmly its home holds it, 0…1; above 1: put it there at once. */
  private readonly grip = new Float32Array(GRAINS);
  /** Following: below 0 it dives when this reaches 0. Out: below 0 it rests. Else its seconds. */
  private readonly age = new Float32Array(GRAINS);
  private readonly slot = new Uint8Array(GRAINS);
  /** Four random numbers of its own. */
  private readonly luck = new Float32Array(GRAINS * 4);
  private readonly angle = new Float32Array(GRAINS);
  /** Its orbit's radius and height over the ring. */
  private readonly orbit = new Float32Array(GRAINS * 2);
  /** Places on the parts that landed last, in the model's space, and which way they face. */
  private readonly skin = new Float32Array(SLOTS * SPARKS * 6);
  /** How brightly each of those parts lights up: a small one would drown in full sparks. */
  private readonly flash = new Float32Array(SLOTS);
  private readonly yaw = new Float32Array(FORMS.length);
  /** Each form's turn as cos and sin, and both lights as seen from the turned form. */
  private readonly pose = new Float32Array(FORMS.length * 8);
  private readonly ring = { ct: 1, st: 0, cr: 1, sr: 0 };
  /** Where the current grain should be, how fast that place moves, the light there. */
  private readonly aim = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, light: 0, rim: 0 };
  /** The pointer, how fast it goes, and how much it stirs the dust right now, 0…1. */
  private readonly finger = { x: 0, y: 0, vx: 0, vy: 0, stir: 0, active: false };
  private phase: WaitPhase = 'off';
  private still = false;
  private goal = 0;
  private next = 0;
  private time = 0;
  private spin = 0;
  private swirl = 1;
  private landings = 0;
  private breath = 1;

  constructor() {
    const { luck, angle, orbit } = this;
    const random = seeded(23);
    const row = GRAINS / ROWS;

    for (let i = 0; i < GRAINS; i += 1) {
      for (let k = 0; k < 4; k += 1) {
        luck[i * 4 + k] = random();
      }

      // Around the axis like its places in the forms, so a form opens straight out into the ring.
      angle[i] = (((i % row) + random()) / row) * Math.PI * 2 - Math.PI;
      // A bright band, a gap, and a wider one that thins out outwards.
      orbit[i * 2] = random() < 0.62 ? 0.9 + 0.07 * random() : 0.99 + 0.12 * random() ** 1.8;
      orbit[i * 2 + 1] = (random() + random() - 1) * 0.045;
    }
  }

  /** Gets one more form ready while nothing is on stage; all at once would stop the page. */
  prepare() {
    if (this.forms.length < FORMS.length) {
      this.have(this.forms.length);
    }
  }

  /** Forms are made in order, so there are no gaps before this one. */
  private have(which: number) {
    while (this.forms.length <= which) {
      this.forms.push(formOf(this.forms.length, GRAINS));
    }
  }

  /** The model on stage turns into dust; without one the dust gathers from the air. */
  crumble(model: (Cloud & { tint: Float32Array }) | null) {
    const { place, look, rim, speed, tint, doing, home, lag, grip, age, luck } = this;

    this.have(this.next);
    const { at } = this.forms[this.next];

    for (let i = 0; i < GRAINS; i += 1) {
      const p = i * 4;
      const v = i * 3;

      // What still flies from the last wait goes on from there.
      if (doing[i] !== OUT && look[p] > 0.05) {
        continue;
      }

      doing[i] = FOLLOW;
      home[i] = MODEL;
      grip[i] = 0;
      age[i] = 0;
      // The surface turns to dust while the parts shrink away under it.
      look[p] = 0;
      look[p + 1] = 0;
      look[p + 2] = 0;
      look[p + 3] = model ? 0 : 1;

      for (let k = 0; k < 3; k += 1) {
        speed[v + k] = 0;
        // Just above the surface, or it would hide half of the grains.
        place[p + k] = model
          ? model.at[v + k] + model.face[v + k] * 0.012
          : at[v + k] * (1.15 + luck[p] * 0.5);
        tint[v + k] = model ? model.tint[v + k] : 1;
      }

      place[p + 3] = model
        ? lit(model.face[v] * LIGHT.x + model.face[v + 1] * LIGHT.y + model.face[v + 2] * LIGHT.z)
        : 0.5;
      rim[i] = model
        ? kissed(model.face[v] * RIM.x + model.face[v + 1] * RIM.y + model.face[v + 2] * RIM.z)
        : 0;
      // Crumbles from the top right corner down.
      lag[i] = 0.12 + luck[p] * 0.22 + (model
        ? CRUMBLE * Math.max(0, Math.min(1, 0.5 - 0.42 * place[p + 1] - 0.22 * place[p]))
        : 0);
    }
  }

  /** A ribbon of dust peels off and dives into the part that has just landed. */
  dive({ at, face }: Cloud, size: number) {
    const { skin, doing, age, luck, angle, orbit } = this;
    const slot = this.landings % SLOTS;
    const from = this.landings * GOLDEN;
    let ready = 0;

    this.landings += 1;
    this.flash[slot] = Math.min(1, 0.45 + size * 1.8);

    for (let k = 0; k < SPARKS; k += 1) {
      const s = (slot * SPARKS + k) * 6;

      for (let axis = 0; axis < 3; axis += 1) {
        skin[s + axis] = at[k * 3 + axis];
        skin[s + 3 + axis] = face[k * 3 + axis];
      }
    }

    for (let i = 0; i < GRAINS; i += 1) {
      ready += doing[i] === FOLLOW && age[i] === 0 ? 1 : 0;
    }

    // Small parts take less. Not every grain on the arc goes: the ring thins out, it doesn't tear.
    const share = SHARE * Math.max(0.3, Math.min(1, size * 2));
    const chance = Math.max(LEAST / (ready + 1), share) * (Math.PI / RIBBON.arc);

    for (let i = 0; i < GRAINS; i += 1) {
      if (doing[i] !== FOLLOW || age[i] !== 0) {
        continue;
      }

      const turns = (angle[i] + this.spin / orbit[i * 2] - from) / (Math.PI * 2);
      const off = (turns - Math.round(turns)) * Math.PI * 2;

      if (
        Math.abs(off) < RIBBON.arc
        && (luck[i * 4 + 2] * 7.13 + this.landings * 0.618) % 1 < chance
      ) {
        this.slot[i] = slot;
        age[i] = -0.02 - RIBBON.delay * (0.5 + off / RIBBON.arc / 2) - luck[i * 4] * 0.08;
      }
    }
  }

  /** Moves everything on by `dt` seconds; false once there is nothing left to see. */
  step(dt: number, input: DustInput) {
    this.time += dt;
    this.spin += dt * RING.pace;
    this.breath = 1 + 0.022 * Math.sin(this.time * 1.5);

    if (input.phase !== this.phase || input.still !== this.still) {
      this.change(input);
    }

    this.turn(dt, input);
    this.touch(dt, input);
    this.glow(dt);

    return this.move(dt, input);
  }

  private change({ phase, still }: DustInput) {
    const fresh = this.phase === 'off';

    this.phase = phase;
    this.still = still;

    if (phase === 'thinking') {
      this.clock = fresh && !still ? -FIRST : 0;
      this.call(still);
    } else if (phase === 'building') {
      // From where the form is in its turn, so it opens evenly to all sides.
      this.spin = still || this.goal === ORBIT ? this.spin : -this.yaw[this.goal];
      this.goal = ORBIT;
      this.release(LOOSEN, still);
    } else if (!still) {
      this.burst();
    }
  }

  /** The next form in line, turned so that it faces the visitor once it is complete. */
  private call(still: boolean) {
    this.goal = this.next;
    this.next = (this.next + 1) % FORMS.length;
    this.have(this.goal);
    this.yaw[this.goal] = -TURN * (FRONT - Math.min(0, this.clock));
    this.swirl = -this.swirl;
    this.release(WAVE, still);
  }

  /** Grains leave for the new goal in a wave: downwards, upwards or around, in turns. */
  private release(wave: number, still: boolean) {
    const { doing, home, lag, age, luck, goal } = this;
    const row = GRAINS / ROWS;
    const around = goal === ORBIT || goal % 3 === 2;

    for (let i = 0; i < GRAINS; i += 1) {
      if (doing[i] === GONE) {
        doing[i] = FOLLOW;
      }

      if (doing[i] !== FOLLOW) {
        continue;
      }

      age[i] = 0;

      // Grains of a model that is still crumbling have a wave of their own.
      if (home[i] !== MODEL || lag[i] <= 0) {
        const height = i / GRAINS;
        const order = around
          ? Math.abs(((i % row) / row) * 2 - 1)
          : goal % 3 ? height : 1 - height;

        lag[i] = (still ? 2 : 1) * wave * (0.01 + order * 0.75 + luck[i * 4 + 1] * 0.45);
      }
    }
  }

  /** The rest of the dust lifts off outwards and goes out. */
  private burst() {
    const { doing, place, look, speed, luck, age, lag } = this;

    for (let i = 0; i < GRAINS; i += 1) {
      if (doing[i] !== FOLLOW && doing[i] !== DIVE) {
        continue;
      }

      const p = i * 4;
      const v = i * 3;

      doing[i] = GONE;
      age[i] = 0;
      lag[i] = 0;

      const far = Math.hypot(place[p], place[p + 1], place[p + 2]) + 0.05;
      const push = (0.5 + luck[p + 1] * 1.3) / far;

      speed[v] += place[p] * push;
      // Rather up than down, where the conversation is.
      speed[v + 1] += place[p + 1] * push * 0.7 + 0.25;
      speed[v + 2] += place[p + 2] * push;

      // A last sparkle, but not in front of the model, which is the point now.
      if (luck[p + 2] > 0.8 && (place[p + 2] < 0 || Math.abs(place[p]) > 0.8)) {
        look[p + 1] = Math.max(look[p + 1], 0.6);
      }
    }
  }

  /** Turns the forms and the ring, and calls the next form when it is time. */
  private turn(dt: number, { still }: DustInput) {
    const { yaw, pose, ring, time } = this;

    this.clock += dt;

    if (this.phase === 'thinking' && this.clock > (still ? FORM_STILL : FORM)) {
      this.clock = 0;
      this.call(still);
    }

    // The lights tilted back by the pitch, then by each form's own turn.
    const up = LIGHT.y * Math.cos(PITCH) + LIGHT.z * Math.sin(PITCH);
    const front = LIGHT.z * Math.cos(PITCH) - LIGHT.y * Math.sin(PITCH);
    const rimUp = RIM.y * Math.cos(PITCH) + RIM.z * Math.sin(PITCH);
    const rimFront = RIM.z * Math.cos(PITCH) - RIM.y * Math.sin(PITCH);

    for (let f = 0; f < yaw.length; f += 1) {
      yaw[f] += TURN * dt;
      const c = Math.cos(yaw[f]);
      const s = Math.sin(yaw[f]);

      pose[f * 8] = c;
      pose[f * 8 + 1] = s;
      pose[f * 8 + 2] = LIGHT.x * c - front * s;
      pose[f * 8 + 3] = up;
      pose[f * 8 + 4] = LIGHT.x * s + front * c;
      pose[f * 8 + 5] = RIM.x * c - rimFront * s;
      pose[f * 8 + 6] = rimUp;
      pose[f * 8 + 7] = RIM.x * s + rimFront * c;
    }

    // The ring wobbles slowly, like a coin that never falls.
    const tilt = RING.tilt + 0.07 * Math.sin(time * 0.41);
    const roll = RING.roll + 0.09 * Math.sin(time * 0.29 + 1);

    ring.ct = Math.cos(tilt);
    ring.st = Math.sin(tilt);
    ring.cr = Math.cos(roll);
    ring.sr = Math.sin(roll);
  }

  private touch(dt: number, { pointer }: DustInput) {
    const { finger } = this;
    // A coarse clock can give two frames the same time: there is no speed then.
    const moving = finger.active && pointer.active && dt > 0;
    const vx = moving ? (pointer.x - finger.x) / dt : 0;
    const vy = moving ? (pointer.y - finger.y) / dt : 0;
    const slower = Math.min(1, FINGER.fastest / (Math.hypot(vx, vy) + 0.001));

    // The pointer reports in steps; its stroke is smooth.
    finger.vx = damp(finger.vx, vx * slower, 18, dt);
    finger.vy = damp(finger.vy, vy * slower, 18, dt);
    const stirs = Math.hypot(vx, vy) > STIR.least;

    finger.stir = damp(finger.stir, stirs ? 1 : 0, stirs ? STIR.up : STIR.down, dt);
    finger.x = pointer.x;
    finger.y = pointer.y;
    finger.active = pointer.active;
  }

  /** The haze: light caught in the finest dust, only while there is no model it could dull. */
  private glow(dt: number) {
    const { place, look, phase } = this;
    const h = HAZE * 4;

    place[h + 2] = -0.4;
    place[h + 3] = 1.9 * this.breath;
    look[h] = damp(look[h], phase === 'thinking' ? 0.42 : 0, phase === 'off' ? 4 : 1.6, dt);
  }

  private aimAtRing(i: number) {
    const { aim, ring, breath } = this;
    const r = this.orbit[i * 2];
    const a = this.angle[i] + this.spin / r;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const x = r * breath * c;
    const flat = r * breath * s;
    const h = this.orbit[i * 2 + 1] + 0.035 * Math.sin(a * 2 + this.time * 0.7);
    const y = h * ring.ct - flat * ring.st;

    aim.x = x * ring.cr - y * ring.sr;
    aim.y = x * ring.sr + y * ring.cr + RING.y;
    aim.z = h * ring.st + flat * ring.ct;
    aim.vx = RING.pace * (c * ring.st * ring.sr - s * ring.cr);
    aim.vy = RING.pace * (-s * ring.sr - c * ring.st * ring.cr);
    aim.vz = RING.pace * c * ring.ct;
    aim.light = 0.45 + 0.3 * c + 0.4 * this.luck[i * 4 + 1];
    aim.rim = kissed(-c) * 0.7;
  }

  private aimAtForm(i: number, which: number) {
    const { aim, pose, luck } = this;
    const { at, face } = this.forms[which];
    const g = which * 8;
    const v = i * 3;
    const c = pose[g];
    const s = pose[g + 1];
    const cp = Math.cos(PITCH);
    const sp = Math.sin(PITCH);
    // A few grains float around the form instead of on it.
    const far = this.breath * (luck[i * 4 + 2] > 0.93 ? 1.08 + 0.4 * luck[i * 4 + 3] : 1);
    const x = (at[v] * c + at[v + 2] * s) * far;
    const y = at[v + 1] * far;
    const z = (at[v + 2] * c - at[v] * s) * far;

    aim.x = x;
    aim.y = y * cp - z * sp;
    aim.z = y * sp + z * cp;
    aim.vx = z * TURN;
    aim.vy = x * TURN * sp;
    aim.vz = -x * TURN * cp;
    aim.light = lit(face[v] * pose[g + 2] + face[v + 1] * pose[g + 3] + face[v + 2] * pose[g + 4]);
    aim.rim = kissed(face[v] * pose[g + 5] + face[v + 1] * pose[g + 6] + face[v + 2] * pose[g + 7]);
  }

  /** Its place on the part it lights up, lifted off by `out`. */
  private aimAtPart(i: number, out: number, { elements: m }: Matrix4) {
    const { aim, skin } = this;
    const s = (this.slot[i] * SPARKS + (i % SPARKS)) * 6;
    const x = skin[s] + skin[s + 3] * out;
    const y = skin[s + 1] + skin[s + 4] * out;
    const z = skin[s + 2] + skin[s + 5] * out;

    aim.x = m[0] * x + m[4] * y + m[8] * z + m[12];
    aim.y = m[1] * x + m[5] * y + m[9] * z + m[13];
    aim.z = m[2] * x + m[6] * y + m[10] * z + m[14];
    aim.vx = 0;
    aim.vy = 0;
    aim.vz = 0;
    aim.light = 1;
    aim.rim = 0;
  }

  /** It has reached its part and flashes there; its glow fades from here on. */
  private ignite(i: number) {
    this.doing[i] = EMBER;
    this.age[i] = 0;
    this.look[i * 4 + 1] = (0.7 + 0.3 * this.luck[i * 4 + 2]) * this.flash[this.slot[i]];
  }

  private move(dt: number, { pointer, frame, still }: DustInput) {
    const { place, look, rim, speed, doing, home, lag, grip, age, luck, aim, finger, swirl } = this;
    const leaving = this.phase === 'off';
    const appear = 1 - Math.exp(-(still ? 4.5 : 7) * dt);
    const relight = 1 - Math.exp(-7 * dt);
    let flying = 0;
    let ready = 0;

    for (let i = 0; i < GRAINS; i += 1) {
      const p = i * 4;
      const v = i * 3;

      if (doing[i] === OUT) {
        continue;
      }

      flying += 1;

      if (doing[i] === GONE) {
        const drag = 1 / (1 + 1.9 * dt);

        speed[v] *= drag;
        speed[v + 1] *= drag;
        speed[v + 2] *= drag;
        place[p] += speed[v] * dt;
        place[p + 1] += speed[v + 1] * dt;
        place[p + 2] += speed[v + 2] * dt;
        look[p] = Math.max(0, look[p] - dt * (0.9 + 1.2 * luck[p + 1]));
        look[p + 1] /= 1 + 3 * dt;
        look[p + 2] += (1 - look[p + 2]) * appear;

        if (look[p] === 0) {
          doing[i] = OUT;
        }

        continue;
      }

      if (doing[i] === EMBER) {
        age[i] += dt;
        this.aimAtPart(i, 0.03 + (0.1 + 0.25 * luck[p]) * age[i], frame);
        place[p] = aim.x;
        place[p + 1] = aim.y;
        place[p + 2] = aim.z;
        look[p + 1] /= 1 + (still ? 1.8 : 3.4) * dt;
        look[p] = Math.min(1, look[p + 1] * 2.2, still ? age[i] * 2 : 1);

        if (look[p + 1] < 0.04) {
          look[p] = 0;
          doing[i] = OUT;
          age[i] = -1 - 2.5 * luck[p + 1];
        }

        continue;
      }

      const diving = doing[i] === DIVE && !still;
      let pull = 5.2 + 2.6 * luck[p + 3];
      let bend = 0;

      if (diving) {
        age[i] += dt;
        const t = age[i] / (0.5 + 0.18 * luck[p + 3]);

        // Let go gently, then faster and faster into its place.
        pull = 2.4 + 19 * t * t;
        this.aimAtPart(i, 0.03, frame);
        look[p + 1] = Math.max(look[p + 1], t * t * 0.5);

        if (t >= 1) {
          this.ignite(i);
        }
      } else {
        ready += 1;

        if (age[i] < 0) {
          age[i] += dt;

          if (age[i] >= 0) {
            age[i] = 0;
            doing[i] = DIVE;
          }
        }

        if (lag[i] > 0) {
          lag[i] -= dt;

          if (lag[i] <= 0) {
            // Under reduced motion it goes out here and comes up there.
            grip[i] = still ? -1 : 0.02;
            home[i] = still ? home[i] : this.goal;
            // Off with a turn around the axis and a breath outwards.
            const whirl = (0.8 + 2.2 * luck[p] * luck[p]) * swirl;

            speed[v] += place[p + 2] * whirl + place[p] * 0.9;
            speed[v + 1] += (luck[p + 1] - 0.45) * 0.9;
            speed[v + 2] += place[p + 2] * 0.9 - place[p] * whirl;
          }
        } else if (grip[i] < 0 && look[p] < 0.03) {
          grip[i] = 2;
          home[i] = this.goal;
        }

        if (home[i] === ORBIT) {
          this.aimAtRing(i);
        } else if (home[i] !== MODEL) {
          this.aimAtForm(i, home[i]);
        }
      }

      if (still) {
        // Nothing flies: it goes out where it is and comes up where it belongs.
        const out = leaving || grip[i] < 0 || doing[i] === DIVE || home[i] === MODEL;

        look[p] += ((out ? 0 : 1) - look[p]) * appear;

        if (out && look[p] < 0.03) {
          if (leaving) {
            look[p] = 0;
            doing[i] = OUT;
            age[i] = 0;
          } else if (doing[i] === DIVE) {
            this.ignite(i);
          }
        }
      }

      if (!diving && home[i] === MODEL) {
        // Not its turn yet: it hangs where the model was, and grinds finer meanwhile.
        if (!still) {
          look[p] += (1 - look[p]) * appear;
          look[p + 3] = Math.max(look[p + 3], Math.min(0.45, look[p + 3] + dt * 0.7));
        }

        continue;
      }

      if (still || grip[i] > 1) {
        place[p] = aim.x;
        place[p + 1] = aim.y;
        place[p + 2] = aim.z;
        place[p + 3] = aim.light;
        rim[i] = aim.rim;
        speed[v] = aim.vx;
        speed[v + 1] = aim.vy;
        speed[v + 2] = aim.vz;
        grip[i] = Math.min(1, grip[i]);
        look[p + 2] = 0;
        look[p + 3] = 1;

        continue;
      }

      if (!diving) {
        pull *= 0.25 + 0.75 * grip[i];
        // On the way it turns aside, so streams wind instead of running straight.
        bend = pull * pull * (1 - grip[i]) * 1.1 * swirl;
      }

      const dx = aim.x - place[p];
      const dy = aim.y - place[p + 1];
      const dz = aim.z - place[p + 2];
      const k = pull * pull;
      let ax = k * dx + bend * dz;
      let ay = k * dy;
      const az = k * dz - bend * dx;

      if (finger.stir > 0.01 && pointer.active && !diving) {
        const px = place[p] - pointer.x;
        const py = place[p + 1] - pointer.y;
        const d = Math.sqrt(px * px + py * py) + 0.001;
        // Its own reach for every grain, so the edge is loose like sand.
        const w = finger.stir * (1 - d / (FINGER.reach * (0.65 + 0.5 * luck[p])));

        if (w > 0) {
          ax += w * ((px / d) * FINGER.push + finger.vx * FINGER.drag);
          ay += w * ((py / d) * FINGER.push + finger.vy * FINGER.drag);
          // Let go, it flows back slowly.
          grip[i] = Math.min(grip[i], 1 - w * 0.7);
        }
      }

      const hold = 1 / (1 + 1.7 * pull * dt);

      speed[v] = aim.vx + (speed[v] + ax * dt - aim.vx) * hold;
      speed[v + 1] = aim.vy + (speed[v + 1] + ay * dt - aim.vy) * hold;
      speed[v + 2] = aim.vz + (speed[v + 2] + az * dt - aim.vz) * hold;
      place[p] += speed[v] * dt;
      place[p + 1] += speed[v + 1] * dt;
      place[p + 2] += speed[v + 2] * dt;
      place[p + 3] += (aim.light - place[p + 3]) * relight;
      rim[i] += (aim.rim - rim[i]) * relight;
      grip[i] = Math.min(1, grip[i] + dt * 1.05);
      look[p + 3] = Math.min(1, look[p + 3] + dt * 1.1);

      if (!diving) {
        look[p] += (1 - look[p]) * appear;
        look[p + 1] /= 1 + 3 * dt;
      }

      look[p + 2] += ((diving ? 0 : 1 - grip[i]) - look[p + 2]) * appear;
    }

    // The ring never runs empty: some of what went into the model comes back as fresh dust.
    if (this.phase === 'building' && ready < GRAINS * FLOOR) {
      this.refill(dt);
    }

    return flying > 0 || this.phase !== 'off';
  }

  private refill(dt: number) {
    const { doing, age, home, grip, look, lag } = this;

    for (let i = 0; i < GRAINS; i += 1) {
      if (doing[i] === OUT) {
        age[i] = Math.min(0, age[i] + dt);

        if (age[i] === 0) {
          doing[i] = FOLLOW;
          home[i] = ORBIT;
          grip[i] = 2;
          lag[i] = 0;
          look[i * 4] = 0;
        }
      }
    }
  }
}
