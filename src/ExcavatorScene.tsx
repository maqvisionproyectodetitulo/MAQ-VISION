import { Canvas, useThree } from '@react-three/fiber';
import { Bounds, Environment, Html, OrbitControls, useGLTF, useTexture } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { Box3, SRGBColorSpace, Vector3 } from 'three';

const MODEL_PATH = `${import.meta.env.BASE_URL}models/MAQ-VISION_normal.glb`;

function PhotographicBackdrop() {
  const texture = useTexture(`${import.meta.env.BASE_URL}paisaje.png`);
  const { scene } = useThree();
  useEffect(() => {
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
    scene.background = texture;
    return () => { if (scene.background === texture) scene.background = null; };
  }, [scene, texture]);
  return null;
}

function ExcavatorModel({ xray }: { xray: boolean }) {
  const { scene } = useGLTF(MODEL_PATH);
  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((object) => {
      if (!(object as any).isMesh) return;
      const mesh = object as any;
      const originals = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const copied = originals.map((material: any) => material?.clone ? material.clone() : material);
      mesh.material = Array.isArray(mesh.material) ? copied : copied[0];
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });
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

  useEffect(() => {
    model.traverse((object) => {
      if (!(object as any).isMesh) return;
      const mesh = object as any;
      const name = String(mesh.name || '').toUpperCase();
      const isOuterCover = /^(CAB|ES)_/.test(name);
      const isHydraulicOrPower = /^(HID|POT)_/.test(name);
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach((material: any) => {
        if (!material) return;
        if (material.userData?.maqOriginalTransparent === undefined) {
          material.userData.maqOriginalTransparent = material.transparent;
          material.userData.maqOriginalOpacity = material.opacity;
        }
        if (xray && isOuterCover) {
          material.transparent = true;
          material.opacity = 0.12;
          material.depthWrite = false;
          material.side = 2;
        } else {
          material.transparent = material.userData.maqOriginalTransparent;
          material.opacity = material.userData.maqOriginalOpacity;
          material.depthWrite = true;
        }
        // En Rayos X los componentes hidráulicos y de potencia conservan su aspecto sólido.
        if (xray && isHydraulicOrPower) {
          material.transparent = false;
          material.opacity = 1;
          material.depthWrite = true;
        }
        material.needsUpdate = true;
      });
    });
  }, [model, xray]);

  return <Bounds fit clip observe margin={1.25}><primitive object={model} /></Bounds>;
}

function LoadingModel() {
  return <Html center><div style={{ color: '#d7e7f0', background: '#102638', border: '1px solid #31546a', borderRadius: 8, padding: '12px 16px', fontSize: 12, whiteSpace: 'nowrap' }}>Cargando modelo 3D...</div></Html>;
}

export default function ExcavatorScene({ onExit }: { onExit: () => void }) {
  const [xray, setXray] = useState(false);
  return (
    <div className={xray ? 'scene immersive-scene scene-xray' : 'scene immersive-scene'}>
      <Canvas shadows camera={{ position: [5, 3.5, 6], fov: 42 }}>
        <ambientLight intensity={1.15} />
        <directionalLight position={[-8, 14, 7]} intensity={2.4} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} />
        <Suspense fallback={<LoadingModel />}>
          <PhotographicBackdrop />
          <ExcavatorModel xray={xray} />
          <Environment preset="forest" />
        </Suspense>
        <OrbitControls makeDefault enableDamping minDistance={2} maxDistance={30} />
      </Canvas>
      <div className="immersive-topbar">
        <button className="immersive-exit" onClick={onExit}>← SALIR DEL EXPLORADOR</button>
        <div className="immersive-brand">MAQ-VISION <span>· EXPLORADOR 3D</span></div>
      </div>
      <div className="immersive-controls">
        <div className="scene-mode-switch" role="group" aria-label="Modo de visualización">
          <button className={!xray ? 'scene-mode active' : 'scene-mode'} onClick={() => setXray(false)}>Vista normal</button>
          <button className={xray ? 'scene-mode active' : 'scene-mode'} onClick={() => setXray(true)}>Rayos X</button>
        </div>
      </div>
      {xray && <div className="scene-xray-label">VISTA INTERIOR · CUBIERTAS TRANSPARENTES</div>}
      <div className="scene-hint">ARRASTRA PARA ROTAR · RUEDA PARA ZOOM</div>
      <div className="scene-tag">MODELO 3D GLB · MAQ-VISION</div>
    </div>
  );
}

useGLTF.preload(MODEL_PATH);
