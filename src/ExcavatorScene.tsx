import { Canvas } from '@react-three/fiber';
import { Bounds, Environment, Html, OrbitControls, useGLTF } from '@react-three/drei';
import { Suspense, useMemo } from 'react';
import { Box3, DataTexture, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three';

function TerrainBackdrop() {
  const soilTexture = useMemo(() => {
    const size = 256;
    const data = new Uint8Array(size * size * 4);
    let seed = 42;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < size * size; i++) {
      const grain = Math.floor(random() * 34);
      const fleck = random() > 0.985 ? 24 : 0;
      data[i * 4] = 112 + grain + fleck;
      data[i * 4 + 1] = 91 + grain + fleck;
      data[i * 4 + 2] = 66 + grain;
      data[i * 4 + 3] = 255;
    }
    const texture = new DataTexture(data, size, size);
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.repeat.set(10, 10);
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }, []);

  const earth = useMemo(() => new MeshStandardMaterial({ map: soilTexture, color: '#b3a18a', roughness: 1 }), [soilTexture]);
  const hill = useMemo(() => new MeshStandardMaterial({ color: '#536b55', roughness: 1 }), []);
  const trunk = useMemo(() => new MeshStandardMaterial({ color: '#554333', roughness: 1 }), []);
  const foliage = useMemo(() => new MeshStandardMaterial({ color: '#35513b', roughness: 1 }), []);
  const foliageLight = useMemo(() => new MeshStandardMaterial({ color: '#496746', roughness: 1 }), []);

  const trees = [
    [-13, -15, 2.8], [-10, -18, 3.4], [-6, -17, 2.7],
    [7, -19, 3.1], [11, -16, 3.5], [15, -13, 2.8],
    [-15, -7, 2.5], [16, -6, 2.7], [19, -17, 3.2],
  ] as const;

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.8, 0]} receiveShadow>
        <planeGeometry args={[240, 240]} />
        <primitive object={earth} attach="material" />
      </mesh>
      <mesh position={[-15, -1.6, -32]} scale={[24, 4.5, 8]}>
        <sphereGeometry args={[1, 48, 32]} />
        <primitive object={hill} attach="material" />
      </mesh>
      <mesh position={[18, -1.7, -36]} scale={[28, 5, 9]}>
        <sphereGeometry args={[1, 48, 32]} />
        <primitive object={hill} attach="material" />
      </mesh>
      {trees.map(([x, z, h], i) => (
        <group key={i} position={[x, -2.8, z]}>
          <mesh position={[0, h * 0.3, 0]} castShadow>
            <cylinderGeometry args={[0.10, 0.18, h * 0.6, 12]} />
            <primitive object={trunk} attach="material" />
          </mesh>
          <mesh position={[0, h * 0.72, 0]} scale={[0.72, 0.9, 0.72]} castShadow>
            <sphereGeometry args={[h * 0.32, 16, 12]} />
            <primitive object={foliage} attach="material" />
          </mesh>
          <mesh position={[0.13, h * 0.9, 0.08]} scale={[0.62, 0.72, 0.62]} castShadow>
            <sphereGeometry args={[h * 0.29, 16, 12]} />
            <primitive object={foliageLight} attach="material" />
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
      const originalMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const materialNames = originalMaterials.map((material: any) => material?.name ?? '').join(' ').toUpperCase();
      const name = (mesh.name + ' ' + materialNames).toUpperCase();

      if (/GLASS|WINDSHIELD|WINDOW|WIN\b|CRISTAL|VIDRIO|CAB_GLAZ|GLAZING/.test(name)) mesh.material = glass;
      else if (/PISTON|PISTON_ROD|CYLINDER_BARREL|HYDRAULIC_HOSE|HOSE/.test(name)) mesh.material = /PISTON/.test(name) ? steel : hose;
      else if (/TRACK|TREAD|IDLER|SPROCKET|ROLLER|UNDERCARRIAGE|STEP|TOOTH|CUTTING_EDGE/.test(name)) mesh.material = track;
      else if (/PIN|ROD|HUB|CAP|WIPER/.test(name)) mesh.material = steel;
      else if (/CAB_WINDOW_PILLAR|MULLION|SEAT|VENT_SLAT|VENT_PANEL|EXHAUST|COUNTERWEIGHT|FRAME/.test(name)) mesh.material = dark;
      else mesh.material = yellow;

      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });

    // Ajustar la altura real del modelo usando su caja envolvente.
    // La cara inferior de las orugas queda exactamente sobre el plano del terreno.
    clone.updateMatrixWorld(true);
    const bounds = new Box3().setFromObject(clone);
    const center = new Vector3();
    bounds.getCenter(center);
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y += -2.8 - bounds.min.y;
    clone.updateMatrixWorld(true);

    return clone;
  }, [scene]);

  return (
    <Bounds fit clip observe margin={1.25}>
      <group position={[0, 0, 0]}>
        <primitive object={model} />
      </group>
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
        <color attach="background" args={['#b7cbd3']} />
        <fog attach="fog" args={['#b7cbd3', 28, 95]} />
        <ambientLight intensity={1.15} />
        <directionalLight position={[-8, 14, 7]} intensity={2.4} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} />
        <Suspense fallback={<LoadingModel />}>
          <TerrainBackdrop />
          <ExcavatorModel />
          <Environment preset="forest" />
        </Suspense>
        <OrbitControls makeDefault enableDamping minDistance={2} maxDistance={30} />
      </Canvas>
      <div className="scene-hint">ARRASTRA PARA ROTAR · RUEDA PARA ZOOM</div>
      <div className="scene-tag">MODELO 3D GLB · MAQ-VISION</div>
    </div>
  );
}

useGLTF.preload(`${import.meta.env.BASE_URL}models/excavadora.glb`);
