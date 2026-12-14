// Night office scene: room, desk, lamp, file cabinet, CRT TV, props.
// Contract: see SPEC.md. All textures are procedural.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const SPOT_MAX = 5.5;     // lamp spot intensity (candela) at full on
const LAMP_FILL_MAX = 0.35;
const MOON = 2.0;

/* ---------- texture helpers ---------- */
function canvasTex(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.userData.redraw = () => { g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; };
  return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);

function woodDraw(base, dark, light, { planks = 0, vertical = false } = {}) {
  return (g, w, h) => {
    g.save();
    if (vertical) { g.translate(w, 0); g.rotate(Math.PI / 2); [w, h] = [h, w]; }
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    // grain lines
    for (let i = 0; i < 260; i++) {
      const y = Math.random() * h;
      g.strokeStyle = Math.random() < .6 ? dark : light;
      g.globalAlpha = rnd(.05, .22);
      g.lineWidth = rnd(.6, 2.6);
      g.beginPath();
      const amp = rnd(1, 6), f = rnd(.002, .012), ph = rnd(0, 6);
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * f + ph) * amp + Math.sin(x * f * 3.1) * amp * .3);
      g.stroke();
    }
    // knots
    for (let i = 0; i < 4; i++) {
      const x = rnd(0, w), y = rnd(0, h);
      for (let r = 2; r < 18; r += 3) {
        g.globalAlpha = .08; g.strokeStyle = dark; g.lineWidth = 1.5;
        g.beginPath(); g.ellipse(x, y, r * 3, r, 0, 0, Math.PI * 2); g.stroke();
      }
    }
    g.globalAlpha = 1;
    if (planks) {
      const ph = h / planks;
      for (let i = 0; i < planks; i++) {
        g.fillStyle = `rgba(0,0,0,${rnd(0, .18)})`; g.fillRect(0, i * ph, w, ph);
        g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, i * ph, w, 2);
        const off = rnd(0, w);
        g.fillRect(off, i * ph, 2, ph); g.fillRect((off + w / 2) % w, i * ph, 2, ph);
      }
    }
    g.restore();
  };
}

function noiseDraw(base, spread, count = 9000, size = 2) {
  return (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < count; i++) {
      const v = Math.random() < .5 ? 0 : 255;
      g.fillStyle = `rgba(${v},${v},${v},${Math.random() * spread})`;
      g.fillRect(Math.random() * w, Math.random() * h, size, size);
    }
  };
}

function brushedDraw(base) {
  return (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      const v = Math.random() < .5 ? 0 : 255;
      g.strokeStyle = `rgba(${v},${v},${v},${Math.random() * .07})`;
      g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.lineTo(w, y + rnd(-2, 2)); g.stroke();
    }
  };
}

const FONT = 'Archivo, "Helvetica Neue", Arial, sans-serif';
function fitText(g, text, maxW, weight, size) {
  let s = size;
  do { g.font = `${weight} ${s}px ${FONT}`; s -= 2; } while (g.measureText(text).width > maxW && s > 10);
}

/* ---------- builders ---------- */
export function buildScene(scene, renderer, projects = []) {
  const redraws = [];
  const T = (...a) => { const t = canvasTex(...a); redraws.push(t); return t; };
  const mesh = (geo, mat, { cast = true, receive = true } = {}) => {
    const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = receive; return m;
  };
  const rbox = (w, h, d, r = .01, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));

  /* environment */
  scene.background = new THREE.Color(0x05070b);
  scene.fog = new THREE.FogExp2(0x05070b, 0.085);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.22;
  pm.dispose();

  /* materials */
  const walnut = new THREE.MeshPhysicalMaterial({
    map: T(1024, 512, woodDraw('#4a2a17', '#1d0e06', '#7a4a2a')),
    roughness: .42, clearcoat: .55, clearcoatRoughness: .25,
  });
  const walnutDark = new THREE.MeshStandardMaterial({ map: T(512, 512, woodDraw('#2c180c', '#0d0603', '#4e2e19')), roughness: .6 });
  const floorMat = new THREE.MeshStandardMaterial({
    map: T(1024, 1024, woodDraw('#3b2617', '#140b05', '#5d3d24', { planks: 8 }), { repeat: [3, 3] }),
    roughness: .55,
  });
  const wallMat = new THREE.MeshStandardMaterial({ map: T(512, 512, noiseDraw('#1f2e2a', .06), { repeat: [4, 2] }), roughness: .92 });
  const wainMat = new THREE.MeshStandardMaterial({ map: T(512, 512, woodDraw('#2a1a10', '#0c0603', '#43291a', { vertical: true }), { repeat: [3, 1] }), roughness: .6 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc8a050, metalness: 1, roughness: .28 });
  const brassDark = new THREE.MeshStandardMaterial({ color: 0x8a6a2c, metalness: 1, roughness: .4 });
  const cabinetMat = new THREE.MeshStandardMaterial({ color: 0x7a8580, map: T(512, 512, brushedDraw("#a9b1ad")), metalness: .45, roughness: .4 });
  const blackPlastic = new THREE.MeshStandardMaterial({ color: 0x16161a, roughness: .55 });
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xece6d6, roughness: .9 });
  const manila = new THREE.MeshStandardMaterial({ color: 0xc9a86a, roughness: .85 });

  const root = new THREE.Group(); root.name = 'office'; scene.add(root);

  /* ---------- room ---------- */
  const floor = mesh(new THREE.PlaneGeometry(6, 6), floorMat, { cast: false });
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -0.5); root.add(floor);

  const rugTex = T(1024, 700, (g, w, h) => {
    g.fillStyle = '#4a1418'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c9a25a'; g.lineWidth = 10; g.strokeRect(34, 34, w - 68, h - 68);
    g.fillStyle = '#1b2236'; g.fillRect(60, 60, w - 120, h - 120);
    g.fillStyle = '#5a1a1e'; g.fillRect(96, 96, w - 192, h - 192);
    g.strokeStyle = '#c9a25a'; g.lineWidth = 4;
    const cx = w / 2, cy = h / 2;
    const lozenge = (rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(cx - rx, cy); g.lineTo(cx, cy - ry); g.lineTo(cx + rx, cy); g.lineTo(cx, cy + ry); g.closePath(); g.fill(); };
    lozenge(300, 200, '#c9a25a'); lozenge(288, 190, '#1b2236'); lozenge(230, 150, '#7a2328'); lozenge(120, 80, '#c9a25a'); lozenge(108, 70, '#1b2236'); lozenge(40, 26, '#c9a25a');
    for (const [x, y] of [[170, 160], [w - 170, 160], [170, h - 160], [w - 170, h - 160]]) { g.fillStyle = '#1b2236'; g.beginPath(); g.arc(x, y, 34, 0, 7); g.fill(); g.fillStyle = '#c9a25a'; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); }
    for (let x = 140; x < w - 120; x += 60) { g.fillStyle = '#c9a25a'; g.beginPath(); g.arc(x, 78, 6, 0, 7); g.arc(x, h - 78, 6, 0, 7); g.fill(); }
    noiseDraw('rgba(0,0,0,0)', .12, 30000, 2)(g, w, h);
  });
  const rug = mesh(new THREE.PlaneGeometry(2.6, 1.75), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1 }), { cast: false });
  rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.004, -0.75); root.add(rug);

  // back wall with window opening x -0.55..0.55, y 1.25..2.2
  const WZ = -1.85, WT = 0.08;
  const wallPart = (x0, x1, y0, y1) => {
    const m = mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, WT), wallMat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, WZ - WT / 2); root.add(m); return m;
  };
  wallPart(-3, -0.55, 0, 2.8); wallPart(0.55, 3, 0, 2.8);
  wallPart(-0.55, 0.55, 0, 1.25); wallPart(-0.55, 0.55, 2.2, 2.8);
  for (const sx of [-1, 1]) {
    const m = mesh(new THREE.BoxGeometry(WT, 2.8, 4.6), wallMat);
    m.position.set(sx * (2.7 + WT / 2), 1.4, -0.5 + 0.35); root.add(m);
  }
  const ceil = mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshStandardMaterial({ color: 0x0e1214, roughness: 1 }), { cast: false });
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 2.8, -0.5); root.add(ceil);

  // wainscot
  const wain = mesh(new THREE.BoxGeometry(5.4, 0.92, 0.02), wainMat);
  wain.position.set(0, 0.46, WZ + 0.01); root.add(wain);
  const rail = mesh(rbox(5.4, 0.045, 0.045, .01), walnutDark);
  rail.position.set(0, 0.93, WZ + 0.02); root.add(rail);
  const base = mesh(new THREE.BoxGeometry(5.4, 0.1, 0.03), walnutDark);
  base.position.set(0, 0.05, WZ + 0.025); root.add(base);
  for (let x = -2.4; x <= 2.4; x += 0.6) {
    const p = mesh(new THREE.BoxGeometry(0.46, 0.6, 0.012), wainMat);
    p.position.set(x, 0.5, WZ + 0.027); root.add(p);
  }

  // window: night city behind
  const cityTex = T(1024, 640, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#0a1430'); gr.addColorStop(.6, '#1a2a52'); gr.addColorStop(1, '#2b3150');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // moon
    const mg = g.createRadialGradient(780, 120, 4, 780, 120, 120);
    mg.addColorStop(0, 'rgba(230,238,255,1)'); mg.addColorStop(.18, 'rgba(210,225,255,.9)'); mg.addColorStop(.25, 'rgba(150,180,255,.25)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = mg; g.fillRect(600, 0, 360, 300);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${rnd(.2, .8)})`; g.fillRect(rnd(0, w), rnd(0, h * .4), 1.5, 1.5); }
    // buildings
    for (let layer = 0; layer < 2; layer++) {
      let x = -20;
      while (x < w) {
        const bw = rnd(50, 140), bh = rnd(.25, .65) * h * (layer ? 1 : .8);
        g.fillStyle = layer ? '#070a12' : '#0e1426';
        g.fillRect(x, h - bh, bw, bh);
        for (let wy = h - bh + 12; wy < h - 6; wy += 14)
          for (let wx = x + 8; wx < x + bw - 8; wx += 12)
            if (Math.random() < (layer ? .22 : .12)) {
              g.fillStyle = Math.random() < .7 ? `rgba(255,${190 + rnd(0, 50) | 0},120,${rnd(.4, .95)})` : `rgba(170,200,255,${rnd(.3, .8)})`;
              g.fillRect(wx, wy, 6, 8);
            }
        x += bw + rnd(4, 30);
      }
    }
  });
  const city = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.1), new THREE.MeshBasicMaterial({ map: cityTex, fog: false }));
  city.position.set(0.1, 1.75, -3.4); root.add(city);
  // frame
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1c1712, roughness: .6 });
  [[0, 2.22, 1.18, .05], [0, 1.23, 1.18, .05]].forEach(([x, y, w, h]) => { const m = mesh(new THREE.BoxGeometry(w, h, .1), frameMat); m.position.set(x, y, WZ + .01); root.add(m); });
  [[-0.57, 1.72], [0.57, 1.72]].forEach(([x, y]) => { const m = mesh(new THREE.BoxGeometry(.05, 1.02, .1), frameMat); m.position.set(x, y, WZ + .01); root.add(m); });
  const sill = mesh(rbox(1.3, .03, .16, .008), walnutDark); sill.position.set(0, 1.215, WZ + .07); root.add(sill);
  const mull = mesh(new THREE.BoxGeometry(.025, .95, .03), frameMat); mull.position.set(0, 1.72, WZ - .02); root.add(mull);
  // blinds
  const slatMat = new THREE.MeshStandardMaterial({ color: 0xb9b2a2, roughness: .7 });
  const slatGeo = new THREE.BoxGeometry(1.08, 0.004, 0.034);
  const blindTop = 2.17, nSlats = 22;
  for (let i = 0; i < nSlats; i++) {
    const s = mesh(slatGeo, slatMat);
    const y = blindTop - i * 0.042;
    if (y < 1.28) break;
    s.position.set(0, y, WZ + 0.07); s.rotation.x = 0.35; root.add(s);
  }
  const head = mesh(rbox(1.12, .05, .07, .01), slatMat); head.position.set(0, 2.19, WZ + .07); root.add(head);

  // corkboard left of window, above cabinet
  const corkTex = T(512, 360, (g, w, h) => {
    noiseDraw('#8a5f36', .35, 14000, 2)(g, w, h);
    const cards = [[40, 40, 140, 100, -.06, '#efe9da'], [210, 30, 120, 150, .05, '#f3eedf'], [360, 60, 110, 90, -.03, '#e9d9a8'], [70, 190, 160, 120, .04, '#f2ede1'], [290, 210, 170, 110, -.07, '#dfe7ec']];
    const pins = [];
    for (const [x, y, cw, ch, r, col] of cards) {
      g.save(); g.translate(x + cw / 2, y + ch / 2); g.rotate(r);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-cw / 2 + 4, -ch / 2 + 5, cw, ch);
      g.fillStyle = col; g.fillRect(-cw / 2, -ch / 2, cw, ch);
      g.fillStyle = 'rgba(30,30,40,.55)';
      for (let ly = -ch / 2 + 16; ly < ch / 2 - 10; ly += 12) g.fillRect(-cw / 2 + 10, ly, rnd(.4, .85) * (cw - 20), 3);
      g.restore(); pins.push([x + cw / 2, y + 10]);
    }
    g.strokeStyle = '#b8231c'; g.lineWidth = 3; g.beginPath();
    pins.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
    for (const [x, y] of pins) { g.fillStyle = '#d23a2a'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(x - 2, y - 2, 2.5, 0, 7); g.fill(); }
  });
  const cork = new THREE.Group();
  const corkPlane = mesh(new THREE.BoxGeometry(0.78, 0.55, 0.015), [frameMat, frameMat, frameMat, frameMat, new THREE.MeshStandardMaterial({ map: corkTex, roughness: 1 }), frameMat]);
  cork.add(corkPlane);
  const cf = mesh(new THREE.BoxGeometry(0.82, 0.59, 0.012), new THREE.MeshStandardMaterial({ color: 0x3a2716, roughness: .6 }));
  cf.position.z = -0.006; cork.add(cf);
  cork.position.set(-1.28, 1.78, WZ + 0.015); root.add(cork);

  /* ---------- desk ---------- */
  const desk = new THREE.Group(); root.add(desk);
  const top = mesh(rbox(1.6, 0.045, 0.8, .012), walnut);
  top.position.set(0, 0.76 - 0.0225, -1.2); desk.add(top);
  // right pedestal with drawers
  const ped = mesh(rbox(0.42, 0.7, 0.72, .01), walnutDark);
  ped.position.set(0.55, 0.36, -1.2); desk.add(ped);
  for (let i = 0; i < 3; i++) {
    const d = mesh(rbox(0.38, 0.2, 0.02, .006), walnut);
    d.position.set(0.55, 0.6 - i * 0.225, -0.835); desk.add(d);
    const h = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 10), brass);
    h.rotation.z = Math.PI / 2; h.position.set(0.55, 0.6 - i * 0.225, -0.815); desk.add(h);
  }
  // left legs + modesty panel
  for (const z of [-1.52, -0.88]) {
    const leg = mesh(rbox(0.05, 0.715, 0.05, .008), walnutDark); leg.position.set(-0.74, 0.357, z); desk.add(leg);
  }
  const mod = mesh(new THREE.BoxGeometry(1.1, 0.42, 0.02), walnutDark); mod.position.set(-0.15, 0.5, -1.56); desk.add(mod);
  const apron = mesh(new THREE.BoxGeometry(1.0, 0.06, 0.02), walnutDark); apron.position.set(-0.22, 0.705, -0.83); desk.add(apron);
  // leather blotter
  const blot = mesh(rbox(0.78, 0.004, 0.5, .002, 2), new THREE.MeshStandardMaterial({ color: 0x22503a, roughness: .7, map: T(256, 256, noiseDraw('#cfd8d2', .12, 5000, 1)) }), { cast: false });
  blot.position.set(0, 0.762, -1.14); desk.add(blot);

  /* ---------- banker's lamp ---------- */
  const lampG = new THREE.Group(); lampG.position.set(-0.45, 0.76, -1.45); root.add(lampG);
  const lb = mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.025, 40), brass); lb.position.y = 0.0125; lampG.add(lb);
  const lb2 = mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.03, 30), brass); lb2.position.y = 0.04; lampG.add(lb2);
  const stem = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.3, 14), brass); stem.position.y = 0.2; lampG.add(stem);
  const arm = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 10), brass); arm.position.set(0, 0.35, 0.04); arm.rotation.x = Math.PI / 2; lampG.add(arm);
  const shadeG = new THREE.Group(); shadeG.position.set(0.0, 0.355, 0.08); shadeG.rotation.y = -0.6; lampG.add(shadeG);
  const shadeOuter = new THREE.MeshPhysicalMaterial({ color: 0x0c4a2a, roughness: .12, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, emissive: 0x0f6b38, emissiveIntensity: 0, side: THREE.FrontSide });
  const shadeInner = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe2a8, emissiveIntensity: 0, side: THREE.BackSide, roughness: .9 });
  const shadeGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.3, 40, 1, true, 0, Math.PI);
  const shade = mesh(shadeGeo, shadeOuter, { cast: false, receive: false }); shade.rotation.z = Math.PI / 2; shadeG.add(shade);
  const shadeIn = new THREE.Mesh(shadeGeo, shadeInner); shadeIn.rotation.z = Math.PI / 2; shadeIn.scale.setScalar(0.985); shadeG.add(shadeIn);
  for (const s of [-1, 1]) {
    const cap = mesh(new THREE.CircleGeometry(0.075, 30, 0, Math.PI), brass, { cast: false }); cap.position.x = s * 0.15; cap.rotation.y = s * Math.PI / 2; cap.rotation.z = 0; shadeG.add(cap);
    const capB = cap.clone(); capB.rotation.y += Math.PI; shadeG.add(capB);
  }
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff2d0, emissive: 0xffd58a, emissiveIntensity: 0 });
  const bulb = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.16, 6, 12), bulbMat);
  bulb.rotation.z = Math.PI / 2; bulb.position.y = -0.03; shadeG.add(bulb);
  const pull = mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.09, 6), brass); pull.position.set(0.05, -0.07, 0.04); shadeG.add(pull);
  const pullB = mesh(new THREE.SphereGeometry(0.006, 10, 8), brass); pullB.position.set(0.05, -0.115, 0.04); shadeG.add(pullB);

  const spot = new THREE.SpotLight(0xffc77a, 0, 4, Math.PI / 2.7, 0.75, 1.5);
  const spotPos = new THREE.Vector3(-0.43, 1.095, -1.36);
  spot.position.copy(spotPos);
  spot.target.position.set(0.02, 0.76, -1.12);
  spot.castShadow = true;
  spot.shadow.mapSize.set(2048, 2048);
  spot.shadow.bias = -0.0004; spot.shadow.normalBias = 0.015;
  spot.shadow.camera.near = 0.05; spot.shadow.camera.far = 3.5;
  spot.shadow.radius = 4;
  root.add(spot, spot.target);
  const lampFill = new THREE.PointLight(0xffb866, 0, 2.6, 1.8);
  lampFill.position.set(-0.4, 1.0, -1.32); root.add(lampFill);
  // the shade itself glows a bit from inside light
  const shadeGlow = new THREE.PointLight(0x2bd27a, 0, 0.5, 2);
  shadeGlow.position.set(-0.43, 1.2, -1.38); root.add(shadeGlow);

  /* ---------- moonlight + fill ---------- */
  const moon = new THREE.DirectionalLight(0x8fb2ff, MOON);
  moon.position.set(0.35, 3.1, -3.7);
  moon.target.position.set(0.1, 0.25, -0.35);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: 0.5, far: 7 });
  moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.02;
  root.add(moon, moon.target);
  const hemi = new THREE.HemisphereLight(0x3a4f78, 0x22170d, 0.55); root.add(hemi);
  const roomFill = new THREE.PointLight(0xb08560, 1.1, 7, 1.5); roomFill.position.set(0.2, 2.3, 1.1); root.add(roomFill);

  /* ---------- file cabinet ---------- */
  const cab = new THREE.Group(); cab.position.set(-1.3, 0, -1.4); root.add(cab);
  const CW = 0.5, CD = 0.62, CH = 1.32, ct = 0.018;
  const cabPart = (w, h, d, x, y, z) => { const m = mesh(new THREE.BoxGeometry(w, h, d), cabinetMat); m.position.set(x, y, z); cab.add(m); return m; };
  cabPart(ct, CH, CD, -CW / 2 + ct / 2, CH / 2, 0);
  cabPart(ct, CH, CD, CW / 2 - ct / 2, CH / 2, 0);
  const cabTop = mesh(rbox(CW + .01, ct + .006, CD + .01, .006), cabinetMat); cabTop.position.set(0, CH - ct / 2, 0); cab.add(cabTop);
  cabPart(CW, ct, CD, 0, 0.045, 0);
  cabPart(CW, CH, ct, 0, CH / 2, -CD / 2 + ct / 2);
  const plinth = mesh(new THREE.BoxGeometry(CW - .03, 0.04, CD - .03), blackPlastic); plinth.position.set(0, 0.02, -0.01); cab.add(plinth);
  const innerMat = new THREE.MeshStandardMaterial({ color: 0x2a2f2d, metalness: .6, roughness: .6 });

  const labelTexFor = (p, i) => T(512, 200, (g, w, h) => {
    g.fillStyle = '#efe7d2'; g.fillRect(0, 0, w, h);
    noiseDraw('rgba(0,0,0,0)', .05, 2500, 2)(g, w, h);
    g.strokeStyle = 'rgba(120,40,30,.35)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(16, 62); g.lineTo(w - 16, 62); g.stroke();
    g.fillStyle = '#7a2a20'; g.font = `600 30px ${FONT}`; g.textBaseline = 'alphabetic';
    g.fillText(`Drawer ${i + 1}`, 22, 46);
    g.fillStyle = '#1b1c20';
    const big = (p && p.drawerLabel) || '';
    fitText(g, big, w - 44, 800, 64); g.fillText(big, 22, 128);
    g.fillStyle = '#4b4a45';
    const sub = (p && p.drawerSub) || '';
    fitText(g, sub, w - 44, 400, 32); g.fillText(sub, 22, 176);
  });

  const drawers = [];
  const DH = 0.295, step = 0.31, topY = 1.29, frontZ = -1.09;
  const drawerGeo = rbox(CW - 0.03, DH, 0.022, .008);
  const hangCols = [0x3f6e52, 0x8a3a2e, 0x2f4f7a, 0xc9a86a, 0x6b5a3a];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group();
    const cy = topY - step * (i + 0.5);
    g.position.set(-1.3, cy, frontZ);
    root.add(g);
    const front = mesh(drawerGeo, cabinetMat); front.position.z = -0.011; g.add(front);
    // recessed panel line
    const recess = mesh(rbox(CW - 0.07, DH - 0.04, 0.004, .004), new THREE.MeshStandardMaterial({ color: 0x4c5451, metalness: .75, roughness: .5 }), { cast: false });
    recess.position.z = 0.001; g.add(recess);
    // label holder
    const lt = labelTexFor(projects[i], i);
    const label = mesh(new THREE.PlaneGeometry(0.2, 0.078), new THREE.MeshStandardMaterial({ map: lt, roughness: .85, emissive: 0xffffff, emissiveMap: lt, emissiveIntensity: 0 }), { cast: false });
    label.position.set(0, 0.07, 0.0045); g.add(label);
    const holder = new THREE.Group(); holder.position.set(0, 0.07, 0.005); g.add(holder);
    const hb = (w, h, x, y) => { const m = mesh(new THREE.BoxGeometry(w, h, .004), brass); m.position.set(x, y, 0.001); holder.add(m); };
    hb(0.214, 0.008, 0, -0.043); hb(0.008, 0.09, -0.105, 0); hb(0.008, 0.09, 0.105, 0); hb(0.214, 0.004, 0, 0.042);
    // handle
    const handle = new THREE.Group(); handle.position.set(0, -0.035, 0.0); g.add(handle);
    const bar = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.15, 14), brass); bar.rotation.z = Math.PI / 2; bar.position.z = 0.03; handle.add(bar);
    for (const s of [-1, 1]) { const p = mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.03, 10), brass); p.rotation.x = Math.PI / 2; p.position.set(s * 0.068, 0, 0.016); handle.add(p); }
    const hitPlate = mesh(new THREE.BoxGeometry(0.17, 0.035, 0.03), new THREE.MeshBasicMaterial({ visible: false }), { cast: false, receive: false });
    hitPlate.position.z = 0.02; handle.add(hitPlate);
    // drawer box
    const bd = 0.56;
    const bx = (w, h, d, x, y, z) => { const m = mesh(new THREE.BoxGeometry(w, h, d), innerMat); m.position.set(x, y, z); g.add(m); };
    bx(CW - 0.05, 0.008, bd, 0, -DH / 2 + 0.02, -0.022 - bd / 2);
    bx(0.008, DH - 0.06, bd, -(CW - 0.05) / 2, -0.01, -0.022 - bd / 2);
    bx(0.008, DH - 0.06, bd, (CW - 0.05) / 2, -0.01, -0.022 - bd / 2);
    bx(CW - 0.05, DH - 0.06, 0.008, 0, -0.01, -0.022 - bd);
    // hanging folders (leave a gap at z≈-0.25 for the project folder)
    for (let k = 0; k < 9; k++) {
      const z = -0.07 - k * 0.055;
      if (Math.abs(z + 0.25) < 0.05) continue;
      const f = mesh(new THREE.BoxGeometry(CW - 0.08, DH - 0.09 + rnd(-.01, .01), 0.004), new THREE.MeshStandardMaterial({ color: hangCols[(k + i) % hangCols.length], roughness: .85 }));
      f.position.set(rnd(-.005, .005), -0.03, z); f.rotation.x = rnd(-.08, .08); g.add(f);
      const tab = mesh(new THREE.BoxGeometry(0.06, 0.022, 0.003), paperMat); tab.position.set(rnd(-.15, .15), (DH - 0.09) / 2 - 0.02, z + .002); g.add(tab);
    }
    const anchor = new THREE.Object3D(); anchor.position.set(0, -0.03, -0.25); g.add(anchor);
    drawers.push({ group: g, closedZ: frontZ, hit: [front, recess, label, bar, hitPlate], anchor, label });
  }

  // plant on cabinet
  const plant = new THREE.Group(); plant.position.set(-1.38, CH, -1.45); root.add(plant);
  const pot = mesh(new THREE.CylinderGeometry(0.065, 0.05, 0.11, 24), new THREE.MeshStandardMaterial({ color: 0x9a4a2c, roughness: .8 })); pot.position.y = 0.055; plant.add(pot);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d5a34, roughness: .6, side: THREE.DoubleSide });
  for (let i = 0; i < 11; i++) {
    const leaf = mesh(new THREE.SphereGeometry(0.05, 10, 6), leafMat);
    leaf.scale.set(0.35, 1.6, 0.08);
    const a = i / 11 * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.035, 0.18 + rnd(0, .06), Math.sin(a) * 0.035);
    leaf.rotation.set(Math.sin(a) * .5, -a, Math.cos(a) * -.5 + rnd(-.2, .2));
    plant.add(leaf);
  }
  // binders leaning on cabinet top
  for (let i = 0; i < 3; i++) {
    const b = mesh(rbox(0.05, 0.29, 0.22, .006), new THREE.MeshStandardMaterial({ color: [0x1f2f4a, 0x5a1f1f, 0x23392e][i], roughness: .6 }));
    b.position.set(-1.2 + i * 0.055, CH + 0.145, -1.42); b.rotation.z = i === 2 ? -0.22 : 0; if (i === 2) b.position.x += 0.03; root.add(b);
  }

  /* ---------- CRT TV ---------- */
  const tvRoot = new THREE.Group(); tvRoot.position.set(1.32, 0, -1.35); tvRoot.rotation.y = -0.3; root.add(tvRoot);
  // stand
  const stand = mesh(rbox(0.7, 0.55, 0.5, .015), walnutDark); stand.position.y = 0.275; tvRoot.add(stand);
  const standShelf = mesh(new THREE.BoxGeometry(0.62, 0.2, 0.02), new THREE.MeshStandardMaterial({ color: 0x0c0806, roughness: .9 })); standShelf.position.set(0, 0.27, 0.241); tvRoot.add(standShelf);
  // VCR on shelf
  const vcr = mesh(rbox(0.42, 0.08, 0.3, .01), blackPlastic); vcr.position.set(0, 0.22, 0.12); tvRoot.add(vcr);
  const vcrSlot = mesh(new THREE.BoxGeometry(0.18, 0.012, 0.002), new THREE.MeshBasicMaterial({ color: 0x050505 })); vcrSlot.position.set(-0.06, 0.225, 0.271); tvRoot.add(vcrSlot);
  const vcrLed = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.002), new THREE.MeshBasicMaterial({ color: 0x47ff8a })); vcrLed.position.set(0.13, 0.225, 0.271); tvRoot.add(vcrLed);

  const tv = new THREE.Group(); tv.position.y = 0.55; tvRoot.add(tv);
  const TW = 0.6, TH = 0.46, TD = 0.48;
  const veneer = new THREE.MeshPhysicalMaterial({ map: T(512, 512, woodDraw('#5a3318', '#22110a', '#8a5530')), roughness: .38, clearcoat: .6, clearcoatRoughness: .2 });
  const body = mesh(rbox(TW, TH, TD, .03, 4), veneer); body.position.y = TH / 2; tv.add(body);
  // back taper
  const back = mesh(rbox(0.44, 0.34, 0.16, .03), blackPlastic); back.position.set(0, TH / 2, -TD / 2 - 0.06); tv.add(back);
  // front bezel
  const bezel = mesh(rbox(TW - 0.04, TH - 0.04, 0.02, .012), new THREE.MeshStandardMaterial({ color: 0x23211f, roughness: .45, metalness: .1 })); bezel.position.set(0, TH / 2, TD / 2 - 0.004); tv.add(bezel);
  const SX = -0.065, SY = TH / 2 + 0.005, SZ = TD / 2 + 0.008;
  const rim = mesh(rbox(0.448, 0.348, 0.012, .03), new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: .35 })); rim.position.set(SX, SY, SZ); tv.add(rim);
  const screenGeo = new THREE.PlaneGeometry(0.40, 0.30, 24, 18);
  { const p = screenGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.2, y = p.getY(i) / 0.15; p.setZ(i, 0.018 * (1 - x * x * .9) * (1 - y * y * .9)); } p.needsUpdate = true; screenGeo.computeVertexNormals(); }
  const screen = new THREE.Mesh(screenGeo, new THREE.MeshBasicMaterial({ color: 0x111111 }));
  screen.position.set(SX, SY, SZ + 0.004); tv.add(screen);
  // controls strip
  const CX = 0.215;
  const grilleTex = T(128, 256, (g, w, h) => { g.fillStyle = '#1d1b19'; g.fillRect(0, 0, w, h); g.fillStyle = '#050505'; for (let y = 10; y < h - 6; y += 12) g.fillRect(10, y, w - 20, 5); });
  const grille = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.15), new THREE.MeshStandardMaterial({ map: grilleTex, roughness: .7 }));
  grille.position.set(CX, SY - 0.07, SZ + 0.0015); tv.add(grille);
  const knobMat = new THREE.MeshStandardMaterial({ color: 0xd9d3c4, roughness: .35 });
  const knobs = [];
  for (const [y, r] of [[SY + 0.11, 0.03], [SY + 0.035, 0.022]]) {
    const k = mesh(new THREE.CylinderGeometry(r, r * 1.05, 0.025, 28), knobMat); k.rotation.x = Math.PI / 2; k.position.set(CX, y, SZ + 0.012); tv.add(k);
    const ridge = mesh(new THREE.BoxGeometry(0.004, r * 1.6, 0.006), blackPlastic); ridge.position.set(CX, y, SZ + 0.026); tv.add(ridge);
    knobs.push(k, ridge);
  }
  const dialTex = T(128, 128, (g, w, h) => {
    g.fillStyle = '#23211f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9d3c4'; g.fillStyle = '#d9d3c4'; g.font = `600 11px ${FONT}`; g.textAlign = 'center';
    for (let i = 0; i < 12; i++) { const a = -Math.PI * .75 + i / 11 * Math.PI * 1.5; g.beginPath(); g.moveTo(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50); g.lineTo(64 + Math.sin(a) * 58, 64 - Math.cos(a) * 58); g.stroke(); }
  });
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.048, 32), new THREE.MeshStandardMaterial({ map: dialTex, roughness: .6 })); dial.position.set(CX, SY + 0.11, SZ + 0.0012); tv.add(dial);
  const powerLed = new THREE.Mesh(new THREE.CircleGeometry(0.005, 12), new THREE.MeshBasicMaterial({ color: 0xff3b2a })); powerLed.position.set(CX + 0.03, SY - 0.17, SZ + 0.002); tv.add(powerLed);
  const btn = mesh(rbox(0.035, 0.014, 0.012, .004), knobMat); btn.position.set(CX - 0.015, SY - 0.17, SZ + 0.004); tv.add(btn);
  // feet
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const f = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.01, 10), blackPlastic); f.position.set(sx * 0.24, -0.004, sz * 0.18); tv.add(f); }
  // rabbit ears
  const ears = new THREE.Group(); ears.position.set(0.02, TH, -0.04); tv.add(ears);
  const dome = mesh(new THREE.SphereGeometry(0.045, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), blackPlastic); dome.scale.y = 0.6; ears.add(dome);
  const chrome = new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 1, roughness: .15 });
  for (const [rz, rx] of [[0.55, -0.15], [-0.42, 0.12]]) {
    const ear = new THREE.Group(); ear.position.y = 0.02; ear.rotation.set(rx, 0, rz); ears.add(ear);
    const rod = mesh(new THREE.CylinderGeometry(0.0025, 0.004, 0.42, 8), chrome); rod.position.y = 0.21; ear.add(rod);
    const tip = mesh(new THREE.SphereGeometry(0.007, 10, 8), chrome); tip.position.y = 0.42; ear.add(tip);
  }
  const tvGlow = new THREE.PointLight(0x7fa8ff, 0.25, 2.4, 1.6);
  tvGlow.position.set(SX, SY, SZ + 0.22); tv.add(tvGlow);
  const tvHit = new THREE.Mesh(new THREE.BoxGeometry(TW + 0.02, TH + 0.02, TD + 0.02), new THREE.MeshBasicMaterial({ visible: false }));
  tvHit.position.y = TH / 2; tv.add(tvHit);

  /* ---------- magnifier ---------- */
  const mag = new THREE.Group(); mag.position.set(0.42, 0.765, -1.0); mag.rotation.y = 0.5; root.add(mag);
  const ring = mesh(new THREE.TorusGeometry(0.066, 0.0075, 16, 64), brass); ring.rotation.x = Math.PI / 2; ring.position.y = 0.002; mag.add(ring);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.063, 0.063, 0.004, 48), new THREE.MeshPhysicalMaterial({ color: 0xdfefff, roughness: 0, metalness: 0, transparent: true, opacity: 0.18, clearcoat: 1, envMapIntensity: 2.5, depthWrite: false }));
  glass.position.y = 0.002; mag.add(glass);
  const ferrule = mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.035, 18), brass); ferrule.rotation.z = Math.PI / 2; ferrule.position.set(0.09, 0.004, 0); mag.add(ferrule);
  const handleM = mesh(new THREE.CylinderGeometry(0.012, 0.0105, 0.12, 20), new THREE.MeshPhysicalMaterial({ color: 0x2b130a, roughness: .3, clearcoat: .8 }));
  handleM.rotation.z = Math.PI / 2; handleM.position.set(0.167, 0.006, 0); mag.add(handleM);
  const endCap = mesh(new THREE.SphereGeometry(0.0105, 16, 10), brass); endCap.position.set(0.228, 0.006, 0); mag.add(endCap);

  /* ---------- nameplate ---------- */
  const np = new THREE.Group(); np.position.set(0.06, 0.76, -1.53); np.rotation.y = 0; root.add(np);
  const npBase = mesh(rbox(0.27, 0.022, 0.06, .005), walnutDark); npBase.position.y = 0.011; np.add(npBase);
  const npTex = T(1024, 200, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e8c77a'); gr.addColorStop(.5, '#b8893a'); gr.addColorStop(1, '#d9b366');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(60,40,10,.6)'; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = '#2a1d08'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, 'Harrison McCleary', w - 80, 800, 96); g.fillText('Harrison McCleary', w / 2, h / 2 + 4);
  });
  const npPlate = mesh(new THREE.BoxGeometry(0.25, 0.05, 0.006), [brass, brass, brass, brass, new THREE.MeshStandardMaterial({ map: npTex, metalness: .85, roughness: .3 }), brass]);
  npPlate.position.set(0, 0.046, 0.002); npPlate.rotation.x = -0.32; np.add(npPlate);
  const npBack = mesh(new THREE.BoxGeometry(0.25, 0.05, 0.03), walnutDark); npBack.position.set(0, 0.04, -0.014); npBack.rotation.x = -0.32; np.add(npBack);

  /* ---------- paper stack ---------- */
  const stackG = new THREE.Group(); stackG.position.set(0.5, 0.76, -1.45); stackG.rotation.y = -0.18; root.add(stackG);
  let sy = 0;
  for (let i = 0; i < 14; i++) {
    const th = i % 5 === 4 ? 0.006 : 0.0025;
    const m = mesh(new THREE.BoxGeometry(i % 5 === 4 ? 0.235 : 0.215, th, i % 5 === 4 ? 0.31 : 0.297), i % 5 === 4 ? manila : paperMat);
    m.position.set(rnd(-.008, .008), sy + th / 2, rnd(-.008, .008)); m.rotation.y = rnd(-.07, .07); stackG.add(m); sy += th;
  }
  const stackAnchor = new THREE.Object3D(); stackAnchor.position.y = sy; stackG.add(stackAnchor);

  /* ---------- mug, pencils, notebook ---------- */
  const mugG = new THREE.Group(); mugG.position.set(-0.64, 0.76, -1.06); root.add(mugG);
  const mugMat = new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: .35 });
  const mugBody = mesh(new THREE.CylinderGeometry(0.04, 0.037, 0.095, 32, 1, true), mugMat); mugBody.position.y = 0.0475; mugMat.side = THREE.DoubleSide; mugG.add(mugBody);
  const mugBot = mesh(new THREE.CircleGeometry(0.037, 24), mugMat); mugBot.rotation.x = -Math.PI / 2; mugBot.position.y = 0.003; mugG.add(mugBot);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.038, 24), new THREE.MeshStandardMaterial({ color: 0x1e0f06, roughness: .15 })); coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.075; mugG.add(coffee);
  const mugH = mesh(new THREE.TorusGeometry(0.025, 0.007, 10, 24, Math.PI * 1.2), mugMat); mugH.position.set(0.045, 0.05, 0); mugH.rotation.z = -Math.PI * 0.6; mugG.add(mugH);

  const cup = new THREE.Group(); cup.position.set(0.66, 0.76, -1.28); root.add(cup);
  const cupM = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 6, 1, true), new THREE.MeshStandardMaterial({ color: 0x202325, metalness: .7, roughness: .4, side: THREE.DoubleSide })); cupM.position.y = 0.05; cup.add(cupM);
  const pencilCols = [0xe0b22c, 0xe0b22c, 0x1b4f8a, 0xb3261e, 0x222222];
  pencilCols.forEach((c, i) => {
    const p = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.18, 6), new THREE.MeshStandardMaterial({ color: c, roughness: .5 }));
    const a = i / pencilCols.length * Math.PI * 2;
    p.position.set(Math.cos(a) * 0.015, 0.095, Math.sin(a) * 0.015); p.rotation.set(Math.sin(a) * .18, 0, Math.cos(a) * .18); cup.add(p);
    const tip = mesh(new THREE.ConeGeometry(0.004, 0.015, 6), new THREE.MeshStandardMaterial({ color: 0xd9b98a })); tip.position.y = 0.0975; p.add(tip);
  });
  // notebook + pen near nameplate side
  const nb = mesh(rbox(0.15, 0.012, 0.21, .004), new THREE.MeshStandardMaterial({ color: 0x1d2a3a, roughness: .7 })); nb.position.set(-0.58, 0.766, -1.3); nb.rotation.y = 0.35; root.add(nb);
  const pen = mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.14, 12), new THREE.MeshStandardMaterial({ color: 0x0c0c0c, metalness: .4, roughness: .2 })); pen.rotation.set(0, 0.9, Math.PI / 2); pen.position.set(-0.32, 0.765, -1.02); root.add(pen);
  const penClip = mesh(new THREE.BoxGeometry(0.004, 0.05, 0.002), brass); penClip.position.set(0, 0.04, 0.005); pen.add(penClip);

  /* ---------- dust motes ---------- */
  const N = 260;
  const dPos = new Float32Array(N * 3), seeds = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    seeds[i * 3] = rnd(-0.65, 0.55); seeds[i * 3 + 1] = rnd(0.78, 1.55); seeds[i * 3 + 2] = rnd(-1.65, -0.75);
  }
  dPos.set(seeds);
  const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const spriteTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const dMat = new THREE.PointsMaterial({ color: 0xffd9a0, size: 0.0065, map: spriteTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const dust = new THREE.Points(dGeo, dMat); dust.frustumCulled = false; root.add(dust);

  // redraw canvas text once web fonts arrive
  const fontTexs = [...drawers.map(d => d.label.material.map), npTex];

  /* ---------- chess table (links to /chess) ---------- */
  const chessRoot = new THREE.Group(); chessRoot.position.set(0.98, 0, -0.08); chessRoot.rotation.y = -0.45; root.add(chessRoot);
  const ctTop = mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.03, 48), walnutDark); ctTop.position.y = 0.6; chessRoot.add(ctTop);
  const ctStem = mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.56, 20), walnutDark); ctStem.position.y = 0.3; chessRoot.add(ctStem);
  for (let k = 0; k < 3; k++) {
    const foot = mesh(new THREE.BoxGeometry(0.26, 0.03, 0.05), walnutDark);
    foot.position.set(Math.cos(k * 2.094) * 0.11, 0.018, Math.sin(k * 2.094) * 0.11); foot.rotation.y = -k * 2.094; chessRoot.add(foot);
  }
  const boardTex = T(512, 512, (g, w, h) => {
    g.fillStyle = '#3a2213'; g.fillRect(0, 0, w, h);
    const m = 32, c = (w - 2 * m) / 8;
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { g.fillStyle = (r + f) % 2 ? '#5b3719' : '#d9bf8f'; g.fillRect(m + f * c, m + r * c, c, c); }
    g.strokeStyle = '#c8a050'; g.lineWidth = 3; g.strokeRect(m - 4, m - 4, w - 2 * m + 8, h - 2 * m + 8);
  });
  const BS = 0.36, SQ = (BS * (512 - 64) / 512) / 8;
  const board = mesh(rbox(BS, 0.022, BS, .004), [walnutDark, walnutDark, new THREE.MeshStandardMaterial({ map: boardTex, roughness: .45 }), walnutDark, walnutDark, walnutDark]);
  board.position.y = 0.626; chessRoot.add(board);
  const ivory = new THREE.MeshStandardMaterial({ color: 0xeee3c8, roughness: .35 });
  const ebony = new THREE.MeshStandardMaterial({ color: 0x17120e, roughness: .3, metalness: .1 });
  const prof = {
    P: [[0,0],[.42,0],[.42,.08],[.3,.14],[.16,.3],[.13,.55],[.22,.62],[.13,.66],[.24,.82],[.2,.95],[0,1]],
    R: [[0,0],[.45,0],[.45,.1],[.33,.18],[.27,.3],[.27,.78],[.36,.82],[.36,1],[0,1]],
    B: [[0,0],[.43,0],[.43,.08],[.3,.15],[.15,.4],[.13,.62],[.24,.66],[.14,.7],[.22,.85],[.12,.98],[.05,1.02],[0,1.05]],
    Q: [[0,0],[.46,0],[.46,.08],[.33,.14],[.17,.4],[.14,.7],[.28,.74],[.17,.78],[.3,.95],[.16,1],[.08,1.06],[0,1.08]],
    K: [[0,0],[.46,0],[.46,.08],[.33,.14],[.17,.4],[.15,.72],[.28,.76],[.17,.8],[.27,.98],[.02,1.02],[0,1.02]],
    N: [[0,0],[.44,0],[.44,.08],[.32,.15],[.22,.3],[0,.32]],
  };
  const lathe = (k) => new THREE.LatheGeometry(prof[k].map(([x, y]) => new THREE.Vector2(x, y)), 20);
  const hts = { P: 0.034, R: 0.04, N: 0.046, B: 0.05, Q: 0.058, K: 0.064 };
  const piece = (k, white, f, r, tip = 0) => {
    const g = new THREE.Group(), mat = white ? ivory : ebony, H = hts[k], S = SQ * 0.82;
    const body = mesh(lathe(k), mat); body.scale.set(S * 0.9, H, S * 0.9); g.add(body);
    if (k === 'N') {
      const head = mesh(rbox(0.3, 0.75, 0.55, .08), mat); head.scale.set(S, H, S); head.position.set(0, H * .62, S * .05); head.rotation.x = -0.35; g.add(head);
      const snout = mesh(rbox(0.26, 0.28, 0.45, .08), mat); snout.scale.set(S, H, S); snout.position.set(0, H * .82, -S * .18); g.add(snout);
      if (!white) g.rotation.y = Math.PI;
    }
    if (k === 'K') { const c1 = mesh(new THREE.BoxGeometry(S * .07, H * .2, S * .07), mat); c1.position.y = H * 1.1; g.add(c1); const c2 = mesh(new THREE.BoxGeometry(S * .2, H * .06, S * .07), mat); c2.position.y = H * 1.12; g.add(c2); }
    if (k === 'Q') { const ball = mesh(new THREE.SphereGeometry(S * .07, 10, 8), mat); ball.position.y = H * 1.1; g.add(ball); }
    if (k === 'B') { const ball = mesh(new THREE.SphereGeometry(S * .05, 10, 8), mat); ball.position.y = H * 1.07; g.add(ball); }
    g.position.set((f - 3.5) * SQ, 0.637, (3.5 - r) * SQ);
    if (tip) { g.rotation.z = Math.PI / 2; g.position.y += S * .4; }
    chessRoot.add(g);
  };
  // an Italian-game middlegame: files 0..7 = a..h, ranks 0..7 = 1..8 (white at +z, toward the room)
  [['R',0,0],['B',2,0],['Q',3,0],['R',5,0],['K',6,0],['P',0,1],['P',1,1],['P',2,2],['P',3,3],['P',4,3],['P',5,1],['P',6,1],['P',7,1],['N',5,2],['B',2,3],['N',2,2]]
    .forEach(([k, f, r]) => piece(k, true, f, r));
  [['R',0,7],['B',2,7],['Q',3,7],['K',4,7],['R',7,7],['P',0,6],['P',1,5],['P',2,6],['P',3,5],['P',4,4],['P',5,6],['P',6,6],['P',7,6],['N',5,5],['B',2,4],['N',3,6]]
    .forEach(([k, f, r]) => piece(k, false, f, r));
  // captured pieces beside the board
  piece('N', false, 9.3, 2, 1); piece('P', true, 9.4, 5, 1);
  const chessHit = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.75, 0.64), new THREE.MeshBasicMaterial({ visible: false }));
  chessHit.position.y = 0.37; chessRoot.add(chessHit);
  const chessGlow = new THREE.PointLight(0xffd9a0, 0.35, 1.6, 1.5); chessGlow.position.set(0.05, 1.05, 0.1); chessRoot.add(chessGlow);

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fontTexs.forEach(t => t.userData.redraw())).catch(() => {});

  /* ---------- lamp control + update ---------- */
  let lampOn = 0;
  const applyLamp = (v, flick = 1) => {
    spot.intensity = SPOT_MAX * v * flick;
    lampFill.intensity = LAMP_FILL_MAX * v * flick;
    shadeGlow.intensity = 0.06 * v;
    bulbMat.emissiveIntensity = 6 * v * flick;
    shadeInner.emissiveIntensity = 1.2 * v * flick;
    shadeOuter.emissiveIntensity = 0.55 * v;
    dMat.opacity = 0.55 * v;
  };
  applyLamp(0);
  const lamp = { setOn(v) { lampOn = Math.max(0, Math.min(1, v)); applyLamp(lampOn); }, get value() { return lampOn; }, light: spot };

  const update = (t, dt) => {
    for (let i = 0; i < N; i++) {
      const s = i * 3;
      dPos[s] = seeds[s] + Math.sin(t * 0.13 + i * 1.7) * 0.05;
      dPos[s + 1] = seeds[s + 1] + Math.sin(t * 0.09 + i * 0.73) * 0.06;
      dPos[s + 2] = seeds[s + 2] + Math.cos(t * 0.11 + i * 2.3) * 0.05;
    }
    dGeo.attributes.position.needsUpdate = true;
    if (lampOn > 0) {
      const flick = 1 + Math.sin(t * 7.3) * 0.006 + Math.sin(t * 13.1) * 0.004;
      applyLamp(lampOn, flick);
    }
    powerLed.material.color.setHSL(0.02, 1, 0.45 + Math.sin(t * 2) * 0.05);
  };

  return {
    lamp,
    drawers: drawers.map(({ group, closedZ, hit, anchor }) => ({ group, closedZ, hit, anchor })),
    tv: { group: tv, screen, hit: [tvHit], glow: tvGlow },
    magnifier: { group: mag },
    nameplate: { hit: [npBase, npPlate, npBack] },
    stack: { anchor: stackAnchor },
    chess: { hit: [chessHit], group: chessRoot },
    deskPoint: new THREE.Vector3(0.0, 0.765, -1.12),
    update,
  };
}
