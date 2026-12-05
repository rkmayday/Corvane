/**
 * Corvane bird geometry: a perched raven in profile, facing right, in a 260 x 220 viewBox.
 * Body tilts chest-up / tail-down like a real corvid on a branch.
 * Pivot points are shared with bird.css (transform-origin) and the rAF controller in bird.tsx.
 */

export const VIEW = { w: 260, h: 220 };
export const NECK = { x: 172, y: 94 };
export const SHOULDER = { x: 148, y: 92 };
export const TAIL_BASE = { x: 92, y: 138 };
export const EYE = { x: 194, y: 78 };
export const CENTER = { x: 140, y: 120 };

const r1 = (n: number) => Math.round(n * 10) / 10;

/** A tapered feather from the pivot outwards at `angle` degrees (0 = right, y down, clockwise positive). */
function feather(px: number, py: number, len: number, angle: number, width: number) {
  const a = (angle * Math.PI) / 180;
  const d = { x: Math.cos(a), y: Math.sin(a) };
  const n = { x: -d.y, y: d.x };
  const at = (t: number, s: number) => `${r1(px + d.x * len * t + n.x * s)} ${r1(py + d.y * len * t + n.y * s)}`;
  return {
    // Slightly blunt, asymmetric tip like a real flight feather.
    shape: `M${px} ${py} C${at(0.3, width)} ${at(0.86, width * 0.62)} ${at(1, width * 0.12)} C${at(1.01, -width * 0.1)} ${at(0.9, -width * 0.42)} ${at(0.6, -width * 0.6)} C${at(0.3, -width * 0.7)} ${at(0.1, -width * 0.4)} ${px} ${py}Z`,
    shaft: `M${at(0.06, 0)} L${at(0.95, 0.04 * width)}`,
  };
}

/**
 * The wing is an "arm" that rotates at the shoulder, with feathers rooted along it: secondaries near the body,
 * primaries at the tip. Folded, the arm lies back along the body. `fan` is each feather's extra rotation about
 * its own root when the wing opens, so the open wing reads as one broad, overlapping surface.
 */
export const ARM_ANGLE = 148;
const ARM_STEP = 6;

export const PRIMARIES = [
  { len: 52, angle: 140, width: 15, fan: -32 },
  { len: 58, angle: 141.8, width: 15, fan: -22 },
  { len: 66, angle: 143.6, width: 14, fan: -12 },
  { len: 76, angle: 145.4, width: 13, fan: -2 },
  { len: 86, angle: 147.2, width: 12, fan: 8 },
  { len: 94, angle: 149, width: 11, fan: 18 },
  { len: 98, angle: 150.8, width: 10, fan: 28 },
].map((f, i) => {
  const a = (ARM_ANGLE * Math.PI) / 180;
  const root = { x: r1(SHOULDER.x + Math.cos(a) * i * ARM_STEP), y: r1(SHOULDER.y + Math.sin(a) * i * ARM_STEP) };
  return { ...f, i, root, ...feather(root.x, root.y, f.len, f.angle, f.width) };
});

export const PATHS = {
  body: "M164 74C148 80 120 86 98 104C86 114 79 124 77 133C88 145 106 155 130 155C154 155 173 143 182 125C186 112 179 96 170 86Z",
  belly: "M96 140C110 150 130 154 150 151C164 148 176 138 182 125",
  head: "M164 76C169 63 184 57 199 62C206 65 209 71 210 79L211 92C205 101 195 108 183 112L170 117C161 106 159 88 164 76Z",
  rim: "M209 78C206 66 192 58 178 62C169 65 163 72 157 78C142 87 116 94 94 112",
  beakUpper: "M206 70C223 69 241 77 251 91C252 95 250 97 247 96C235 92 221 90 209 91Z",
  beakLower: "M209 91C222 91 236 93 245 96C236 101 222 102 210 98Z",
  culmen: "M208 71C225 71 241 79 249 91",
  bristles: "M204 72L215 74M203 76L216 79M204 80L214 83",
  hackles: "M209 95L200 112L204 107L195 124L198 117L187 133L188 124L178 135L176 117C186 112 199 104 209 95Z",
  coverts: "M152 88C165 93 169 108 161 122C147 134 119 140 93 140C105 124 125 100 152 88Z",
  tail: "M86 126L31 168L23 178L19 188L33 186L45 181L100 147Z",
  tailLines: "M92 134L29 178M95 140L36 184",
  thigh: "M118 147C114 157 119 166 128 167C137 167 141 159 139 150Z",
  legNear: "M137 166L141 191M141 191C146 191 151 193 154 196M141 191C137 192 134 194 132 197M141 191L139 197",
  legFar: "M124 166L121 191M121 191C126 191 131 193 134 196M121 191C117 192 114 194 112 197",
  perch: "M48 197C96 192 158 195 216 189",
  highlight: "M108 100C124 92 148 88 166 92",
};
