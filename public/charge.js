// Shared by simulation, crew priorities and the two controller layouts.
export function charge(s, k) {
  switch (k) {
    case 0:
      return Math.min(1, (s.dist + s.thrust) / 100);
    case 1:
      return (s.ammo || 0) / 4;
    case 2:
      return s.shield / 60;
    case 3:
      return Math.max(0, s.boost - s.time) / 30;
    case 4:
      return (s.spares || 0) / 60;
    default:
      return 0;
  }
}
export function ready(s, k) {
  return k === 3 ? s.boost - s.time > 15 : charge(s, k) >= 0.99999;
}
