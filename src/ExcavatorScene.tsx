import { Canvas, useThree } from '@react-three/fiber';
import { Bounds, Environment, Html, OrbitControls, useGLTF, useTexture } from '@react-three/drei';
import { Suspense, useEffect, useMemo } from 'react';
import { Box3, SRGBColorSpace, Vector3 } from 'three';

const MODEL_PATH = `${import.meta.env.BASE_URL}models/MAQ-VISION_normal.glb`;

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
  const { scene } = useGLTF(MODEL_PATH);

  const model = useMemo(() => {
    // Se conserva la asignación original de materiales y texturas del archivo GLB.
    const clone = scene.clone(true);

    clone.traverse((object) => {
      if ((object as any).isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });

    // Centrar el modelo y apoyar la parte inferior de las orugas en el terreno.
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
  return (
    <Html center>
      <div style={{ color: '#d7e7f0', background: '#102638', border: '1px solid #31546a', borderRadius: 8, padding: '12px 16px', fontSize: 12, whiteSpace: 'nowrap' }}>
        Cargando modelo 3D...
      </div>
    </Html>
  );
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

useGLTF.preload(MODEL_PATH);
