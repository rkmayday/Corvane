import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * A transparent WebGL stage where world units are CSS pixels on the z = 0 plane: (0, 0) is the canvas centre,
 * +y is up. Lit for a night sky: a cool moon key from the upper right, a teal rim from behind, a faint sky fill,
 * and a dim studio environment so the glossy plumage, bill and eyes have something to reflect.
 */
export function createStage(canvas: HTMLCanvasElement, maxDpr = 1.75) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(maxDpr, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.22;

  // The moon sits behind the bird (upper left of the sky), so the raven is backlit: a dark body whose feather
  // edges and gloss catch cold light. A dim front fill keeps the near side readable; a teal kicker from the right.
  const moon = new THREE.DirectionalLight(0xe4ecff, 3.4);
  moon.position.set(-420, 380, -520);
  const rim = new THREE.DirectionalLight(0x8fe3d6, 1.1);
  rim.position.set(520, 160, -380);
  const back = new THREE.DirectionalLight(0xbfc8ff, 0.55);
  back.position.set(260, 420, 520);
  const sky = new THREE.HemisphereLight(0x1c2850, 0x020203, 0.45);
  scene.add(moon, rim, back, sky);

  const FOV = 24;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 8000);
  let w = 1;
  let h = 1;
  function resize(width: number, height: number) {
    w = width;
    h = height;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.set(0, 0, height / 2 / Math.tan((FOV * Math.PI) / 360));
    camera.updateProjectionMatrix();
  }
  return {
    renderer,
    scene,
    camera,
    resize,
    /** CSS pixel (from the canvas's top left) to world. */
    toWorld: (x: number, y: number) => new THREE.Vector3(x - w / 2, h / 2 - y, 0),
    render: () => renderer.render(scene, camera),
    dispose: () => {
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
