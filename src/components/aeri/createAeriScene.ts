import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import palette from "../../../public/aeri/palette.json";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { AeriMood, AeriTone } from "./types";
import { NEUTRAL_OFFSETS, createIdleDirector, easeOffsets, type IdleOffsets } from "./idleBehaviors";

export type AeriScene = {
  setMood: (mood: AeriMood) => void;
  /** Eases the body to another colour; a paused scene changes at once. */
  setTone: (tone: AeriTone) => void;
  setPointer: (x: number, y: number, hot: boolean, pulse: boolean) => void;
  setProgress: (progress: number) => void;
  /** 0 = off. Scales how often random idle behaviors play (1.5 is "hyperactive"). */
  setIdleLife: (life: number) => void;
  setActive: (active: boolean) => void;
  dispose: () => void;
};

const COLORS: Record<AeriMood, string> = { idle: palette.idleRibbon, happy: palette.allow, calm: palette.review, shut: palette.block };

/** `shell` multiplies the model's own blue vertex colours (linear RGB), so values above 1 warm it. */
type Rgb = [number, number, number];
const TONES: Record<AeriTone, { shell: Rgb; depth: number; sheen: number; rimLight: number; edgeA: Rgb; edgeB: Rgb; ribbon: string }> = {
  opal: { shell: [1, 1, 1], depth: 0x4f5fd0, sheen: 0xbfe9ff, rimLight: 0x8ce5ff, edgeA: [0.43, 0.91, 1], edgeB: [0.89, 0.64, 1], ribbon: palette.idleRibbon },
  // Built from the brand lilac (#cab2f6), lilac-soft and periwinkle (#b3c6fb).
  lilac: { shell: [1.75, 0.74, 1.04], depth: 0x6f55c4, sheen: 0xece5ff, rimLight: 0xcab2f6, edgeA: [0.7, 0.78, 0.98], edgeB: [0.86, 0.7, 1], ribbon: "#b3c6fb" },
};

/** One full turn when the tone changes; the colour swaps once AERI is facing away. */
const SPIN_SECONDS = 1.15, SPIN_SWAP = .36;

/** Loads the authored Blender GLB; procedural geometry remains available during loading or failure. */
export function createAeriScene(canvas: HTMLCanvasElement, onReady: () => void, onFailure: () => void, initialTone: AeriTone = "opal"): AeriScene | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  } catch { onFailure(); return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .95;
  const scene = new THREE.Scene();
  // If the camera or model changes, re-export public/aeri/aeri-still-idle.png (idle mood, the hero mascot's first chapter) so its placeholder still matches.
  const camera = new THREE.PerspectiveCamera(33, 1, .1, 30);
  camera.position.set(0, .12, 5.1);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, .04);
  scene.environment = environment.texture;
  scene.environmentIntensity = .25;
  room.dispose(); pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xc3eaff, 0x8062cd, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 1.9); key.position.set(-3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0x8ce5ff, 2.5); rim.position.set(4, -1, 2); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xe6b5ff, 2); fill.position.set(-4, -2, 1); scene.add(fill);
  // Champagne kicker: a thin warm edge on the crest reads as precious metal against the cool glass.
  const kicker = new THREE.DirectionalLight(0xffe2b0, 1.6); kicker.position.set(2.5, 4, -2.5); scene.add(kicker);

  const body = new THREE.Group(); scene.add(body);
  const shellGeometry = new THREE.SphereGeometry(1, 64, 48);
  const positions = shellGeometry.attributes.position;
  const vertexColors: number[] = [];
  const top = new THREE.Color(palette.shellIce), bottom = new THREE.Color(palette.shellLilac), aqua = new THREE.Color(palette.shellCyan);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
    // A broad lower body and a softly swept crest, continuous around the back.
    const crest = Math.exp(-((x - .38) ** 2 + (y - .88) ** 2 + z ** 2) / .18);
    positions.setXYZ(i, x * (1.06 - .13 * Math.max(0, y)) + crest * .15,
      y * .94 + crest * .19, z * .84);
    const color = top.clone().lerp(bottom, Math.max(0, Math.min(1, .5 - y * .55))).lerp(aqua, Math.max(0, -y - .45) * .65);
    vertexColors.push(color.r, color.g, color.b);
  }
  shellGeometry.setAttribute("color", new THREE.Float32BufferAttribute(vertexColors, 3));
  shellGeometry.computeVertexNormals();
  const shellMaterial = new THREE.MeshPhysicalMaterial({
    vertexColors: true, metalness: 0, roughness: .085, transmission: .48,
    thickness: .6, ior: 1.34, clearcoat: 1, clearcoatRoughness: .05, attenuationColor: new THREE.Color(0x4f5fd0), attenuationDistance: 1.4, sheen: 1, sheenColor: new THREE.Color(0xbfe9ff), sheenRoughness: .35,
    iridescence: 1, iridescenceIOR: 1.32, iridescenceThicknessMinimum: 130, iridescenceThicknessMaximum: 430,
    transparent: true, opacity: .94, side: THREE.FrontSide,
  });
  const shell: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial> = new THREE.Mesh(shellGeometry, shellMaterial); body.add(shell);
  // A view-dependent opal rim: actual surface normals keep it correct during rotation.
  const rimMaterial = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { edgeA: { value: new THREE.Vector3() }, edgeB: { value: new THREE.Vector3() } },
    vertexShader: `varying vec3 vNormal; varying vec3 vView;
      void main() { vec4 p = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal); vView = -p.xyz;
        gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 edgeA; uniform vec3 edgeB; varying vec3 vNormal; varying vec3 vView;
      void main() { float edge = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 3.0);
        vec3 opal = mix(edgeA, edgeB, smoothstep(-0.7,0.7,vNormal.x));
        gl_FragColor = vec4(opal, edge * 0.65); }`,
  });
  const opalRim: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> = new THREE.Mesh(shellGeometry, rimMaterial); opalRim.scale.setScalar(1.004); body.add(opalRim);

  // A twisted band is real geometry inside the opal shell, visible from every angle.
  const bandVertices: number[] = [], bandIndices: number[] = [];
  for (let i = 0; i <= 128; i++) {
    const t = i / 128 * Math.PI * 2;
    for (const edge of [-1, 1]) {
      bandVertices.push(Math.cos(t) * .78, -.24 - Math.cos(t) * .25 + Math.sin(t * 2) * .12 + edge * .16, Math.sin(t) * .50);
    }
    if (i < 128) { const a = i * 2; bandIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const bandGeometry = new THREE.BufferGeometry();
  bandGeometry.setAttribute("position", new THREE.Float32BufferAttribute(bandVertices, 3));
  bandGeometry.setIndex(bandIndices); bandGeometry.computeVertexNormals();
  const bandMaterial = new THREE.MeshPhysicalMaterial({ color: COLORS.idle, roughness: .14, metalness: .55, clearcoat: 1, iridescence: .6, side: THREE.DoubleSide, emissive: COLORS.idle, emissiveIntensity: .35 });
  const band = new THREE.Mesh(bandGeometry, bandMaterial); band.rotation.z = -.18; body.add(band);
  const face = new THREE.Group(); body.add(face);
  const eyeMaterial = new THREE.MeshPhysicalMaterial({ color: palette.eyes, roughness: .16, metalness: .08, clearcoat: 1, transparent: true, opacity: 1 });
  const glintMaterial = new THREE.MeshBasicMaterial({ color: "#d9faff", transparent: true });
  const expressions = new Map<AeriMood, THREE.Group>();
  const tube = (points: THREE.Vector3[]) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, .043, 8, false), eyeMaterial);
  for (const mood of ["idle", "happy", "calm", "shut"] as const) {
    const group = new THREE.Group(); expressions.set(mood, group); face.add(group); group.visible = mood === "idle";
    for (const side of [-1, 1]) {
      const cx = side * .25;
      if (mood === "idle") {
        const eye = new THREE.Mesh(new THREE.CapsuleGeometry(.076, .13, 8, 16), eyeMaterial);
        eye.position.set(cx, .17, .815); eye.rotation.z = -.08; group.add(eye);
        const glint = new THREE.Mesh(new THREE.SphereGeometry(.023, 12, 8), glintMaterial);
        glint.position.set(cx - .014, .225, .873); group.add(glint);
      } else {
        const points: THREE.Vector3[] = [];
        for (let i = 0; i <= 16; i++) {
          const u = i / 16;
          const y = mood === "happy" ? .11 + Math.sin(u * Math.PI) * .12 : mood === "calm" ? .14 : .14 + (u - .5) * side * .13;
          points.push(new THREE.Vector3(cx + (u - .5) * .29, y, Math.sqrt(1 - (cx + (u - .5) * .29) ** 2 - y ** 2) * .84 + .025));
        }
        group.add(tube(points));
      }
    }
  }
  let mood: AeriMood = "idle", tone: AeriTone = initialTone;
  /** 0 to 1 through a tone-change spin; 1 means no spin is running. */
  let spin = 1;
  const targetColor = new THREE.Color();
  const targetTone = { shell: new THREE.Color(), depth: new THREE.Color(), sheen: new THREE.Color(), rimLight: new THREE.Color(), edgeA: new THREE.Vector3(), edgeB: new THREE.Vector3() };
  const retarget = () => {
    const next = TONES[tone];
    targetTone.shell.setRGB(...next.shell);
    targetTone.depth.set(next.depth); targetTone.sheen.set(next.sheen); targetTone.rimLight.set(next.rimLight);
    targetTone.edgeA.set(...next.edgeA); targetTone.edgeB.set(...next.edgeB);
    // Only the resting ribbon follows the tone; a decision mood keeps its meaning.
    targetColor.set(mood === "idle" ? next.ribbon : COLORS[mood]);
  };
  /** Moves every tinted part towards its target; 1 jumps straight there. */
  const tint = (amount: number) => {
    bandMaterial.color.lerp(targetColor, amount); bandMaterial.emissive.copy(bandMaterial.color);
    shellMaterial.color.lerp(targetTone.shell, amount);
    shellMaterial.attenuationColor.lerp(targetTone.depth, amount);
    shellMaterial.sheenColor.lerp(targetTone.sheen, amount);
    rim.color.lerp(targetTone.rimLight, amount);
    rimMaterial.uniforms.edgeA.value.lerp(targetTone.edgeA, amount);
    rimMaterial.uniforms.edgeB.value.lerp(targetTone.edgeB, amount);
  };
  retarget(); tint(1);
  const target = { x: 0, y: 0, progress: 0, hot: false, pulse: false };
  let active = true, intersecting = true, disposed = false, failed = false, frame = 0, last = 0, elapsed = 0;
  let rendered = false, modelDone = false, announced = false;
  // Reveal only once the authored model (or a definitive fallback) is on screen, so the user
  // never sees the stand-in shape swap into the real one.
  const announce = () => { if (!announced && rendered && modelDone) { announced = true; onReady(); } };
  // Upgrade the lightweight loading model to the authored Blender geometry.
  canvas.dataset.model = "loading";
  const release = (root: THREE.Object3D) => root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach(material => material.dispose());
  });
  // The shipped GLB is meshopt-compressed and quantized (integer attributes, dequantized by node transforms).
  // We bake the node matrix into the geometry below, which needs float attributes to keep full precision.
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const toFloat32 = (source: THREE.BufferGeometry) => {
    const copy = source.clone();
    for (const [name, attribute] of Object.entries(copy.attributes)) {
      if (attribute.array instanceof Float32Array && !(attribute as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) continue;
      const floats = new THREE.Float32BufferAttribute(attribute.count * attribute.itemSize, attribute.itemSize);
      for (let i = 0; i < attribute.count; i++) for (let c = 0; c < attribute.itemSize; c++) floats.setComponent(i, c, attribute.getComponent(i, c));
      copy.setAttribute(name, floats);
    }
    return copy;
  };
  loader.load("/aeri/aeri.glb", gltf => {
    if (disposed) { release(gltf.scene); return; }
    gltf.scene.updateMatrixWorld(true);
    const geometry = (name: string) => {
      const mesh = gltf.scene.getObjectByName(name);
      return mesh instanceof THREE.Mesh ? toFloat32(mesh.geometry).applyMatrix4(mesh.matrixWorld) : null;
    };
    const authoredBody = geometry("AERI_Body"), authoredRibbon = geometry("AERI_Ribbon");
    if (!authoredBody || !authoredRibbon) {
      authoredBody?.dispose(); authoredRibbon?.dispose(); release(gltf.scene);
      canvas.dataset.model = "fallback"; modelDone = true; announce(); return;
    }
    shell.geometry.dispose(); shell.geometry = authoredBody; opalRim.geometry = authoredBody;
    band.geometry.dispose(); band.geometry = authoredRibbon; band.rotation.set(0, 0, 0);
    const idle = expressions.get("idle")!;
    idle.traverse(object => { if (object instanceof THREE.Mesh) object.geometry.dispose(); }); idle.clear();
    for (const name of ["AERI_Eye_L", "AERI_Eye_R", "AERI_Eye_L_glint", "AERI_Eye_R_glint"]) {
      const shape = geometry(name);
      if (shape) idle.add(new THREE.Mesh(shape, name.endsWith("glint") ? glintMaterial : eyeMaterial));
    }
    release(gltf.scene); canvas.dataset.model = "blender-glb";
    if (!failed) { renderer.render(scene, camera); rendered = true; }
    modelDone = true; announce();
  }, undefined, () => { if (!disposed) { canvas.dataset.model = "fallback"; modelDone = true; announce(); } });

  // Idle life: a separate additive layer on top of the scroll/pointer-driven pose.
  // `base` holds the lerped scroll/pointer pose; the body transform is base + eased idle offsets.
  const idle = createIdleDirector();
  const idleNow: IdleOffsets = { ...NEUTRAL_OFFSETS };
  const base = {
    rx: body.rotation.x, ry: body.rotation.y, rz: body.rotation.z,
    sx: body.scale.x, sy: body.scale.y, sz: body.scale.z,
  };
  let idleLife = 0;

  const draw = (now: number) => {
    frame = 0;
    if (disposed || failed || !active || !intersecting || document.hidden) return;
    const dt = Math.min((now - (last || now)) / 1000, .05); last = now; elapsed += dt;
    const alpha = 1 - Math.exp(-8 * dt);
    const turn = THREE.MathUtils.smoothstep(target.progress, .035, .12) * Math.PI * 2 + THREE.MathUtils.smoothstep(target.progress, .15, .27) * Math.PI * 2 + THREE.MathUtils.smoothstep(target.progress, .60, .69) * Math.PI * 2;
    // Idle behaviors never run while the pointer is on AERI or a click is being acknowledged.
    easeOffsets(idleNow, idle.update(dt, idleLife, target.hot || target.pulse), Math.min(1, dt * 25));
    const idleKind = idle.kind ?? "";
    if (canvas.dataset.idle !== idleKind) canvas.dataset.idle = idleKind;
    base.ry = THREE.MathUtils.lerp(base.ry, turn + target.x * .7 + Math.sin(target.progress * Math.PI * 2) * .12, alpha);
    base.rx = THREE.MathUtils.lerp(base.rx, target.y * .4 + Math.sin(target.progress * Math.PI * 4) * .18, alpha);
    base.rz = THREE.MathUtils.lerp(base.rz, -target.x * .045 + Math.sin(elapsed * .65) * .025, alpha);
    spin = Math.min(1, spin + dt / SPIN_SECONDS);
    const spinAngle = spin < 1 ? (spin < .5 ? 4 * spin ** 3 : 1 - (-2 * spin + 2) ** 3 / 2) * Math.PI * 2 : 0;
    body.rotation.set(base.rx + idleNow.rotX, base.ry + idleNow.rotY + spinAngle, base.rz + idleNow.rotZ);
    body.position.y = Math.sin(elapsed * 1.25) * .035 + (target.hot ? .025 : 0) + idleNow.y;
    const scale = target.pulse ? 1.035 : 1;
    base.sx = THREE.MathUtils.lerp(base.sx, scale, alpha);
    base.sy = THREE.MathUtils.lerp(base.sy, 1 / scale, alpha);
    base.sz = THREE.MathUtils.lerp(base.sz, scale, alpha);
    body.scale.set(base.sx * idleNow.scaleX, base.sy * idleNow.scaleY, base.sz * idleNow.scaleX);
    // Short, occasional blinks rather than a constant facial animation.
    const blinkTime = elapsed % 5.7;
    const blink = blinkTime > 4.9 && blinkTime < 5.08 ? Math.max(.08, Math.abs(blinkTime - 4.99) / .09) : 1;
    face.scale.y = THREE.MathUtils.lerp(face.scale.y, blink * idleNow.blink * (target.hot ? .92 : 1), Math.min(1, dt * 35));
    face.position.x = THREE.MathUtils.lerp(face.position.x, target.x * .045 + idleNow.faceX, alpha);
    face.position.y = THREE.MathUtils.lerp(face.position.y, -target.y * .035, alpha);
    if (spin >= SPIN_SWAP) tint(alpha);
    try {
      renderer.render(scene, camera);
      rendered = true; announce();
    } catch { failed = true; onFailure(); return; }
    frame = requestAnimationFrame(draw);
  };
  const sync = () => {
    cancelAnimationFrame(frame); frame = 0; last = 0;
    if (!disposed && !failed && active && intersecting && !document.hidden) frame = requestAnimationFrame(draw);
  };
  const resize = () => {
    const width = Math.max(1, canvas.clientWidth), height = Math.max(1, canvas.clientHeight);
    renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize); observer.observe(canvas); resize();
  const intersection = new IntersectionObserver(([entry]) => { intersecting = entry.isIntersecting; sync(); }); intersection.observe(canvas);
  const lost = (event: Event) => { event.preventDefault(); failed = true; sync(); onFailure(); };
  canvas.addEventListener("webglcontextlost", lost);
  document.addEventListener("visibilitychange", sync); sync();
  return {
    setMood(next) {
      mood = next; retarget(); expressions.forEach((group, key) => { group.visible = key === mood; });
      // Paused scenes must still acknowledge deliberate expression changes.
      if (!active && !failed) { tint(1); renderer.render(scene, camera); }
    },
    setTone(next) {
      if (next === tone) return;
      tone = next; spin = active ? 0 : 1; retarget();
      if (!active && !failed) { tint(1); renderer.render(scene, camera); }
    },
    setPointer(x, y, hot, pulse) { Object.assign(target, { x, y, hot, pulse }); },
    setProgress(progress) { target.progress = progress; },
    setIdleLife(life) { idleLife = Math.max(0, life); },
    setActive(next) {
      active = next;
      if (!next && !failed) {
        base.rx = base.ry = base.rz = 0; spin = 1;
        idle.reset(); Object.assign(idleNow, NEUTRAL_OFFSETS);
        canvas.dataset.idle = "";
        body.rotation.set(0, 0, 0); body.position.y = 0;
        body.scale.set(base.sx, base.sy, base.sz); face.scale.y = 1;
        renderer.render(scene, camera);
        rendered = true; announce();
      }
      sync();
    },
    dispose() {
      disposed = true; cancelAnimationFrame(frame); observer.disconnect(); intersection.disconnect();
      document.removeEventListener("visibilitychange", sync); canvas.removeEventListener("webglcontextlost", lost);
      const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
      scene.traverse(object => { if (object instanceof THREE.Mesh) { geometries.add(object.geometry); const list = Array.isArray(object.material) ? object.material : [object.material]; list.forEach(material => materials.add(material)); } });
      geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose());
      environment.dispose(); renderer.dispose();
    },
  };
}
