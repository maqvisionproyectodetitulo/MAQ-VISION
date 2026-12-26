import { Canvas } from '@react-three/fiber';
import { Bounds, Center, Environment, Html, OrbitControls, useGLTF } from '@react-three/drei';
import { Suspense, useMemo } from 'react';

type Props = { selected: string; onSelect: (id: string) => void; exploded: boolean };

function ExcavatorModel() {
  const { scene } = useGLTF(`${import.meta.env.BASE_URL}models/excavadora.glb`);
  const model = useMemo(() => scene.clone(true), [scene]);

  return (
    <Bounds fit clip observe margin={1.25}>
      <Center>
        <primitive object={model} />
      </Center>
    </Bounds>
  );
}

function LoadingModel() {
  return <Html center><div style={{ color: '#d7e7f0', background: '#102638', border: '1px solid #31546a', borderRadius: 8, padding: '12px 16px', fontSize: 12, whiteSpace: 'nowrap' }}>Cargando modelo 3D...</div></Html>;
}

export default function ExcavatorScene({ selected, onSelect, exploded }: Props) {
  return (
    <div className="scene">
      <Canvas shadows camera={{ position: [5, 3.5, 6], fov: 42 }}>
        <color attach="background" args={['#0b1623']} />
        <ambientLight intensity={1.5} />
        <directionalLight position={[5, 8, 5]} intensity={2.2} castShadow />
        <Suspense fallback={<LoadingModel />}>
          <ExcavatorModel />
          <Environment preset="city" />
        </Suspense>
        <OrbitControls makeDefault enableDamping minDistance={2} maxDistance={30} />
      </Canvas>
      <div className="scene-hint">ARRASTRA PARA ROTAR · RUEDA PARA ZOOM</div>
      <div className="scene-tag">MODELO 3D GLB · MAQ-VISION</div>
    </div>
  );
}

useGLTF.preload(`${import.meta.env.BASE_URL}models/excavadora.glb`);
