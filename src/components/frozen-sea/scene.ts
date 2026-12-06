import * as THREE from "three";

/**
 * The frozen sea: a night flight low over cracked black sea ice under an aurora, past nine ice blocks with an AI
 * frozen inside each (after igloo.inc's scroll-driven 3D journey). Pure three.js, no React: the component owns the
 * DOM, scroll and state, and drives this through `setProgress`, `setPointer` and `render`.
 *
 * Everything is custom shaders (sky, sea, ice, snow), so there are no lights or environment maps to load, and fog,
 * colour and glints stay under control. Hover and focus are per-block uniforms.
 */

export type BlockSpec = { color: string; short: string };

export const SPACING = 16;
const START_Z = 12;
const FIRST_Z = -14;
const FOG = new THREE.Color("#060a12");

// ---------- shared GLSL ----------
const NOISE = /* glsl */ `
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 hash2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.03;a*=.5;}return v;}
float cracks(vec2 p){vec2 i=floor(p),f=fract(p);float d1=8.,d2=8.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 r=g+hash2(i+g)-f;float d=dot(r,r);
    if(d<d1){d2=d1;d1=d;}else if(d<d2){d2=d;}}
  return sqrt(d2)-sqrt(d1);}
`;

const SKY_FRAG = /* glsl */ `
uniform float uTime;
varying vec3 vDir;
${NOISE}
void main(){
  vec3 d=normalize(vDir);
  float h=clamp(d.y,0.,1.);
  vec3 col=mix(vec3(.03,.05,.085),vec3(.006,.012,.025),pow(h,.45));
  // Stars: sparse cells on the sphere.
  vec2 sc=vec2(atan(d.z,d.x)*120.,d.y*120.);
  vec2 cell=floor(sc);
  float star=step(.985,hash(cell))*smoothstep(.45,0.,length(fract(sc)-.5))*smoothstep(.02,.2,d.y);
  star*=.6+.4*sin(uTime*2.+hash(cell+3.)*40.);
  col+=vec3(.9,.93,1.)*star*.9;
  // Aurora curtains: a wavy band with vertical rays, teal into violet at the top.
  float a=atan(d.z,d.x);
  float band=d.y-.32-.07*sin(a*3.+uTime*.08)-.04*sin(a*7.-uTime*.05);
  float curtain=exp(-band*band*40.)*smoothstep(.07,.28,d.y);
  float rays=.55+.45*noise(vec2(a*70.,uTime*.15));
  float drift=.5+.5*fbm(vec2(a*4.+uTime*.03,d.y*3.));
  vec3 aur=mix(vec3(.15,.95,.62),vec3(.55,.35,.95),smoothstep(.2,.45,d.y+band*.6));
  col+=aur*curtain*rays*drift*.55;
  // Haze at the horizon so the ice meets the sky softly.
  col=mix(col,vec3(.024,.039,.071),exp(-h*14.));
  gl_FragColor=vec4(col,1.);
}`;

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main(){vDir=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`;

const SEA_VERT = /* glsl */ `
varying vec3 vW;
void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;

const SEA_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uFog;
varying vec3 vW;
${NOISE}
void main(){
  vec2 p=vW.xz;
  float n=fbm(p*.08);
  float big=1.-smoothstep(0.,.05,cracks(p*.09+n*.8));
  float mid=1.-smoothstep(0.,.035,cracks(p*.35+n*1.4));
  float fine=1.-smoothstep(0.,.03,cracks(p*1.6+n*2.));
  vec3 v=normalize(cameraPosition-vW);
  float fres=pow(1.-clamp(v.y,0.,1.),5.);
  vec3 col=vec3(.012,.02,.032)+vec3(.02,.035,.05)*fbm(p*.5);
  col+=vec3(.55,.68,.8)*(big*.22+mid*.08+fine*.035);
  // The aurora reflected in the polished ice: a soft green-teal sheen at grazing angles, streaked along x.
  float streak=.5+.5*sin(p.x*.06+fbm(p*.03+uTime*.02)*4.);
  col+=vec3(.12,.7,.5)*fres*streak*.35;
  col+=vec3(.3,.42,.6)*fres*.25;
  // Frost glints that twinkle near the camera.
  vec2 g=floor(p*6.);
  float tw=step(.992,hash(g))*(.5+.5*sin(uTime*3.+hash(g+7.)*30.));
  float near=exp(-length(cameraPosition.xz-p)*.06);
  col+=vec3(.95,.97,1.)*tw*near*1.2;
  float dist=length(cameraPosition-vW);
  col=mix(col,uFog,1.-exp(-dist*.016));
  gl_FragColor=vec4(col,1.);
}`;

const ICE_VERT = /* glsl */ `
varying vec3 vW;
varying vec3 vL;
void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;

const ICE_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uHover;
uniform float uFocus;
uniform float uTime;
uniform vec3 uFog;
varying vec3 vW;
varying vec3 vL;
${NOISE}
void main(){
  vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));   // faceted crystal normals
  vec3 v=normalize(cameraPosition-vW);
  if(dot(n,v)<0.) n=-n;
  float facing=max(dot(n,v),0.);
  float fres=pow(1.-facing,2.2);
  float key=.5+.5*dot(n,normalize(vec3(-.3,.85,.35)));
  float inner=fbm(vL.xy*2.5+vL.z*1.7);
  float frost=1.-smoothstep(0.,.05,cracks(vL.xy*3.+vL.z*2.));
  vec3 ice=vec3(.5,.66,.8)*(.06+.2*key)+vec3(.8,.9,1.)*frost*.06*(1.-fres);
  float glow=.25+.45*uFocus+.6*uHover;
  vec3 col=ice+uColor*pow(facing,2.5)*(.35+.4*inner)*glow;
  col+=vec3(.85,.95,1.)*fres*(.5+.35*uFocus+.7*uHover);
  float a=clamp(.42+.5*fres+.15*frost+.15*uHover,0.,1.);
  float dist=length(cameraPosition-vW);
  float f=1.-exp(-dist*.016);
  col=mix(col,uFog,f);
  gl_FragColor=vec4(col,a*(1.-f*.6));
}`;

const SNOW_VERT = /* glsl */ `
uniform float uTime;
uniform float uSpeed;
attribute float aSize;
varying float vA;
void main(){
  vec3 p=position;
  p.y=mod(p.y-uTime*(.6+aSize*.4),26.)-2.;
  p.x+=sin(uTime*.5+position.z)*.6;
  // Wrap the field around the camera so it never runs out.
  p.x=mod(p.x-cameraPosition.x+30.,60.)-30.+cameraPosition.x;
  p.z=mod(p.z-cameraPosition.z+40.,60.)-50.+cameraPosition.z;
  vec4 mv=viewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=aSize*(1.+uSpeed*2.)*(80./-mv.z);
  vA=smoothstep(60.,8.,-mv.z);
}`;

const SNOW_FRAG = /* glsl */ `
varying float vA;
void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vec3(.93,.96,1.),smoothstep(.5,0.,d)*.7*vA);}`;

function glyphTexture(text: string, family: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(255,255,255,0.55)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.12)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  g.font = `600 92px ${family}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#fff";
  g.fillText(text, 128, 134);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A chipped crystal: a subdivided octahedron, stretched tall and jittered so every block is different. */
function crystalGeometry(seed: number) {
  const geo = new THREE.OctahedronGeometry(1.5, 2);
  const pos = geo.attributes.position;
  const rnd = (i: number) => {
    const x = Math.sin(seed * 91.7 + i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };
  const v = new THREE.Vector3();
  // Merge equal positions first so the jitter doesn't tear the faces apart.
  const key = (x: number, y: number, z: number) => `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
  const offsets = new Map<string, number>();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const k = key(v.x, v.y, v.z);
    if (!offsets.has(k)) offsets.set(k, 0.82 + rnd(offsets.size) * 0.36);
    const s = offsets.get(k)!;
    pos.setXYZ(i, v.x * s * 1.05, v.y * s * 1.5, v.z * s * 0.95);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createFrozenSea(canvas: HTMLCanvasElement, blocks: BlockSpec[]) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(FOG, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 400);
  const time = { value: 0 };

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(300, 48, 24),
    new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms: { uTime: time }, side: THREE.BackSide, depthWrite: false }),
  );
  sky.renderOrder = -1;
  scene.add(sky);

  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(600, 600, 1, 1),
    new THREE.ShaderMaterial({ vertexShader: SEA_VERT, fragmentShader: SEA_FRAG, uniforms: { uTime: time, uFog: { value: FOG } } }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.z = -100;
  scene.add(sea);

  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-schibsted").trim() || "system-ui, sans-serif";
  const items = blocks.map((b, i) => {
    const group = new THREE.Group();
    const side = i % 2 === 0 ? -1 : 1;
    group.position.set(side * (5.2 + (i % 3) * 0.8), 1.9, FIRST_Z - i * SPACING);
    const uniforms = {
      uColor: { value: new THREE.Color(b.color) },
      uHover: { value: 0 },
      uFocus: { value: 0 },
      uTime: time,
      uFog: { value: FOG },
    };
    const mesh = new THREE.Mesh(
      crystalGeometry(i + 1),
      new THREE.ShaderMaterial({ vertexShader: ICE_VERT, fragmentShader: ICE_FRAG, uniforms, transparent: true, depthWrite: false, side: THREE.FrontSide }),
    );
    mesh.userData.index = i;
    mesh.rotation.y = i * 0.9;
    group.add(mesh);
    // The AI inside: its mark, glowing in its own colour.
    const glyph = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glyphTexture(b.short, family), color: new THREE.Color(b.color).lerp(new THREE.Color("#ffffff"), 0.35), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
    );
    glyph.scale.set(1.9, 1.9, 1);
    glyph.renderOrder = 2;
    group.add(glyph);
    // A pool of light on the ice beneath it.
    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 40),
      new THREE.MeshBasicMaterial({ map: glyphTexture("", family), color: new THREE.Color(b.color), blending: THREE.AdditiveBlending, transparent: true, opacity: 0.35, depthWrite: false }),
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = -1.88;
    group.add(pool);
    scene.add(group);
    return { group, mesh, glyph, uniforms, hover: 0, focus: 0, baseX: group.position.x };
  });

  // Snow.
  const N = 1400;
  const sp = new Float32Array(N * 3);
  const ss = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    sp[i * 3] = Math.random() * 60 - 30;
    sp[i * 3 + 1] = Math.random() * 26;
    sp[i * 3 + 2] = Math.random() * 60 - 50;
    ss[i] = 0.4 + Math.random() * 1.1;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  snowGeo.setAttribute("aSize", new THREE.BufferAttribute(ss, 1));
  const speed = { value: 0 };
  const snow = new THREE.Points(
    snowGeo,
    new THREE.ShaderMaterial({ vertexShader: SNOW_VERT, fragmentShader: SNOW_FRAG, uniforms: { uTime: time, uSpeed: speed }, transparent: true, depthWrite: false }),
  );
  snow.frustumCulled = false;
  scene.add(snow);

  const length = -FIRST_Z + (blocks.length - 1) * SPACING + 14 + START_Z;
  let progress = 0;
  let smooth = 0;
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  let hovered = -1;
  const ray = new THREE.Raycaster();
  const look = new THREE.Vector3();
  let bias = 0;
  let narrow = 1;

  const resize = (w: number, h: number) => {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 700 ? 64 : 52;
    // Portrait screens are narrow: bring the blocks in toward the flight line so they stay in frame.
    narrow = w / h < 1 ? 0.42 : 1;
    camera.updateProjectionMatrix();
  };

  /** Index of the block the camera is approaching (the one in front, within reach), or -1. */
  const focused = () => {
    const z = camera.position.z;
    let best = -1;
    let bestD = Infinity;
    items.forEach((it, i) => {
      const d = z - it.group.position.z;
      if (d > 7 && d < 30 && d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  };

  return {
    resize,
    setProgress(q: number) {
      progress = Math.min(1, Math.max(0, q));
    },
    setPointer(x: number, y: number) {
      ptr.x = x;
      ptr.y = y;
    },
    /** Which block, if any, is under the given normalised device coordinates. */
    pick(nx: number, ny: number) {
      ray.setFromCamera(new THREE.Vector2(nx, ny), camera);
      const hit = ray.intersectObjects(items.map((it) => it.mesh), false)[0];
      return hit ? (hit.object.userData.index as number) : -1;
    },
    setHovered(i: number) {
      hovered = i;
    },
    focused,
    /** Screen position (CSS px) of a block's top, for the HUD label; null when behind the camera. */
    project(i: number, w: number, h: number) {
      const p = items[i].group.position.clone().add(new THREE.Vector3(0, 2.4, 0)).project(camera);
      if (p.z > 1) return null;
      return { x: (p.x * 0.5 + 0.5) * w, y: (-p.y * 0.5 + 0.5) * h };
    },
    render(dt: number) {
      time.value += dt;
      const prev = smooth;
      smooth += (progress - smooth) * Math.min(1, dt * 4);
      speed.value += (Math.min(1, Math.abs(smooth - prev) / Math.max(dt, 1e-3) * 4) - speed.value) * 0.1;
      ptr.sx += (ptr.x - ptr.sx) * 0.05;
      ptr.sy += (ptr.y - ptr.sy) * 0.05;

      const z = START_Z - smooth * length;
      camera.position.set(Math.sin(z * 0.045) * 1.6 + ptr.sx * 0.8, 3.1 + Math.sin(smooth * 9) * 0.25 + ptr.sy * 0.4, z);
      sky.position.copy(camera.position);
      const f = focused();
      // Turn gently toward the block in focus, so it sits in frame rather than sliding past the edge.
      bias += ((f >= 0 ? items[f].group.position.x * 0.45 : 0) - bias) * Math.min(1, dt * 2.5);
      look.set(camera.position.x * 0.4 + bias + ptr.sx * 2.5, 1.7 + ptr.sy * 1.2, z - 16);
      camera.lookAt(look);

      items.forEach((it, i) => {
        it.hover += ((i === hovered ? 1 : 0) - it.hover) * 0.12;
        it.focus += ((i === f ? 1 : 0) - it.focus) * 0.08;
        it.uniforms.uHover.value = it.hover;
        it.uniforms.uFocus.value = it.focus;
        it.mesh.rotation.y += dt * (0.12 + it.hover * 0.8);
        it.group.position.y = 1.9 + Math.sin(time.value * 0.8 + i) * 0.08;
        it.group.position.x = it.baseX * narrow;
        it.glyph.material.opacity = 0.65 + 0.35 * Math.max(it.focus, it.hover);
      });
      renderer.render(scene, camera);
    },
    dispose() {
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => {
          (x as THREE.MeshBasicMaterial).map?.dispose();
          x.dispose();
        });
      });
      renderer.dispose();
    },
  };
}

export type FrozenSea = ReturnType<typeof createFrozenSea>;
