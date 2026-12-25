'use client';

import { lazy, Suspense, useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useT } from '@/lib/i18n-client';
import type { BuildError } from '@/lib/model3d/spec';
import { useIdleWebGL, usePrefersReducedMotion } from '../Hero/sceneSupport';
import { CanvasBoundary } from '../Wine/WineSurface';
import { EXAMPLES, type Example } from './examples';
import type { Stage } from './ModelCanvas';
import PromptBar from './PromptBar';
import { useBuilder, type Build } from './useBuilder';

// Lazy so three.js stays in the 3D chunk, out of the main bundle.
const ModelCanvas = lazy(() => import('./ModelCanvas'));

type T = ReturnType<typeof useT>;

/** Claude's side of the conversation, in one sentence. */
const replyOf = (t: T, { status, source, title, parts, fresh, ms, error }: Build) => {
  switch (status) {
    case 'thinking':
      return t('ai_thinking');
    case 'building':
      return `${title}: ${t('ai_building', { n: Math.max(1, fresh) })}`;
    case 'done':
      return `${title}: ${source === 'live'
        ? t('ai_done_live', { n: parts.length, s: ((ms ?? 0) / 1000).toFixed(1) })
        : t('ai_done_saved', { n: parts.length })}`;
    case 'error':
      return t(`ai_error_${error}`);
    default:
      return '';
  }
};

type ElementRef = RefObject<HTMLElement | null>;

/** Measures the free place the conversation leaves for the model, as fractions of the panel. */
const useStage = (panel: ElementRef, hole: ElementRef) => {
  const [stage, setStage] = useState<Stage>({ left: 0.05, top: 0.1, right: 0.95, bottom: 0.6 });

  useEffect(() => {
    const [outer, inner] = [panel.current, hole.current];

    if (!outer || !inner || typeof ResizeObserver === 'undefined') {
      return;
    }

    const update = () => {
      const o = outer.getBoundingClientRect();
      const i = inner.getBoundingClientRect();

      if (o.width > 0 && o.height > 0) {
        setStage({
          left: (i.left - o.left) / o.width,
          right: (i.right - o.left) / o.width,
          top: (i.top - o.top) / o.height,
          bottom: (i.bottom - o.top) / o.height,
        });
      }
    };

    const observer = new ResizeObserver(update);

    observer.observe(outer);
    observer.observe(inner);

    return () => observer.disconnect();
  }, [panel, hole]);

  return stage;
};

type Turn = { prompt: string; reply?: string };

/** Turns kept on screen; older ones make room for the model. */
const SHOWN = 2;
/** After these the same words may work a little later, so they go back into the field. */
const WORTH_RETRYING: BuildError[] = ['busy', 'failed', 'rate_limited'];
const FIRST = EXAMPLES[0];

/**
 * The hero's right side: a conversation with Claude about the 3D model on screen. A prompt goes to
 * /api/model, the parts come back one by one, and the next prompt changes the model or names
 * another object. A saved model opens the conversation, so there is something to change.
 */
const Studio = () => {
  const t = useT();
  const webGL = useIdleWebGL();
  const reducedMotion = usePrefersReducedMotion();
  const { build, play, ask } = useBuilder({ title: t(FIRST.title), parts: FIRST.parts });
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState('');
  const [turns, setTurns] = useState<Turn[]>([{ prompt: t(FIRST.prompt) }]);
  /** The saved model on screen, while its saved change is on offer. */
  const [example, setExample] = useState<Example | null>(FIRST);
  /** The visitor wants another object: the next prompt starts a new conversation. */
  const [startingOver, setStartingOver] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const hole = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const another = useRef<HTMLButtonElement>(null);
  const pressed = useRef(false);
  /** Build was pressed with next to nothing in the field. */
  const [tooShort, setTooShort] = useState(false);
  const stage = useStage(panel, hole);
  const reply = replyOf(t, build);
  const working = build.status === 'thinking' || build.status === 'building';
  // A saved model is known in full while it plays; a live one can only be changed once it is done.
  const busy = working && build.source === 'live' && !startingOver;

  const say = (prompt: string) => {
    // The last answer is settled now; one cut off halfway, or before it began, keeps only its name.
    const settled = build.status === 'idle' ? t(FIRST.title) : working ? build.title : reply;

    setTurns(now => [
      ...(startingOver ? [] : now.map((turn, i) =>
        (i === now.length - 1 ? { ...turn, reply: settled } : turn))),
      { prompt },
    ]);
  };

  const pick = (next: Example) => {
    pressed.current = true;
    say(t(next.prompt));
    setStartingOver(false);
    setExample(next);
    play({ title: t(next.title), parts: next.parts }, { atOnce: reducedMotion });
  };

  const change = ({ title, prompt, parts }: NonNullable<Example['change']>) => {
    pressed.current = true;
    say(t(prompt));
    setExample(null);
    play({ title: t(title), parts }, { atOnce: reducedMotion, change: true });
  };

  const submit = async (prompt: string) => {
    if (prompt.length < 2) {
      setTooShort(true);
      input.current?.focus({ preventScroll: true });

      return;
    }

    say(prompt);
    setText('');
    setExample(null);
    setStartingOver(false);
    const error = await ask(prompt, { change: !startingOver });

    if (error) {
      setStartingOver(startingOver);

      if (WORTH_RETRYING.includes(error)) {
        setText(now => now || prompt);
      }
    }
  };

  // The first model builds itself once the scene is ready, unless the visitor was faster.
  const onReady = useCallback(() => {
    if (build.status === 'idle') {
      play({ title: t(FIRST.title), parts: FIRST.parts }, { atOnce: reducedMotion });
    }
  }, [build.status, play, reducedMotion, t]);

  // A pressed suggestion leaves the list; the keyboard goes on from the one that stays.
  useEffect(() => {
    if (turns.length > 0 && document.activeElement === document.body && pressed.current) {
      another.current?.focus({ preventScroll: true });
    }

    pressed.current = false;
  }, [turns]);

  const startOver = () => {
    setStartingOver(true);
    input.current?.focus({ preventScroll: true });
  };

  const saved = example?.change;
  const chips = startingOver
    ? EXAMPLES.filter(item => item !== example).slice(0, 3)
      .map(item => ({ key: item.id, text: t(item.prompt), onClick: () => pick(item) }))
    : [
      ...(saved ? [{ key: 'change', text: t(saved.prompt), onClick: () => change(saved) }] : []),
      { key: 'new', text: t('ai_new'), onClick: startOver },
    ];

  return (
    <div ref={panel} className="studio">
      {webGL && !failed && (
        <CanvasBoundary onError={() => setFailed(true)}>
          <Suspense fallback={null}>
            <ModelCanvas
              parts={build.parts}
              stage={stage}
              reducedMotion={reducedMotion}
              onReady={onReady}
            />
          </Suspense>
        </CanvasBoundary>
      )}

      <div className="studio-ui">
        <div ref={hole} className="studio-hole" role={build.title ? 'img' : undefined} aria-label={build.title || undefined} />

        <div className="studio-dock">
          {webGL === false || failed
            ? <p className="studio-off">{t('ai_no_webgl')}</p>
            : (
              <>
                <ol className="turns" aria-label={t('ai_thread')}>
                  {turns.slice(-SHOWN).map((turn, i, all) => (
                    <li key={turns.length - all.length + i}>
                      <p className="turn-you"><span>{turn.prompt}</span></p>
                      <p className="turn-claude">{i === all.length - 1 ? reply : turn.reply}</p>
                    </li>
                  ))}
                </ol>
                <PromptBar
                  inputRef={input}
                  label={t(startingOver ? 'ai_label' : 'ai_label_change')}
                  placeholder={t(startingOver ? 'ai_placeholder' : 'ai_placeholder_change')}
                  text={text}
                  busy={busy}
                  onText={(next) => {
                    setText(next);
                    setTooShort(false);
                  }}
                  onSubmit={submit}
                />
                <ul className="chips" aria-label={t('ai_suggestions')}>
                  {chips.map(({ key, text: words, onClick }) => (
                    <li key={key}>
                      <button
                        ref={key === 'new' ? another : undefined}
                        type="button"
                        className="chip"
                        onClick={onClick}
                      >
                        {words}
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="studio-how">{t(tooShort ? 'ai_error_invalid' : 'ai_how')}</p>
              </>
            )}
        </div>
      </div>

      {/* Announced once per stage, not for every part. */}
      <p role="status" className="sr-only">
        {tooShort ? t('ai_error_invalid') : build.status !== 'building' && reply}
      </p>
    </div>
  );
};

export default Studio;
