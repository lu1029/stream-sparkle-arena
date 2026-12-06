import { useScenePalette } from "./scene-assets";
import type { Team } from "@/lib/games/battle";

/** Bespoke arcade caricature heads on the licensed animated character bodies. */
export function PresidentHead({ team }: { team: Team }) {
  const p = useScenePalette();
  const beard = team === "azul";
  const hair = beard ? p.ink : p.hair;
  return <group position={[0, 2.25, 0]}>
    <mesh scale={[0.58, 0.67, 0.5]}><sphereGeometry args={[1, 24, 16]} /><meshToonMaterial color={p.skin} /></mesh>
    <mesh position={[0, 0.45, -0.05]} scale={[0.59, 0.25, 0.48]} rotation={[0, 0, beard ? 0 : -0.2]}><sphereGeometry args={[1, 20, 12]} /><meshToonMaterial color={hair} /></mesh>
    {[-1, 1].map(x => <group key={x}>
      <mesh position={[x * 0.57, 0, 0]} scale={[0.1, 0.18, 0.12]}><sphereGeometry args={[1, 12, 8]} /><meshToonMaterial color={p.skin} /></mesh>
      <mesh position={[x * 0.22, 0.12, 0.43]} scale={[0.14, 0.11, 0.07]}><sphereGeometry args={[1, 12, 8]} /><meshToonMaterial color={p.ink} /></mesh>
      <mesh position={[x * 0.21, 0.12, 0.49]} scale={[0.055, 0.07, 0.03]}><sphereGeometry args={[1, 12, 8]} /><meshToonMaterial color={p.hair} /></mesh>
      <mesh position={[x * 0.22, 0.27, 0.46]} rotation={[0, 0, x * 0.18]}><boxGeometry args={[0.25, 0.055, 0.06]} /><meshToonMaterial color={hair} /></mesh>
    </group>)}
    <mesh position={[0, -0.03, 0.49]} scale={[0.14, 0.19, 0.15]}><sphereGeometry args={[1, 12, 8]} /><meshToonMaterial color={p.skin} /></mesh>
    {beard && <mesh position={[0, -0.31, 0.12]} scale={[0.53, 0.36, 0.45]}><sphereGeometry args={[1, 20, 12]} /><meshToonMaterial color={p.ink} /></mesh>}
    <mesh position={[0, -0.28, 0.49]}><boxGeometry args={[0.28, 0.065, 0.05]} /><meshToonMaterial color={p.hair} /></mesh>
  </group>;
}