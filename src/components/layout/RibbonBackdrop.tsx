'use client';

import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '@/utils/reducedMotion';

/**
 * The page's one splash of colour: a thin rose silk ribbon that sways slowly along the bottom of
 * the viewport, behind everything (fixed, so content and the glass scroll over it). One colour pair,
 * rose into wine, kept to about a fifth of the screen so the white or black theme still reads.
 * WebGL at half resolution with a transparent canvas, so the body's theme colour shows through.
 * One still frame under reduced motion; nothing at all where WebGL is missing.
 */
export const RIBBON_FRAGMENT = `precision highp float;
uniform vec2 R;uniform float T;uniform float K;
const vec3 C1=vec3(.851,.541,.604),C2=vec3(.612,.239,.341);
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+17.;a*=.5;}return v;}
void main(){
 vec2 uv=gl_FragCoord.xy/R;float t=T;
 float y=.16+.045*sin(uv.x*2.4+t*.28)+.03*sin(uv.x*5.1-t*.2)+.04*(fbm(vec2(uv.x*1.6,t*.06))-.5);
 float th=.05+.015*sin(uv.x*3.+t*.3);
 float d=(uv.y-y)/th;float a=exp(-d*d)*(.75+.25*sin(uv.x*3.-t*.4));
 a+=exp(-pow((uv.y-y+.06)/(th*1.8),2.))*.25;
 a=clamp(a,0.,1.)*K;
 vec3 c=mix(C1,C2,clamp(uv.x+.15*sin(t*.2),0.,1.));
 gl_FragColor=vec4(c*a,a);}`;

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

/** Ribbon strength: a little softer on the dark theme, where colour glows more. */
const strength = () => (document.documentElement.dataset.theme === 'dark' ? 0.6 : 0.78);

/** Half resolution is plenty for a blurred ribbon. */
const SCALE = 0.5;

const setup = (canvas: HTMLCanvasElement) => {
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
  const uR = gl.getUniformLocation(program, 'R');
  const uT = gl.getUniformLocation(program, 'T');
  const uK = gl.getUniformLocation(program, 'K');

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

const RibbonBackdrop = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const gfx = canvas && setup(canvas);

    if (!canvas || !gfx) {
      return undefined;
    }

    let raf = 0;
    const still = () => gfx.draw(START);
    const resize = new ResizeObserver(() => {
      gfx.fit();
      if (reduced) {
        still();
      }
    });
    // The theme toggle flips data-theme on <html>: redraw the still frame at the new strength.
    const theme = new MutationObserver(() => reduced && still());

    resize.observe(canvas);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    gfx.fit();
    if (reduced) {
      still();
    } else {
      const frame = (ms: number) => {
        gfx.draw(START + ms / 1000);
        raf = requestAnimationFrame(frame);
      };

      raf = requestAnimationFrame(frame);
    }

    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      theme.disconnect();
    };
  }, [reduced]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      data-testid="ribbon-backdrop"
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
    />
  );
};

export default RibbonBackdrop;
