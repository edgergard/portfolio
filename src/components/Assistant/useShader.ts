import { useEffect, useRef } from 'react';
import { useOnScreen } from '../Hero/sceneSupport';

const VERTEX = `#version 300 es
  const vec2 CORNERS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
  void main() { gl_Position = vec4(CORNERS[gl_VertexID], 0.0, 1.0); }
`;

export type SetUniform = (name: string, ...values: number[] | [Float32Array]) => void;

/** One full-canvas shader without three.js: the button lives on every page. */
const createProgram = (gl: WebGL2RenderingContext, vertex: string, fragment: string) => {
  const program = gl.createProgram()!;

  const add = (type: number, source: string) => {
    const shader = gl.createShader(type)!;

    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  };

  add(gl.VERTEX_SHADER, vertex);
  add(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const shaders = gl.getAttachedShaders(program) ?? [];
    const log = shaders.map(shader => gl.getShaderInfoLog(shader)).join('\n');

    throw new Error(`Assistant shader: ${gl.getProgramInfoLog(program)}\n${log}`);
  }

  return program;
};

type Options = {
  fragment: string;
  /** With its own vertex shader the picture is made of this many points instead of a full canvas. */
  vertex?: string;
  points?: number;
  /** Sets the uniforms of a frame; returns the canvas size in CSS px it should be drawn for. */
  frame: (set: SetUniform, dt: number, el: HTMLCanvasElement) => { width: number; height: number };
  maxDpr?: number;
};

/** Longest step a frame takes, so a stalled tab does not make the picture jump. */
const MAX_DT = 0.05;

/** The picture is decoration: a driver that rejects the shader must not take the page down. */
const tryProgram = (gl: WebGL2RenderingContext, vertex: string, fragment: string) => {
  try {
    return createProgram(gl, vertex, fragment);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn('The assistant goes on without its picture.', error);

    return null;
  }
};

/** Draws a shader into the canvas while it is on screen. Without WebGL 2 the canvas stays empty. */
export const useShader = ({
  fragment, vertex = VERTEX, points = 0, frame, maxDpr = 2,
}: Options) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const onScreen = useOnScreen(canvas);
  const latest = useRef(frame);

  useEffect(() => {
    latest.current = frame;
  });

  useEffect(() => {
    const el = canvas.current;
    const gl = onScreen
      ? el?.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'low-power' })
      : null;

    if (!el || !gl) {
      return undefined;
    }

    const program = tryProgram(gl, vertex, fragment);

    if (!program) {
      return undefined;
    }

    const places = new Map<string, WebGLUniformLocation | null>();
    const set: SetUniform = (name, ...values) => {
      if (!places.has(name)) {
        places.set(name, gl.getUniformLocation(program, name));
      }

      const at = places.get(name)!;
      const [first] = values;

      if (first instanceof Float32Array) {
        gl.uniform1fv(at, first);
      } else {
        const [x, y, z] = values as number[];

        [() => gl.uniform1f(at, x), () => gl.uniform2f(at, x, y), () => gl.uniform3f(at, x, y, z)][
          values.length - 1
        ]();
      }
    };

    if (points) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }

    let last = performance.now();
    let id = 0;

    const draw = (now: number) => {
      id = requestAnimationFrame(draw);
      gl.useProgram(program);
      const dt = Math.min((now - last) / 1000, MAX_DT);
      const { width, height } = latest.current(set, dt, el);
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const w = Math.max(1, Math.round(width * dpr));
      const h = Math.max(1, Math.round(height * dpr));

      last = now;

      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
      }

      gl.viewport(0, 0, w, h);
      set('uSize', w, h);
      set('uDpr', dpr);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(points ? gl.POINTS : gl.TRIANGLES, 0, points || 3);
    };

    id = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(id);
      gl.deleteProgram(program);
    };
  }, [fragment, vertex, points, maxDpr, onScreen]);

  return canvas;
};
