# The home page raven

The raven on the home page is drawn in real time with three.js. Two sources are supported.

## 1. Procedural (default)

`src/components/raven/raven3d.ts` builds the bird in code: a lofted body and head under ~1,000 textured contour
feathers, a shoulder/elbow/wrist/hand wing rig carrying primaries, secondaries, tertials and coverts, a wedge tail
and legs. Poses (`pose.ts`) drive it. Lab: `/raven-lab`. It reads best as it is shown on the site: backlit by the
moon, as a silhouette with lit feather edges.

## 2. A professional model (for true photorealism)

A photoreal bird needs an artist-made asset, the same way the drone on atlasmotion.com is a professional model.
To use one:

1. Get a rigged raven with a flight cycle in glTF/GLB (for example a "realistic animated raven" from a 3D
   marketplace; check the licence allows web use).
2. Save it as `public/models/raven.glb`.
3. In `src/components/raven/model.ts`, set:

   ```ts
   export const RAVEN_MODEL = { url: "/models/raven.glb", forward: "+x" };
   ```

   `forward` is the axis the bird's beak points along in the file (`+x`, `-x`, `+z` or `-z`).

The model is centred and scaled automatically. Animation clips are matched by name: one containing
`fly`/`flap`/`flight` plays while flying (its speed follows scroll speed), and one containing
`idle`/`perch`/`stand`/`sit` plays when it lands on the footer logo.
