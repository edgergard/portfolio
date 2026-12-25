import { fireEvent, render, screen, within } from '@testing-library/react';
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

it('says everything in both languages', () => {
  const keys = (dict: object) => Object.keys(dict).filter(key => key.startsWith('va_')).sort();

  expect(keys(ua)).toEqual(keys(en));
});
