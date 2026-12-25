import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INTRO, SUGGESTIONS } from '@/lib/assistant/protocol';
import { I18nProvider } from '@/lib/i18n-client';
import en from '@/translations/en.json';
import ua from '@/translations/ua.json';
import AssistantDock from './AssistantDock';
import AssistantProvider from './AssistantProvider';
import HeroAssistant from './HeroAssistant';
import { setSoundOn } from './voice/sound';

const server = vi.fn();

const open = () => {
  render(
    <I18nProvider lang="en" dict={en}>
      <AssistantProvider>
        <HeroAssistant />
        <AssistantDock />
      </AssistantProvider>
    </I18nProvider>,
  );

  // The floating menu, folded in the corner, has the same name.
  return within(screen.getAllByRole('region', { name: en.va_title })[0]);
};

const written = (text: string) => async () => new Response(
  [{ type: 'lang', lang: 'en' }, { type: 'text', text }, { type: 'done' }]
    .map(event => `${JSON.stringify(event)}\n`).join(''),
);

/** A page without the first screen: the menu waits in the corner. */
const openCorner = () => {
  render(
    <I18nProvider lang="en" dict={en}>
      <AssistantProvider><AssistantDock /></AssistantProvider>
    </I18nProvider>,
  );

  return document.querySelector<HTMLButtonElement>('.va-button')!;
};

const type = (menu: ReturnType<typeof open>, question: string) => {
  const field = menu.getByLabelText(en.va_field);

  fireEvent.change(field, { target: { value: question } });
  fireEvent.submit(field.closest('form')!);
};

describe('the menu on the first screen', () => {
  beforeEach(() => {
    server.mockReset();
    vi.stubGlobal('fetch', server);
    setSoundOn(false);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('answers a typed question and tells a screen reader once', async () => {
    const menu = open();

    server.mockImplementationOnce(written('Yes. He built a portal with it.'));
    type(menu, 'Does he know Vue?');
    expect(await menu.findByText('Yes. He built a portal with it.')).toBeVisible();
    expect(menu.getByText('Does he know Vue?')).toBeVisible();
    expect(menu.getByLabelText(en.va_field)).toHaveValue('');

    const live = document.querySelectorAll('[aria-live]');

    expect(live).toHaveLength(1);
    expect(live[0]).toHaveTextContent('Yes. He built a portal with it.');
  });

  it('introduces him for free when the sound is off', async () => {
    const menu = open();

    fireEvent.click(menu.getByRole('button', { name: SUGGESTIONS.en[0] }));
    expect(await menu.findByText(INTRO.en)).toBeVisible();
    expect(server).not.toHaveBeenCalled();
  });

  it('gives his contacts when the assistant is of no help', async () => {
    const menu = open();

    server.mockImplementationOnce(async () => Response.json({ error: 'not_configured' }, { status: 503 }));
    type(menu, 'Does he know Vue?');
    expect(await menu.findByText(en.va_error_not_configured, { exact: false })).toBeVisible();
    expect(menu.getByRole('link', { name: 'Telegram' })).toHaveAttribute('href', expect.stringContaining('t.me/'));
    expect(menu.getByRole('link', { name: en.email })).toHaveAttribute('href', expect.stringMatching(/^mailto:/));
  });

  it('remembers that the sound is off', () => {
    const menu = open();
    const sound = () => menu.getByRole('button', { name: en.va_sound });

    expect(sound()).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(sound());
    expect(sound()).toHaveAttribute('aria-pressed', 'true');
    expect(localStorage.getItem('assistant-sound')).not.toBe('off');
  });
});

describe('the menu in the corner', () => {
  beforeEach(() => {
    server.mockReset();
    vi.stubGlobal('fetch', server);
    setSoundOn(false);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('unfolds with the introduction and folds on Escape', async () => {
    const button = openCorner();

    expect(button).toHaveAccessibleName(en.va_title);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(button);
    expect(await screen.findByText('assistant.', { exact: false, selector: 'span' })).toBeInTheDocument();
    await waitFor(() => expect(button).toHaveAccessibleName(en.va_talk));
    expect(button).not.toHaveAttribute('aria-expanded');
    expect(button).toHaveFocus();

    fireEvent.keyDown(button, { key: 'Escape' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();
  });

  it('stops the answer from the corner instead of unfolding', async () => {
    const button = openCorner();

    fireEvent.click(button);
    await waitFor(() => expect(button).toHaveAccessibleName(en.va_talk));
    server.mockImplementationOnce(() => new Promise(() => {}));
    fireEvent.click(screen.getByRole('button', { name: SUGGESTIONS.en[1] }));
    // The chip is gone, but Escape still has to reach the menu.
    expect(screen.queryByRole('button', { name: SUGGESTIONS.en[1] })).toBeNull();
    expect(button).toHaveFocus();

    fireEvent.click(screen.getByRole('button', { name: en.va_close }));
    expect(button).toHaveAccessibleName(en.va_stop);
    fireEvent.click(button);
    expect(button).toHaveAccessibleName(en.va_title);
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('reads an answer out in the language it is written in', async () => {
    const button = openCorner();
    const live = document.querySelector('[aria-live]')!;

    fireEvent.click(button);
    await waitFor(() => expect(button).toHaveAccessibleName(en.va_talk));
    server.mockImplementationOnce(async () => new Response(
      [{ type: 'lang', lang: 'uk' }, { type: 'text', text: 'Так, знає.' }, { type: 'done' }]
        .map(event => `${JSON.stringify(event)}\n`).join(''),
    ));

    const field = screen.getByLabelText(en.va_field);

    fireEvent.change(field, { target: { value: 'Чи знає він Vue?' } });
    fireEvent.submit(field.closest('form')!);
    await waitFor(() => expect(live).toHaveTextContent('Так, знає.'));
    expect(live).toHaveAttribute('lang', 'uk');

    server.mockImplementationOnce(async () => Response.json({ error: 'failed' }, { status: 500 }));
    fireEvent.change(field, { target: { value: 'А React?' } });
    fireEvent.submit(field.closest('form')!);
    await waitFor(() => expect(live).not.toHaveTextContent('Так, знає.'));
    await waitFor(() => expect(live).not.toBeEmptyDOMElement());
    expect(live).not.toHaveAttribute('lang');
  });
});

it('says everything in both languages', () => {
  const keys = (dict: object) => Object.keys(dict).filter(key => key.startsWith('va_')).sort();

  expect(keys(ua)).toEqual(keys(en));
});
