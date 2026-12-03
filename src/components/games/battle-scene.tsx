import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Html, Lightformer, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { BattleFx, BattleState, Fighter, Team } from '@/lib/games/battle';

export type ArenaTheme = 'neon' | 'noite' | 'vulcao';
const THEMES: Record<ArenaTheme, { sky: string; floor: string; line: string; fog: string }> = {
  neon: { sky: '#05070d', floor: '#0c1220', line: '#b8ff3c', fog: '#05070d' },
  noite: { sky: '#0a0618', floor: '#151027', line: '#a78bfa', fog: '#0a0618' },
  vulcao: { sky: '#140505', floor: '#24110c', line: '#ff8c42', fog: '#1a0606' },
};
const TEAM_COLOR: Record<Team, string> = { azul: '#3b82f6', vermelho: '#ef4444' };
const SIDE: Record<Team, number> = { azul: -1, vermelho: 1 };
const LUNGE = 0.55; // seconds of an attack animation

function floorTexture(base: string, line: string) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!;
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = line; g.globalAlpha = 0.35; g.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
  g.globalAlpha = 0.08; for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? '#fff' : '#000'; g.fillRect((i * 137) % 512, (i * 271) % 512, 3, 3); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Stylized humanoid. Animates from the latest action this team made and from hits it took.
function Champion({ team, act, hit, shield, scale = 1, label, ko }: { team: Team; act?: BattleFx | undefined; hit?: BattleFx | undefined; shield: number; scale?: number; label?: Fighter; ko: boolean }) {
  const root = useRef<THREE.Group>(null); const armR = useRef<THREE.Group>(null); const armL = useRef<THREE.Group>(null); const body = useRef<THREE.MeshStandardMaterial>(null);
  const bubble = useRef<THREE.Mesh>(null);
  const actAt = useRef({ id: -1, t: -10 }); const hitAt = useRef({ id: -1, t: -10 });
  const dir = -SIDE[team]; const color = TEAM_COLOR[team];
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (act && act.id !== actAt.current.id) actAt.current = { id: act.id, t };
    if (hit && hit.id !== hitAt.current.id) hitAt.current = { id: hit.id, t: t + 0.35 };
    const a = (t - actAt.current.t) / LUNGE; const h = t - hitAt.current.t;
    const g = root.current; if (!g) return;
    const attacking = a >= 0 && a < 1 && act?.kind !== 'defender';
    const push = attacking ? Math.sin(a * Math.PI) * (act?.kind === 'especial' ? 1.6 : 0.9) : 0;
    const knock = h > 0 && h < 0.4 ? Math.sin((h / 0.4) * Math.PI) * 0.35 : 0;
    g.position.x = SIDE[team] * 2.4 * scale + dir * push - dir * knock;
    g.position.y = ko ? -0.1 : Math.abs(Math.sin(t * 3 + SIDE[team])) * 0.06 + (act?.kind === 'especial' && attacking ? Math.sin(a * Math.PI) * 0.8 : 0);
    g.rotation.z = ko ? dir * -1.3 : -dir * knock * 0.4;
    g.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    if (act?.kind === 'especial' && attacking) g.rotation.y += a * Math.PI * 2;
    if (armR.current) armR.current.rotation.x = attacking ? -Math.sin(a * Math.PI) * 2.2 : -0.3 + Math.sin(t * 3) * 0.1;
    if (armL.current) armL.current.rotation.x = act?.kind === 'defender' && a < 1.5 ? -1.6 : -0.3 + Math.cos(t * 3) * 0.1;
    if (body.current) body.current.emissiveIntensity = h > 0 && h < 0.25 ? 2.2 : 0.25;
    if (bubble.current) { bubble.current.visible = shield > 0; bubble.current.scale.setScalar(1 + Math.sin(t * 4) * 0.03); }
  });
  return <group ref={root} scale={scale}>
    <mesh position={[0, 0.55, 0]} castShadow><cylinderGeometry args={[0.16, 0.18, 0.6, 12]} /><meshStandardMaterial color="#1b1f2a" /></mesh>
    <mesh position={[0, 1.2, 0]} castShadow><capsuleGeometry args={[0.32, 0.5, 6, 14]} /><meshStandardMaterial ref={body} color={color} emissive={color} emissiveIntensity={0.25} metalness={0.4} roughness={0.35} /></mesh>
    <mesh position={[0, 1.9, 0]} castShadow><sphereGeometry args={[0.26, 20, 16]} /><meshStandardMaterial color="#f2c9a0" roughness={0.6} /></mesh>
    <mesh position={[0, 1.95, 0.2]}><boxGeometry args={[0.34, 0.08, 0.1]} /><meshStandardMaterial color="#0b0d12" emissive={color} emissiveIntensity={1.2} /></mesh>
    <group ref={armR} position={[0, 1.45, 0.42]}><mesh position={[0, -0.3, 0]} castShadow><capsuleGeometry args={[0.09, 0.45, 4, 8]} /><meshStandardMaterial color={color} /></mesh><mesh position={[0, -0.65, 0]}><sphereGeometry args={[0.13, 12, 10]} /><meshStandardMaterial color="#e9eef7" emissive={color} emissiveIntensity={0.6} /></mesh></group>
    <group ref={armL} position={[0, 1.45, -0.42]}><mesh position={[0, -0.3, 0]} castShadow><capsuleGeometry args={[0.09, 0.45, 4, 8]} /><meshStandardMaterial color={color} /></mesh><mesh position={[0, -0.62, 0]}><boxGeometry args={[0.08, 0.5, 0.42]} /><meshStandardMaterial color="#c0c8d6" metalness={0.8} roughness={0.25} /></mesh></group>
    <mesh ref={bubble} position={[0, 1.2, 0]}><sphereGeometry args={[1.15, 24, 18]} /><meshStandardMaterial color="#7dd3fc" transparent opacity={0.18} emissive="#7dd3fc" emissiveIntensity={0.6} depthWrite={false} /></mesh>
    {label && <Html position={[0, 2.55, 0]} center distanceFactor={9} zIndexRange={[10, 0]}><div className={`arena-tag tag-${team}`}>{label.avatar ? <img src={label.avatar} alt="" /> : <span>{label.nickname.slice(0, 2).toUpperCase()}</span>}<b>{label.nickname}</b></div></Html>}
  </group>;
}

// Bolt from the attacker's side to the defender's, then an impact burst.
function Bolt({ fx, born }: { fx: BattleFx; born: number }) {
  const ref = useRef<THREE.Mesh>(null); const ring = useRef<THREE.Mesh>(null); const start = useRef<number | null>(null);
  const from = SIDE[fx.team] * 2; const to = -SIDE[fx.team] * 2.4; const color = fx.kind === 'especial' ? '#facc15' : TEAM_COLOR[fx.team];
  useFrame(({ clock }) => {
    if (start.current === null) start.current = clock.elapsedTime + (born > 0 ? 0 : 99);
    const k = (clock.elapsedTime - start.current) / 0.45;
    if (ref.current) { ref.current.visible = k >= 0 && k < 1; ref.current.position.set(from + (to - from) * k, 1.4 + Math.sin(k * Math.PI) * 0.6, 0); }
    if (ring.current) { const r = k - 1; ring.current.visible = r >= 0 && r < 0.6; ring.current.scale.setScalar(0.3 + r * (fx.kind === 'especial' ? 6 : 3)); (ring.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.9 - r * 1.5); }
  });
  if (fx.kind === 'defender') return null;
  return <group>
    <mesh ref={ref} visible={false}><sphereGeometry args={[fx.kind === 'especial' ? 0.42 : 0.2, 16, 12]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
    <mesh ref={ring} position={[to, 1.3, 0]} rotation={[0, Math.PI / 2, 0]} visible={false}><torusGeometry args={[0.5, 0.06, 8, 32]} /><meshBasicMaterial color={color} transparent toneMapped={false} /></mesh>
  </group>;
}

function Squad({ team, players, act }: { team: Team; players: Fighter[]; act?: BattleFx | undefined }) {
  const shown = players.slice(0, 8);
  return <>{shown.map((p, i) => {
    const row = Math.floor(i / 4); const col = i % 4;
    const x = SIDE[team] * (4.1 + row * 0.9); const z = (col - 1.5) * 1.1;
    return <group key={p.user} position={[x, 0, z]}><Champion team={team} act={act?.user === p.nickname ? act : undefined} shield={0} scale={0.45} label={p} ko={false} /></group>;
  })}</>;
}

function Stands({ theme }: { theme: ArenaTheme }) {
  const seats = useMemo(() => Array.from({ length: 48 }, (_, i) => ({ a: (i / 48) * Math.PI * 2, h: 0.4 + ((i * 7) % 5) * 0.12 })), []);
  return <group>
    {seats.map((s, i) => <mesh key={i} position={[Math.cos(s.a) * 11, s.h / 2 + 0.6, Math.sin(s.a) * 7.5 - 1]}><boxGeometry args={[1.1, s.h + 1.2, 0.8]} /><meshStandardMaterial color={Math.cos(s.a) < 0 ? '#1e3a8a' : '#7f1d1d'} emissive={Math.cos(s.a) < 0 ? '#1d4ed8' : '#b91c1c'} emissiveIntensity={0.15 + (i % 3) * 0.1} /></mesh>)}
    {[-1, 1].map(x => <group key={x} position={[x * 7, 0, -4]}><mesh position={[0, 2.5, 0]}><cylinderGeometry args={[0.18, 0.25, 5, 10]} /><meshStandardMaterial color="#20232c" metalness={0.7} /></mesh><mesh position={[0, 5.1, 0]}><sphereGeometry args={[0.35, 16, 12]} /><meshBasicMaterial color={THEMES[theme].line} toneMapped={false} /></mesh><pointLight position={[0, 5, 0]} intensity={18} distance={14} color={THEMES[theme].line} /></group>)}
  </group>;
}

export function BattleScene({ s, theme, effects }: { s: BattleState; theme: ArenaTheme; effects: boolean }) {
  const th = THEMES[theme];
  const tex = useMemo(() => (typeof document === 'undefined' ? null : floorTexture(th.floor, th.line)), [th.floor, th.line]);
  const last = (team: Team) => [...s.fx].reverse().find(f => f.team === team);
  const hitOn = (team: Team) => [...s.fx].reverse().find(f => f.team !== team && f.kind !== 'defender');
  const mvp = (team: Team) => [...s.players].filter(p => p.team === team).sort((a, b) => b.score - a.score)[0];
  const mountSeq = useRef(s.seq);
  return <Canvas shadows camera={{ position: [0, 4.2, 10], fov: 45 }} dpr={[1, 1.75]} onCreated={({ gl }) => gl.domElement.parentElement?.parentElement?.setAttribute('data-scene-ready', 'true')}>
    <color attach="background" args={[th.sky]} /><fog attach="fog" args={[th.fog, 12, 28]} />
    <ambientLight intensity={0.35} />
    <directionalLight position={[4, 8, 6]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
    <pointLight position={[-4, 3, 2]} color={TEAM_COLOR.azul} intensity={25} distance={10} />
    <pointLight position={[4, 3, 2]} color={TEAM_COLOR.vermelho} intensity={25} distance={10} />
    <Environment resolution={64}><Lightformer intensity={2} position={[0, 5, 0]} scale={[10, 10, 1]} /><Lightformer intensity={1} color="#88aaff" position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[20, 1, 1]} /></Environment>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[9, 64]} /><meshStandardMaterial map={tex} roughness={0.7} metalness={0.2} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><ringGeometry args={[8.8, 9, 64]} /><meshBasicMaterial color={th.line} toneMapped={false} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}><planeGeometry args={[0.06, 12]} /><meshBasicMaterial color={th.line} toneMapped={false} /></mesh>
    <Stands theme={theme} />
    <Champion team="azul" act={last('azul')} hit={hitOn('azul')} shield={s.shield.azul} ko={s.winner === 'vermelho'} {...(mvp('azul') ? { label: mvp('azul') } : {})} />
    <Champion team="vermelho" act={last('vermelho')} hit={hitOn('vermelho')} shield={s.shield.vermelho} ko={s.winner === 'azul'} {...(mvp('vermelho') ? { label: mvp('vermelho') } : {})} />
    <Squad team="azul" players={s.players.filter(p => p.team === 'azul').slice(1)} act={last('azul')} />
    <Squad team="vermelho" players={s.players.filter(p => p.team === 'vermelho').slice(1)} act={last('vermelho')} />
    {s.fx.slice(-6).map(f => <Bolt key={f.id} fx={f} born={f.id > mountSeq.current ? 1 : 0} />)}
    {effects && <Sparkles count={70} scale={[16, 6, 10]} position={[0, 3, 0]} size={3} speed={0.4} color={th.line} />}
  </Canvas>;
}
