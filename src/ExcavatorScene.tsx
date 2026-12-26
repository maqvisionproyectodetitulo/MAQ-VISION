import { Canvas, useThree } from '@react-three/fiber';
import { Bounds, Environment, Html, OrbitControls, useGLTF, useTexture } from '@react-three/drei';
import { Suspense, useEffect, useMemo } from 'react';
import { Box3, MeshStandardMaterial, SRGBColorSpace, Vector3 } from 'three';

function PhotographicBackdrop() {
  const texture = useTexture(`${import.meta.env.BASE_URL}paisaje.png`);
  const { scene } = useThree();

  useEffect(() => {
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
    scene.background = texture;
    return () => {
      if (scene.background === texture) scene.background = null;
    };
  }, [scene, texture]);

  return null;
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
    const lampLens = new MeshStandardMaterial({ color: '#f4e8c5', emissive: '#b58a35', emissiveIntensity: 0.22, metalness: 0.18, roughness: 0.2 });

    clone.traverse((object) => {
      if (!(object as any).isMesh) return;
      const mesh = object as any;
      const originalMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const materialNames = originalMaterials.map((material: any) => material?.name ?? '').join(' ').toUpperCase();
      const name = (mesh.name + ' ' + materialNames).toUpperCase();

      if (/HEADLIGHT|WORK.?LIGHT|LAMP|FOCO|FARO|LENTE/.test(name)) mesh.material = lampLens;
      else if (/GLASS|WINDSHIELD|WINDOW|WIN\\b|CRISTAL|VIDRIO|CAB_GLAZ|GLAZING/.test(name)) mesh.material = glass;
      else if (/PISTON|PISTON_ROD|CYLINDER_BARREL|HYDRAULIC_HOSE|HOSE/.test(name)) mesh.material = /PISTON/.test(name) ? steel : hose;
      else if (/TRACK|TREAD|IDLER|SPROCKET|ROLLER|UNDERCARRIAGE|TOOTH|CUTTING_EDGE/.test(name)) mesh.material = track;
      else if (/WINDOW.?FRAME|PILLAR|MULLION|TRIM|SEAL|GASKET|RUBBER|MIRROR|WIPER|GRILLE|GRILL|VENT|EXHAUST|HANDLE|STEP|RAIL|SEAT|COUNTERWEIGHT|FRAME/.test(name)) mesh.material = dark;
      else if (/PIN|ROD|HUB|CAP|BOLT|NUT/.test(name)) mesh.material = steel;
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
        <ambientLight intensity={1.15} />
        <directionalLight position={[-8, 14, 7]} intensity={2.4} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} />
        <Suspense fallback={<LoadingModel />}>
          <PhotographicBackdrop />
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
