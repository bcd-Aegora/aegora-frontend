import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import palette from "../../../public/aeri/palette.json";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { AeriMood } from "./types";

export type AeriScene = {
  setMood: (mood: AeriMood) => void;
  setPointer: (x: number, y: number, hot: boolean, pulse: boolean) => void;
  setProgress: (progress: number) => void;
  setActive: (active: boolean) => void;
  dispose: () => void;
};

const COLORS: Record<AeriMood, string> = { idle: palette.idleRibbon, happy: palette.allow, calm: palette.review, shut: palette.block };

/** Loads the authored Blender GLB; procedural geometry remains available during loading or failure. */
export function createAeriScene(canvas: HTMLCanvasElement, onReady: () => void, onFailure: () => void): AeriScene | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  } catch { onFailure(); return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .95;
  const scene = new THREE.Scene();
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
    thickness: .35, ior: 1.3, clearcoat: 1, clearcoatRoughness: .08,
    iridescence: 1, iridescenceIOR: 1.32, iridescenceThicknessMinimum: 130, iridescenceThicknessMaximum: 430,
    transparent: true, opacity: .94, side: THREE.FrontSide,
  });
  const shell: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial> = new THREE.Mesh(shellGeometry, shellMaterial); body.add(shell);
  // A view-dependent opal rim: actual surface normals keep it correct during rotation.
  const rimMaterial = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vNormal; varying vec3 vView;
      void main() { vec4 p = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal); vView = -p.xyz;
        gl_Position = projectionMatrix * p; }`,
    fragmentShader: `varying vec3 vNormal; varying vec3 vView;
      void main() { float edge = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 3.0);
        vec3 opal = mix(vec3(0.43,0.91,1.0), vec3(0.89,0.64,1.0), smoothstep(-0.7,0.7,vNormal.x));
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
  const bandMaterial = new THREE.MeshPhysicalMaterial({ color: COLORS.idle, roughness: .2, metalness: .02, clearcoat: 1, side: THREE.DoubleSide, emissive: COLORS.idle, emissiveIntensity: .45 });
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
  const targetColor = new THREE.Color(COLORS.idle);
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
  new GLTFLoader().load("/aeri/aeri.glb", gltf => {
    if (disposed) { release(gltf.scene); return; }
    gltf.scene.updateMatrixWorld(true);
    const geometry = (name: string) => {
      const mesh = gltf.scene.getObjectByName(name);
      return mesh instanceof THREE.Mesh ? mesh.geometry.clone().applyMatrix4(mesh.matrixWorld) : null;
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

  const draw = (now: number) => {
    frame = 0;
    if (disposed || failed || !active || !intersecting || document.hidden) return;
    const dt = Math.min((now - (last || now)) / 1000, .05); last = now; elapsed += dt;
    const alpha = 1 - Math.exp(-8 * dt);
    const turn = THREE.MathUtils.smoothstep(target.progress, .035, .12) * Math.PI * 2 + THREE.MathUtils.smoothstep(target.progress, .15, .27) * Math.PI * 2 + THREE.MathUtils.smoothstep(target.progress, .60, .69) * Math.PI * 2;
    body.rotation.y = THREE.MathUtils.lerp(body.rotation.y, turn + target.x * .7 + Math.sin(target.progress * Math.PI * 2) * .12, alpha);
    body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, target.y * .4 + Math.sin(target.progress * Math.PI * 4) * .18, alpha);
    body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, -target.x * .045 + Math.sin(elapsed * .65) * .025, alpha);
    body.position.y = Math.sin(elapsed * 1.25) * .035 + (target.hot ? .025 : 0);
    const scale = target.pulse ? 1.035 : 1;
    body.scale.x = THREE.MathUtils.lerp(body.scale.x, scale, alpha);
    body.scale.y = THREE.MathUtils.lerp(body.scale.y, 1 / scale, alpha);
    body.scale.z = THREE.MathUtils.lerp(body.scale.z, scale, alpha);
    // Short, occasional blinks rather than a constant facial animation.
    const blinkTime = elapsed % 5.7;
    const blink = blinkTime > 4.9 && blinkTime < 5.08 ? Math.max(.08, Math.abs(blinkTime - 4.99) / .09) : 1;
    face.scale.y = THREE.MathUtils.lerp(face.scale.y, blink * (target.hot ? .92 : 1), Math.min(1, dt * 35));
    face.position.x = THREE.MathUtils.lerp(face.position.x, target.x * .045, alpha);
    face.position.y = THREE.MathUtils.lerp(face.position.y, -target.y * .035, alpha);
    bandMaterial.color.lerp(targetColor, alpha); bandMaterial.emissive.copy(bandMaterial.color);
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
    setMood(mood) {
      targetColor.set(COLORS[mood]); expressions.forEach((group, key) => { group.visible = key === mood; });
      // Paused scenes must still acknowledge deliberate expression changes.
      if (!active && !failed) { bandMaterial.color.copy(targetColor); bandMaterial.emissive.copy(targetColor); renderer.render(scene, camera); }
    },
    setPointer(x, y, hot, pulse) { Object.assign(target, { x, y, hot, pulse }); },
    setProgress(progress) { target.progress = progress; },
    setActive(next) {
      active = next;
      if (!next && !failed) {
        body.rotation.set(0, 0, 0); body.position.y = 0;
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
