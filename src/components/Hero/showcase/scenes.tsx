'use client';

import { useT } from '@/lib/i18n-client';

/*
 * What the phone in the hero shows. Drawings of features that are described in the CV, not
 * screenshots: the client apps are under NDA. Sizes are in em, so a scene scales with the phone.
 * Each one plays once when it mounts and rests on its last frame (hero.css, .scene-*).
 */

type SceneProps = { still: boolean };

const Clock = () => (
  <div className="scene-clock">
    <svg viewBox="0 0 24 24" aria-hidden><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h1Zm2 0h6V7a3 3 0 0 0-6 0v3Z" /></svg>
    <b>9:41</b>
  </div>
);

/** The walk on the map: a route with stops, and the way already walked. */
const ROUTE = 'M52 358 C 50 340 58 330 78 322 S 138 318 146 284 S 104 236 116 206';

/** Audio guide: the dot reaches a landmark and the narration starts on the locked phone. */
export const GuideScene = ({ still }: SceneProps) => {
  const t = useT();

  return (
    <div className="scene scene-guide" data-still={still || undefined}>
      <svg className="scene-map" viewBox="0 0 200 433" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <path className="map-water" d="M-10 148 C 40 172 62 138 104 156 S 168 196 212 168 V 232 C 172 246 150 214 108 200 S 40 214 -10 196 Z" />
        <g className="map-roads">
          <path d="M-10 262 L 210 236" />
          <path d="M-10 344 C 70 330 120 356 210 330" />
          <path d="M58 120 C 66 210 30 300 44 440" />
          <path d="M168 120 C 150 220 182 320 166 440" />
          <path d="M116 206 L 210 276" />
          <path d="M78 322 L 128 440" />
        </g>
        <path className="map-route" d={ROUTE} />
        <path className="map-walked" d={ROUTE} pathLength={1} />
        {[[78, 322], [146, 284]].map(([x, y]) => <circle key={y} className="map-stop" cx={x} cy={y} r="4" />)}
        <circle className="map-near" cx="116" cy="206" r="16" />
        <circle className="map-stop map-stop--here" cx="116" cy="206" r="5" />
        <g className="map-me">
          <circle className="map-halo" r="13" />
          <circle className="map-dot" r="6" />
          {/* SMIL, not offset-path: Safari places SVG children of offset-path wrongly. */}
          {still
            ? <set attributeName="visibility" to="hidden" />
            : <animateMotion dur="3.4s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".45 0 .35 1" path={ROUTE} />}
        </g>
      </svg>

      <Clock />

      <div className="scene-player scene-rise">
        <span className="scene-tile">
          <svg viewBox="0 0 24 24" aria-hidden><path d="M12 3 3 8v2h18V8l-9-5ZM5 11v7H3v2h18v-2h-2v-7h-3v7h-2.5v-7h-3v7H8v-7H5Z" /></svg>
        </span>
        <span className="scene-lines">
          <b>{t('scene_guide_stop')}</b>
          <i>{t('scene_guide_state')}</i>
        </span>
        <span className="scene-wave" aria-hidden>
          {[0.5, 0.9, 0.6, 1, 0.45].map((h, i) => <s key={i} style={{ height: `${h * 100}%`, animationDelay: `${i * -170}ms` }} />)}
        </span>
      </div>
    </div>
  );
};

const NODES = [[24, 62], [72, 26], [118, 66], [176, 34]] as const;
const HOPS = `M${NODES.map(([x, y]) => `${x} ${y}`).join(' L ')}`;

/** Off-grid messenger: a message hops between radio nodes and lands in the chat. */
export const MeshScene = ({ still }: SceneProps) => {
  const t = useT();

  return (
    <div className="scene scene-mesh" data-still={still || undefined}>
      <p className="scene-status"><s aria-hidden />{t('scene_mesh_status')}</p>

      <svg className="scene-net" viewBox="0 0 200 92" aria-hidden>
        <path className="net-link" d={HOPS} />
        <path className="net-link net-link--spare" d="M24 62 L 118 66 M72 26 L 176 34" />
        <path className="net-signal" d={HOPS} pathLength={1} />
        {NODES.map(([x, y], i) => (
          <circle key={x} className={i === 0 || i === 3 ? 'net-end' : 'net-node'} cx={x} cy={y} r={i === 0 || i === 3 ? 7 : 4.5} />
        ))}
        <text x="24" y="84">{t('scene_mesh_you')}</text>
        <text x="176" y="56">{t('scene_mesh_friend')}</text>
      </svg>

      <div className="scene-chat">
        <p className="bubble bubble--in">{t('scene_mesh_in')}</p>
        <p className="bubble bubble--out">{t('scene_mesh_out')}</p>
        <div className="bubble bubble--map">
          <svg viewBox="0 0 120 84" preserveAspectRatio="xMidYMid slice" aria-hidden>
            <path className="map-water" d="M64 -6 C 58 18 84 26 78 44 S 96 64 130 92 V -6 Z" />
            <g className="map-roads"><path d="M-6 54 C 24 48 40 62 62 92" /><path d="M20 -6 C 24 20 12 50 18 92" /></g>
            <circle className="map-near" cx="58" cy="40" r="13" />
            <circle className="map-stop map-stop--here" cx="58" cy="40" r="5" />
          </svg>
        </div>
        <p className="bubble-state">{t('scene_mesh_synced')}</p>
      </div>
    </div>
  );
};

const STEPS = [
  { key: 1, icon: 'M7 4a3 3 0 0 0-1 5.8v4.4a3 3 0 1 0 2 0V9.9c1.3 2.4 3.6 3.7 6.2 4a3 3 0 1 0 .1-2C11 11.500 9.300 9.800 8.900 6.900A3 3 0 0 0 7 4Z' },
  { key: 2, icon: 'm12 2 9 5v10l-9 5-9-5V7l9-5Zm0 2.300L6.100 7.500 12 10.800l5.900-3.300L12 4.300ZM5 9.200v6.600l6 3.300v-6.600L5 9.200Zm14 0-6 3.300v6.600l6-3.300V9.200Z' },
  { key: 3, icon: 'M12 3 6.500 8.500l1.400 1.400L11 6.800V16h2V6.800l3.100 3.100 1.400-1.400L12 3ZM5 18v2h14v-2H5Z' },
  { key: 4, icon: 'M12 3 6.500 8.500l1.400 1.400L11 6.800V16h2V6.800l3.100 3.100 1.400-1.400L12 3ZM5 18v2h14v-2H5Z' },
];

/** Automated builds: the pipeline reports in, one notification after another. */
export const ReleaseScene = ({ still }: SceneProps) => {
  const t = useT();

  return (
    <div className="scene scene-release" data-still={still || undefined}>
      <Clock />
      <ul className="scene-notes">
        {STEPS.map(({ key, icon }, i) => (
          <li key={key} style={{ animationDelay: `${500 + i * 900}ms` }}>
            <span className="scene-tile"><svg viewBox="0 0 24 24" aria-hidden><path d={icon} /></svg></span>
            <span className="scene-lines">
              <b>{t(`scene_release_${key}`)}</b>
              <i>{t(`scene_release_${key}_by`)}</i>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};
