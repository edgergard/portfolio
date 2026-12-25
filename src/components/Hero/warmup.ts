import type { Material, WebGLRenderer } from 'three';

const POLL_MS = 10;

type ProgramState = { currentProgram?: { isReady: () => boolean } };

/**
 * Resolves true once every material's program has linked (the same polling as
 * renderer.compileAsync), or false as soon as isAlive() turns false. Without that exit the
 * loop would poll forever after an unmount, since a lost context never reports "ready".
 */
export const whenProgramsReady = (
  gl: WebGLRenderer,
  materials: Set<Material>,
  isAlive: () => boolean,
) =>
  new Promise<boolean>((resolve) => {
    const check = () => {
      if (!isAlive()) {
        resolve(false);

        return;
      }

      materials.forEach((material) => {
        const { currentProgram } = gl.properties.get(material) as ProgramState;

        if (!currentProgram || currentProgram.isReady()) {
          materials.delete(material);
        }
      });

      if (materials.size === 0) {
        resolve(true);
      } else {
        setTimeout(check, POLL_MS);
      }
    };

    check();
  });
