import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Html, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import character from "@/assets/models/arena-character.glb.asset.json";
import { useModel, useScenePalette, surfaceTexture } from "./scene-assets";
import type { BattleFx, BattleState, Fighter, Team } from "@/lib/games/battle";
import { GameCamera } from "./game-camera";
import { PresidentHead } from "./president-head";
import type { CameraZoom, LiveFormat } from "@/lib/games/presentation";
export type ArenaTheme = "neon" | "noite" | "vulcao";

function Robot({
  player,
  team,
  fx,
  hit,
  shield,
  running,
  skin,
  position,
  president = false,
  speed = 1,
  winner,
}: {
  player?: Fighter | undefined;
  team: Team;
  fx?: BattleFx | undefined;
  hit?: BattleFx | undefined;
  shield: number;
  running: boolean;
  skin: string;
  position: [number, number, number];
  president?: boolean;
  speed?: number;
  winner?: Team | "empate" | null | undefined;
}) {
  const model = useModel(character.url, president ? 1.9 : skin === "titã" ? 3 : 2.8);
  const root = useRef<THREE.Group>(null);
  const palette = useScenePalette();
  const trigger = useRef({ id: -1, time: -10 });
  const impact = useRef({ id: -1, time: -10 });
  const animation = useRef(0);
  useEffect(() => {
    if (!president) return;
    const antenna = model.getObjectByName("antenna");
    if (antenna) antenna.visible = false;
    model.traverse(o => {
      if (o instanceof THREE.Mesh) {
        o.material = new THREE.MeshToonMaterial({ color: team === "azul" ? palette.red : palette.lime });
      }
    });
    return () => model.traverse(o => { if (o instanceof THREE.Mesh && o.material instanceof THREE.Material) o.material.dispose(); });
  }, [model, president, team, palette]);
  const parts = useMemo(
    () => ({
      left: model.getObjectByName("arm-left"),
      right: model.getObjectByName("arm-right"),
      legs: [model.getObjectByName("leg-left"), model.getObjectByName("leg-right")],
    }),
    [model],
  );
  useFrame(({ gl }, dt) => {
    gl.domElement.dataset["sceneReady"] = "true";
    if (!running && !winner) return;
    animation.current += Math.min(dt, 0.05);
    const t = animation.current;
    if (fx && trigger.current.id !== fx.id && (!player || fx.user === player.nickname))
      trigger.current = { id: fx.id, time: t };
    if (hit && hit.id !== impact.current.id) impact.current = { id: hit.id, time: t };
    const hitWave = Math.max(0, 1 - (t - impact.current.time) / 0.4);
    const k = (t - trigger.current.time) / (0.7 / speed);
    const action = k >= 0 && k < 1;
    const wave = action ? Math.sin(k * Math.PI) : 0;
    if (root.current) {
      root.current.position.x =
        position[0] +
        (team === "azul" ? 1 : -1) * (wave * (fx?.kind === "especial" ? 1.4 : 0.6) - hitWave * 0.3);
      root.current.position.y =
        position[1] + Math.abs(Math.sin(t * 3)) * 0.04 + (fx?.kind === "especial" ? wave * 0.7 : 0);
      root.current.rotation.y =
        (team === "azul" ? 0.65 : -0.65) +
        (fx?.kind === "especial" ? wave * Math.PI * 2 : 0);
      if (winner && winner !== "empate") {
        root.current.rotation.z = winner === team ? Math.sin(t * 5) * 0.06 : (team === "azul" ? -1 : 1) * 0.9;
        root.current.position.y = winner === team ? Math.abs(Math.sin(t * 4)) * 0.2 : 0;
      }
    }
    if (parts.right) parts.right.rotation.x = fx?.kind === "defender" && action ? -1.5 : -wave * 2;
    if (parts.left) parts.left.rotation.x = fx?.kind === "defender" && action ? -1.5 : wave;
    parts.legs.forEach((leg, i) => {
      if (leg) leg.rotation.x = Math.sin(t * 3 + i * Math.PI) * 0.12 + (action && fx?.id && fx.id % 2 === 0 && i === 0 ? -wave * 1.6 : 0);
    });
  });
  return (
    <group
      ref={root}
      position={position}
      rotation={[0, team === "azul" ? 0.65 : -0.65, 0]}
    >
      <primitive object={model} />
      {president && <PresidentHead team={team} />}
      <mesh position={[0, 1.1, 0]} visible={shield > 0}>
        <sphereGeometry args={[1.3, 16, 12]} />
        <meshStandardMaterial color={palette.blue} transparent opacity={0.18} wireframe />
      </mesh>
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.6, 0.78, 24]} />
        <meshBasicMaterial color={palette[team === "azul" ? "blue" : "red"]} />
      </mesh>
      <Html position={[0, 3.25, 0]} center distanceFactor={7} zIndexRange={[8, 0]}>
        <div className={`arena-tag tag-${team}`}>
          {player?.avatar ? (
            <img src={player.avatar} alt="" />
          ) : (
            <span>{player?.nickname.slice(0, 2) ?? (team === "azul" ? "AZ" : "VM")}</span>
          )}
          <b>{player?.nickname ?? (team === "azul" ? "AZUL" : "VERMELHO")}</b>
        </div>
      </Html>
    </group>
  );
}
function Impact({ fx }: { fx: BattleFx }) {
  const mesh = useRef<THREE.Mesh>(null);
  const time = useRef(0);
  const palette = useScenePalette();
  useFrame((_, dt) => {
    time.current += Math.min(dt, 0.05);
    const k = time.current / 0.7;
    if (mesh.current) {
      mesh.current.visible = k < 1;
      mesh.current.position.x = (fx.team === "azul" ? -1 : 1) * (2 - k * 4);
      mesh.current.scale.setScalar(0.2 + Math.sin(k * Math.PI) * 0.4);
    }
  });
  if (fx.kind === "defender") return null;
  return (
    <mesh ref={mesh} position={[0, 1.1, 0]}>
      <icosahedronGeometry args={[fx.kind === "especial" ? 0.6 : 0.3, 1]} />
      <meshBasicMaterial
        color={fx.kind === "especial" ? palette.gold : palette[fx.team === "azul" ? "blue" : "red"]}
      />
    </mesh>
  );
}
function Arena({
  s,
  theme,
  effects,
  skins,
  format,
  zoom,
}: {
  s: BattleState;
  theme: ArenaTheme;
  effects: boolean;
  skins: Record<Team, string>;
  format: LiveFormat;
  zoom: CameraZoom;
}) {
  const p = useScenePalette();
  const texture = useMemo(() => surfaceTexture(p.floor, p.lime), [p]);
  useEffect(() => () => texture?.dispose(), [texture]);
  const color = theme === "noite" ? p.violet : theme === "vulcao" ? p.red : p.lime;
  return (
    <>
      <color attach="background" args={[p.sky]} />
      <fog attach="fog" args={[p.sky, 22, 55]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[0, 9, 5]} intensity={2.5} castShadow />
      <Environment resolution={32}>
        <Lightformer intensity={3} position={[0, 6, 0]} scale={[12, 12, 1]} />
      </Environment>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[10, 64]} />
        <meshStandardMaterial map={texture} color={p.floor} roughness={0.7} />
      </mesh>
      {[7.8, 9].map((r) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[r, r + 0.08, 64]} />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.06, 14]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {Array.from({ length: 16 }, (_, i) => {
        const angle = (i / 16) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.sin(angle) * 10, 0.6, Math.cos(angle) * 10]}
            rotation={[0, angle, 0]}
          >
            <boxGeometry args={[2.5, 1.2, 0.8]} />
            <meshStandardMaterial color={i < 8 ? p.blue : p.red} metalness={0.5} roughness={0.45} />
          </mesh>
        );
      })}
      {([-1, 1] as const).map((x) => (
        <group key={x} position={[x * 6, 0, -5]}>
          <mesh position={[0, 2.5, 0]}>
            <boxGeometry args={[0.25, 5, 0.25]} />
            <meshStandardMaterial color={p.road} />
          </mesh>
          <mesh position={[0, 5, 0]}>
            <boxGeometry args={[2, 0.3, 0.4]} />
            <meshBasicMaterial color={x < 0 ? p.blue : p.red} />
          </mesh>
          <pointLight
            position={[0, 4, 0]}
            color={x < 0 ? p.blue : p.red}
            intensity={35}
            distance={14}
          />
        </group>
      ))}
      <Suspense fallback={null}>
        {(["azul", "vermelho"] as const).map((team) => {
          const players = s.players.filter((f) => f.team === team);
          const latest = [...s.fx].reverse().find((f) => f.user === players[0]?.nickname);
          const hit = [...s.fx].reverse().find((f) => f.team !== team && f.kind !== "defender");
          return (
            <group key={team}>
              <Robot
                team={team}
                player={players[0]}
                fx={latest}
                hit={hit}
                shield={s.shield[team]}
                running={s.phase === "running"}
                skin={skins[team]}
                 president={Boolean(s.duel)}
                 speed={s.duel?.config.attackSpeed ?? 1}
                 winner={s.winner ?? s.duel?.roundWinner}
                 position={[team === "azul" ? (format === "celular" ? -1.3 : -1.7) : (format === "celular" ? 1.3 : 1.7), 0, 0]}
              />
               {!s.duel && players.slice(1, format === "celular" ? 5 : 9).map((player, i) => (
                <group key={player.user} scale={0.55}>
                  <Robot
                    player={player}
                    team={team}
                    fx={[...s.fx].reverse().find((f) => f.user === player.nickname)}
                    hit={hit}
                    shield={s.shield[team]}
                    running={s.phase === "running"}
                    skin={skins[team]}
                    position={[
                       (team === "azul" ? -1 : 1) * (3.8 + Math.floor(i / 4) * 1.2),
                      0,
                       -5 - Math.floor(i / 4) * 2 - (i % 4) * 0.65,
                    ]}
                  />
                </group>
              ))}
            </group>
          );
        })}
      </Suspense>
      {effects && s.fx.slice(-4).map((fx) => <Impact key={fx.id} fx={fx} />)}
      <GameCamera format={format} zoom={zoom} />
    </>
  );
}
export function BattleScene(props: {
  s: BattleState;
  theme: ArenaTheme;
  effects: boolean;
  skins: Record<Team, string>;
  format: LiveFormat;
  zoom: CameraZoom;
}) {
  return (
    <Canvas shadows dpr={[1, 1.5]} camera={{ position: [0, 7, 14], fov: 48 }}>
      <Arena {...props} />
    </Canvas>
  );
}
