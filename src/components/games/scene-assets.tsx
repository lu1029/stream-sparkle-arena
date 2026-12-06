import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

export function sceneColor(token: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Color();
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  ctx.fillRect(0, 0, 1, 1);
  const pixel = ctx.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(
    (pixel[0] ?? 0) / 255,
    (pixel[1] ?? 0) / 255,
    (pixel[2] ?? 0) / 255,
    THREE.SRGBColorSpace,
  );
}
export function useScenePalette() {
  return useMemo(
    () => ({
      blue: sceneColor("--team-blue"),
      red: sceneColor("--team-red"),
      lime: sceneColor("--primary"),
      sky: sceneColor("--scene-sky"),
      floor: sceneColor("--scene-floor"),
      grass: sceneColor("--scene-grass"),
      road: sceneColor("--scene-road"),
      ink: sceneColor("--foreground"),
      gold: sceneColor("--warning"),
      violet: sceneColor("--scene-violet"),
      skin: sceneColor("--fighter-skin"),
      hair: sceneColor("--fighter-hair"),
    }),
    [],
  );
}
export function useModel(url: string, height: number) {
  const { scene } = useGLTF(url);
  return useMemo(() => {
    const model = clone(scene);
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = height / Math.max(size.y, 0.001);
    model.scale.setScalar(scale);
    model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
    model.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return model;
  }, [scene, height]);
}
export function surfaceTexture(base: THREE.Color, line: THREE.Color) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = `#${base.getHexString()}`;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = `#${line.getHexString()}`;
  ctx.globalAlpha = 0.13;
  for (let i = 0; i < 900; i++) ctx.fillRect((i * 137) % 256, (i * 83) % 256, 2, 2);
  ctx.globalAlpha = 0.25;
  ctx.strokeStyle = `#${line.getHexString()}`;
  for (let i = 0; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 6);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
