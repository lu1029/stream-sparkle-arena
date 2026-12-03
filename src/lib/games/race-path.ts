// One closed, curved circuit shared by the track, obstacles and vehicle rendering.
export function trackPoint(progress: number, lane = 2.5, lanes = 6) {
  const angle = progress * Math.PI * 2 + Math.PI / 2;
  const offset = (lane - (lanes - 1) / 2) * 0.75;
  return {
    x: Math.cos(angle) * (14 + offset),
    z: Math.sin(angle) * (8 + offset),
    angle: Math.atan2(-Math.sin(angle) * (14 + offset), Math.cos(angle) * (8 + offset)),
  };
}
