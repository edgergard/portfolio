import type { ComponentProps } from 'react';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BuildEvent } from '@/lib/model3d/spec';
import { renderWithI18n } from '../../test/renderWithI18n';
import { EN } from '../../translations';
import { EXAMPLES } from './examples';
import type ModelCanvas from './ModelCanvas';
import Studio from './Studio';
import { HOLD_MS, LEAVE_MS } from './useTour';

const canvas = vi.hoisted(() => ({ ready: () => {} }));
const visitor = vi.hoisted(() => ({ reducedMotion: true, onScreen: true }));

vi.mock('../Hero/sceneSupport', () => ({
  useIdleWebGL: () => true,
  usePrefersReducedMotion: () => visitor.reducedMotion,
  useOnScreen: () => visitor.onScreen,
}));
vi.mock('./ModelCanvas', () => ({
  default: ({ parts, away, wait, onReady }: ComponentProps<typeof ModelCanvas>) => {
    canvas.ready = onReady ?? (() => {});

    return <div data-testid="canvas" data-parts={parts.length} data-away={away} data-wait={wait} />;
  },
}));

const PART = { shape: 'box', name: 'Case', color: '#ffffff', size: [1, 1, 1] };

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/** A request to Claude whose answer the test sends when it wants to. */
const claude = () => {
  const encoder = new TextEncoder();
  let controller: ReadableStreamDefaultController<Uint8Array>;
  const fetched = vi.fn<Fetch>(async () => new Response(new ReadableStream({
    start(c) {
      controller = c;
    },
  })));

  vi.stubGlobal('fetch', fetched);

  return {
    sent: () => fetched.mock.calls.map(call => JSON.parse(call[1].body as string)),
    send: (...events: object[]) =>
      act(async () => events.forEach(event => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`)))),
  };
};

const field = () => screen.getByRole<HTMLInputElement>('textbox');
const thread = () => within(screen.getByRole('list', { name: EN.ai_thread }));
const ask = (prompt: string) => {
  fireEvent.change(field(), { target: { value: prompt } });
  fireEvent.submit(field());
};

const open = async () => {
  renderWithI18n(<Studio />, 'en');
  await screen.findByTestId('canvas');
};

describe('the conversation', () => {
  beforeEach(() => vi.stubGlobal('ResizeObserver', undefined));
  afterEach(() => vi.unstubAllGlobals());

  it('opens with a saved model and offers its saved change', async () => {
    await open();
    act(() => canvas.ready());
    expect(thread().getByText(`Code editor: ${EXAMPLES[0].parts.length} parts, a saved example`)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: EN.ai_ex_ide_change }));
    expect(thread().getByText(/^All tests passed: /)).toBeInTheDocument();
    expect(thread().getAllByRole('listitem')).toHaveLength(2);
  });

  it('does not talk over a visitor who was faster than the scene', async () => {
    const { send } = claude();

    await open();
    ask('a cat');
    await send({ type: 'title', title: 'Cat', isNew: true }, { type: 'part', part: PART });
    act(() => canvas.ready());
    expect(thread().getByText('Cat: part 1, Case')).toBeInTheDocument();
  });

  it('asks for a change of the model on screen and holds the next prompt until it is done', async () => {
    const { sent, send } = claude();

    await open();
    act(() => canvas.ready());
    ask('add wings');
    expect(sent()).toMatchObject([{ prompt: 'add wings', base: { title: EN.ai_ex_ide } }]);
    await send({ type: 'title', title: 'Winged editor', isNew: false }, { type: 'part', part: PART });
    ask('and a hat');
    expect(sent()).toHaveLength(1);
    expect(field().value).toBe('and a hat');
    await send({ type: 'done', ms: 2000, tokens: 5 } satisfies BuildEvent);
    expect(thread().getByText('Winged editor: 1 parts, built in 2.0 s')).toBeInTheDocument();
    fireEvent.submit(field());
    expect(sent()).toHaveLength(2);
    expect(field().value).toBe('');
  });

  it('asks for a few words when the field is empty', async () => {
    const { sent } = claude();

    await open();
    fireEvent.click(screen.getByRole('button', { name: EN.ai_build }));
    expect(screen.getByRole('status')).toHaveTextContent(EN.ai_error_invalid);
    expect(field()).toHaveFocus();
    expect(sent()).toHaveLength(0);
    fireEvent.change(field(), { target: { value: 'a' } });
    expect(screen.getByRole('status')).not.toHaveTextContent(EN.ai_error_invalid);
  });

  it('keeps the keyboard in the conversation when a pressed suggestion goes away', async () => {
    await open();
    const suggestion = screen.getByRole('button', { name: EN.ai_ex_ide_change });

    suggestion.focus();
    fireEvent.click(suggestion);
    expect(screen.getByRole('button', { name: EN.ai_new })).toHaveFocus();
  });

  it('starts over with another object', async () => {
    const { sent } = claude();

    await open();
    act(() => canvas.ready());
    fireEvent.click(screen.getByRole('button', { name: EN.ai_new }));
    expect(field()).toHaveFocus();
    expect(screen.getByLabelText(EN.ai_label)).toBe(field());
    expect(screen.getByRole('button', { name: EN.ai_ex_growth_prompt })).toBeInTheDocument();
    ask('a cat');
    expect(sent()).toEqual([{ prompt: 'a cat' }]);
    expect(thread().getAllByRole('listitem')).toHaveLength(1);
  });

  it('gives the words and the model back when Claude is busy', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'busy' }, { status: 429 })));
    await open();
    act(() => canvas.ready());
    fireEvent.click(screen.getByRole('button', { name: EN.ai_new }));
    ask('a cat');
    await waitFor(() => expect(thread().getByText(EN.ai_error_busy)).toBeInTheDocument());
    expect(field().value).toBe('a cat');
    expect(screen.getByLabelText(EN.ai_label)).toBe(field());
    expect(screen.getByTestId('canvas')).toHaveAttribute('data-parts', String(EXAMPLES[0].parts.length));
  });
});

/** The visitor's words that brought the model on screen. */
const words = () => screen.getByRole('list', { name: EN.ai_thread })
  .querySelector('li:last-child .turn-you')?.textContent;

const PROMPTS = [
  EN.ai_ex_ide_prompt, EN.ai_ex_phone_prompt, EN.ai_ex_growth_prompt,
  EN.ai_ex_cloud_prompt, EN.ai_ex_launch_prompt,
];
const wait = (ms: number) => act(async () => vi.advanceTimersByTimeAsync(ms));
/** A finished model stands and leaves; React needs a breath in between. */
const turnOver = async () => {
  await wait(HOLD_MS + 20);
  await wait(LEAVE_MS + 20);
};

/** Time enough for several models, if anything still changed them. */
const idle = async () => {
  for (let second = 0; second < 30; second += 1) {
    await wait(1000);
  }
};

/** Long enough for any saved model to build itself. */
const BUILT_MS = 6000;

describe('the saved models', () => {
  beforeEach(async () => {
    vi.stubGlobal('ResizeObserver', undefined);
    visitor.reducedMotion = false;
    await open();
    vi.useFakeTimers();
    act(() => canvas.ready());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    visitor.reducedMotion = true;
    visitor.onScreen = true;
  });

  const parts = () => Number(screen.getByTestId('canvas').dataset.parts);
  const away = () => screen.getByTestId('canvas').dataset.away;

  it('take turns, each built from nothing, and start again after the fifth', async () => {
    for (const [i, prompt] of [...PROMPTS, PROMPTS[0]].entries()) {
      expect(words()).toBe(prompt);
      expect(parts()).toBe(0);
      await wait(BUILT_MS - 5000);
      expect(parts()).toBeGreaterThan(0);
      expect(parts()).toBeLessThan(EXAMPLES[i % 5].parts.length);

      // The model is built, stands for its time, leaves, and only then the next one starts.
      while (parts() < EXAMPLES[i % 5].parts.length) {
        await wait(20);
      }

      await wait(HOLD_MS - 100);
      expect(away()).toBe('false');
      await wait(120);
      expect(away()).toBe('true');
      expect(parts()).toBe(EXAMPLES[i % 5].parts.length);

      while (away() === 'true') {
        await wait(20);
      }
    }
  });

  it('ask Claude for nothing', async () => {
    const { sent } = claude();

    await idle();
    expect(words()).not.toBe(PROMPTS[0]);
    expect(sent()).toHaveLength(0);
  });

  it('wait while the visitor is in the field, and go on once it is left empty', async () => {
    act(() => field().focus());
    await idle();
    expect(words()).toBe(PROMPTS[0]);
    fireEvent.change(field(), { target: { value: 'a c' } });
    act(() => field().blur());
    await idle();
    expect(words()).toBe(PROMPTS[0]);
    fireEvent.change(field(), { target: { value: '' } });
    await turnOver();
    expect(words()).toBe(PROMPTS[1]);
  });

  it('wait while the visitor holds the model, wherever it is let go', async () => {
    fireEvent.pointerDown(screen.getByTestId('canvas'));
    await idle();
    expect(words()).toBe(PROMPTS[0]);
    fireEvent.pointerUp(window);
    await turnOver();
    expect(words()).toBe(PROMPTS[1]);
  });

  it('stop for good once the visitor asks for a model', async () => {
    const { send } = claude();

    await wait(BUILT_MS);
    ask('a cat');
    expect(screen.getByTestId('canvas').dataset).toMatchObject({ wait: 'thinking', away: 'true' });
    await send({ type: 'title', title: 'Cat', isNew: true }, { type: 'part', part: PART });
    expect(screen.getByTestId('canvas').dataset).toMatchObject({ wait: 'building', away: 'false', parts: '1' });
    await send({ type: 'done', ms: 2000, tokens: 5 });
    await idle();
    expect(thread().getByText('Cat: 1 parts, built in 2.0 s')).toBeInTheDocument();
    expect(screen.getByTestId('canvas').dataset).toMatchObject({ wait: 'off', away: 'false', parts: '1' });
    expect(screen.queryByRole('group', { name: EN.ai_tour })).not.toBeInTheDocument();
  });

  it('keep the model that was on its way out when the visitor asks just then', async () => {
    const { sent } = claude();

    await wait(BUILT_MS);

    while (away() === 'false') {
      await wait(20);
    }

    ask('add wings');
    await wait(LEAVE_MS * 2);
    expect(sent()).toMatchObject([{ base: { title: EN.ai_ex_ide } }]);
    expect(words()).not.toBe(PROMPTS[1]);
  });

  it('can be stopped, resumed and chosen by hand', async () => {
    fireEvent.click(screen.getByRole('button', { name: EN.ai_tour_pause }));
    await idle();
    expect(words()).toBe(PROMPTS[0]);
    fireEvent.click(screen.getByRole('button', { name: EN.ai_ex_cloud }));
    await wait(LEAVE_MS + 20);
    expect(words()).toBe(PROMPTS[3]);
    await idle();
    expect(words()).toBe(PROMPTS[3]);
    fireEvent.click(screen.getByRole('button', { name: EN.ai_tour_play }));
    await turnOver();
    expect(words()).toBe(PROMPTS[4]);
  });

  it('stay quiet for screen readers', async () => {
    await idle();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});

describe('the saved models under reduced motion', () => {
  it('do not change by themselves', async () => {
    vi.stubGlobal('ResizeObserver', undefined);
    await open();
    vi.useFakeTimers();
    act(() => canvas.ready());
    await idle();
    expect(words()).toBe(PROMPTS[0]);
    expect(screen.getByRole('button', { name: EN.ai_tour_play })).toBeInTheDocument();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
});
