// BSOE 3D journey: one set of golden leaves that re-forms into each thing we do.
import { WebGLRenderer, Scene, PerspectiveCamera, TextureLoader, SRGBColorSpace, LinearFilter,
  EquirectangularReflectionMapping, PMREMGenerator, ShaderMaterial, SphereGeometry, Mesh, BackSide,
  OctahedronGeometry, MeshStandardMaterial, InstancedMesh, InstancedBufferAttribute, Object3D,
  DirectionalLight, Group, Vector2, ACESFilmicToneMapping, BufferGeometry, Float32BufferAttribute,
  Points, AdditiveBlending } from "three";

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
const box = (x, y, z, w, h, d) => [x + S(-w, w) / 2, y + S(-h, h) / 2, z + S(-d, d) / 2];
const ball = (x, y, z, r) => { const u = S(-1, 1), a = S(0, TAU), k = Math.sqrt(1 - u * u), q = r * S(.93, 1); return [x + q * k * Math.cos(a), y + q * u, z + q * k * Math.sin(a)]; };
const disc = (x, y, z, r0, r1, h) => { const a = S(0, TAU), q = Math.sqrt(S(r0 * r0, r1 * r1)); return [x + q * Math.cos(a), y + S(-h, h) / 2, z + q * Math.sin(a)]; };
const pick = (...p) => { let t = R() * p.reduce((s, e) => s + e[0], 0); for (const [w, f] of p) if ((t -= w) <= 0) return f(); return p[0][1](); };
const person = (x, z, k) => pick(
  [3, () => ball(x, (.95) * k - .1, z, .52 * k)],
  [6, () => { const u = R(), a = S(0, TAU), r = (u < .75 ? .98 - .12 * u : .89 * Math.sqrt(Math.max(0, 1 - ((u - .75) / .25) ** 2))) * k; return [x + r * Math.cos(a), (-1.75 + u * 1.95) * k - .1, z + r * .62 * Math.sin(a)]; }]);
const shapes = {
  tree: () => pick(
    [1, () => { const a = S(0, TAU), r = .17 * S(.8, 1.2); return [r * Math.cos(a), S(-2.3, -1.2), r * Math.sin(a)]; }],
    ...[[-1.35, 1.35, 1.5], [-.5, 1.15, 1.35], [.3, .93, 1.2], [1.0, .68, 1.2]].map(([y, rad, h], i) => [5 - i, () => {
      const u = Math.sqrt(R()), a = S(0, TAU), bough = .82 + .18 * Math.abs(Math.sin(a * 5 + i)), r = rad * u * bough * S(.88, 1);
      return [r * Math.cos(a), y + h * (1 - u) - .14 * u * u + S(-.04, .04), r * Math.sin(a)]; }])),
  team: () => pick([6, () => person(0, .5, 1.1)], [4, () => person(-1.45, -.45, .84)], [4, () => person(1.45, -.45, .84)]),
  growth: () => pick(
    ...[.8, 1.35, 2.0, 2.75].map((h, i) => [h + .5, () => { const f = Math.floor(R() * 5), x = -1.65 + i * .95, c = -1.9 + h / 2; return f < 2 ? box(x, c, f ? .33 : -.33, .66, h, .03) : f < 4 ? box(x + (f === 2 ? .33 : -.33), c, 0, .03, h, .66) : box(x, c + h / 2, 0, .66, .03, .66); }]),
    [2, () => { const u = R(), x = -2 + u * 3.7, y = -.75 + u * u * 2.5; return ball(x, y, .55, .075); }],
    [1, () => { const u = R(), s = R() < .5; return ball(1.7 - u * (s ? .58 : .1), 1.75 - u * (s ? .02 : .6), .55, .075); }]),
  cap: () => pick(
    [6, () => { const x = S(-1, 1), z = S(-1, 1), t = .32; return [(x - z) * 1.2, .72 + S(-.05, .05) + (x + z) * 0, (x + z) * 1.2 * (1 - t * 0)]; }],
    [4, () => { const a = S(0, TAU), y = S(-.75, .62); return [1.12 * Math.cos(a), y, 1.12 * Math.sin(a)]; }],
    [1.1, () => { const u = R(); return u < .45 ? ball(u / .45 * 1.75, .83, u / .45 * .5, .04) : ball(1.75, .83 - (u - .45) / .55 * 1.35, .5, .04); }],
    [1, () => { const u = R(), a = S(0, TAU), r = .07 + u * .16; return [1.75 + r * Math.cos(a), -.45 - u * .7, .5 + r * Math.sin(a)]; }]),
  sunrise: () => pick(
    [6, () => { const p = ball(0, -.75, 0, 1.15); p[1] = -.75 + Math.abs(p[1] + .75); return p; }],
    ...Array.from({ length: 9 }, (_, i) => [.55, () => { const a = Math.PI * (i + .5) / 9, q = S(1.45, 2.15); return ball(q * Math.cos(a), -.75 + q * Math.sin(a), 0, .065); }]),
    [2, () => box(0, -.88, 0, 4.6, .07, .7)], [1.2, () => box(0, -1.25, 0, 3.3, .07, .5)], [.7, () => box(0, -1.6, 0, 2, .07, .3)]),
  levels: () => { const i = Math.floor(R() * 5); return pick([4, () => disc(0, -1.75 + i * .87, 0, 1.62 - i * .27, 1.86 - i * .27, .2)], [.35, () => ball(0, S(-1.9, 1.9), 0, .05)]); },
  campus: () => pick(
    ...[-1.6, -.8, 0, .8, 1.6].map(x => [1.5, () => { const a = S(0, TAU); return [x + .19 * Math.cos(a), S(-1.1, .75), .5 + .19 * Math.sin(a)]; }]),
    [1.6, () => box(0, .88, .3, 4.1, .2, 1.1)], [1.2, () => box(0, -1.2, .3, 4.1, .14, 1.2)], [1.4, () => box(0, -1.42, .3, 4.7, .14, 1.6)],
    [4, () => { const u = R(), s = R() < .5 ? -1 : 1; return R() < .6 ? [s * 2.2 * u, 1 + 1.05 * (1 - u), S(-.25, .85)] : [s * 2.2 * u, 1 + 1.05 * (1 - u) * R(), .85]; }]),
  globe: () => { const r = 1.95, lat = R() < .5, n = lat ? (Math.floor(R() * 7) - 3) * Math.PI / 8 : Math.floor(R() * 9) * Math.PI / 9, a = S(0, TAU);
    const q = lat ? [Math.cos(n) * Math.cos(a), Math.sin(n), Math.cos(n) * Math.sin(a)] : [Math.sin(a) * Math.cos(n), Math.cos(a), Math.sin(a) * Math.sin(n)];
    return q.map(v => v * r + S(-.03, .03)); },
};
const cache = {};
const points = n => cache[n] ||= (() => { seed = 11; const o = new Float32Array(N * 3); for (let i = 0; i < N; i++) o.set(shapes[n](), i * 3); return o; })();

function start() {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const renderer = new WebGLRenderer({ canvas, antialias: !small, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  const scene = new Scene(), camera = new PerspectiveCamera(38, 1, .1, 200);
  const loader = new TextureLoader();
  const load = f => { const t = loader.load(new URL(f, base).href, () => { dirty = true; ready(f); }); t.colorSpace = SRGBColorSpace; t.generateMipmaps = false; t.minFilter = LinearFilter; return t; };
  let dirty = true;

  const names = ["dawn", "night", "day"], skies = {};
  const els = [...root.querySelectorAll("[data-shape]")];
  const states = els.map(e => ({ shape: e.dataset.shape, sky: e.dataset.sky, side: +(e.dataset.side || 0) }));
  const sky = n => skies[n] ||= load(n + (small ? "-s" : "") + ".webp");
  const ready = f => { if (f.startsWith(states[0].sky)) root.classList.add("is-live"); };

  const skyMat = new ShaderMaterial({
    side: BackSide, depthWrite: false, toneMapped: false,
    uniforms: { a: { value: sky(states[0].sky) }, b: { value: skies[states[0].sky] }, m: { value: 0 }, pan: { value: 0 }, la: { value: 0 }, lb: { value: 0 } },
    vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: `uniform sampler2D a,b; uniform float m,pan,la,lb; varying vec3 d;
      void main(){ vec3 n = normalize(d); float az = atan(n.x,-n.z)+pan, el = asin(n.y);
      vec2 uv = vec2(.5+az/3.14159265, (el+.66323)/1.5708);
      vec3 c = mix(texture2D(a,clamp(uv+vec2(-.82*la,la),.001,.999)).rgb, texture2D(b,clamp(uv+vec2(-.82*lb,lb),.001,.999)).rgb, m);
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
  const U = { uM: { value: 0 }, uT: { value: 0 } };
  const mat = new MeshStandardMaterial({ color: 0xf3bd55, metalness: 1, roughness: .2 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = "attribute vec3 aA,aB; attribute float aK; uniform float uM,uT;\n" + s.vertexShader.replace("#include <project_vertex>", `
      float k = smoothstep(0.,1., clamp(uM*1.6 - aK*.6, 0., 1.));
      vec3 off = mix(aA,aB,k); float w = sin(k*3.14159);
      float an = w*(1.1+aK*1.4); off.xz = mat2(cos(an),-sin(an),sin(an),cos(an))*off.xz;
      off += w*vec3(sin(aK*91.+uT*.5),cos(aK*57.),sin(aK*37.))*.95;
      off += .012*vec3(sin(uT+aK*80.),cos(uT*.9+aK*60.),sin(uT*.8+aK*40.));
      vec4 mvPosition = instanceMatrix*vec4(transformed,1.); mvPosition.xyz += off;
      mvPosition = modelViewMatrix*mvPosition; gl_Position = projectionMatrix*mvPosition;`);
  };
  const leaves = new InstancedMesh(geo, mat, N); leaves.frustumCulled = false;
  const o = new Object3D(), size = small ? .036 : .025;
  for (let i = 0; i < N; i++) { o.rotation.set(R() * TAU, R() * TAU, R() * TAU); const s = size * S(.65, 1.35); o.scale.set(s, s * 1.5, s * .45); o.updateMatrix(); leaves.setMatrixAt(i, o.matrix); K.array[i] = R(); }
  group.add(leaves);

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
      skyMat.uniforms.la.value = states[i].sky === 'night' ? .22 : 0; skyMat.uniforms.lb.value = states[j].sky === 'night' ? .22 : 0;
      if (states[j + 1]) { sky(states[j + 1].sky); setTimeout(() => points(states[j + 1].shape), 60); }
    }
    U.uM.value = f; U.uT.value = t; skyMat.uniforms.m.value = f; skyMat.uniforms.pan.value = (p - states.length / 2) * .035;
    eased.lerp(mouse, .05);
    const narrow = W < 900;
    const side = states[i].side * (1 - f) + states[j].side * f;
    const hero = (i === 0 && states.length > 1 ? 1 - f : 0) + (j === states.length - 1 && j > i ? f : i === j && states.length > 1 ? 1 : 0);
    const tilt = (states[i].shape === 'cap' ? 1 - f : 0) + (j > i && states[j].shape === 'cap' ? f : 0) + (i === j && states[i].shape === 'cap' ? 0 : 0);
    shift = narrow ? 0 : side * .23;
    const dist = narrow ? Math.max(9.2, 6.4 / camera.aspect + 4.4) : 10 + hero * 2.1;
    camera.position.set(Math.sin(eased.x * .25) * 1.2, .25 - eased.y * .5, dist - .9 * Math.sin(f * Math.PI));
    camera.lookAt(0, .1, 0);
    dome.position.copy(camera.position);
    camera.setViewOffset(W, H, -shift * W, (narrow ? H * .17 * (1 - hero) : 0) + hero * H * .012, W, H);
    const free = states[i].shape === "tree" || states[i].shape === "globe" || states[i].shape === "levels";
    group.rotation.y = (free ? 1 : 1) * (Math.sin(spin) * .48 + drag) + eased.x * .5;
    group.rotation.x = .1 + Math.min(1, tilt) * .42 + eased.y * .16;
    group.position.y = paused ? 0 : Math.sin(t * .7) * .06;
    key.intensity = 4.2 - (skyMat.uniforms.b.value === skies.night ? f : 0) * 1 ;
    renderer.render(scene, camera);
  }
  canvas.addEventListener("webglcontextlost", () => root.classList.remove("is-live"));
  requestAnimationFrame(frame);
}
if (root) { try { start(); } catch (e) { console.warn("3D unavailable, showing still image", e); } }
