'use client';

import { lazy, Suspense, useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useT } from '@/lib/i18n-client';
import type { Part } from '@/lib/model3d/spec';
import { useIdleWebGL, usePrefersReducedMotion } from '../Hero/sceneSupport';
import { useHeroVariant } from '../glass/variant';
import { CanvasBoundary } from '../Wine/WineSurface';
import { EXAMPLES, type Example } from './examples';
import type { Stage } from './ModelCanvas';
import PromptBar from './PromptBar';
import { useBuilder, type Build } from './useBuilder';

// Lazy so three.js stays in the 3D chunk, out of the main bundle.
const ModelCanvas = lazy(() => import('./ModelCanvas'));

type T = ReturnType<typeof useT>;

/** What is going on, in one sentence. */
const statusOf = (t: T, { status, source, parts, fresh, ms, error }: Build) => {
  switch (status) {
    case 'thinking':
      return t('ai_thinking');
    case 'building':
      return t('ai_building', { n: fresh });
    case 'done':
      return source === 'live'
        ? t('ai_done_live', { n: parts.length, s: ((ms ?? 0) / 1000).toFixed(1) })
        : t('ai_done_saved', { n: parts.length });
    case 'error':
      return t(`ai_error_${error}`);
    default:
      return '';
  }
};

type ElementRef = RefObject<HTMLElement | null>;

/** Measures the free place the layout leaves for the model, as fractions of the panel. */
const useStage = (panel: ElementRef, hole: ElementRef, layout: string) => {
  const [stage, setStage] = useState<Stage>({ left: 0.05, top: 0.1, right: 0.95, bottom: 0.7 });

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
  }, [panel, hole, layout]);

  return stage;
};

type ChipsProps = { items: { key: string; text: string; onClick: () => void }[]; label: string };

const Chips = ({ items, label }: ChipsProps) => (
  <ul aria-label={label} className="chips">
    {items.map(({ key, text, onClick }) => (
      <li key={key}><button type="button" className="chip" onClick={onClick}>{text}</button></li>
    ))}
  </ul>
);

type PartsProps = {
  parts: Part[];
  fresh: number;
  lit: number | null;
  onLight: (index: number | null) => void;
};

/** Every part Claude wrote, as it arrives; pointing at one lights it up in the model. */
const PartsList = ({ parts, fresh, lit, onLight }: PartsProps) => {
  const list = useRef<HTMLOListElement>(null);

  // Follows the newest part while the model is being built.
  useEffect(() => {
    const el = list.current;

    if (el) {
      el.scrollTop = fresh === parts.length ? 0 : el.scrollHeight;
    }
  }, [fresh, parts.length]);

  return (
    <ol ref={list} className="parts" onPointerLeave={() => onLight(null)}>
      {parts.slice(0, fresh).map((part, i) => (
        <li key={`${i}:${part.name}`} data-lit={lit === i || undefined} onPointerEnter={() => onLight(i)}>
          <i aria-hidden style={{ background: part.color }} />
          <span>{part.name}</span>
          <em>{part.shape}</em>
        </li>
      ))}
    </ol>
  );
};

type Turn = { prompt: string; reply?: string };

/**
 * The hero's right side: a visitor writes a prompt, Claude answers with a 3D model through
 * /api/model, and its parts appear one by one. Saved models play until then.
 * Three layouts share the same engine (demo; one stays).
 */
const Studio = () => {
  const t = useT();
  const layout = useHeroVariant();
  const webGL = useIdleWebGL();
  const reducedMotion = usePrefersReducedMotion();
  const { build, play, ask } = useBuilder();
  const [failed, setFailed] = useState(false);
  const [lit, setLit] = useState<number | null>(null);
  const [example, setExample] = useState<Example | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [fresh, setFresh] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const hole = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const stage = useStage(panel, hole, layout);
  const status = statusOf(t, build);
  const named = build.title && (build.status === 'building' || build.status === 'done');
  const sentence = named ? `${build.title}: ${status}` : status;
  const no3d = webGL === false || failed;
  const busy = build.status === 'thinking' || build.status === 'building';

  const say = (prompt: string, restart = false) =>
    setTurns(now => [
      // The last answer is settled now: keep it as it stands.
      ...(restart ? [] : now.map((turn, i) =>
        (i === now.length - 1 ? { ...turn, reply: sentence } : turn))),
      { prompt },
    ]);

  const show = useCallback((next: Example) => {
    setExample(next);
    play(
      { title: t(next.title), parts: next.parts },
      { prompt: t(next.prompt), atOnce: reducedMotion },
    );
  }, [play, reducedMotion, t]);

  // The first model builds itself once the scene is ready, so the field below explains itself.
  const onReady = useCallback(() => {
    show(EXAMPLES[0]);
    setTurns([{ prompt: t(EXAMPLES[0].prompt) }]);
  }, [show, t]);

  const pick = (next: Example) => {
    say(t(next.prompt), true);
    setFresh(false);
    show(next);
  };

  const change = (next: NonNullable<Example['change']>) => {
    say(t(next.prompt));
    setExample(null);
    play(
      { title: t(next.title), parts: next.parts },
      { prompt: t(next.prompt), atOnce: reducedMotion, change: true },
    );
  };

  const submit = (prompt: string) => {
    const base = layout === '3' && !fresh && !busy && build.parts.length > 0 && build.title
      ? { title: build.title, parts: build.parts }
      : undefined;

    say(prompt, !base);
    setExample(null);
    setFresh(false);
    ask(prompt, base);
  };

  const examples = (
    <Chips
      label={t('ai_examples')}
      items={EXAMPLES.filter(item => item !== example).slice(0, 3).map(item => ({
        key: item.id, text: t(item.prompt), onClick: () => pick(item),
      }))}
    />
  );

  const statusLine = (
    <p className="studio-status" data-status={build.status}>{layout === '2' ? status : sentence}</p>
  );

  return (
    <div ref={panel} className="studio" data-layout={layout}>
      {webGL && !failed && (
        <CanvasBoundary onError={() => setFailed(true)}>
          <Suspense fallback={null}>
            <ModelCanvas
              parts={build.parts}
              lit={layout === '2' ? lit : null}
              stage={stage}
              reducedMotion={reducedMotion}
              onReady={onReady}
            />
          </Suspense>
        </CanvasBoundary>
      )}

      <div className="studio-ui">
        <div ref={hole} className="studio-hole" role={build.title ? 'img' : undefined} aria-label={build.title || undefined} />

        {layout === '2' && (
          <aside className="studio-parts glass" aria-label={t('ai_parts')}>
            <h2>{build.title || t('ai_parts')}</h2>
            {statusLine}
            <PartsList parts={build.parts} fresh={build.fresh} lit={lit} onLight={setLit} />
            <p className="studio-how">{t('ai_how')}</p>
          </aside>
        )}

        <div className="studio-dock">
          {no3d && <p className="studio-status">{t('ai_no_webgl')}</p>}

          {!no3d && layout === '1' && statusLine}

          {!no3d && layout === '3' && (
            <ol className="turns" aria-label={t('ai_thread')}>
              {turns.slice(-2).map((turn, i, all) => (
                <li key={turns.length - all.length + i}>
                  <p className="turn-you">{turn.prompt}</p>
                  <p className="turn-claude">{i === all.length - 1 ? sentence : turn.reply}</p>
                </li>
              ))}
            </ol>
          )}

          {!no3d && (
            <>
              <PromptBar
                inputRef={input}
                label={t(layout === '3' && !fresh ? 'ai_label_change' : 'ai_label')}
                labelHidden={layout === '3'}
                placeholder={t(layout === '3' && !fresh ? 'ai_placeholder_change' : 'ai_placeholder')}
                busy={busy}
                onSubmit={submit}
              />
              {layout === '3' && !fresh
                ? (
                  <Chips
                    label={t('ai_examples')}
                    items={[
                      ...(example?.change
                        ? [{ key: 'change', text: t(example.change.prompt), onClick: () => change(example.change!) }]
                        : []),
                      {
                        key: 'new',
                        text: t('ai_new'),
                        onClick: () => {
                          setFresh(true);
                          input.current?.focus({ preventScroll: true });
                        },
                      },
                    ]}
                  />
                )
                : examples}
              {layout !== '2' && <p className="studio-how">{t('ai_how')}</p>}
            </>
          )}
        </div>
      </div>

      {/* Announced once per stage, not for every part. */}
      <p role="status" className="sr-only">{build.status === 'building' ? '' : sentence}</p>
    </div>
  );
};

export default Studio;
