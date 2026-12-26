import { Canvas } from '@react-three/fiber';
import { Bounds, Center, Environment, Html, OrbitControls, useGLTF } from '@react-three/drei';
import { Suspense, useMemo } from 'react';
import { MeshStandardMaterial } from 'three';

function TerrainBackdrop() {
  const earth = useMemo(() => new MeshStandardMaterial({ color: '#756044', roughness: 1 }), []);
  const grass = useMemo(() => new MeshStandardMaterial({ color: '#526447', roughness: 1 }), []);
  const hill = useMemo(() => new MeshStandardMaterial({ color: '#455b48', roughness: 1 }), []);
  const trunk = useMemo(() => new MeshStandardMaterial({ color: '#493a2b', roughness: 1 }), []);
  const foliage = useMemo(() => new MeshStandardMaterial({ color: '#263f32', roughness: 1 }), []);

  const trees = [
    [-10, -8, 2.1], [-7, -11, 2.8], [-3.8, -12, 2.2],
    [4.5, -12, 2.6], [8, -10, 2.2], [11, -7, 2.8],
    [-12, -2, 1.9], [12, -2, 2.0],
  ] as const;

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.05, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <primitive object={earth} attach="material" />
      </mesh>
      <mesh position={[-13, -1.0, -19]} scale={[17, 5, 7]}>
        <sphereGeometry args={[1, 24, 16]} />
        <primitive object={hill} attach="material" />
      </mesh>
      <mesh position={[13, -1.0, -22]} scale={[19, 6, 8]}>
        <sphereGeometry args={[1, 24, 16]} />
        <primitive object={grass} attach="material" />
      </mesh>
      {trees.map(([x, z, h], i) => (
        <group key={i} position={[x, -2.05, z]}>
          <mesh position={[0, h * 0.28, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.2, h * 0.56, 7]} />
            <primitive object={trunk} attach="material" />
          </mesh>
          <mesh position={[0, h * 0.72, 0]} castShadow>
            <coneGeometry args={[h * 0.34, h * 0.8, 8]} />
            <primitive object={foliage} attach="material" />
          </mesh>
          <mesh position={[0, h * 1.02, 0]} castShadow>
            <coneGeometry args={[h * 0.24, h * 0.62, 8]} />
            <primitive object={foliage} attach="material" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ExcavatorModel() {
  const { scene } = useGLTF(`${import.meta.env.BASE_URL}models/excavadora.glb`);
  const model = useMemo(() => {
    const clone = scene.clone(true);

    const yellow = new MeshStandardMaterial({ color: '#f2b500', metalness: 0.28, roughness: 0.48 });
    const dark = new MeshStandardMaterial({ color: '#252b31', metalness: 0.62, roughness: 0.58 });
    const track = new MeshStandardMaterial({ color: '#171b20', metalness: 0.72, roughness: 0.72 });
    const steel = new MeshStandardMaterial({ color: '#aeb9c2', metalness: 0.88, roughness: 0.24 });
    const glass = new MeshStandardMaterial({ color: '#173b50', metalness: 0.35, roughness: 0.16, transparent: true, opacity: 0.72 });
    const hose = new MeshStandardMaterial({ color: '#101316', metalness: 0.18, roughness: 0.82 });

    clone.traverse((object) => {
      if (!(object as any).isMesh) return;
      const mesh = object as any;
      const name = mesh.name.toUpperCase();

      if (/GLASS|WINDSHIELD/.test(name)) {
        mesh.material = glass;
      } else if (/PISTON|PISTON_ROD|CYLINDER_BARREL|HYDRAULIC_HOSE|HOSE/.test(name)) {
        mesh.material = /PISTON/.test(name) ? steel : hose;
      } else if (/TRACK|TREAD|IDLER|SPROCKET|ROLLER|UNDERCARRIAGE|STEP|TOOTH|CUTTING_EDGE/.test(name)) {
        mesh.material = track;
      } else if (/PIN|ROD|HUB|CAP|WIPER/.test(name)) {
        mesh.material = steel;
      } else if (/CAB_WINDOW_PILLAR|MULLION|SEAT|VENT_SLAT|VENT_PANEL|EXHAUST|COUNTERWEIGHT|FRAME/.test(name)) {
        mesh.material = dark;
      } else {
        mesh.material = yellow;
      }

      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });

    return clone;
  }, [scene]);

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

export default function ExcavatorScene() {
  return (
    <div className="scene">
      <Canvas shadows camera={{ position: [5, 3.5, 6], fov: 42 }}>
        <color attach="background" args={['#a9c4d1']} />
        <fog attach="fog" args={['#a9c4d1', 22, 65]} />
        <ambientLight intensity={1.35} />
        <directionalLight position={[5, 10, 5]} intensity={2.1} castShadow />
        <Suspense fallback={<LoadingModel />}>
          <TerrainBackdrop />
          <ExcavatorModel />
          <Environment preset="sunset" />
        </Suspense>
        <OrbitControls makeDefault enableDamping minDistance={2} maxDistance={30} />
      </Canvas>
      <div className="scene-hint">ARRASTRA PARA ROTAR · RUEDA PARA ZOOM</div>
      <div className="scene-tag">MODELO 3D GLB · MAQ-VISION</div>
    </div>
  );
}

useGLTF.preload(`${import.meta.env.BASE_URL}models/excavadora.glb`);
