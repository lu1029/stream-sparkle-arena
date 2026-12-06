import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { cameraDistance, type CameraZoom, type LiveFormat } from "@/lib/games/presentation";
import { trackPoint } from "@/lib/games/race-path";
import { ranking, type RaceState } from "@/lib/games/race";

export function GameCamera({ format, zoom, race }: { format: LiveFormat; zoom: CameraZoom; race?: RaceState }) {
  useFrame(({ camera, size }, dt) => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    camera.fov = 42;
    const aspect = size.width / Math.max(1, size.height);
    if (race) {
      const leader = ranking(race)[0];
      const point = trackPoint(leader?.progress ?? 0, (race.lanes - 1) / 2, race.lanes);
      const distance = cameraDistance(format === "celular" ? 7 : 11, 6, aspect, zoom);
      const forward = new THREE.Vector3(Math.sin(point.angle), 0, Math.cos(point.angle));
      const target = new THREE.Vector3(point.x, 1, point.z);
      const position = target.clone().addScaledVector(forward, -distance * 0.75);
      position.y = distance * 0.65;
      camera.position.lerp(position, 1 - Math.exp(-6 * Math.min(dt, 0.05)));
      camera.lookAt(target);
    } else {
      const distance = cameraDistance(format === "celular" ? 5.8 : 7.6, 5.2, aspect, zoom);
      camera.position.set(0, 2.9 + distance * 0.09, distance);
      camera.lookAt(0, 1.7, 0);
    }
    camera.updateProjectionMatrix();
  });
  return null;
}