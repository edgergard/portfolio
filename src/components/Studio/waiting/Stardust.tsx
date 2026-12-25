import { useRef } from 'react';
import type { Group } from 'three';
import { useFrame } from '@react-three/fiber';
import type { WaitProps } from './types';

const Stardust = ({ phase }: WaitProps) => {
  const root = useRef<Group>(null);

  useFrame(() => {
    if (root.current) {
      root.current.visible = phase !== 'off';
    }
  });

  return (
    <group ref={root} visible={false}>
      <mesh>
        <icosahedronGeometry args={[0.4, 4]} />
        <meshStandardMaterial color="#e4e4e7" />
      </mesh>
    </group>
  );
};

export default Stardust;
