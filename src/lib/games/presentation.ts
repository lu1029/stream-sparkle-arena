export type LiveFormat = "pc" | "celular";
export type CameraZoom = "distante" | "normal" | "proximo" | "muito-proximo";
export const DEFAULT_ZOOM: CameraZoom = "proximo";
export const ZOOM_OPTIONS: { value: CameraZoom; label: string }[] = [
  { value: "distante", label: "Distante" }, { value: "normal", label: "Normal" },
  { value: "proximo", label: "Próximo" }, { value: "muito-proximo", label: "Muito próximo" },
];
export const formatRatio = (format: LiveFormat) => format === "celular" ? 9 / 16 : 16 / 9;
/** Fit the entire action envelope, including extended arms and jumping heads. */
export function cameraDistance(width: number, height: number, aspect: number, zoom: CameraZoom, fov = 42) {
  const margin = { distante: 1.7, normal: 1.35, proximo: 1.12, "muito-proximo": 1.02 }[zoom];
  const tangent = Math.tan(fov * Math.PI / 360);
  return Math.max(height / (2 * tangent), width / (2 * tangent * Math.max(aspect, 0.1))) * margin;
}
export type RaceCommands = { enter: string; race: string; turbo: string; commandsOnly: boolean };
export const DEFAULT_RACE_COMMANDS: RaceCommands = { enter: "!entrar", race: "!corrida", turbo: "!turbo", commandsOnly: false };