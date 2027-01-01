#!/usr/bin/env node
/**
 * Dev-only tool: renders the link-preview image (public/og-image.jpg, 1200×630).
 *
 *   node scripts/og-image.mjs [url]     (default http://localhost:3000/: `npm run build`, then `npm start`)
 *
 * Left half: black panel with the name and the role (HTML below, Geist from public/fonts). Right half:
 * the live Wine shader, captured from the running site in the dark theme, and a phone with the opening
 * screen of the first project on the home page (its poster in public/videos).
 *
 * Chats show the image about 350 px wide, so it carries no small text; and nothing that goes out of
 * date by itself (counts of apps, the site's address), because the image does not follow the site.
 *
 * After a new image, put the version this prints into OG_IMAGE (src/lib/metadata.ts): messengers and
 * social networks keep a picture by its URL, and would go on showing the old one.
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

const url = process.argv[2] || 'http://localhost:3000/';
const OUT = path.resolve('public/og-image.jpg');
const SCREEN = path.resolve('public/videos/three-rounds.jpg');
const W = 1200;
const H = 630;
const chromePath = process.env.CHROME_PATH
  || (process.platform === 'win32'
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
    : '/usr/bin/google-chrome');
const sleep = ms => new Promise(r => setTimeout(r, ms));

const font = file => fs.readFileSync(path.resolve('public/fonts', file)).toString('base64');

async function withChrome(fn) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'og-'));
  const chrome = spawn(chromePath, [
    '--headless=new', '--hide-scrollbars', '--no-first-run', '--disable-extensions',
    '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', `--user-data-dir=${profile}`,
    '--remote-debugging-port=0', 'about:blank',
  ], { windowsHide: true });

  try {
    // Port 0 lets Chrome pick a free port and write it to DevToolsActivePort in our own profile,
    // so we can never attach to some other browser that already listens on a fixed port.
    let target;

    for (let i = 0; i < 50 && !target; i++) {
      await sleep(200);
      try {
        const port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0].trim();

        target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
      } catch {
        // Chrome is still starting.
      }
    }

    if (!target) throw new Error('Chrome did not start');

    const ws = new WebSocket(target.webSocketDebuggerUrl);

    await new Promise(r => ws.addEventListener('open', r));
    let id = 0;
    const pending = new Map();

    ws.addEventListener('message', e => {
      const m = JSON.parse(e.data);

      if (m.id && pending.has(m.id)) {
        pending.get(m.id)(m);
        pending.delete(m.id);
      }
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const i = ++id;

      pending.set(i, m => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
      ws.send(JSON.stringify({ id: i, method, params }));
    });
    const evaluate = async expression => {
      const { result, exceptionDetails: e } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });

      if (e) throw new Error(e.exception?.description ?? e.exception?.value ?? e.text);

      return result.value;
    };

    await send('Page.enable');
    await send('Runtime.enable');

    return await fn({ send, evaluate });
  } finally {
    chrome.kill();
    await sleep(300);
    fs.rmSync(profile, { recursive: true, force: true });
  }
}

/**
 * A PNG of the wine behind the projects on the home page, with everything else hidden. The window has the
 * shape of the image's right half and is about twice its size, so the wine keeps its scale and its detail.
 */
async function captureWine({ send, evaluate }) {
  const wine = '#projects [data-testid=wine-surface]';

  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1344, deviceScaleFactor: 1, mobile: false });
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: "try{localStorage.setItem('theme','dark')}catch(e){}",
  });
  const { errorText } = await send('Page.navigate', { url });

  if (errorText) throw new Error(`cannot open ${url}: ${errorText} (is "npm start" running?)`);

  const deadline = Date.now() + 30000;

  // data-ready turns true once the shader draws; until then a CSS gradient stands in for it.
  while (!(await evaluate(`!!document.querySelector('${wine} [data-ready=true]')`))) {
    if (Date.now() > deadline) throw new Error(`no wine behind the projects on ${url} (another page, or no WebGL?)`);
    await sleep(300);
  }

  const covered = await evaluate(`(() => {
    const style = document.createElement('style');

    style.textContent = 'body * { visibility: hidden !important } ${wine}, ${wine} * { visibility: visible !important }';
    document.head.append(style);
    const el = document.querySelector('${wine}');

    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const { top, bottom } = el.getBoundingClientRect();

    return top <= 0 && bottom >= innerHeight;
  })()`);

  if (!covered) throw new Error('the wine behind the projects no longer fills the window: make the window smaller');

  // The wine is drawn only while it is on the screen.
  await sleep(1500);
  const shot = await send('Page.captureScreenshot', { format: 'png' });

  return Buffer.from(shot.data, 'base64');
}

/**
 * The phone keeps the proportions of the site's phone frame (ProjectMedia.tsx), scaled up so that the
 * image ends right under the bulbs of the teams' desks, not through the faces below them.
 */
const page = winePng => `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face { font-family: Geist; src: url(data:font/woff2;base64,${font('geist-latin.woff2')}) format('woff2'); font-weight: 300 700; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: ${W}px; height: ${H}px; background: #0A0A0B; overflow: hidden; }
  body { display: grid; grid-template-columns: 600px 600px; font-family: Geist, sans-serif; color: #fff; }
  .left { padding-left: 60px; align-self: center; }
  h1 { margin-left: -4px; font-size: 110px; font-weight: 500; line-height: .92; letter-spacing: -.052em; }
  p { margin-top: 34px; font-size: 38px; line-height: 1.18; letter-spacing: -.025em; color: #E4E4E8; }
  .right { position: relative; height: ${H}px; overflow: hidden; border-left: 1px solid #1E1E22;
    background: url(data:image/png;base64,${winePng.toString('base64')}) center / cover no-repeat; }
  .phone { position: absolute; left: 82px; top: 56px; width: 436px; aspect-ratio: 13 / 27; padding: 16.8px;
    border: 1px solid #3A3A40; border-radius: 60px; background: #121214;
    box-shadow: 0 40px 80px rgba(0, 0, 0, .55), 0 8px 24px rgba(0, 0, 0, .4); }
  .phone i { position: absolute; left: 50%; top: 30px; width: 141px; height: 37px; transform: translateX(-50%);
    border-radius: 999px; background: #000; }
  .phone img { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: 47px; }
</style></head><body>
  <div class="left"><h1>Oleksandr<br>Bryksin</h1><p>React Native<br>&amp; Frontend Developer</p></div>
  <div class="right"><div class="phone"><img src="data:image/jpeg;base64,${fs.readFileSync(SCREEN).toString('base64')}"><i></i></div></div>
</body></html>`;

await withChrome(async cdp => {
  const wine = await captureWine(cdp);

  await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: 'about:blank' });
  await sleep(300);
  const frameId = (await cdp.send('Page.getFrameTree')).frameTree.frame.id;

  await cdp.send('Page.setDocumentContent', { frameId, html: page(wine) });
  await cdp.evaluate('Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())]).then(() => true)');
  await sleep(400);
  const shot = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: W, height: H, scale: 1 } });

  await sharp(Buffer.from(shot.data, 'base64')).jpeg({ quality: 90, chromaSubsampling: '4:4:4', mozjpeg: true }).toFile(OUT);
  const jpg = fs.readFileSync(OUT);
  const version = createHash('sha256').update(jpg).digest('hex').slice(0, 8);

  console.log(`wrote ${path.relative(process.cwd(), OUT)} (${Math.round(jpg.length / 1024)} KB)`);
  console.log(`src/lib/metadata.ts: url: '/og-image.jpg?v=${version}'`);
});
