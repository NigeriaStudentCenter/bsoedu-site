// BSOE 3D journey: one set of golden leaves that re-forms into each thing we do.
import { Texture, WebGLRenderer, Scene, PerspectiveCamera, TextureLoader, SRGBColorSpace, LinearFilter,
  EquirectangularReflectionMapping, PMREMGenerator, ShaderMaterial, SphereGeometry, Mesh, BackSide,
  OctahedronGeometry, MeshStandardMaterial, InstancedMesh, InstancedBufferAttribute, Object3D,
  DirectionalLight, Group, Vector2, ACESFilmicToneMapping, BufferGeometry, Float32BufferAttribute,
  Points, AdditiveBlending, Color, Vector3, Matrix4 } from "three";
import { makeModels } from "./models.js";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";

const root = document.querySelector("[data-stage]");
const base = new URL("./scene/", import.meta.url);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = innerWidth < 760;
const N = small ? 11000 : 30000;
const TAU = Math.PI * 2;
let seed = 7;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const S = (a, b) => a + (b - a) * R();

/* ---------- shapes: each returns a random point; parts are weighted ---------- */
const pick = (...p) => { let t = R() * p.reduce((s, e) => s + e[0], 0); for (const [w, f] of p) if ((t -= w) <= 0) return f(); return p[0][1](); };
const shapes = {
  tree: () => pick(
    [1, () => { const a = S(0, TAU), r = .17 * S(.8, 1.2); return [r * Math.cos(a), S(-2.3, -1.2), r * Math.sin(a)]; }],
    ...[[-1.35, 1.35, 1.5], [-.5, 1.15, 1.35], [.3, .93, 1.2], [1.0, .68, 1.2]].map(([y, rad, h], i) => [5 - i, () => {
      const u = Math.sqrt(R()), a = S(0, TAU), bough = .82 + .18 * Math.abs(Math.sin(a * 5 + i)), r = rad * u * bough * S(.88, 1);
      return [r * Math.cos(a), y + h * (1 - u) - .14 * u * u + S(-.04, .04), r * Math.sin(a)]; }])),
};
const isTree = n => n === "tree" || n === "living";
const dust = { tree: 0xf3bd55, living: 0xff8cc8, team: 0xff8fcb, growth: 0xc07bff, cap: 0x9a6bff, sunrise: 0xff8a4c, levels: 0xb48bff, campus: 0xf3e0ff, globe: 0xff8fd0, gems: 0xffc65a, chat: 0xff7fc0, award: 0xffd9f2, lock: 0xb9d0e8, compass: 0xd8a35a };
const cache = {}, built = {};
const library = makeModels(small);
// A glittering dissolve shared by every material of a model.
const noiseGLSL = "varying vec3 vDis; uniform float uD; float hD(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55); }\n";
function dissolve(m, uD) {
  m.onBeforeCompile = sh => { sh.uniforms.uD = uD;
    sh.vertexShader = "varying vec3 vDis;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvDis = mvPosition.xyz;");
    sh.fragmentShader = noiseGLSL + sh.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (uD > .001 && hD(floor(vDis*42.)) < uD*1.02) discard;"); };
  m.customProgramCacheKey = () => "dissolve";
}
const model = n => built[n] ||= (() => { if (!library[n]) return null; const m = library[n](); m.uD = { value: 1 }; m.mats = []; m.glows = [];
  m.g.traverse(o => { if (o.isSprite) m.glows.push(o); else if (o.material && !m.mats.includes(o.material)) { m.mats.push(o.material); dissolve(o.material, m.uD); } });
  m.wrap = new Group(); m.wrap.add(m.g); m.wrap.visible = false; return m; })();
const points = n => cache[n] ||= (() => { seed = 11; const out = new Float32Array(N * 3);
  if (isTree(n)) { for (let i = 0; i < N; i++) out.set(shapes.tree(), i * 3); return out; }
  const m = model(n); m.g.updateMatrixWorld(true); const inv = new Matrix4(); m.wrap.updateMatrixWorld(true); inv.copy(m.wrap.matrixWorld).invert();
  const list = []; m.g.traverse(o => { if (o.isMesh && !o.isInstancedMesh) { const b = (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)).radius; list.push([o, b * b]); } });
  const tot = list.reduce((a, l) => a + l[1], 0), v = new Vector3(); let k = 0;
  list.forEach(([o, a], q) => { const c = q === list.length - 1 ? N - k : Math.min(N - k, Math.round(N * a / tot)); if (c <= 0) return; const sm = new MeshSurfaceSampler(o).build(); const mx = inv.clone().multiply(o.matrixWorld); for (let i = 0; i < c; i++) { sm.sample(v); v.applyMatrix4(mx); out.set([v.x, v.y, v.z], k++ * 3); } });
  return out; })();

function start() {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  const scene = new Scene(), camera = new PerspectiveCamera(38, 1, .1, 200);
  const loader = new TextureLoader();
  const load = f => { const t = loader.load(new URL(f, base).href, () => { dirty = true; ready(f); }); t.colorSpace = SRGBColorSpace; t.generateMipmaps = false; t.minFilter = LinearFilter; return t; };
  let dirty = true;

  const names = ["dawn", "night", "day"], skies = {};
  const els = [...root.querySelectorAll("[data-shape]")];
  const states = els.map(e => ({ shape: e.dataset.shape, sky: e.dataset.sky, side: +(e.dataset.side || 0) }));
  const kind = n => n === 'aura' ? 1 : n === 'violet' ? 2 : 0;
  const blank = new Texture();
  const sky = n => kind(n) ? blank : skies[n] ||= load(n + (small ? "-s" : "") + ".webp");
  const ready = f => { if (f.startsWith(states[0].sky)) root.classList.add("is-live"); };

  const skyMat = new ShaderMaterial({
    side: BackSide, depthWrite: false, toneMapped: false,
    uniforms: { ka: { value: 0 }, kb: { value: 0 }, uT: { value: 0 }, a: { value: sky(states[0].sky) }, b: { value: sky(states[0].sky) }, m: { value: 0 }, pan: { value: 0 }, la: { value: 0 }, lb: { value: 0 } },
    vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: `uniform sampler2D a,b; uniform float m,pan,la,lb,ka,kb,uT; varying vec3 d;
      vec3 wash(float k, vec2 q){ vec2 w = q + .35*vec2(sin(q.y*3.+uT*.22), cos(q.x*2.6-uT*.18)); w += .22*vec2(sin(w.y*5.-uT*.15), cos(w.x*4.+uT*.2));
        float x = .5+.5*sin(w.x*2.4+w.y*1.2), y = .5+.5*sin(w.y*3.1-w.x*1.4+1.);
        return k < 1.5 ? mix(mix(vec3(.98,.95,1.),vec3(.74,.56,1.),x*.62), vec3(1.,.67,.85), y*y*.62)
                       : mix(mix(vec3(.02,.004,.06),vec3(.16,.025,.46),x), vec3(.72,.05,.36), y*y*.72); }
      vec3 look(float k, sampler2D s, vec2 uv, vec2 q){ return k > .5 ? wash(k,q) : texture2D(s,clamp(uv,.001,.999)).rgb; }
      void main(){ vec3 n = normalize(d); float az = atan(n.x,-n.z)+pan, el = asin(n.y);
      vec2 uv = vec2(.5+az/3.14159265, (el+.66323)/1.5708);
      vec2 q = vec2(az,el)*1.5; vec3 c = mix(look(ka,a,uv+vec2(-.82*la,la),q), look(kb,b,uv+vec2(-.82*lb,lb),q), m);
      gl_FragColor = vec4(c,1.);
      #include <colorspace_fragment>
      }` });
  const dome = new Mesh(new SphereGeometry(90, 48, 32), skyMat);
  dome.renderOrder = -1; scene.add(dome);

  const pm = new PMREMGenerator(renderer);
  loader.load(new URL("env.jpg", base).href, t => { t.mapping = EquirectangularReflectionMapping; t.colorSpace = SRGBColorSpace; scene.environment = pm.fromEquirectangular(t).texture; scene.environmentIntensity = 1.9; t.dispose(); dirty = true; });
  const key = new DirectionalLight(0xffe2b0, 4.2); key.position.set(-4, 5, 5); scene.add(key);
  const rim = new DirectionalLight(0xff8f5e, 5); rim.position.set(4, 1, -5); scene.add(rim);

  const group = new Group(); scene.add(group);
  const geo = new OctahedronGeometry(1, 0);
  const A = new InstancedBufferAttribute(new Float32Array(N * 3), 3), Bt = new InstancedBufferAttribute(new Float32Array(N * 3), 3), K = new InstancedBufferAttribute(new Float32Array(N), 1);
  geo.setAttribute("aA", A); geo.setAttribute("aB", Bt); geo.setAttribute("aK", K);
  const U = { uM: { value: 0 }, uT: { value: 0 }, uS: { value: 1 } };
  const mat = new MeshStandardMaterial({ color: 0xf3bd55, metalness: 1, roughness: .2 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = "attribute vec3 aA,aB; attribute float aK; uniform float uM,uT,uS;\n" + s.vertexShader.replace("#include <project_vertex>", `
      float k = smoothstep(0.,1., clamp(uM*1.6 - aK*.6, 0., 1.));
      vec3 off = mix(aA,aB,k); float w = sin(k*3.14159);
      float an = w*(1.1+aK*1.4); off.xz = mat2(cos(an),-sin(an),sin(an),cos(an))*off.xz;
      off += w*vec3(sin(aK*91.+uT*.5),cos(aK*57.),sin(aK*37.))*.95;
      off += .012*vec3(sin(uT+aK*80.),cos(uT*.9+aK*60.),sin(uT*.8+aK*40.));
      vec4 mvPosition = instanceMatrix*vec4(transformed*uS,1.); mvPosition.xyz += off;
      mvPosition = modelViewMatrix*mvPosition; gl_Position = projectionMatrix*mvPosition;`);
  };
  const leaves = new InstancedMesh(geo, mat, N); leaves.frustumCulled = false;
  const o = new Object3D(), size = small ? .036 : .025;
  for (let i = 0; i < N; i++) { o.rotation.set(R() * TAU, R() * TAU, R() * TAU); const s = size * S(.65, 1.35); o.scale.set(s, s * 1.5, s * .45); o.updateMatrix(); leaves.setMatrixAt(i, o.matrix); K.array[i] = R(); }
  group.add(leaves);
  const ca = new Color(), cb = new Color(), shown = new Set();
  const use = n => { const m = model(n); if (m && !m.wrap.parent) group.add(m.wrap); return m; };
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  // drifting light motes for depth
  const mp = []; for (let i = 0; i < 260; i++) mp.push(S(-9, 9), S(-5, 5), S(-9, 5));
  const mg = new BufferGeometry(); mg.setAttribute("position", new Float32BufferAttribute(mp, 3));
  const motes = new Points(mg, new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: U,
    vertexShader: "uniform float uT; varying float v; void main(){ vec3 p=position; p.y+=sin(uT*.25+p.x*3.)*.4; p.x+=cos(uT*.2+p.z*2.)*.3; v=.5+.5*sin(uT+p.x*9.); vec4 q=modelViewMatrix*vec4(p,1.); gl_PointSize=min(26.,44./-q.z); gl_Position=projectionMatrix*q; }",
    fragmentShader: "varying float v; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(1.,.78,.42,smoothstep(.5,0.,d)*v*.5); }" }));
  scene.add(motes);

  let W = 0, H = 0, seg = -1, p = 0, shift = 0, spin = -.35, drag = 0, t = 0, last = 0, paused = reduce, visible = true;
  const mouse = new Vector2(), eased = new Vector2();
  const slot = root.querySelector("[data-canvas]"); slot.append(canvas);
  const size2 = () => { W = slot.clientWidth; H = slot.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75)); renderer.setSize(W, H, false); camera.aspect = W / H; dirty = true; };
  new ResizeObserver(size2).observe(slot); size2();
  new IntersectionObserver(e => { visible = e[0].isIntersecting; dirty = true; }).observe(slot);
  if (!reduce) addEventListener("pointermove", e => { mouse.set(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5); }, { passive: true });
  let down = null;
  root.addEventListener("pointerdown", e => { if (!e.target.closest("a,button")) down = e.clientX; });
  addEventListener("pointerup", () => down = null); addEventListener("pointercancel", () => down = null);
  addEventListener("pointermove", e => { if (down !== null) { drag += (e.clientX - down) * .008; down = e.clientX; dirty = true; } }, { passive: true });
  addEventListener("scroll", () => { dirty = true; }, { passive: true });
  const btn = root.querySelector("[data-motion]");
  const label = () => { if (btn) { btn.hidden = false; btn.textContent = paused ? "Play motion" : "Pause motion"; btn.setAttribute("aria-pressed", String(paused)); } };
  label(); btn && btn.addEventListener("click", () => { paused = !paused; label(); });

  const target = () => {
    const mid = innerHeight / 2; let c = els.map(e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2 - mid; });
    if (c[0] >= 0) return 0;
    for (let i = 0; i < c.length - 1; i++) if (c[i] <= 0 && c[i + 1] > 0) return i + -c[i] / (c[i + 1] - c[i]);
    return c.length - 1;
  };
  const ease = x => { x = Math.min(1, Math.max(0, (x - .22) / .56)); return x * x * (3 - 2 * x); };

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (!visible || document.hidden) return;
    const goal = target();
    const moving = Math.abs(goal - p) > .0005;
    if (paused && !moving && !dirty) return;
    dirty = false;
    if (reduce) p = Math.round(goal); else { const g = 1 - Math.exp(-dt * 7); p += (goal - p) * g; if (Math.abs(goal - p) > 1.6) p = goal; }
    if (!paused) { t += dt; spin += dt * .13; }
    const i = Math.min(states.length - 1, Math.floor(p)), j = Math.min(states.length - 1, i + 1), f = ease(p - i);
    if (i !== seg) {
      seg = i; A.array.set(points(states[i].shape)); Bt.array.set(points(states[j].shape)); A.needsUpdate = Bt.needsUpdate = true;
      skyMat.uniforms.a.value = sky(states[i].sky); skyMat.uniforms.b.value = sky(states[j].sky);
      skyMat.uniforms.ka.value = kind(states[i].sky); skyMat.uniforms.kb.value = kind(states[j].sky);
      skyMat.uniforms.la.value = states[i].sky === 'night' ? .22 : 0; skyMat.uniforms.lb.value = states[j].sky === 'night' ? .22 : 0;
      if (states[j + 1]) { sky(states[j + 1].sky); setTimeout(() => points(states[j + 1].shape), 60); }
      shown.forEach(m => m.wrap.visible = false); shown.clear();
    }
    const ma = use(states[i].shape), mb = j !== i ? use(states[j].shape) : null;
    const da = ss(0, .42, f), db = 1 - ss(.58, 1, f);
    const put = (m, d, tw) => { if (!m) return; shown.add(m); m.wrap.visible = d < .995; m.uD.value = d; m.wrap.scale.setScalar(1 - d * .12); m.glows.forEach(q => q.material.opacity = q.userData.glow * (1 - d)); m.tick(t); };
    if (ma && ma === mb) put(ma, 0); else { put(ma, da); put(mb, db); }
    const la = isTree(states[i].shape) ? 1 : 0, lb = isTree(states[j].shape) ? 1 : 0;
    U.uS.value = Math.max(la * (1 - f), lb * f, Math.sin(Math.min(1, Math.max(0, f)) * Math.PI) ** .6 * .8);
    leaves.visible = U.uS.value > .01;
    mat.color.copy(ca.set(dust[states[i].shape])).lerp(cb.set(dust[states[j].shape]), f);
    const metal = n => n === "tree" ? 1 : n === "living" ? 0 : .55; mat.metalness = metal(states[i].shape) * (1 - f) + metal(states[j].shape) * f; mat.roughness = states[j].shape === "living" ? .2 + .35 * f : .2;
    const fl = n => (isTree(n) ? 1 : (model(n) || {}).flat || 1), swing = fl(states[i].shape) * (1 - f) + fl(states[j].shape) * f;
    skyMat.uniforms.uT.value = t; if (kind(states[0].sky)) root.classList.add('is-live');
    if (states.length > 1) els.forEach((e, n) => { const v = 1 - ss(.26, .46, Math.abs(goal - n)); e.style.opacity = v; e.style.pointerEvents = v < .3 ? 'none' : ''; });
    U.uM.value = f; U.uT.value = t; skyMat.uniforms.m.value = f; skyMat.uniforms.pan.value = (p - states.length / 2) * .035;
    eased.lerp(mouse, .05);
    const narrow = W < 1081;
    const side = states[i].side * (1 - f) + states[j].side * f;
    const hero = (i === 0 && states.length > 1 ? 1 - f : 0) + (j === states.length - 1 && j > i ? f : i === j && states.length > 1 ? 1 : 0);
    shift = narrow ? 0 : side * .23;
    const dist = narrow ? (camera.aspect > 1 ? 14.5 : Math.max(9.2, 6.4 / camera.aspect + 4.4)) : 10 + hero * 2.1;
    camera.position.set(Math.sin(eased.x * .25) * 1.2, .25 - eased.y * .5, dist - .9 * Math.sin(f * Math.PI));
    camera.lookAt(0, .1, 0);
    dome.position.copy(camera.position);
    camera.setViewOffset(W, H, -shift * W, (narrow ? H * (camera.aspect > 1 ? .23 : .17) * (1 - hero) : 0) + hero * H * .012, W, H);
    group.rotation.y = Math.sin(spin) * .48 * swing + drag + eased.x * .5;
    group.rotation.x = .1 + eased.y * .16;
    group.position.y = paused ? 0 : Math.sin(t * .7) * .06;
    key.intensity = 4.2 - (skies.night && skyMat.uniforms.b.value === skies.night ? f : 0) * 1 ;
    renderer.render(scene, camera);
  }
  canvas.addEventListener("webglcontextlost", () => root.classList.remove("is-live"));
  requestAnimationFrame(frame);
}
if (root) { try { start(); } catch (e) { console.warn("3D unavailable, showing still image", e); } }
