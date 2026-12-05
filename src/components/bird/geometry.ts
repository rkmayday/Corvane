/**
 * Corvane bird geometry: a raven in profile, facing right, drawn in a 260 x 220 viewBox.
 * Pivot points are shared with bird.css (transform-origin) and the rAF controller.
 */

export const VIEW = { w: 260, h: 220 };
export const NECK = { x: 164, y: 102 };
export const SHOULDER = { x: 134, y: 104 };
export const TAIL_BASE = { x: 92, y: 132 };
export const EYE = { x: 192, y: 84 };
export const CENTER = { x: 140, y: 118 };

const r1 = (n: number) => Math.round(n * 10) / 10;

/** A tapered feather from the pivot outwards at `angle` degrees (0 = right, y down, clockwise positive). */
function feather(px: number, py: number, len: number, angle: number, width: number) {
  const a = (angle * Math.PI) / 180;
  const d = { x: Math.cos(a), y: Math.sin(a) };
  const n = { x: -d.y, y: d.x };
  const at = (t: number, s: number) => `${r1(px + d.x * len * t + n.x * s)} ${r1(py + d.y * len * t + n.y * s)}`;
  const tip = at(1, 0);
  return {
    shape: `M${px} ${py} C${at(0.3, width)} ${at(0.8, width * 0.55)} ${tip} C${at(0.8, -width * 0.45)} ${at(0.3, -width * 0.8)} ${px} ${py}Z`,
    shaft: `M${at(0.08, 0)} L${at(0.92, 0)}`,
  };
}

/** Primary feathers, folded along the back. `spread`/`down` are rotations (deg) used by the flap and fan poses. */
export const PRIMARIES = [
  { len: 74, angle: 152, width: 14, spread: 34, down: -10 },
  { len: 88, angle: 158, width: 14, spread: 44, down: -14 },
  { len: 100, angle: 163, width: 13, spread: 54, down: -18 },
  { len: 106, angle: 167, width: 12, spread: 64, down: -22 },
  { len: 108, angle: 171, width: 11, spread: 74, down: -26 },
  { len: 102, angle: 175, width: 10, spread: 84, down: -30 },
  { len: 92, angle: 180, width: 9, spread: 94, down: -34 },
].map((f, i) => ({ ...f, i, ...feather(SHOULDER.x, SHOULDER.y, f.len, f.angle, f.width) }));

export const PATHS = {
  body: "M84 128C96 104 122 92 152 92C168 92 179 98 183 108C179 129 160 147 130 151C110 153 92 145 84 128Z",
  head: "M150 102C150 81 164 66 184 66C200 66 210 76 212 88C206 100 192 109 176 113C164 115 154 111 150 102Z",
  beakUpper: "M207 80C222 80 238 85 250 94C238 96 222 97 209 97C211 91 210 85 207 80Z",
  beakLower: "M209 97C222 97 236 96 246 95C234 101 220 104 210 104Z",
  hackles: "M168 104L173 118L177 108L182 119L186 107L178 104Z",
  coverts: "M134 104C152 102 164 112 162 124C148 134 118 138 98 134C110 122 122 108 134 104Z",
  tail: "M96 128L28 150L36 156L20 164L44 164L100 142Z",
  legNear: "M140 150L143 186M143 186L135 191M143 186L150 190",
  legFar: "M126 150L122 186M122 186L114 190M122 186L129 189",
  perch: "M60 190L210 190",
  highlight: "M104 104C120 96 146 94 166 100",
};
