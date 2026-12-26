import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Html, PointerLockControls, useGLTF, useTexture } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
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
        if (xray && isHydraulicOrPower) {
          material.transparent = false;
          material.opacity = 1;
          material.depthWrite = true;
        }
        material.needsUpdate = true;
      });
    });
  }, [model, xray]);

  return <primitive object={model} />;
}

function WalkMovement({ enabled }: { enabled: boolean }) {
  const { camera } = useThree();
  const keys = useRef<Record<string, boolean>>({});
  const direction = useMemo(() => new Vector3(), []);
  const right = useMemo(() => new Vector3(), []);
  const move = useMemo(() => new Vector3(), []);
  const speed = 4.5;

  useEffect(() => {
    const down = (event: KeyboardEvent) => { keys.current[event.key.toLowerCase()] = true; };
    const up = (event: KeyboardEvent) => { keys.current[event.key.toLowerCase()] = false; };
    const clear = () => { keys.current = {}; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
    };
  }, []);

  useFrame((_, delta) => {
    if (!enabled || !document.pointerLockElement) return;
    camera.getWorldDirection(direction);
    direction.y = 0;
    direction.normalize();
    right.crossVectors(direction, camera.up).normalize();
    move.set(0, 0, 0);
    if (keys.current.w) move.add(direction);
    if (keys.current.s) move.sub(direction);
    if (keys.current.d) move.add(right);
    if (keys.current.a) move.sub(right);
    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(speed * Math.min(delta, 0.05));
      camera.position.add(move);
      camera.position.y = -1.1;
    }
  });
  return null;
}

function LoadingModel() {
  return <Html center><div style={{ color: '#d7e7f0', background: '#102638', border: '1px solid #31546a', borderRadius: 8, padding: '12px 16px', fontSize: 12, whiteSpace: 'nowrap' }}>Cargando modelo 3D...</div></Html>;
}

export default function ExcavatorScene({ onExit }: { onExit: () => void }) {
  const [xray, setXray] = useState(false);
  const [walking, setWalking] = useState(false);
  const [locked, setLocked] = useState(false);
  const controls = useRef<any>(null);

  useEffect(() => {
    const onLock = () => setLocked(true);
    const onUnlock = () => setLocked(false);
    document.addEventListener('pointerlockchange', onLock);
    document.addEventListener('pointerlockchange', onUnlock);
    return () => {
      document.removeEventListener('pointerlockchange', onLock);
      document.removeEventListener('pointerlockchange', onUnlock);
    };
  }, []);

  return (
    <div className={xray ? 'scene immersive-scene scene-xray' : 'scene immersive-scene'}>
      <Canvas shadows camera={{ position: [0, -1.1, 11], fov: 72 }}>
        <ambientLight intensity={1.15} />
        <directionalLight position={[-8, 14, 7]} intensity={2.4} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} />
        <Suspense fallback={<LoadingModel />}>
          <PhotographicBackdrop />
          <ExcavatorModel xray={xray} />
          <Environment preset="forest" />
        </Suspense>
        {walking
          ? <><PointerLockControls ref={controls} onLock={() => setLocked(true)} onUnlock={() => setLocked(false)} /><WalkMovement enabled={walking} /></>
          : <></>}
      </Canvas>

      <div className="immersive-topbar">
        <button className="immersive-exit" onClick={onExit}>← SALIR DEL EXPLORADOR</button>
        <div className="immersive-brand">MAQ-VISION <span>· EXPLORACIÓN DE TERRENO</span></div>
      </div>
      <div className="immersive-controls">
        <div className="scene-mode-switch" role="group" aria-label="Modo de visualización">
          <button className={!xray ? 'scene-mode active' : 'scene-mode'} onClick={() => setXray(false)}>Vista normal</button>
          <button className={xray ? 'scene-mode active' : 'scene-mode'} onClick={() => setXray(true)}>Rayos X</button>
        </div>
        <button className={walking ? 'walk-toggle active' : 'walk-toggle'} onClick={() => { setWalking(v => !v); setLocked(false); }}>
          {walking ? 'Salir de recorrido' : 'Entrar en recorrido'}
        </button>
      </div>
      {walking && <div className="walk-instructions">{locked ? 'W A S D · MOVERSE  |  MOUSE · MIRAR  |  ESC · LIBERAR CURSOR' : 'HAZ CLIC EN LA ESCENA PARA ACTIVAR LA CÁMARA · W A S D PARA CAMINAR'}</div>}
      {xray && <div className="scene-xray-label">VISTA INTERIOR · CUBIERTAS TRANSPARENTES</div>}
      {!walking && <div className="scene-hint">ARRASTRA PARA MIRAR · RUEDA PARA ZOOM NO DISPONIBLE EN RECORRIDO</div>}
      <div className="scene-tag">MODELO 3D GLB · MAQ-VISION</div>
    </div>
  );
}

useGLTF.preload(MODEL_PATH);
