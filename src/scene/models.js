// One distinct solid model per scene. Each returns { g: Group, tick(t) }.
import { Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, SphereGeometry, CylinderGeometry,
  CapsuleGeometry, TorusGeometry, LatheGeometry, BoxGeometry, ExtrudeGeometry, Shape, TubeGeometry, CatmullRomCurve3,
  Vector3, Vector2, IcosahedronGeometry, OctahedronGeometry, TetrahedronGeometry, DodecahedronGeometry, ConeGeometry,
  InstancedMesh, Object3D, CanvasTexture, SRGBColorSpace, RepeatWrapping, Sprite, SpriteMaterial, AdditiveBlending,
  DoubleSide, QuadraticBezierCurve3 } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import LAND from "./land.js";

export function makeModels(small) {
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const P = o => new MeshPhysicalMaterial(o);
  const gold = () => P({ color: 0xf6c25c, metalness: .9, roughness: .24, emissive: 0x6b4208, emissiveIntensity: .55, clearcoat: 1, clearcoatRoughness: .1 });
  const glass = (color, o = {}) => small ? P({ color, transparent: true, opacity: .62, roughness: .06, metalness: .1, clearcoat: 1, ...o, transmission: 0 })
    : P({ color, transmission: 1, thickness: .9, ior: 1.45, roughness: .06, attenuationColor: color, attenuationDistance: 3.2, emissive: color, emissiveIntensity: .16, clearcoat: 1, ...o });
  const canvas = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t; };
  const glow = (color, s, o = .8) => { const t = canvas(128, 128, (x) => { const r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.3, "rgba(255,255,255,.35)"); r.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = r; x.fillRect(0, 0, 128, 128); }); const p = new Sprite(new SpriteMaterial({ map: t, color, blending: AdditiveBlending, transparent: true, opacity: o, depthWrite: false })); p.scale.setScalar(s); p.userData.glow = o; return p; };
  const marbleTex = () => { const t = canvas(512, 512, (x, w) => { x.fillStyle = "#f6f2ea"; x.fillRect(0, 0, w, w); for (let i = 0; i < 46; i++) { x.strokeStyle = `rgba(${i % 5 ? "120,122,130" : "190,145,70"},${.05 + Math.random() * .16})`; x.lineWidth = .5 + Math.random() * 3.5; x.beginPath(); let a = Math.random() * w, b = Math.random() * w; x.moveTo(a, b); for (let k = 0; k < 9; k++) { a += Math.random() * 100 - 25; b += Math.random() * 80 - 18; x.lineTo(a, b); } x.stroke(); } }); t.wrapS = t.wrapT = RepeatWrapping; return t; };
  const ext = (sh, d, b = .05) => { const e = new ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 40 }); e.translate(0, 0, -d / 2); return e; };

  return {
    // Polished ceramic figures
    team() {
      const g = new Group(), parts = [];
      const body = new CapsuleGeometry(.68, 1.15, 20, 56), head = new SphereGeometry(.46, 48, 32);
      [[0, .35, 1.12, 0x7a35f0], [-1.45, -.5, .9, 0xff6fb5], [1.45, -.5, .9, 0xffffff], [-.78, -1.2, .72, 0xf8e9ff], [.82, -1.2, .72, 0xf4b942]].forEach(([x, z, k, c], i) => {
        const f = new Group(), m = P({ color: c, roughness: .24, metalness: 0, clearcoat: 1, clearcoatRoughness: .06, sheen: .3 });
        add(f, body, m); add(f, head, m, 0, 1.62); f.scale.setScalar(k); f.position.set(x, -.35 - (1 - k) * .5, z - .0); if (i > 2) f.position.set(x * 1.0, -.85, 1.0); g.add(f); parts.push(f); });
      return { g, tick: t => parts.forEach((f, i) => { f.rotation.y = Math.sin(t * .6 + i) * .15; f.position.y += 0; f.children[1].position.y = 1.62 + Math.sin(t * 1.3 + i * 1.4) * .05; }) };
    },
    // Coloured glass bars, gold arrow
    growth() {
      const g = new Group(), bars = [];
      [[.9, 0x8b4dff], [1.5, 0xb65cff], [2.2, 0xff78c8], [3.0, 0xffd3ea]].forEach(([h, c], i) => { const b = add(g, new RoundedBoxGeometry(.68, h, .68, 5, .09), glass(c), -1.5 + i * .92, -1.8 + h / 2, 0); bars.push(b); });
      const cv = new CatmullRomCurve3([[-2.1, -.75, .75], [-1.1, -.25, .75], [0, .35, .75], [1, 1.15, .75], [1.75, 2.0, .75]].map(p => new Vector3(...p)));
      add(g, new TubeGeometry(cv, 80, .06, 16), gold());
      const c = add(g, new ConeGeometry(.2, .5, 40), gold(), 1.87, 2.15, .75); c.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(.66, .75, 0).normalize());
      add(g, new RoundedBoxGeometry(4.3, .12, 1.7, 4, .05), P({ color: 0x0c1d24, roughness: .12, metalness: .4, clearcoat: 1 }), -.1, -1.88, 0);
      return { g, tick: t => bars.forEach((b, i) => { b.position.x = -1.5 + i * .92; b.rotation.y = Math.sin(t * .5 + i * .7) * .12; }) };
    },
    // Satin mortarboard
    cap() {
      const g = new Group(), k = new Group(); g.add(k); k.rotation.x = .38; k.position.y = -.1;
      const satin = P({ color: 0x3b1490, roughness: .48, sheen: 1, sheenColor: 0xff9be0, sheenRoughness: .35, clearcoat: .25 });
      const b = add(k, new RoundedBoxGeometry(3.1, .12, 3.1, 4, .05), satin, 0, .62, 0); b.rotation.y = Math.PI / 4;
      const tr = add(k, new RoundedBoxGeometry(3.16, .04, 3.16, 3, .02), gold(), 0, .55, 0); tr.rotation.y = Math.PI / 4;
      add(k, new CylinderGeometry(1.12, 1.2, 1.2, 64, 1, false), satin, 0, -.1, 0);
      add(k, new TorusGeometry(1.2, .05, 16, 90), gold(), 0, -.66, 0).rotation.x = Math.PI / 2;
      add(k, new SphereGeometry(.13, 24, 16), gold(), 0, .74, 0);
      const cord = new CatmullRomCurve3([[0, .74, 0], [.7, .75, .35], [1.35, .74, .68], [1.48, .5, .75], [1.48, -.2, .75]].map(p => new Vector3(...p)));
      add(k, new TubeGeometry(cord, 60, .035, 10), gold());
      const tas = new Group(); tas.position.set(1.48, -.2, .75); k.add(tas);
      add(tas, new SphereGeometry(.12, 20, 16), gold());
      const thread = P({ color: 0xffc75a, roughness: .4, metalness: .35 });
      for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = .04 + (i % 3) * .035; add(tas, new TubeGeometry(new CatmullRomCurve3([new Vector3(0, -.05, 0), new Vector3(r * Math.cos(a), -.2, r * Math.sin(a)), new Vector3(r * 1.5 * Math.cos(a), -.85, r * 1.5 * Math.sin(a))]), 8, .016, 5), thread); }
      return { g, tick: t => { tas.rotation.z = Math.sin(t * 1.4) * .14; k.rotation.z = Math.sin(t * .6) * .06; } };
    },
    // Glowing sun over rippling water
    sunrise() {
      const g = new Group(), tex = canvas(8, 256, (x, w, h) => { const l = x.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "#fff0a8"); l.addColorStop(.35, "#ffb13d"); l.addColorStop(.62, "#ff5a36"); l.addColorStop(1, "#c81e64"); x.fillStyle = l; x.fillRect(0, 0, w, h); });
      add(g, new SphereGeometry(1.4, 64, 48, 0, 6.2832, 0, Math.PI / 2 + .02), new MeshBasicMaterial({ map: tex, toneMapped: false, side: DoubleSide }), 0, -.45, 0);
      const h = glow(0xff7a3c, 7.5, .75); h.position.set(0, .2, -.6); g.add(h);
      const halos = [1.75, 2.1, 2.45].map((r, i) => { const m = add(g, new TorusGeometry(r, .028 - i * .006, 10, 120, Math.PI), new MeshBasicMaterial({ color: [0xffd27a, 0xff9a5c, 0xff6f91][i], toneMapped: false, transparent: true }), 0, -.45, 0); return m; });
      const water = P({ color: 0xff8a5c, emissive: 0x7a1d4a, emissiveIntensity: .7, roughness: .1, metalness: .6, clearcoat: 1 });
      const w = [4.8, 4.0, 3.1, 2.1].map((l, i) => { const m = add(g, new CapsuleGeometry(.075, l, 8, 24), water, 0, -.62 - i * .32, .35); m.rotation.z = Math.PI / 2; return m; });
      return { g, flat: .45, tick: t => { w.forEach((m, i) => m.position.x = Math.sin(t * .9 + i * 1.3) * .22); halos.forEach((m, i) => m.scale.setScalar(1 + Math.sin(t * 1.2 - i) * .025)); } };
    },
    // Holographic rings of light
    levels() {
      const g = new Group(), rings = []; g.rotation.x = .28;
      [0x35e0ff, 0x5c8dff, 0x8f6bff, 0xd35cff, 0xff5fb4].forEach((c, i) => {
        const r = 1.85 - i * .3, q = new Group(); q.position.y = -1.6 + i * .8;
        add(q, new TorusGeometry(r, .045, 16, 140), new MeshBasicMaterial({ color: c, toneMapped: false })).rotation.x = Math.PI / 2;
        add(q, new TorusGeometry(r + .13, .018, 8, 60, 4.2), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75, toneMapped: false })).rotation.x = Math.PI / 2;
        for (let k = 0; k <= i; k++) { const a = k / (i + 1) * 6.283; add(q, new SphereGeometry(.085, 20, 14), new MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), r * Math.cos(a), 0, r * Math.sin(a)); }
        const s = glow(c, r * 3.3, .28); q.add(s); g.add(q); rings.push(q); });
      const core = add(g, new CylinderGeometry(.035, .035, 4.0, 12), new MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: .85, toneMapped: false }), 0, .1, 0); const gem = add(g, new IcosahedronGeometry(.24, 0), P({ color: 0xffffff, emissive: 0xff8fd0, emissiveIntensity: .8, roughness: .05, metalness: .2, flatShading: true }), 0, 2.2, 0);
      return { g, tick: t => { rings.forEach((q, i) => { q.rotation.y = t * (.35 + i * .12) * (i % 2 ? -1 : 1); }); gem.rotation.y = t; } };
    },
    // White marble temple of learning
    campus() {
      const g = new Group(), map = marbleTex(), m = P({ map, color: 0xffffff, roughness: .38, clearcoat: .35 }), inner = P({ color: 0x5a24b8, roughness: .6 });
      [[4.9, .2, 2.5, -1.75], [4.5, .2, 2.2, -1.55], [4.1, .2, 1.9, -1.35]].forEach(([w, h, d, y]) => add(g, new BoxGeometry(w, h, d), m, 0, y, 0));
      const flute = []; for (let i = 0; i <= 80; i++) { const a = i / 80 * 6.2832, r = .2 + .022 * Math.cos(a * 16); flute.push([r * Math.cos(a), r * Math.sin(a)]); }
      const sh = new Shape(); flute.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); const col = new ExtrudeGeometry(sh, { depth: 1.75, bevelEnabled: false }); col.rotateX(-Math.PI / 2);
      for (let i = 0; i < 6; i++) for (const z of i === 0 || i === 5 ? [.7, -.7, 0] : [.7, -.7]) { const x = -1.7 + i * .68; add(g, col, m, x, -1.15, z); add(g, new BoxGeometry(.52, .1, .52), m, x, .63, z); add(g, new CylinderGeometry(.25, .27, .1, 32), m, x, -1.2, z); }
      add(g, new BoxGeometry(2.7, 1.8, .7), inner, 0, -.3, 0); add(g, new BoxGeometry(.6, 1.3, .06), gold(), 0, -.55, .36);
      add(g, new BoxGeometry(4.1, .28, 1.95), m, 0, .82, 0); add(g, new BoxGeometry(4.3, .07, 2.1), gold(), 0, .99, 0);
      const tri = new Shape(); tri.moveTo(-2.15, 0); tri.lineTo(2.15, 0); tri.lineTo(0, 1.02); tri.closePath(); add(g, ext(tri, 1.9, .05), m, 0, 1.07, 0);
      add(g, new TorusGeometry(.24, .045, 14, 50), gold(), 0, 1.42, 1.03); add(g, new SphereGeometry(.13, 24, 18), gold(), 0, 1.42, 1.03);
      g.rotation.x = .06; g.scale.setScalar(.86); return { g, tick() { } };
    },
    // Dotted Earth with the UK and Nigeria joined by light
    globe() {
      const g = new Group(), R = 1.85, e = new Group(); g.add(e); e.rotation.set(.0, -Math.PI / 2 - .08, 0); g.rotation.x = .42;
      const c = document.createElement("canvas"); c.width = 720; c.height = 360; const x = c.getContext("2d", { willReadFrequently: true }); x.fillStyle = "#fff";
      LAND.forEach(p => { x.beginPath(); p.forEach(([lo, la], i) => x[i ? "lineTo" : "moveTo"]((lo + 180) * 2, (90 - la) * 2)); x.fill(); });
      const px = x.getImageData(0, 0, 720, 360).data, at = (la, lo, r = R) => { const p = (90 - la) * Math.PI / 180, t = (lo + 180) * Math.PI / 180; return new Vector3(-r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t)); };
      add(e, new SphereGeometry(R - .02, 64, 48), P({ color: 0x3a1a8c, roughness: .5, metalness: .1, clearcoat: .25, clearcoatRoughness: .5, emissive: 0x1c0850, emissiveIntensity: .5 }));
      const pts = [], n = small ? 9000 : 22000; for (let i = 0; i < n; i++) { const la = Math.asin(1 - 2 * (i + .5) / n) * 180 / Math.PI, lo = ((i * 137.50776) % 360) - 180; if (px[(Math.floor((90 - la) * 2) * 720 + Math.floor((lo + 180) * 2)) * 4 + 3] > 100) pts.push(at(la, lo)); }
      const inst = new InstancedMesh(new SphereGeometry(small ? .017 : .012, 6, 5), new MeshStandardMaterial({ color: 0xffa6dc, emissive: 0xff4fb0, emissiveIntensity: .55, roughness: .5 }), pts.length), o = new Object3D();
      pts.forEach((p, i) => { o.position.copy(p); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }); e.add(inst);
      const uk = at(52.5, -1.5), ng = at(9, 7.5), mid = uk.clone().add(ng).setLength(R * 1.5), pins = [uk, ng].map(p => { add(e, new SphereGeometry(.06, 20, 16), new MeshBasicMaterial({ color: 0xffd36b, toneMapped: false }), ...p.toArray()); const s = glow(0xffb84a, .6, .9); s.position.copy(p.clone().setLength(R + .05)); e.add(s); return s; });
      const arc = new QuadraticBezierCurve3(uk, mid, ng); add(e, new TubeGeometry(arc, 60, .018, 10), new MeshBasicMaterial({ color: 0xffd36b, toneMapped: false })); const dot = add(e, new SphereGeometry(.055, 18, 14), new MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
      const halo = glow(0xc86bff, 6.4, .45); halo.position.z = -1; g.add(halo);
      return { g, tick: t => { dot.position.copy(arc.getPoint((t * .28) % 1)); pins.forEach((s, i) => s.scale.setScalar(.55 + .15 * Math.sin(t * 2.4 + i * 2))); } };
    },
    // Orbiting cut gems, one per pathway
    gems() {
      const g = new Group(), it = []; const hub = add(g, new IcosahedronGeometry(.72, 0), P({ color: 0xffc65a, metalness: 1, roughness: .12, flatShading: true }));
      [[new OctahedronGeometry(.48), 0x7a35f0], [new DodecahedronGeometry(.46), 0xff5fae], [new IcosahedronGeometry(.48), 0xf3e8ff], [new TetrahedronGeometry(.58), 0xa565ff], [new OctahedronGeometry(.48, 0), 0xd946ef], [new DodecahedronGeometry(.44), 0x2ad4e8]].forEach(([q, c]) => it.push(add(g, q, P({ color: c, roughness: .05, metalness: .35, clearcoat: 1, flatShading: true, emissive: c, emissiveIntensity: .12 }))));
      const tk = t => { hub.rotation.set(t * .2, t * .3, 0); it.forEach((m, i) => { const a = i / 6 * 6.283 + t * .28; m.position.set(Math.cos(a) * 1.85, Math.sin(a) * 1.45, Math.sin(a * 2 + 1) * .5); m.rotation.set(t * .5 + i, t * .4, 0); }); }; tk(0); return { g, tick: tk };
    },
    // Glass speech bubbles
    chat() {
      const bub = (w, h, r, s) => { const p = new Shape(); p.moveTo(-w + r, -h); if (s < 0) { p.lineTo(-w + r * .9, -h - .55); p.lineTo(-w + r + .6, -h); } if (s > 0) { p.lineTo(w - r - .6, -h); p.lineTo(w - r * .9, -h - .55); } p.lineTo(w - r, -h); p.quadraticCurveTo(w, -h, w, -h + r); p.lineTo(w, h - r); p.quadraticCurveTo(w, h, w - r, h); p.lineTo(-w + r, h); p.quadraticCurveTo(-w, h, -w, h - r); p.lineTo(-w, -h + r); p.quadraticCurveTo(-w, -h, -w + r, -h); return ext(p, .3, .08); };
      const g = new Group(), a = new Group(), b = new Group(); g.add(a, b); add(a, bub(1.45, .78, .42, -1), P({ color: 0xff5fae, roughness: .16, clearcoat: 1, clearcoatRoughness: .05 })); a.position.set(-.45, .55, 0);
      add(b, bub(1.05, .55, .34, 1), glass(0xb48bff)); b.position.set(.95, -1.15, .55);
      const dots = [-1, 0, 1].map(i => add(a, new SphereGeometry(.15, 24, 18), P({ color: 0xffffff, roughness: .2, clearcoat: 1 }), i * .52, 0, .3));
      [-.35, 0, .35].forEach(i => add(b, new SphereGeometry(.09, 20, 14), gold(), i, 0, .28));
      return { g, flat: .5, tick: t => { dots.forEach((d, i) => d.position.y = Math.max(0, Math.sin(t * 3 - i * .7)) * .16); a.position.y = .55 + Math.sin(t) * .07; b.position.y = -1.15 + Math.sin(t + 2) * .09; } };
    },
    // Crystal star award on a gold and black plinth
    award() {
      const g = new Group(), st = new Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 + Math.PI / 2, r = i % 2 ? .62 : 1.4; st[i ? "lineTo" : "moveTo"](r * Math.cos(a), r * Math.sin(a)); } st.closePath();
      const star = add(g, ext(st, .28, .13), P({ color: 0xff8fcb, roughness: .14, metalness: .88, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.5, iridescenceThicknessRange: [220, 480], emissive: 0x8a1f9e, emissiveIntensity: .22, flatShading: true }), 0, .5, 0);
      add(g, new CylinderGeometry(.09, .3, .75, 40), gold(), 0, -.72, 0); add(g, new CylinderGeometry(.62, .72, .16, 64), gold(), 0, -1.12, 0);
      add(g, new CylinderGeometry(.86, .98, .55, 64), P({ color: 0x16091f, roughness: .12, clearcoat: 1 }), 0, -1.47, 0); add(g, new CylinderGeometry(1.08, 1.12, .12, 64), gold(), 0, -1.8, 0);
      const orb = [0, 1, 2, 3, 4].map(i => add(g, new OctahedronGeometry(.1), P({ color: [0xff6fb5, 0xffffff, 0xb48bff, 0xffd36b, 0xff9be0][i], roughness: .05, metalness: .4, flatShading: true })));
      const h = glow(0xff7fd0, 5.6, .4); h.position.set(0, .7, -.8); g.add(h);
      const tk = t => { star.rotation.y = Math.sin(t * .7) * .55; orb.forEach((m, i) => { const a = t * .5 + i * 1.2566; m.position.set(Math.cos(a) * 1.95, .7 + Math.sin(a * 1.5) * .7, Math.sin(a) * 1.1); m.rotation.set(t, t * 1.3, 0); }); }; tk(0); return { g, tick: tk };
    },
    // Brushed-steel padlock
    lock() {
      const g = new Group(), st = P({ color: 0xb9c4cf, metalness: 1, roughness: .28, clearcoat: .5 }); add(g, new RoundedBoxGeometry(2.4, 2, .9, 6, .24), P({ color: 0x5b21b6, metalness: .7, roughness: .25, clearcoat: 1 }), 0, -.65, 0);
      const c = new CatmullRomCurve3([[-.75, .2, 0], [-.75, 1, 0], [-.53, 1.6, 0], [0, 1.85, 0], [.53, 1.6, 0], [.75, 1, 0], [.75, .2, 0]].map(p => new Vector3(...p))); add(g, new TubeGeometry(c, 80, .19, 24), st);
      add(g, new TorusGeometry(.26, .06, 16, 50), st, 0, -.5, .47); add(g, new CylinderGeometry(.15, .15, .12, 32), gold(), 0, -.5, .45).rotation.x = Math.PI / 2; add(g, new BoxGeometry(.13, .5, .12), gold(), 0, -.85, .45); return { g, flat: .7, tick() { } };
    },
    // Brass compass
    compass() {
      const g = new Group(), k = new Group(); g.add(k); k.rotation.x = 1.05; const brass = P({ color: 0xb9853d, metalness: 1, roughness: .3 }); add(k, new CylinderGeometry(1.9, 1.8, .4, 90), brass); add(k, new CylinderGeometry(1.68, 1.68, .05, 90), P({ color: 0xf6ecd4, roughness: .55 }), 0, .2, 0); add(k, new TorusGeometry(1.78, .13, 20, 120), brass, 0, .22, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 32; i++) { const a = i / 32 * 6.283, l = i % 8 ? i % 4 ? .1 : .2 : .34, m = add(k, new BoxGeometry(.04, .03, l), P({ color: 0x18324a }), Math.sin(a) * (1.5 - l / 2), .24, Math.cos(a) * (1.5 - l / 2)); m.rotation.y = a; }
      const n = new Group(); n.position.y = .36; k.add(n); const red = add(n, new ConeGeometry(.17, 1.25, 4), P({ color: 0xd8232f, roughness: .25, clearcoat: 1 }), 0, 0, -.62); red.rotation.x = -Math.PI / 2; red.scale.z = .35; const wh = add(n, new ConeGeometry(.17, 1.25, 4), P({ color: 0x21405e, roughness: .25, clearcoat: 1 }), 0, 0, .62); wh.rotation.x = Math.PI / 2; wh.scale.z = .35; add(n, new SphereGeometry(.13, 24, 18), gold());
      return { g, flat: .6, tick: t => { n.rotation.y = Math.sin(t * .8) * .5 + Math.sin(t * 2.3) * .08; } };
    },
  };
}
