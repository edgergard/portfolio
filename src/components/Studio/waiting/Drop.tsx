import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  FramebufferTexture, LinearFilter, MirroredRepeatWrapping, type Group, type Mesh,
  type ShaderMaterialParameters, type WebGLRenderer,
} from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useCurrentTheme } from '../../../theme';
import { MAX_DT } from '../../Hero/motion';
import { whenProgramsReady } from '../../Hero/warmup';
import { createLiquid } from './dropMotion';
import { createDropUniforms, dropFragment, dropVertex, splashFragment } from './dropShader';
import type { WaitProps } from './types';

/** Room for the drops, their glow and the last wink around the middle of the stage. */
const SIZE = 2.7;
/** The window's glass over the wine: the canvas is clear there, so the drops can't see it. */
const WINE = { dark: '#3c0610', light: '#a00e2c' };

/**
 * Look 2: a big drop of liquid glass that thinks, then drains into droplets that carry the parts
 * to the model. Two quads in front of everything else, which is copied from the screen first: one
 * for the liquid and one for the splashes under it.
 */
const Drop = (props: WaitProps) => {
  const root = useRef<Group>(null);
  const splashes = useRef<Mesh>(null);
  const uniforms = useMemo(createDropUniforms, []);
  // Kept from render to render: with new arguments the materials would be made anew, and their
  // shaders linked again, each time a part arrives.
  const [splashArgs, dropArgs] = useMemo<[ShaderMaterialParameters][]>(() => [
    [{ uniforms, vertexShader: dropVertex, fragmentShader: splashFragment }],
    [{ uniforms, vertexShader: dropVertex, fragmentShader: dropFragment }],
  ], [uniforms]);
  const liquid = useMemo(() => createLiquid(uniforms), [uniforms]);
  const gl = useThree(state => state.gl);
  const view = useThree(state => state.scene);
  const camera = useThree(state => state.camera);
  const size = useThree(state => state.size);
  const dpr = useThree(state => state.viewport.dpr);
  const theme = useCurrentTheme();
  const tapped = useRef(false);
  const ready = useRef(false);
  /** The frame the picture was last copied in: both quads read the same one. */
  const copied = useRef(-1);
  const [width, height] = [Math.floor(size.width * dpr), Math.floor(size.height * dpr)];

  const scene = useMemo(() => {
    const texture = new FramebufferTexture(Math.max(1, width), Math.max(1, height));

    texture.minFilter = LinearFilter;
    texture.magFilter = LinearFilter;
    // What lies past the edge of the panel is made of what is before it.
    texture.wrapS = MirroredRepeatWrapping;
    texture.wrapT = MirroredRepeatWrapping;

    return texture;
  }, [width, height]);

  useEffect(() => {
    uniforms.uWine.value.set(WINE[theme]);
  }, [uniforms, theme]);

  useEffect(() => {
    uniforms.uScene.value = scene;

    return () => scene.dispose();
  }, [uniforms, scene]);

  // Long done by the scene's warm-up, unless the look is chosen later: then the drop waits for its
  // shader, and the page doesn't.
  useEffect(() => {
    let alive = true;

    if (root.current) {
      whenProgramsReady(gl, gl.compile(root.current, camera, view), () => alive)
        .then((done) => {
          // A wait given up by a cleanup must not take back what the next one found out.
          ready.current ||= done;
        });
    }

    return () => {
      alive = false;
    };
  }, [gl, camera, view]);

  useEffect(() => {
    const canvas = gl.domElement;
    const tap = () => {
      tapped.current = true;
    };

    canvas.addEventListener('pointerdown', tap);

    return () => canvas.removeEventListener('pointerdown', tap);
  }, [gl]);

  // The liquid is drawn after the model: by then it is on screen.
  const copy = useCallback((renderer: WebGLRenderer) => {
    const { frame } = renderer.info.render;

    if (copied.current !== frame) {
      copied.current = frame;
      renderer.copyFramebufferToTexture(scene);
    }
  }, [scene]);

  useFrame((_, delta) => {
    if (root.current && splashes.current && ready.current) {
      root.current.visible = liquid.step(props, tapped.current, Math.min(delta, MAX_DT));
      splashes.current.visible = liquid.splashing();
      tapped.current = false;
    }
  });

  return (
    <group ref={root} visible={false}>
      <mesh
        ref={splashes}
        renderOrder={-2}
        frustumCulled={false}
        onBeforeRender={copy}
      >
        <planeGeometry args={[SIZE, SIZE]} />
        <shaderMaterial
          args={splashArgs}
          transparent
          premultipliedAlpha
          depthTest={false}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh
        // Before the floor under the model, which would cut the drops off with its depth.
        renderOrder={-1}
        frustumCulled={false}
        onBeforeRender={copy}
      >
        <planeGeometry args={[SIZE, SIZE]} />
        <shaderMaterial
          args={dropArgs}
          transparent
          premultipliedAlpha
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
};

export default Drop;
