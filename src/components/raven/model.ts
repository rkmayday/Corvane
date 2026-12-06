import * as THREE from "three";
import { clamp01, type Pose } from "./pose";

/**
 * Optional professional raven model. A procedural raven (raven3d.ts) is used unless a rigged glTF model is
 * provided: put it at public/models/raven.glb and set RAVEN_MODEL below. Any rigged bird works; the realistic
 * route is a purchased, artist-made raven with a flight cycle (see docs/RAVEN.md).
 *
 * The model is normalised on load: centred, scaled to ~250 units bill to tail, turned to face +x. Its animation
 * clips are matched by name (fly/flap, glide, idle/perch); the flap clip's speed follows scroll speed.
 */
export const RAVEN_MODEL: { url: string; forward: "+x" | "-x" | "+z" | "-z" } | null = null;

export type RavenLike = {
  root: THREE.Group;
  yaw: THREE.Group;
  setPose(p: Pose): void;
  /** Called every frame with scroll speed (0..1) and whether the bird is in the air. */
  animate?(dt: number, speed: number, flying: boolean): void;
  measure(): { feet: THREE.Vector3; bill: THREE.Vector3; tail: THREE.Vector3; crown: THREE.Vector3 };
  dispose(): void;
};

export async function loadModelRaven(): Promise<RavenLike | null> {
  if (!RAVEN_MODEL) return null;
  const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
  let gltf: Awaited<ReturnType<InstanceType<typeof GLTFLoader>["loadAsync"]>>;
  try {
    gltf = await new GLTFLoader().loadAsync(RAVEN_MODEL.url);
  } catch {
    return null;
  }
  const root = new THREE.Group();
  const view = new THREE.Group();
  const yaw = new THREE.Group();
  const body = new THREE.Group();
  root.add(view);
  view.rotation.set(0.2, -0.14, 0);
  view.add(yaw);
  yaw.add(body);
  const model = gltf.scene;
  body.add(model);
  model.rotation.y = { "+x": 0, "-x": Math.PI, "+z": -Math.PI / 2, "-z": Math.PI / 2 }[RAVEN_MODEL.forward];
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const k = 250 / Math.max(size.x, size.z, 1e-3);
  model.scale.multiplyScalar(k);
  model.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(model);
  const c = b2.getCenter(new THREE.Vector3());
  model.position.sub(c);
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) m.frustumCulled = false;
  });
  const final = new THREE.Box3().setFromObject(model);

  const mixer = new THREE.AnimationMixer(model);
  const find = (re: RegExp) => gltf.animations.find((a) => re.test(a.name));
  const flyClip = find(/fly|flap|flight/i) ?? gltf.animations[0];
  const idleClip = find(/idle|perch|stand|sit/i);
  const fly = flyClip ? mixer.clipAction(flyClip) : null;
  const idle = idleClip ? mixer.clipAction(idleClip) : null;
  fly?.play();
  idle?.play();
  let air = 1;

  return {
    root,
    yaw,
    setPose(p: Pose) {
      body.rotation.set(p.roll * 0.6, 0, p.pitch * 0.6, "ZXY");
    },
    animate(dt, speed, flying) {
      air += ((flying ? 1 : 0) - air) * Math.min(1, dt * 4);
      if (fly) {
        fly.setEffectiveWeight(idle ? air : 1);
        fly.setEffectiveTimeScale(0.55 + 1.6 * clamp01(speed));
      }
      idle?.setEffectiveWeight(1 - air);
      mixer.update(dt);
    },
    measure() {
      return {
        feet: new THREE.Vector3(0, final.min.y, 0),
        bill: new THREE.Vector3(final.max.x, 0, 0),
        tail: new THREE.Vector3(final.min.x, 0, 0),
        crown: new THREE.Vector3(0, final.max.y, 0),
      };
    },
    dispose() {
      mixer.stopAllAction();
      model.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.geometry.dispose();
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach((x) => x.dispose());
        }
      });
    },
  };
}
