// One wall contour for rendering, navigation, projectiles and land reservations.
const PROFILES = {
  tyndaris: [1, .90, 1, 1.14, 1, .88, 1, 1.06],
  catana: [1, 1.12, 1, .86, 1, 1.08, 1, .90],
  syracusae: [1, 1.13, 1, .88, 1, .83, 1, 1.08],
  hybla: [1, .86, 1, 1.15, 1, .90, 1, 1.12],
  panormus: [1, 1.09, 1, .85, 1, 1.12, 1, .90],
};
export function wallRadius(city, angle) {
  const profile = !city.legacyLayout && PROFILES[city.id];
  if (!profile) return city.R;
  const t = ((angle - (city.ry || 0)) / (Math.PI / 4) % 8 + 8) % 8;
  const i = Math.floor(t), f = t - i, blend = f * f * (3 - 2 * f);
  return city.R * (profile[i] + (profile[(i + 1) % 8] - profile[i]) * blend);
}
export function wallPoint(city, angle) {
  const r = wallRadius(city, angle);
  return {x: city.x + Math.sin(angle) * r, z: city.z + Math.cos(angle) * r};
}
export const wallDistance = (city, x, z) => Math.hypot(x-city.x,z-city.z) - wallRadius(city,Math.atan2(x-city.x,z-city.z));
export const nearGate = (city,x,z,pad=5.5) => (city.gates||[]).some(g=>Math.hypot(x-g.x,z-g.z)<pad);
