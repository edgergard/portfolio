#!/usr/bin/env node
/**
 * Dev-only tool (never imported by the app): records a short muted loop of a live web demo.
 *
 *   node scripts/record-demo.mjs <url> <out-basename> [--seconds 10] [--script <steps.json>]
 *                                [--out-dir public/videos] [--chrome <path>] [--max-mb 3] [--poster]
 *                                [--fps 60] [--size 1280x800] [--scale 1]
 *
 * A mobile app is recorded from its web build at the size of a phone: --size 440x956 --scale 1.5
 * (page pixels, then video pixels for each of them).
 *
 * Launches headless Chrome over CDP at --size and renders the scripted interaction frame by
 * frame on Chrome's virtual clock: before every frame the page's time (timers, rAF, CSS
 * animations) advances by exactly 1/fps s, the input for that frame (mouse position, scroll
 * offset, typed character) is applied, and the frame is captured with Page.captureScreenshot.
 * Every video frame is therefore a distinct, evenly spaced frame however slow the machine or the
 * screenshot is, so scrolling and hover transitions play back without dropped or repeated frames.
 * (The previous version sampled Page.startScreencast in real time; headless Chrome delivered it
 * at ~10-15 fps and the gaps were filled by repeating frames, which looked like stutter.)
 *
 * Frames are encoded with ffmpeg-static to <out-dir>/<out-basename>.webm (VP9) and .mp4 (H.264,
 * faststart), no audio. If a file comes out above --max-mb it is re-encoded at a higher CRF.
 * The loop lasts until the steps finish, padded with still frames up to --seconds.
 *
 * steps.json is either an array of steps, or { "before": [...], "steps": [...], "clock": "js" } where
 * "clock": "js" swaps Chrome's virtual time for an in-page clock (see PAGE_CLOCK) and "before"
 * runs ahead of the recording (e.g. waiting for a slow API). Step shapes:
 *   { "wait": 800 }                                  pause (ms)
 *   { "waitFor": "css", "timeout": 30000 }           wait until a selector exists
 *     (add "offClock": true to wait in real time without recording: a cut instead of a stall)
 *   { "scroll": 600, "ms": 1200 }                    wheel-scroll by N px (negative = up)
 *   { "scrollTo": "css", "ms": 1200 }                wheel-scroll until the element is centred
 *   { "hover": "css", "ms": 500 }                    glide the mouse onto the element
 *   { "click": "css" }                               glide + click
 *   { "drag": "css", "dx": 260, "dy": 0, "ms": 400 } press, pull by dx/dy px and let go (a swipe)
 *     (hover/click/drag/scrollTo also take "nth": 2 and "text": "°C" to pick among matches)
 *   { "type": "text", "delay": 90 }                  type into the focused element
 *   { "key": "Enter" }                               press a key
 *   { "eval": "js expression" }                      run JS in the page
 *   { "goto": "url" }                                navigate (recording continues)
 */
import { spawn, execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';

const run = promisify(execFile);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args.splice(i, 2)[1] : fallback;
};
const seconds = Number(flag('seconds', '10'));
const FPS = Number(flag('fps', '60'));
const [W, H] = flag('size', '1280x800').split('x').map(Number);
const SCALE = Number(flag('scale', '1'));
const scriptPath = flag('script', '');
const outDir = flag('out-dir', 'public/videos');
const maxBytes = Number(flag('max-mb', '3')) * 1024 * 1024;
const wantPoster = args.includes('--poster') && Boolean(args.splice(args.indexOf('--poster'), 1));
const chromePath = flag('chrome', process.env.CHROME_PATH || defaultChrome());
const [url, base] = args;

if (!url || !base) {
  console.error('usage: node scripts/record-demo.mjs <url> <out-basename> [--seconds 10] [--script <steps.json>]');
  process.exit(1);
}

function defaultChrome() {
  if (process.platform === 'win32') return 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  if (process.platform === 'darwin') return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  return 'google-chrome';
}

const loadSteps = () => {
  if (!scriptPath) return { before: [], steps: [{ wait: 1500 }, { scroll: 900, ms: 3000 }, { wait: 1500 }, { scroll: -900, ms: 2500 }] };
  const json = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
  return Array.isArray(json)
    ? { before: [], steps: json }
    : { before: json.before ?? [], steps: json.steps ?? [], clock: json.clock };
};

/** Milliseconds of page time -> whole frames (at least one for any non-zero duration). */
const framesFor = ms => (ms > 0 ? Math.max(1, Math.round((ms * FPS) / 1000)) : 0);

// ---- Chrome + CDP ---------------------------------------------------------------------------

const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'record-demo-'));
const port = 9500 + Math.floor(Math.random() * 400);
const chrome = spawn(chromePath, [
  '--headless=new', '--hide-scrollbars', '--no-first-run', '--disable-extensions', '--mute-audio',
  // Each wheel event then moves the page at once; the eased per-frame deltas below do the smoothing.
  '--disable-smooth-scrolling',
  // Paint holding keeps the old page until the new one paints, on a timer the paused clock never fires.
  '--disable-features=PaintHolding',
  `--user-data-dir=${udd}`, `--remote-debugging-port=${port}`, `--window-size=${W},${H}`, 'about:blank',
], { stdio: 'ignore' });

let target;
for (let i = 0; i < 75 && !target; i++) {
  await sleep(200);
  try {
    target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
  } catch { /* not up yet */ }
}
if (!target) throw new Error(`Chrome did not expose a page target (is ${chromePath} correct?)`);

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', j); });

let nextId = 0;
const pending = new Map();
const listeners = new Map();

ws.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    const { resolve, reject } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? reject(new Error(`${m.error.message}`)) : resolve(m.result);
  }
  if (m.method && listeners.has(m.method)) {
    for (const fn of listeners.get(m.method).splice(0)) fn(m.params);
  }
});

/** Real-time limit for one CDP call on the frame clock before the clock is nudged (see call()). */
const CALL_TIMEOUT_MS = 8000;

class CallTimeout extends Error {}

const send = (method, params = {}, timeout = 0) =>
  new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
    if (timeout) {
      setTimeout(() => {
        if (!pending.has(id)) return;
        pending.delete(id);
        reject(new CallTimeout(`${method} got no reply in ${timeout} ms`));
      }, timeout);
    }
  });

let nudges = 0;

/**
 * send() for calls made while the virtual clock is paused. Right after an SPA route change Chrome
 * can hold a reply (a screenshot, an evaluate, an input event) until the page gets more time, and
 * a paused clock never gives it any. On a timeout this lets the clock run freely for a moment of
 * real time, pauses it again and retries; it gives up after three tries with the method's name.
 */
const call = async (method, params = {}) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await send(method, params, CALL_TIMEOUT_MS);
    } catch (e) {
      if (!(e instanceof CallTimeout) || attempt >= 3) throw e;
      nudges++;
      console.log(`  ! ${e.message}; letting the clock run and retrying (${attempt})`);
      await send('Emulation.setVirtualTimePolicy', { policy: 'advance' }, CALL_TIMEOUT_MS).catch(() => {});
      await sleep(400);
      await send('Emulation.setVirtualTimePolicy', { policy: 'pause' }, CALL_TIMEOUT_MS).catch(() => {});
    }
  }
};

const once = method => new Promise(resolve => {
  if (!listeners.has(method)) listeners.set(method, []);
  listeners.get(method).push(resolve);
});

const evaluate = async expression => {
  const r = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(`eval failed: ${r.exceptionDetails.exception?.description ?? expression}`);
  return r.result?.value;
};

const shutdown = async () => {
  try { ws.close(); } catch { /* already closed */ }
  chrome.kill();
  await sleep(400);
  try { fs.rmSync(udd, { recursive: true, force: true }); } catch { /* Chrome may hold files briefly */ }
};

// ---- Frame clock ----------------------------------------------------------------------------

let frameDir = '';
let frameCount = 0;
let stalls = 0;
let forceUntil = 0;

/** Real-time limit for one frame's virtual-time budget before the clock is forced on. */
const FRAME_STALL_MS = 5000;

/**
 * "js" clock (steps.json "clock": "js"): instead of Chrome's virtual time, a script installed
 * before any page code replaces timers, requestAnimationFrame, performance.now/Date.now and steps
 * CSS/Web Animations itself. In "auto" mode it follows real time (page load, "before" steps,
 * offClock waits); while recording, each frame advances it by exactly 1/fps s. Chrome's own
 * scheduling, network and workers stay real, so pages that stall on the virtual clock (a WebGL
 * scene that waits for its assets after a full navigation) keep working.
 */
const PAGE_CLOCK = `(() => {
  if (window.__rec) return;
  const real = {
    setTimeout: window.setTimeout.bind(window), raf: window.requestAnimationFrame.bind(window),
    perfNow: performance.now.bind(performance), dateNow: Date.now,
  };
  const t0 = real.perfNow();
  const d0 = real.dateNow();
  let now = 0;
  let auto = true;
  let lastReal = t0;
  let nextId = 1;
  const timers = new Map();
  let rafs = new Map();
  const ours = new WeakSet();

  performance.now = () => t0 + now;
  Date.now = () => Math.floor(d0 + now);
  const RealDate = Date;
  window.Date = new Proxy(RealDate, {
    construct: (target, args) => (args.length ? new target(...args) : new target(d0 + now)),
    apply: () => new RealDate(d0 + now).toString(),
  });

  const add = (fn, ms, args, every) => {
    const id = nextId++;
    const delay = Math.max(0, Number(ms) || 0);
    timers.set(id, { at: now + delay, fn, args, every: every ? Math.max(1, delay) : 0 });
    return id;
  };
  const call = (fn, args) => {
    try { typeof fn === 'function' ? fn(...args) : (0, eval)(String(fn)); }
    catch (e) { real.setTimeout(() => { throw e; }); }
  };
  window.setTimeout = (fn, ms, ...args) => add(fn, ms, args, false);
  window.setInterval = (fn, ms, ...args) => add(fn, ms, args, true);
  window.clearTimeout = window.clearInterval = id => { timers.delete(id); };
  window.requestAnimationFrame = fn => { const id = nextId++; rafs.set(id, fn); return id; };
  window.cancelAnimationFrame = id => { rafs.delete(id); };

  const stepAnimations = dt => {
    if (!document.getAnimations) return;
    for (const a of document.getAnimations()) {
      if (a.playState === 'paused' && !ours.has(a)) continue;
      if (a.playState === 'finished') continue;
      if (!ours.has(a)) { ours.add(a); a.pause(); }
      try { a.currentTime = (a.currentTime ?? 0) + dt * (a.playbackRate || 1); } catch {}
    }
  };

  const advance = dt => {
    const target = now + dt;
    for (let guard = 0; guard < 10000; guard++) {
      let next = null;
      for (const [id, t] of timers) if (t.at <= target && (!next || t.at < next[1].at)) next = [id, t];
      if (!next) break;
      const [id, t] = next;
      now = Math.max(now, t.at);
      if (t.every) t.at += t.every; else timers.delete(id);
      call(t.fn, t.args);
    }
    now = target;
    stepAnimations(dt);
    const batch = rafs;
    rafs = new Map();
    for (const fn of batch.values()) call(fn, [t0 + now]);
  };

  const follow = () => {
    const r = real.perfNow();
    if (auto) advance(r - lastReal);
    lastReal = r;
  };
  const tick = () => { follow(); real.raf(tick); };
  real.raf(tick);
  // rAF does not run in hidden or background pages; keep timers alive there too.
  const heartbeat = () => { if (auto && real.perfNow() - lastReal > 100) follow(); real.setTimeout(heartbeat, 100); };
  real.setTimeout(heartbeat, 100);

  window.__rec = {
    advance: dt => { auto = false; advance(dt); lastReal = real.perfNow(); return true; },
    auto: () => { auto = true; lastReal = real.perfNow(); },
  };
})();`;

let clockMode = 'virtual';

/**
 * Advances the page's virtual clock by one frame and captures it. Virtual time stands still while
 * a network fetch is pending, so a slow API shows up as a short hold, not as minutes of spinner.
 * A request that never settles (a long poll, a stuck navigation) would hold the clock forever, so
 * after FRAME_STALL_MS of real time the frame is re-run with the plain "advance" policy.
 */
const frame = async () => {
  if (clockMode === 'js') {
    // The page may be between documents (a full navigation): then only Chrome's time passes.
    const r = await send('Runtime.evaluate', { expression: `!!(window.__rec && __rec.advance(${1000 / FPS}))`, returnByValue: true }, CALL_TIMEOUT_MS)
      .catch(() => null);
    if (!r?.result?.value) await sleep(1000 / FPS);
    const { data } = await call('Page.captureScreenshot', { format: 'png', fromSurface: true, optimizeForSpeed: true });
    fs.writeFileSync(path.join(frameDir, `f${String(frameCount++).padStart(5, '0')}.png`), Buffer.from(data, 'base64'));
    return;
  }
  const advance = async policy => {
    const expired = once('Emulation.virtualTimeBudgetExpired');
    await call('Emulation.setVirtualTimePolicy', { policy, budget: 1000 / FPS, maxVirtualTimeTaskStarvationCount: 100 });
    return Promise.race([expired.then(() => true), sleep(FRAME_STALL_MS).then(() => false)]);
  };
  // After a stall, keep the clock running for a second of page time before waiting on fetches again.
  if (forceUntil > frameCount || !(await advance('pauseIfNetworkFetchesPending'))) {
    if (forceUntil <= frameCount) {
      stalls++;
      forceUntil = frameCount + FPS;
    }
    if (!(await advance('advance'))) throw new Error(`virtual clock stalled at frame ${frameCount}`);
  }
  const { data } = await call('Page.captureScreenshot', { format: 'png', fromSurface: true, optimizeForSpeed: true });
  fs.writeFileSync(path.join(frameDir, `f${String(frameCount++).padStart(5, '0')}.png`), Buffer.from(data, 'base64'));
};

const frames = async n => {
  for (let i = 0; i < n; i++) await frame();
};

// ---- Interaction ----------------------------------------------------------------------------

const mouse = { x: W / 2, y: H / 2 };

const centreOf = async (selector, nth = 0, text = '') => {
  const box = await evaluate(`(() => {
    const all = [...document.querySelectorAll(${JSON.stringify(selector)})]
      .filter(e => e.textContent.includes(${JSON.stringify(text)}));
    const el = all[${nth}];
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
  if (!box) throw new Error(`no element for selector: ${selector} [${nth}] ${text}`);
  return box;
};

const ease = k => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

/** Calls tick(eased progress) once per frame over `ms` of page time, capturing each frame. */
const animate = async (ms, tick) => {
  const n = framesFor(ms) || 1;
  for (let i = 1; i <= n; i++) {
    await tick(ease(i / n));
    await frame();
  }
};

const glide = (x, y, ms = 500) => {
  const from = { ...mouse };
  return animate(ms, async e => {
    mouse.x = from.x + (x - from.x) * e;
    mouse.y = from.y + (y - from.y) * e;
    await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: mouse.x, y: mouse.y });
  });
};

const wheel = (dy, ms = 1000) => {
  let done = 0;
  return animate(ms, async e => {
    const target = Math.round(dy * e);
    if (target === done) return;
    await call('Input.dispatchMouseEvent', { type: 'mouseWheel', x: mouse.x, y: mouse.y, deltaX: 0, deltaY: target - done });
    done = target;
  });
};

/**
 * Polls for a selector. On the frame clock each poll is a recorded frame; with `offClock` the
 * clock runs freely in real time instead and nothing is recorded, so a heavy page load (a full
 * navigation, a WebGL scene) that never finishes on the paused clock becomes a cut in the loop.
 */
const waitForSelector = async (selector, timeout, live, offClock = false) => {
  const deadline = Date.now() + timeout;
  const release = () => (clockMode === 'js'
    ? evaluate('window.__rec && __rec.auto()')
    : call('Emulation.setVirtualTimePolicy', { policy: 'advance' }));
  if (live && offClock) await release();
  try {
    while (!(await evaluate(`!!document.querySelector(${JSON.stringify(selector)})`))) {
      if (Date.now() > deadline) throw new Error(`timed out waiting for ${selector}`);
      if (live && !offClock) await frame();
      else await sleep(250);
    }
  } finally {
    // The js clock goes back to manual on the next frame by itself.
    if (live && offClock && clockMode !== 'js') await call('Emulation.setVirtualTimePolicy', { policy: 'pause' });
  }
};

/** `live` steps run on the frame clock and are recorded; the rest ("before") run in real time. */
const runStep = async (step, live) => {
  if ('wait' in step) return live ? frames(framesFor(step.wait)) : sleep(step.wait);
  if ('waitFor' in step) return waitForSelector(step.waitFor, step.timeout ?? 30000, live, step.offClock);
  // "before" may also run JS, e.g. to seed localStorage and reload so the loop skips a first-visit intro.
  if (!live && 'eval' in step) return evaluate(step.eval);
  if (!live) throw new Error(`only wait/waitFor/eval are supported in "before": ${JSON.stringify(step)}`);
  if ('scroll' in step) return wheel(step.scroll, step.ms);
  if ('scrollTo' in step) {
    const { y } = await centreOf(step.scrollTo, step.nth, step.text);
    return wheel(y - H / 2, step.ms);
  }
  if ('hover' in step) {
    const { x, y } = await centreOf(step.hover, step.nth, step.text);
    return glide(x, y, step.ms);
  }
  if ('click' in step) {
    const { x, y } = await centreOf(step.click, step.nth, step.text);
    await glide(x, y, step.ms ?? 450);
    await call('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await frames(framesFor(70));
    await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    return frame();
  }
  if ('drag' in step) {
    const { x, y } = await centreOf(step.drag, step.nth, step.text);
    const { dx = 0, dy = 0, ms = 400 } = step;
    await glide(x, y, step.approach ?? 300);
    await call('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await animate(ms, async e => {
      mouse.x = x + dx * e;
      mouse.y = y + dy * e;
      await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: mouse.x, y: mouse.y, button: 'left', buttons: 1 });
    });
    await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: mouse.x, y: mouse.y, button: 'left', clickCount: 1 });
    return frame();
  }
  if ('type' in step) {
    const gap = framesFor(step.delay ?? 90);
    for (const ch of step.type) {
      await call('Input.insertText', { text: ch });
      await frames(gap);
    }
    return undefined;
  }
  if ('key' in step) {
    const key = step.key;
    const code = key.length === 1 ? `Key${key.toUpperCase()}` : key;
    const vk = { Enter: 13, Escape: 27, Tab: 9, ArrowDown: 40, ArrowUp: 38 }[key];
    const common = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk };
    await call('Input.dispatchKeyEvent', { type: 'keyDown', ...common, text: key === 'Enter' ? '\r' : undefined });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', ...common });
    return frame();
  }
  if ('eval' in step) {
    await evaluate(step.eval);
    return frame();
  }
  if ('goto' in step) {
    await call('Page.navigate', { url: step.goto });
    return frame();
  }
  throw new Error(`unknown step: ${JSON.stringify(step)}`);
};

// ---- Encode ---------------------------------------------------------------------------------

const encode = async (out, codec, crf) => {
  const input = ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(frameDir, 'f%05d.png'), '-an',
    '-vf', `scale=${W * SCALE}:${H * SCALE}:flags=lanczos,format=yuv420p`];
  const keyint = String(FPS * 2);
  const video = codec === 'webm'
    ? ['-c:v', 'libvpx-vp9', '-crf', String(crf), '-b:v', '0', '-deadline', 'good', '-cpu-used', '2', '-row-mt', '1', '-g', keyint]
    : ['-c:v', 'libx264', '-crf', String(crf), '-preset', 'slow', '-profile:v', 'high', '-g', keyint, '-movflags', '+faststart'];
  await run(ffmpegPath, [...input, ...video, '-r', String(FPS), out], { maxBuffer: 1 << 26 });
  return fs.statSync(out).size;
};

const encodeWithinBudget = async (codec, startCrf, maxCrf) => {
  const out = path.join(outDir, `${base}.${codec}`);
  for (let crf = startCrf; ; crf += 3) {
    const size = await encode(out, codec, crf);
    console.log(`  ${path.basename(out)}  crf ${crf}  ${(size / 1024).toFixed(0)} KB`);
    if (size <= maxBytes) return out;
    if (crf + 3 > maxCrf) throw new Error(`${out} is still above budget at crf ${crf}`);
  }
};

// ---- Main -----------------------------------------------------------------------------------

try {
  const { before, steps, clock } = loadSteps();
  clockMode = clock === 'js' ? 'js' : 'virtual';
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: SCALE, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  if (clockMode === 'js') await send('Page.addScriptToEvaluateOnNewDocument', { source: PAGE_CLOCK });
  await send('Page.navigate', { url });
  await sleep(1500);
  for (const step of before) await runStep(step, false);

  frameDir = fs.mkdtempSync(path.join(os.tmpdir(), 'record-demo-frames-'));
  try {
    const started = Date.now();
    for (const step of steps) {
      await runStep(step, true);
      console.log(`  ${(frameCount / FPS).toFixed(2)}s  ${JSON.stringify(step)}`);
    }
    const stepFrames = frameCount;
    await frames(Math.max(0, Math.round(seconds * FPS) - frameCount));
    console.log(`${base}: ${frameCount} frames @ ${FPS} fps (${(frameCount / FPS).toFixed(1)}s; steps ${(stepFrames / FPS).toFixed(1)}s)`
      + ` rendered in ${((Date.now() - started) / 1000).toFixed(0)}s${stalls ? `, ${stalls} network stalls forced on` : ''}${nudges ? `, ${nudges} stuck calls nudged` : ''}`);
    if (frameCount < 2) throw new Error('no frames captured');

    fs.mkdirSync(outDir, { recursive: true });
    await encodeWithinBudget('webm', 34, 52);
    await encodeWithinBudget('mp4', 26, 38);
    // Optional poster from the first frame, matching the loop's opening.
    if (wantPoster) await run(ffmpegPath, ['-y', '-loglevel', 'error', '-i', path.join(frameDir, 'f00000.png'), '-q:v', '4',
      path.join(outDir, `${base}.jpg`)]);
  } finally {
    fs.rmSync(frameDir, { recursive: true, force: true });
  }
} catch (e) {
  console.error(`record-demo failed: ${e.message}`);
  process.exitCode = 1;
} finally {
  await shutdown();
}
