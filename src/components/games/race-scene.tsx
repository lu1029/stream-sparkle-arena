import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Html, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import truck from "@/assets/models/race-truck.glb.asset.json";
import forest from "@/assets/models/race-forest.glb.asset.json";
import { trackPoint } from "@/lib/games/race-path";
import { OBSTACLES, type RaceState, type Runner } from "@/lib/games/race";
import { useModel, useScenePalette, surfaceTexture } from "./scene-assets";
import { GameCamera } from "./game-camera";
import type { CameraZoom, LiveFormat } from "@/lib/games/presentation";
function Vehicle({
  r,
  elapsed,
  lanes,
  index,
}: {
  r: Runner;
  elapsed: number;
  lanes: number;
  index: number;
}) {
  const model = useModel(truck.url, 1.65);
  const ref = useRef<THREE.Group>(null);
  const palette = useScenePalette();
  const wheels = useMemo(() => {
    const list: THREE.Object3D[] = [];
    model.traverse((o) => {
      if (o.name.startsWith("wheel")) list.push(o);
    });
    return list;
  }, [model]);
  const target = trackPoint(r.progress - Math.floor(index / lanes) * 0.008, r.lane, lanes);
  useFrame((_, dt) => {
    if (!ref.current) return;
    const k = 1 - Math.exp(-12 * Math.min(dt, 0.05));
    ref.current.position.x += (target.x - ref.current.position.x) * k;
    ref.current.position.z += (target.z - ref.current.position.z) * k;
    ref.current.position.y =
      elapsed < r.jumpUntil
        ? Math.sin(Math.min(1, (r.jumpUntil - elapsed) / 0.8) * Math.PI) * 1.8
        : 0.08;
    ref.current.rotation.y = target.angle;
    wheels.forEach((w) => {
      w.rotation.x = r.progress * 180;
    });
  });
  return (
    <group ref={ref} position={[target.x, 0.08, target.z]} rotation={[0, target.angle, 0]}>
      <primitive object={model} />
      <mesh position={[0, 0.12, -1.1]} visible={elapsed < r.turboUntil}>
        <coneGeometry args={[0.22, 1.5, 8]} />
        <meshBasicMaterial color={palette.gold} />
      </mesh>
      <Html position={[0, 2.2, 0]} center distanceFactor={8} zIndexRange={[8, 0]}>
        <div className="arena-tag race-tag">
          {r.avatar ? <img src={r.avatar} alt="" /> : <span>{r.nickname.slice(0, 2)}</span>}
          <b>{r.nickname}</b>
        </div>
      </Html>
    </group>
  );
}
function Forest({ position }: { position: [number, number, number] }) {
  const model = useModel(forest.url, 2.5);
  useFrame(({ gl }) => {
    gl.domElement.dataset["sceneReady"] = "true";
  });
  return (
    <group position={position}>
      <primitive object={model} />
    </group>
  );
}
function Circuit({ s, format, zoom }: { s: RaceState; format: LiveFormat; zoom: CameraZoom }) {
  const p = useScenePalette();
  const tex = useMemo(() => surfaceTexture(p.grass, p.lime), [p]);
  useEffect(() => () => tex?.dispose(), [tex]);
  const road = useMemo(() => {
    const vertices: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= 128; i++) {
      const a = trackPoint(i / 128, -1, s.lanes);
      const b = trackPoint(i / 128, s.lanes, s.lanes);
      vertices.push(a.x, 0.06, a.z, b.x, 0.06, b.z);
      if (i < 128) {
        const n = i * 2;
        index.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }, [s.lanes]);
  useEffect(() => () => road.dispose(), [road]);
  return (
    <>
      <color attach="background" args={[p.sky]} />
      <ambientLight intensity={1.3} />
      <directionalLight intensity={2} position={[10, 20, 8]} castShadow />
      <Environment resolution={32}>
        <Lightformer intensity={2} position={[0, 12, 0]} scale={[40, 40, 1]} />
      </Environment>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[90, 70]} />
        <meshStandardMaterial map={tex} color={p.grass} />
      </mesh>
      <mesh geometry={road} receiveShadow>
        <meshStandardMaterial color={p.road} side={THREE.DoubleSide} roughness={0.85} />
      </mesh>
      {Array.from({ length: 64 }, (_, i) => {
        const a = trackPoint(i / 64, -1, s.lanes);
        const b = trackPoint(i / 64, s.lanes, s.lanes);
        return (
          <group key={i}>
            {[a, b].map((point, j) => (
              <mesh key={j} position={[point.x, 0.1, point.z]} rotation={[0, point.angle, 0]}>
                <boxGeometry args={[0.28, 0.12, 0.9]} />
                <meshStandardMaterial color={i % 2 ? p.ink : p.red} />
              </mesh>
            ))}
          </group>
        );
      })}
      {Array.from({ length: 32 }, (_, i) => {
        const a = trackPoint(i / 32);
        return (
          <mesh key={i} position={[a.x, 0.09, a.z]} rotation={[-Math.PI / 2, 0, -a.angle]}>
            <planeGeometry args={[0.12, 0.65]} />
            <meshBasicMaterial color={p.ink} />
          </mesh>
        );
      })}
      {OBSTACLES.map((o, i) => {
        const point = trackPoint(o.at, o.lane % s.lanes, s.lanes);
        return (
          <mesh key={i} position={[point.x, 0.5, point.z]} rotation={[0, point.angle, 0]}>
            <boxGeometry args={[0.6, 0.8, 0.8]} />
            <meshStandardMaterial color={p.gold} />
          </mesh>
        );
      })}
      <group position={[0, 0, 8]}>
        <mesh position={[-3.3, 2.1, 0]}>
          <boxGeometry args={[0.3, 4.2, 0.3]} />
          <meshStandardMaterial color={p.ink} />
        </mesh>
        <mesh position={[3.3, 2.1, 0]}>
          <boxGeometry args={[0.3, 4.2, 0.3]} />
          <meshStandardMaterial color={p.ink} />
        </mesh>
        <mesh position={[0, 4.2, 0]}>
          <boxGeometry args={[7, 0.7, 0.4]} />
          <meshStandardMaterial color={p.lime} />
        </mesh>
        <Html center position={[0, 4.3, 0.3]} distanceFactor={20}>
          <b className="finish-label">CHEGADA</b>
        </Html>
        {Array.from({ length: 12 }, (_, i) => (
          <mesh
            key={i}
            position={[((i % 6) - 2.5) * 0.9, 0.11, Math.floor(i / 6) * 0.5]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[0.9, 0.5]} />
            <meshBasicMaterial color={i % 2 ? p.road : p.ink} />
          </mesh>
        ))}
      </group>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[(i - 3) * 9, 3 + (i % 2), -20]}>
          <coneGeometry args={[7, 10 + (i % 3) * 3, 5]} />
          <meshStandardMaterial color={i % 2 ? p.floor : p.grass} flatShading />
        </mesh>
      ))}
      <Suspense fallback={null}>
        {[
          [-20, 0, -6],
          [21, 0, 0],
          [-19, 0, 11],
          [17, 0, 12],
          [0, 0, -14],
        ].map((a, i) => (
          <Forest key={i} position={[a[0] ?? 0, 0, a[2] ?? 0]} />
        ))}
        {s.runners.map((r, index) => (
          <Vehicle key={r.user} r={r} index={index} elapsed={s.elapsed} lanes={s.lanes} />
        ))}
      </Suspense>
      <GameCamera format={format} zoom={zoom} race={s} />
    </>
  );
}
export function RaceScene({ s, format, zoom }: { s: RaceState; format: LiveFormat; zoom: CameraZoom }) {
  return (
    <Canvas shadows dpr={[1, 1.5]} camera={{ position: [24, 30, 32], fov: 48 }}>
      <Circuit s={s} format={format} zoom={zoom} />
    </Canvas>
  );
}
