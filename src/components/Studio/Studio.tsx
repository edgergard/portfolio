'use client';

import { lazy, Suspense, useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useT } from '@/lib/i18n-client';
import type { BuildError } from '@/lib/model3d/spec';
import { useIdleWebGL, useOnScreen, usePrefersReducedMotion } from '../Hero/sceneSupport';
import { GLASS } from '../layout/Section';
import { CanvasBoundary } from '../Wine/WineSurface';
import { EXAMPLES, type Example } from './examples';
import type { Stage } from './ModelCanvas';
import PromptBar from './PromptBar';
import Thinking from './Thinking';
import Tour from './Tour';
import { useBuilder, type Build } from './useBuilder';
import { useTour } from './useTour';
import { rehearsal, useWaitDemo } from './waiting/demo';

// Lazy so three.js stays in the 3D chunk, out of the main bundle.
const ModelCanvas = lazy(() => import('./ModelCanvas'));

type T = ReturnType<typeof useT>;

/** Claude's side of the conversation, in one sentence. */
const replyOf = (t: T, { status, source, title, parts, fresh, ms, error }: Build) => {
  const n = Math.max(1, fresh);

  switch (status) {
    case 'thinking':
      return t('ai_thinking');
    case 'building':
      return `${title}: ${source === 'live'
        ? t('ai_placing', { n, name: parts[n - 1]?.name ?? '' })
        : t('ai_building', { n })}`;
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
/** How much of the window has to be on screen before the saved models start. */
const IN_VIEW = 0.4;
/** After these the same words may work a little later, so they go back into the field. */
const WORTH_RETRYING: BuildError[] = ['busy', 'failed', 'rate_limited'];
const FIRST = EXAMPLES[0];

/**
 * The window next to the contact form: a conversation with Claude about the 3D model in it. Until the visitor
 * writes something, saved models take turns, each built from nothing. A prompt goes to /api/model,
 * the parts come back one by one, and the next prompt changes the model or names another object.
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
  /** Build was pressed with next to nothing in the field. */
  const [tooShort, setTooShort] = useState(false);
  /** Nobody has asked for anything yet, so the saved models take turns. */
  const [touring, setTouring] = useState(true);
  const [stopped, setStopped] = useState<boolean | null>(null);
  /** The visitor is in the field or turns the model: it stays where it is. */
  const [inField, setInField] = useState(false);
  const [held, setHeld] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const hole = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const another = useRef<HTMLButtonElement>(null);
  const pressed = useRef(false);
  const stage = useStage(panel, hole);
  const onScreen = useOnScreen(panel, IN_VIEW);
  const [ready, setReady] = useState(false);
  const demo = useWaitDemo();
  const reply = replyOf(t, build);
  const working = build.status === 'thinking' || build.status === 'building';
  // A saved model is known in full while it plays; a live one can only be changed once it is done.
  const busy = working && build.source === 'live' && !startingOver;
  // Under reduced motion nothing changes by itself.
  const paused = stopped ?? reducedMotion;
  const running = touring && !paused && !inField && !text && !held && onScreen && build.status === 'done';

  const show = useCallback((index: number) => {
    const next = EXAMPLES[index];

    setExample(next);
    setTurns([{ prompt: t(next.prompt) }]);
    play({ title: t(next.title), parts: next.parts }, { atOnce: reducedMotion });
  }, [play, reducedMotion, t]);

  const tour = useTour({ count: EXAMPLES.length, running, onShow: show });

  /** From here on the model on screen is the visitor's own choice and stays. */
  const endTour = () => {
    tour.cancel();
    setTouring(false);
  };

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

  const change = ({ title, prompt, parts }: Example['change']) => {
    pressed.current = true;
    endTour();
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

    endTour();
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

  // Let go of anywhere, also outside the panel.
  useEffect(() => {
    if (!held) {
      return;
    }

    const release = () => setHeld(false);

    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);

    return () => {
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
    };
  }, [held]);

  // Demo only: a wait like the real one, without a request.
  const rehearse = () => {
    const next = EXAMPLES[(tour.index + demo.run) % EXAMPLES.length];

    endTour();
    setTurns([{ prompt: t(next.prompt) }]);
    setExample(null);
    setStartingOver(false);
    ask(t(next.prompt), { source: rehearsal({ title: t(next.title), parts: next.parts }) });
  };

  const latest = useRef(rehearse);

  useEffect(() => {
    latest.current = rehearse;
  });

  useEffect(() => {
    if (demo.run > 0 && ready) {
      latest.current();
    }
  }, [demo.run, ready]);

  const onReady = useCallback(() => setReady(true), []);

  // The first model builds itself in front of the visitor, unless they were faster.
  useEffect(() => {
    if (ready && onScreen && build.status === 'idle' && demo.run === 0) {
      show(0);
    }
  }, [ready, onScreen, build.status, show, demo.run]);

  // A pressed suggestion leaves the list; the keyboard goes on from the one that stays.
  useEffect(() => {
    if (turns.length > 0 && document.activeElement === document.body && pressed.current) {
      another.current?.focus({ preventScroll: true });
    }

    pressed.current = false;
  }, [turns]);

  const startOver = () => {
    endTour();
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
  const wait = working && build.source === 'live' ? build.status as 'thinking' | 'building' : 'off';
  const away = tour.leaving || wait === 'thinking';
  const anew = touring || startingOver;

  return (
    <div ref={panel} className={`${GLASS} studio`} onPointerDown={() => setHeld(true)}>
      {webGL && !failed && (
        <CanvasBoundary onError={() => setFailed(true)}>
          <Suspense fallback={null}>
            <ModelCanvas
              parts={build.parts}
              fresh={build.fresh}
              away={away}
              growing={build.status === 'building'}
              wait={wait}
              variant={demo.variant}
              stage={stage}
              reducedMotion={reducedMotion}
              onReady={onReady}
            />
          </Suspense>
        </CanvasBoundary>
      )}

      <div className="studio-ui">
        <div className="studio-top">
          <h3 className="text-xl font-medium tracking-[-0.01em]">{t('ai_title')}</h3>
          {touring && webGL !== false && !failed && (
            <Tour
              index={tour.index}
              running={running && !tour.leaving}
              paused={paused}
              onGo={tour.go}
              onPause={setStopped}
            />
          )}
        </div>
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
                      <p className="turn-claude" data-waiting={(i === all.length - 1 && wait !== 'off') || undefined}>
                        {i < all.length - 1 ? turn.reply : wait === 'thinking' ? <Thinking /> : <span>{reply}</span>}
                      </p>
                    </li>
                  ))}
                </ol>
                <PromptBar
                  inputRef={input}
                  label={t(anew ? 'ai_label' : 'ai_label_change')}
                  placeholder={t(anew ? 'ai_placeholder' : 'ai_placeholder_change')}
                  text={text}
                  busy={busy}
                  onFocusChange={setInField}
                  onText={(next) => {
                    setText(next);
                    setTooShort(false);
                  }}
                  onSubmit={submit}
                />
                {tooShort && <p className="studio-hint">{t('ai_error_invalid')}</p>}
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
              </>
            )}
        </div>
      </div>

      {/* Announced once per stage, not for every part; the tour would never stop talking. */}
      <p role="status" className="sr-only">
        {tooShort ? t('ai_error_invalid') : !touring && build.status !== 'building' && reply}
      </p>
    </div>
  );
};

export default Studio;
