import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { intersectEverything } from '../../test/intersect';
import { renderWithI18n } from '../../test/renderWithI18n';
import { EN } from '../../translations';
import LazyStudio from './LazyStudio';
import lazyStudioSource from './LazyStudio.tsx?raw';

/** The window and its scene are lazy chunks: a loaded full-suite run takes its time to import them. */
const SCENE_WAIT = { timeout: 8000 };

const scene = vi.hoisted(() => ({ fail: false }));

vi.mock('@react-three/fiber', () => ({
  Canvas: ({ frameloop }: { frameloop?: string }) => {
    if (scene.fail) {
      throw new Error('Error creating WebGL context.');
    }

    return <div data-testid="canvas" data-frameloop={frameloop} />;
  },
  useFrame: () => {},
  useThree: () => ({}),
}));

const settle = () => act(() => new Promise(resolve => setTimeout(resolve, 50)));

describe('LazyStudio', () => {
  beforeEach(() => {
    vi.stubGlobal('WebGLRenderingContext', class {});
    // jsdom has no WebGL; pretend a context can be created.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      { getExtension: () => null } as unknown as RenderingContext,
    );
  });

  afterEach(() => {
    scene.fail = false;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('loads the window on demand, in the browser only, with the glass placeholder meanwhile', () => {
    expect(lazyStudioSource).toMatch(
      /dynamic\(\(\) => import\('\.\.\/Studio\/Studio'\), \{ ssr: false, loading: StudioPlaceholder \}\)/,
    );
  });

  it('shows only the placeholder until the section nears the viewport', async () => {
    const { container } = renderWithI18n(<LazyStudio />);

    await settle();
    expect(container.querySelector('.studio')).toHaveAttribute('aria-hidden');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('opens the conversation and a live scene once the section nears the viewport', async () => {
    intersectEverything();
    renderWithI18n(<LazyStudio />);
    expect(await screen.findByLabelText(EN.ai_label, {}, SCENE_WAIT)).toHaveAttribute('maxlength', '160');
    expect(screen.getByRole('heading', { level: 3, name: EN.ai_title })).toBeInTheDocument();
    expect(await screen.findByTestId('canvas', {}, SCENE_WAIT)).toHaveAttribute('data-frameloop', 'always');
  });

  it('says so without WebGL', async () => {
    intersectEverything();
    vi.stubGlobal('WebGLRenderingContext', undefined);
    renderWithI18n(<LazyStudio />);
    await screen.findByText(EN.ai_no_webgl, {}, SCENE_WAIT);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByTestId('canvas')).not.toBeInTheDocument();
  });

  it('says so when a context cannot be created', async () => {
    intersectEverything();
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    renderWithI18n(<LazyStudio />);
    await screen.findByText(EN.ai_no_webgl, {}, SCENE_WAIT);
    expect(screen.queryByTestId('canvas')).not.toBeInTheDocument();
  });

  it('says so when the scene throws', async () => {
    intersectEverything();
    scene.fail = true;
    // React logs the caught error; it is expected here.
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderWithI18n(<LazyStudio />);
    await screen.findByText(EN.ai_no_webgl, {}, SCENE_WAIT);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});
