import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BuildEvent } from '@/lib/model3d/spec';
import { renderWithI18n } from '../../test/renderWithI18n';
import { EN } from '../../translations';
import Studio from './Studio';

const canvas = vi.hoisted(() => ({ ready: () => {} }));

vi.mock('../Hero/sceneSupport', () => ({ useIdleWebGL: () => true, usePrefersReducedMotion: () => true }));
vi.mock('./ModelCanvas', () => ({
  default: ({ parts, onReady }: { parts: unknown[]; onReady: () => void }) => {
    canvas.ready = onReady;

    return <div data-testid="canvas" data-parts={parts.length} />;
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
    expect(thread().getByText('Retro computer: 24 parts, a saved example')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: EN.ai_ex_computer_change }));
    expect(thread().getByText(/^Black computer: 17 parts/)).toBeInTheDocument();
    expect(thread().getAllByRole('listitem')).toHaveLength(2);
  });

  it('does not talk over a visitor who was faster than the scene', async () => {
    const { send } = claude();

    await open();
    ask('a cat');
    await send({ type: 'title', title: 'Cat', isNew: true }, { type: 'part', part: PART });
    act(() => canvas.ready());
    expect(thread().getByText('Cat: placing part 1')).toBeInTheDocument();
  });

  it('asks for a change of the model on screen and holds the next prompt until it is done', async () => {
    const { sent, send } = claude();

    await open();
    act(() => canvas.ready());
    ask('add wings');
    expect(sent()).toMatchObject([{ prompt: 'add wings', base: { title: 'Retro computer' } }]);
    await send({ type: 'title', title: 'Winged computer', isNew: false }, { type: 'part', part: PART });
    ask('and a hat');
    expect(sent()).toHaveLength(1);
    expect(field().value).toBe('and a hat');
    await send({ type: 'done', ms: 2000, tokens: 5 } satisfies BuildEvent);
    expect(thread().getByText('Winged computer: 1 parts, built in 2.0 s')).toBeInTheDocument();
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
    const suggestion = screen.getByRole('button', { name: EN.ai_ex_computer_change });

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
    expect(screen.getByRole('button', { name: EN.ai_ex_robot_prompt })).toBeInTheDocument();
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
    expect(screen.getByTestId('canvas')).toHaveAttribute('data-parts', '24');
  });
});
