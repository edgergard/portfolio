'use client';

import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '@/utils/reducedMotion';

/**
 * The page's splash of colour: a soft rose silk ribbon (rose into wine) that sways slowly behind a
 * section and scrolls with it. The hero carries the full-width one along its bottom; every other
 * section gets a kin of it (shorter, thinner, entering from one side, at another height), so the
 * colour stays an accent and the white or black theme still reads.
 * WebGL at half resolution on a transparent canvas, animated only while on screen. One still frame
 * under reduced motion; nothing at all where WebGL is missing.
 */
export const RIBBON_FRAGMENT = `precision highp float;
uniform vec2 R;uniform float T;uniform float K;
uniform float Y,A,TH,X0,X1,S,P;
const vec3 C1=vec3(.851,.541,.604),C2=vec3(.612,.239,.341);
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+17.;a*=.5;}return v;}
void main(){
 float x=gl_FragCoord.x/R.x;float yy=gl_FragCoord.y/R.x;float t=T+P;
 float y=Y*R.y/R.x+S*(x-.5)+A*(sin(x*2.4+t*.28)+.65*sin(x*5.1-t*.2))+A*.9*(fbm(vec2(x*1.6+P,t*.06))-.5);
 float th=TH*(1.+.3*sin(x*3.+t*.3));
 float d=(yy-y)/th;float a=exp(-d*d)*(.75+.25*sin(x*3.-t*.4));
 a+=exp(-pow((yy-y+TH*1.2)/(th*1.8),2.))*.25;
 float m=clamp((x-X0)/(X1-X0),0.,1.);a*=m*m*(3.-2.*m);
 a=clamp(a,0.,1.)*K;
 vec3 c=mix(C1,C2,clamp(x+.15*sin(t*.2),0.,1.));
 gl_FragColor=vec4(c*a,a);}`;

/**
 * Ribbon shapes, in units of the section's width (Y: height of the centre line from the bottom,
 * as a share of the section's height). X0 → X1: where it fades in, either way round.
 */
export const RIBBONS = {
  hero: { Y: 0.16, A: 0.028, TH: 0.031, X0: -1, X1: 0, S: 0, P: 0 },
  about: { Y: 0.78, A: 0.02, TH: 0.02, X0: 0.62, X1: 0.18, S: 0.05, P: 3 },
  experience: { Y: 0.5, A: 0.022, TH: 0.022, X0: 0.38, X1: 0.82, S: -0.04, P: 7 },
  projects: { Y: 0.9, A: 0.016, TH: 0.018, X0: -1, X1: 0, S: 0.02, P: 11 },
  certifications: { Y: 0.3, A: 0.02, TH: 0.02, X0: 0.6, X1: 0.15, S: -0.05, P: 5 },
  contact: { Y: 0.4, A: 0.024, TH: 0.026, X0: -1, X1: 0, S: 0.03, P: 13 },
} as const;

export type RibbonShape = keyof typeof RIBBONS;

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

/** Ribbon strength: a little softer on the dark theme, where colour glows more. */
const strength = () => (document.documentElement.dataset.theme === 'dark' ? 0.6 : 0.78);

/** Half resolution is plenty for a blurred ribbon. */
const SCALE = 0.5;

const setup = (canvas: HTMLCanvasElement, shape: RibbonShape) => {
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: true });

  if (!gl) {
    return null;
  }

  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!;

    gl.shaderSource(s, src);
    gl.compileShader(s);

    return s;
  };

  const program = gl.createProgram()!;

  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, RIBBON_FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return null;
  }

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, 'p');

  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (name: string) => gl.getUniformLocation(program, name);

  Object.entries(RIBBONS[shape]).forEach(([name, value]) => gl.uniform1f(u(name), value));
  const uR = u('R');
  const uT = u('T');
  const uK = u('K');

  const fit = () => {
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * SCALE));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * SCALE));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  const draw = (seconds: number) => {
    gl.uniform2f(uR, canvas.width, canvas.height);
    gl.uniform1f(uT, seconds);
    gl.uniform1f(uK, strength());
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return { fit, draw };
};

/** Time the still frame (and the start of the motion) is taken at: a pleasant curve. */
const START = 20;

/** Fills its section (which must be relative and isolate) behind the content. */
const Ribbon = ({ shape }: { shape: RibbonShape }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const gfx = canvas && setup(canvas, shape);

    if (!canvas || !gfx) {
      return undefined;
    }

    let raf = 0;
    let visible = false;
    const still = () => gfx.draw(START);
    const frame = (ms: number) => {
      gfx.draw(START + ms / 1000);
      raf = visible ? requestAnimationFrame(frame) : 0;
    };

    const resize = new ResizeObserver(() => {
      gfx.fit();
      still();
    });
    // Animate only while the section is on screen.
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !reduced && !raf) {
        raf = requestAnimationFrame(frame);
      }
    });
    // The theme toggle flips data-theme on <html>: redraw the still frame at the new strength.
    const theme = new MutationObserver(() => reduced && still());

    gfx.fit();
    still();
    resize.observe(canvas);
    seen.observe(canvas);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      seen.disconnect();
      theme.disconnect();
    };
  }, [reduced, shape]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      data-testid={`ribbon-${shape}`}
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
    />
  );
};

export default Ribbon;
