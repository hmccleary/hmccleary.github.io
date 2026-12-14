import * as THREE from 'three';
import { buildScene } from './scene.js';
import { PROFILE, PROJECTS } from './content.js';

{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const sleep = ms => new Promise(r => setTimeout(r, reduce ? Math.min(ms, 120) : ms));

/* ---------- renderer / camera ---------- */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.02, 60);

const W = buildScene(scene, renderer, PROJECTS);
const deskPoint = (W.deskPoint || new THREE.Vector3(0, 0.765, -1.12)).clone();

/* ---------- poses ---------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const portrait = () => camera.aspect < 0.8;
function overviewPose() {
  return portrait() ? { pos: V(0, 1.6, 1.9), target: V(0, 0.85, -1.2) } : { pos: V(0, 1.55, 1.3), target: V(0, 0.8, -1.2) };
}
function deskPose() {
  return portrait() ? { pos: V(0, 1.78, -0.6), target: V(0, 0.77, -1.13) } : { pos: V(0, 1.48, -0.52), target: V(0, 0.77, -1.15) };
}
function tvPose() {
  const s = W.tv.screen; s.updateWorldMatrix(true, false);
  const p = new THREE.Vector3().setFromMatrixPosition(s.matrixWorld);
  const n = new THREE.Vector3(0, 0, 1).transformDirection(s.matrixWorld);
  const d = portrait() ? 1.25 : 0.72;
  return { pos: p.clone().addScaledVector(n, d).add(V(0, 0.03, 0)), target: p };
}
function fitFov() { camera.fov = portrait() ? 70 : 50; camera.updateProjectionMatrix(); }
fitFov();

const cam = { pos: V(0, 1.75, 4.4), target: V(0, 0.95, -1.2) };
const par = new THREE.Vector2(), parGoal = new THREE.Vector2();
camera.position.copy(cam.pos); camera.lookAt(cam.target);

/* ---------- tweens ---------- */
const tweens = new Set();
const ease = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const easeOut = k => 1 - Math.pow(1 - k, 3);
function tween(dur, fn, e = ease) {
  if (reduce) dur = Math.min(dur, 0.2);
  return new Promise(res => { const t = { t: 0, dur: Math.max(dur, 0.001), fn, e, res }; tweens.add(t); fn(0); });
}
function moveCam(pose, dur = 1.4) {
  const p0 = cam.pos.clone(), t0 = cam.target.clone();
  return tween(dur, k => { cam.pos.lerpVectors(p0, pose.pos, k); cam.target.lerpVectors(t0, pose.target, k); });
}

/* ---------- state ---------- */
let _state = 'intro';          // intro | overview | busy | reading | tv
const stateBox = {};
Object.defineProperty(stateBox, 'v', { get: () => _state, set: v => { _state = v; document.body.dataset.mode = v; } });
let current = -1;              // project index, -2 = about
let fromDossier = false;
const hintEl = $('#hint'), tipEl = $('#tip');
function hint(text) { if (text) { hintEl.textContent = text; hintEl.classList.add('on'); } else hintEl.classList.remove('on'); }

/* ---------- audio ---------- */
let ac = null, master = null, noiseBuf = null, soundOn = true;
function initAudio() {
  if (ac) return;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { ac = null; }
}
function noise(dur, { type = 'bandpass', f0 = 1000, f1 = f0, q = 1, gain = 0.3, at = 0, attack = 0.005 } = {}) {
  if (!ac || !soundOn) return;
  const t = ac.currentTime + at;
  const src = ac.createBufferSource(); src.buffer = noiseBuf;
  const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(f1, 20), t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master); src.start(t, Math.random()); src.stop(t + dur + 0.05);
}
function tone(freq, dur, { gain = 0.1, type = 'sine', at = 0, f1 = freq } = {}) {
  if (!ac || !soundOn) return;
  const t = ac.currentTime + at;
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
const sfx = {
  click() { noise(0.04, { type: 'highpass', f0: 2500, gain: 0.5 }); noise(0.05, { type: 'bandpass', f0: 900, gain: 0.25, at: 0.05 }); },
  drawer(open = true) {
    noise(0.55, { f0: open ? 260 : 700, f1: open ? 750 : 260, q: 0.7, gain: 0.22, attack: 0.04 });
    tone(open ? 70 : 90, 0.12, { gain: 0.25, at: 0.5 }); noise(0.06, { f0: 1800, gain: 0.15, at: 0.5 });
  },
  paper() { noise(0.32, { type: 'highpass', f0: 2600, f1: 4200, gain: 0.16, attack: 0.03 }); noise(0.2, { type: 'highpass', f0: 3200, gain: 0.1, at: 0.18 }); },
  tick() { noise(0.025, { type: 'highpass', f0: 4000, gain: 0.12 }); },
  tvOn() { tone(7800, 1.6, { gain: 0.018 }); noise(0.7, { type: 'lowpass', f0: 6000, f1: 1500, gain: 0.18 }); tone(55, 0.25, { gain: 0.2 }); },
  tvOff() { tone(900, 0.3, { gain: 0.05, f1: 80 }); noise(0.2, { type: 'lowpass', f0: 3000, gain: 0.1 }); }
};
$('#sound').addEventListener('click', e => {
  soundOn = !soundOn; e.currentTarget.textContent = soundOn ? 'Sound on' : 'Sound off';
  e.currentTarget.setAttribute('aria-pressed', soundOn);
  if (video) video.muted = !soundOn || videoMuted;
});

/* ---------- hit targets ---------- */
const hitList = [];
W.drawers.forEach((d, i) => d.hit.forEach(m => { m.userData.hitInfo = { kind: 'drawer', i }; hitList.push(m); }));
W.tv.hit.forEach(m => { m.userData.hitInfo = { kind: 'tv' }; hitList.push(m); });
W.nameplate.hit.forEach(m => { m.userData.hitInfo = { kind: 'name' }; hitList.push(m); });
if (W.chess) W.chess.hit.forEach(m => { m.userData.hitInfo = { kind: 'chess' }; hitList.push(m); });
const drawerGoal = W.drawers.map(() => 0);
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2(-9, -9);
let pointerIn = false, hover = null, lastClient = { x: 0, y: 0 };
// portrait screens can't fit the whole office: drag sideways to look around
let pan = 0, panGoal = 0, drag = null, dragged = false;
const OV_HINT = () => portrait() ? 'Swipe to look around · tap a drawer, the TV, the nameplate or the chessboard' : 'Pull a drawer to open a project · the TV, nameplate and chessboard work too';
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, p: panGoal }; dragged = false; });
addEventListener('pointerup', () => { drag = null; });
addEventListener('pointercancel', () => { drag = null; });

function pick(cx, cy) {
  const r = canvas.getBoundingClientRect();
  const v = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(v, camera);
  const h = ray.intersectObjects(hitList, false)[0];
  return h ? h.object.userData.hitInfo : null;
}
canvas.addEventListener('pointermove', e => {
  pointerIn = true; lastClient = { x: e.clientX, y: e.clientY };
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  if (e.pointerType !== 'touch') parGoal.set(ndc.x, ndc.y);
  if (drag && portrait() && stateBox.v === 'overview') {
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 6) dragged = true;
    if (dragged) panGoal = Math.max(-0.95, Math.min(0.95, drag.p - dx / innerWidth * 2.4));
  }
});
canvas.addEventListener('pointerleave', () => { pointerIn = false; setHover(null); parGoal.set(0, 0); });
canvas.addEventListener('click', e => {
  if (stateBox.v !== 'overview' || dragged) return;
  const h = pick(e.clientX, e.clientY);
  if (!h) return;
  setHover(null);
  if (h.kind === 'drawer') openProject(h.i);
  else if (h.kind === 'name') openProject(-2);
  else if (h.kind === 'chess') goChess();
  else if (h.kind === 'tv') { const vi = PROJECTS.findIndex(p => p.video); if (vi >= 0) enterTV(vi, false); }
});

function goChess() {
  try { sfx.click(); } catch (_) {}
  const v = document.createElement('div');
  v.style.cssText = 'position:fixed;inset:0;background:#07090d;opacity:0;transition:opacity .6s;z-index:50';
  document.body.appendChild(v); requestAnimationFrame(() => { v.style.opacity = 1; });
  setTimeout(() => { location.href = 'chess/'; }, 650);
  setTimeout(() => v.remove(), 3000);
}
function tipFor(h) {
  if (h.kind === 'drawer') { const p = PROJECTS[h.i]; return p && p.tip ? p.tip : { title: p?.drawerLabel || 'Project', line: '' }; }
  if (h.kind === 'name') return { title: PROFILE.name, line: 'About me' };
  if (h.kind === 'chess') return { title: 'Chess opening trainer', line: 'Click to sit down and play' };
  const p = PROJECTS.find(p => p.video);
  return p ? { title: p.video.title || 'Project video', line: 'Click to tune in' } : { title: 'Old TV', line: 'No signal' };
}
function setHover(h) {
  const same = h && hover && h.kind === hover.kind && h.i === hover.i;
  if (same) return;
  hover = h;
  W.drawers.forEach((d, i) => { if (stateBox.v === 'overview') drawerGoal[i] = h && h.kind === 'drawer' && h.i === i ? 0.05 : 0; });
  canvas.style.cursor = h ? 'pointer' : 'default';
  if (h) {
    const t = tipFor(h);
    tipEl.innerHTML = `<b>${esc(t.title)}</b>${esc(t.line)}`;
    tipEl.classList.add('on');
    sfx.tick();
  } else tipEl.classList.remove('on');
}
function placeTip() {
  const x = Math.min(lastClient.x, innerWidth - 280), y = Math.min(lastClient.y, innerHeight - 90);
  tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
}

/* ---------- folder ---------- */
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const FW = 0.32, FD = 0.24;
const manila = new THREE.MeshStandardMaterial({ color: 0xd8b676, roughness: 0.85 });
const folder = new THREE.Group(); folder.visible = false; scene.add(folder);
const board = new THREE.Mesh(new THREE.BoxGeometry(FW, 0.003, FD), manila);
board.castShadow = board.receiveShadow = true; folder.add(board);
const tab = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.003, 0.03), manila);
tab.position.set(-0.08, 0, -FD / 2 - 0.015); tab.castShadow = true; folder.add(tab);
const tabLabelMat = new THREE.MeshStandardMaterial({ roughness: 0.9 });
const tabLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.022), tabLabelMat);
tabLabel.rotation.x = -Math.PI / 2; tabLabel.position.set(-0.08, 0.0021, -FD / 2 - 0.016); folder.add(tabLabel);
const paperMat = new THREE.MeshStandardMaterial({ roughness: 0.95 });
const paper = new THREE.Mesh(new THREE.PlaneGeometry(FW * 0.86, FD * 0.9), paperMat);
paper.rotation.x = -Math.PI / 2; paper.position.y = 0.0025; paper.receiveShadow = true; folder.add(paper);
const coverPivot = new THREE.Group(); coverPivot.position.set(-FW / 2, 0.004, 0); folder.add(coverPivot);
const cover = new THREE.Mesh(new THREE.BoxGeometry(FW, 0.002, FD), manila);
cover.position.x = FW / 2; cover.castShadow = true; coverPivot.add(cover);

function dressFolder(p) {
  const tabText = p ? p.folderTab || p.drawerLabel : 'About';
  const title = p ? (p.tip?.title || p.drawerLabel) : PROFILE.name;
  tabLabelMat.map?.dispose(); paperMat.map?.dispose();
  tabLabelMat.map = canvasTex(256, 56, (g, w, h) => {
    g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b1c20'; g.font = '700 26px Archivo, sans-serif'; g.textBaseline = 'middle';
    g.fillText(String(tabText).slice(0, 18), 10, h / 2 + 1);
  });
  paperMat.map = canvasTex(512, 384, (g, w, h) => {
    g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b1c20'; g.font = '800 30px Archivo, sans-serif';
    wrap(g, String(title), 34, 58, w - 68, 34, 2);
    g.fillStyle = '#9b968a';
    for (let y = 150; y < h - 30; y += 18) g.fillRect(34, y, (w - 68) * (0.55 + Math.random() * 0.45), 6);
    g.strokeStyle = '#b3261e'; g.lineWidth = 4; g.globalAlpha = 0.7; g.strokeRect(w - 150, 22, 120, 40); g.globalAlpha = 1;
  });
  tabLabelMat.needsUpdate = paperMat.needsUpdate = true;
}
function wrap(g, text, x, y, maxW, lh, maxLines) {
  const words = text.split(' '); let line = '', n = 0;
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; if (++n >= maxLines) return; } else line = t;
  }
  g.fillText(line, x, y);
}
const qUpright = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
const qFlat = new THREE.Quaternion();

/* magnifier */
const mag = W.magnifier.group;
const magRest = { pos: mag.position.clone(), quat: mag.quaternion.clone() };
function magHoverPose() {
  const p = deskPoint.clone().add(V(0.2, 0.15, 0.06));
  if (mag.parent) mag.parent.worldToLocal(p);
  return { pos: p, quat: magRest.quat.clone().premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.6, -0.5, 0.25))) };
}
function moveMag(to, dur) {
  const p0 = mag.position.clone(), q0 = mag.quaternion.clone();
  return tween(dur, k => { mag.position.lerpVectors(p0, to.pos, k); mag.position.y += Math.sin(k * Math.PI) * 0.05; mag.quaternion.slerpQuaternions(q0, to.quat, k); });
}

function bez(p0, c, p1, k) {
  const a = 1 - k;
  return new THREE.Vector3(
    a * a * p0.x + 2 * a * k * c.x + k * k * p1.x,
    a * a * p0.y + 2 * a * k * c.y + k * k * p1.y,
    a * a * p0.z + 2 * a * k * c.z + k * k * p1.z);
}
function flyFolder(fromPos, fromQ, toPos, toQ, dur) {
  const c = fromPos.clone().lerp(toPos, 0.5); c.y = Math.max(fromPos.y, toPos.y) + 0.32;
  return tween(dur, k => { folder.position.copy(bez(fromPos, c, toPos, k)); folder.quaternion.slerpQuaternions(fromQ, toQ, k); });
}
let folderFrom = null;   // { kind:'drawer', i } | { kind:'stack' }
const flatQ = () => qFlat.clone().setFromEuler(new THREE.Euler(0, (Math.random() - 0.5) * 0.08, 0));
let landQ = qFlat;
function anchorPos(i) {
  const a = W.drawers[i].anchor; a.updateWorldMatrix(true, false);
  return new THREE.Vector3().setFromMatrixPosition(a.matrixWorld);
}
function stackPos() {
  const a = W.stack.anchor; a.updateWorldMatrix(true, false);
  return new THREE.Vector3().setFromMatrixPosition(a.matrixWorld).add(V(0, 0.004, 0));
}

/* ---------- open / close ---------- */
async function openProject(i) {
  if (stateBox.v !== 'overview') return;
  stateBox.v = 'busy'; current = i; setHover(null); hint(''); closeIndex();
  const p = i >= 0 ? PROJECTS[i] : null;
  dressFolder(p);
  coverPivot.rotation.z = 0;
  const land = deskPoint.clone().add(V(0, 0.004, 0));
  landQ = flatQ();
  if (i >= 0) {
    folderFrom = { kind: 'drawer', i };
    drawerGoal[i] = 0.4; sfx.drawer(true);
    await sleep(560);
    const a = anchorPos(i);
    const inDrawer = a.clone().add(V(0, 0.1, 0)), above = a.clone().add(V(0, 0.48, 0.05));
    folder.position.copy(inDrawer); folder.quaternion.copy(qUpright); folder.visible = true;
    sfx.paper();
    await tween(0.5, k => folder.position.lerpVectors(inDrawer, above, k), easeOut);
    moveCam(deskPose(), 1.5);
    setTimeout(() => moveMag(magHoverPose(), 1.1), reduce ? 0 : 450);
    await flyFolder(above, qUpright, land, landQ, 1.15);
    drawerGoal[i] = 0; sfx.drawer(false);
  } else {
    folderFrom = { kind: 'stack' };
    const s = stackPos();
    folder.position.copy(s); folder.quaternion.copy(qFlat); folder.visible = true;
    sfx.paper();
    moveCam(deskPose(), 1.4);
    setTimeout(() => moveMag(magHoverPose(), 1.1), reduce ? 0 : 300);
    await flyFolder(s, qFlat, land, landQ, 1.1);
  }
  sfx.paper();
  await tween(0.55, k => { coverPivot.rotation.z = k * Math.PI * 0.97; });
  showDossier(p);
  stateBox.v = 'reading';
}

async function closeProject() {
  if (stateBox.v !== 'reading') return;
  stateBox.v = 'busy'; hideDossier(); hint('');
  await sleep(320);
  sfx.paper();
  await tween(0.45, k => { coverPivot.rotation.z = (1 - k) * Math.PI * 0.97; });
  moveCam(overviewPose(), 1.5);
  moveMag(magRest, 1.0);
  const from = folder.position.clone(), fromQ = folder.quaternion.clone();
  if (folderFrom && folderFrom.kind === 'drawer') {
    const i = folderFrom.i;
    drawerGoal[i] = 0.4; sfx.drawer(true);
    await sleep(250);
    const a = anchorPos(i);
    const above = a.clone().add(V(0, 0.48, 0.05)), inDrawer = a.clone().add(V(0, 0.1, 0));
    await flyFolder(from, fromQ, above, qUpright, 1.05);
    await tween(0.4, k => folder.position.lerpVectors(above, inDrawer, k));
    folder.visible = false;
    drawerGoal[i] = 0; sfx.drawer(false);
    await sleep(350);
  } else {
    await flyFolder(from, fromQ, stackPos(), qFlat, 1.0);
    folder.visible = false;
  }
  current = -1; stateBox.v = 'overview';
  hint(OV_HINT());
}

/* ---------- dossier ---------- */
const dossier = $('#dossier'), sheet = $('#sheet'), sheetIn = $('#sheetIn');
let tabs = [], activeTab = null, pageIdx = 1, curProject = null;
function showDossier(p) {
  curProject = p;
  tabs = p ? (p.tabs || []) : [{ id: 'about', label: 'About', kind: 'html', html: PROFILE.about }];
  const first = tabs.find(t => t.kind !== 'tv');
  pageIdx = 1;
  renderTab(first ? first.id : null);
  dossier.classList.add('open'); dossier.setAttribute('aria-hidden', 'false');
  sheet.scrollTop = 0;
  setTimeout(() => sheet.focus({ preventScroll: true }), 50);
  hint('');
}
function hideDossier() {
  dossier.classList.remove('open'); dossier.setAttribute('aria-hidden', 'true'); lensHide();
}
function renderTab(id) {
  activeTab = tabs.find(t => t.id === id) || null;
  const bar = tabs.length > 1 ? `<div class="tabs" role="tablist">${tabs.map(t =>
    `<button data-tab="${esc(t.id)}" class="${t.kind === 'tv' ? 'tv' : ''}" aria-pressed="${t.kind !== 'tv' && activeTab && t.id === activeTab.id}">${esc(t.label)}</button>`).join('')}</div>` : '';
  let body = '';
  const p = curProject;
  if (!activeTab) body = '';
  else if (activeTab.kind === 'html') body = activeTab.html || '';
  else if (activeTab.kind === 'pages' && p && p.pages) {
    const n = p.pages.count;
    const jump = (p.pages.jump || []).map(j => `<button data-page="${+j.page}">${esc(j.label)}</button>`).join('');
    body = `<div class="pager"><button data-pg="-1" aria-label="Previous page">Previous</button><span aria-live="polite">Page ${pageIdx} of ${n}</span><button data-pg="1" aria-label="Next page">Next</button></div>
      ${jump ? `<div class="jump">${jump}</div>` : ''}
      <img class="page" src="${esc(p.pages.src(pageIdx))}" alt="Report page ${pageIdx} of ${n}">
      <p class="note" style="margin-top:12px">Move the reading glass over the page to read the fine print. Arrow keys turn pages.</p>`;
  } else if (activeTab.kind === 'photos' && p && p.photos) {
    body = `<div class="photos">${p.photos.map(ph => `<figure><img src="${esc(ph.src)}" alt="${esc(ph.caption)}" loading="lazy"><figcaption>${esc(ph.caption)}</figcaption></figure>`).join('')}</div>`;
  }
  sheetIn.innerHTML = bar + `<div class="tabbody">${body}</div>`;
  sheetIn.querySelectorAll('img').forEach(im => im.addEventListener('load', cloneLens, { once: true }));
  cloneLens();
}
sheetIn.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || stateBox.v !== 'reading') return;
  if (b.dataset.tab) {
    const t = tabs.find(t => t.id === b.dataset.tab);
    if (t && t.kind === 'tv') { const i = current; if (i >= 0) enterTV(i, true); return; }
    sfx.paper(); renderTab(b.dataset.tab); sheet.scrollTop = 0;
  } else if (b.dataset.pg) turnPage(+b.dataset.pg);
  else if (b.dataset.page) { pageIdx = Math.min(Math.max(1, +b.dataset.page), curProject.pages.count); sfx.paper(); renderTab(activeTab.id); }
});
function turnPage(d) {
  if (!activeTab || activeTab.kind !== 'pages') return;
  const n = curProject.pages.count, ni = Math.min(Math.max(1, pageIdx + d), n);
  if (ni === pageIdx) return;
  pageIdx = ni; sfx.paper();
  const top = sheet.scrollTop; renderTab(activeTab.id); sheet.scrollTop = top;
}
$('#close').addEventListener('click', () => closeProject());

/* ---------- reading glass ---------- */
const lens = $('#lens'), lensIn = $('#lensIn'), lensBtn = $('#lensbtn');
const ZOOM = 2.2;
let lensOn = false, lensPt = null; // reading glass disabled by request
function setLensBtn() { lensBtn.textContent = lensOn ? 'Reading glass on' : 'Reading glass off'; lensBtn.setAttribute('aria-pressed', lensOn); }
setLensBtn();
lensBtn.addEventListener('click', () => { lensOn = !lensOn; setLensBtn(); if (!lensOn) lensHide(); sfx.tick(); });
function cloneLens() {
  lensIn.innerHTML = '';
  const c = sheetIn.cloneNode(true);
  c.removeAttribute('id'); c.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
  c.setAttribute('aria-hidden', 'true');
  lensIn.appendChild(c);
  lensIn.style.width = sheetIn.offsetWidth + 'px';
  if (lensPt) lensMove(lensPt.x, lensPt.y);
}
function lensMove(x, y) {
  const r = sheetIn.getBoundingClientRect();
  const sr = sheet.getBoundingClientRect();
  if (x < sr.left || x > sr.right || y < sr.top || y > sr.bottom) { lensHide(); return; }
  lensPt = { x, y };
  const size = lens.offsetWidth || 250, inner = size / 2 - 11;
  lens.style.transform = `translate(${x - size / 2}px,${y - size / 2}px)`;
  lens.style.left = '0px'; lens.style.top = '0px';
  const px = x - r.left, py = y - r.top;
  lensIn.style.transform = `translate(${inner - px * ZOOM}px,${inner - py * ZOOM}px) scale(${ZOOM})`;
  lens.classList.add('on');
}
function lensHide() { lens.classList.remove('on'); lensPt = null; }
sheet.addEventListener('pointermove', e => {
  if (!lensOn || stateBox.v !== 'reading') return;
  if (e.pointerType === 'touch') return;
  if (e.target.closest('button, .tabs, .pager, .jump')) { lens.classList.remove('on'); lensPt = { x: e.clientX, y: e.clientY }; return; }
  lensMove(e.clientX, e.clientY);
});
sheet.addEventListener('pointerleave', lensHide);
sheet.addEventListener('scroll', () => { if (lensPt && lens.classList.contains('on')) lensMove(lensPt.x, lensPt.y); }, { passive: true });

/* ---------- TV ---------- */
const tvMat = new THREE.ShaderMaterial({
  toneMapped: false,
  uniforms: {
    map: { value: null }, uTime: { value: 0 }, uPower: { value: 0 }, uStatic: { value: 0.6 },
    uAspect: { value: 4 / 3 }, uBright: { value: 1 }
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D map; uniform float uTime,uPower,uStatic,uAspect,uBright; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 uv=vUv-0.5;
      uv*=1.0+dot(uv,uv)*0.24;
      vec2 s=uv+0.5;
      float inside=step(0.0,s.x)*step(s.x,1.0)*step(0.0,s.y)*step(s.y,1.0);
      float pv=clamp(uPower*2.0,0.0,1.0), ph=clamp(uPower*2.0-1.0,0.0,1.0);
      float hy=mix(0.004,0.52,ph*ph), hx=mix(0.0,0.52,pv);
      float mask=step(abs(s.y-0.5),hy)*step(abs(s.x-0.5),hx);
      float sa=4.0/3.0; vec2 v=s;
      if(uAspect<sa){ v.x=(s.x-0.5)/(uAspect/sa)+0.5; } else { v.y=(s.y-0.5)/(sa/uAspect)+0.5; }
      v.x+=0.0018*sin(uTime*2.7+s.y*38.0)+0.004*step(0.985,fract(s.y*1.3-uTime*0.21));
      float inV=step(0.0,v.x)*step(v.x,1.0)*step(0.0,v.y)*step(v.y,1.0);
      vec3 col;
      col.r=texture2D(map,v+vec2(0.0028,0.0)).r;
      col.g=texture2D(map,v).g;
      col.b=texture2D(map,v-vec2(0.0028,0.0)).b;
      col*=inV;
      col+= (1.0-inV)*vec3(0.02,0.025,0.03);
      float n=hash(floor(s*vec2(300.0,225.0))+vec2(fract(uTime*7.3)*113.0,fract(uTime*3.1)*71.0));
      col=mix(col,vec3(n*0.9),uStatic);
      float roll=smoothstep(0.0,0.12,fract(s.y*0.8+uTime*0.12))*smoothstep(0.24,0.12,fract(s.y*0.8+uTime*0.12));
      col+=roll*0.05;
      col*=0.86+0.14*sin(s.y*3.14159*300.0);
      col*=smoothstep(0.78,0.28,length(uv*vec2(0.95,1.1)));
      col=col*mask*inside*uBright;
      col+=mask*inside*(1.0-ph)*vec3(1.6,1.7,1.9)*step(0.001,uPower);
      gl_FragColor=vec4(col,1.0);
    }`
});
W.tv.screen.material = tvMat;
const glow0 = W.tv.glow ? W.tv.glow.intensity : 0;
if (W.tv.glow) W.tv.glow.intensity = 0;

const vidProject = PROJECTS.find(p => p.video);
function idleTexture(noSignal) {
  return canvasTex(640, 480, (g, w, h) => {
    const bars = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'];
    bars.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * w / 7, 0, w / 7 + 1, h * 0.42); });
    g.fillStyle = '#0d1420'; g.fillRect(0, h * 0.42, w, h * 0.58);
    g.fillStyle = '#f2f2f2'; g.textAlign = 'center';
    if (noSignal || !vidProject) {
      g.font = '800 64px Archivo, sans-serif'; g.fillText('NO SIGNAL', w / 2, h * 0.72);
    } else {
      g.font = '800 76px Archivo, sans-serif'; g.fillText(vidProject.video.channel || 'CH 3', w / 2, h * 0.6);
      g.font = '600 30px Archivo, sans-serif'; wrapC(g, vidProject.video.title || '', w / 2, h * 0.72, w - 60, 34);
      g.font = '400 26px Archivo, sans-serif'; g.fillStyle = '#c39a45'; g.fillText('Click to tune in', w / 2, h * 0.93);
    }
  });
}
function wrapC(g, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', lines = [];
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  lines.push(line); lines.slice(0, 2).forEach((l, i) => g.fillText(l, x, y + i * lh));
}
let idleTex = idleTexture(false);
tvMat.uniforms.map.value = idleTex;

let video = null, videoTex = null, videoMuted = true, videoFailed = false;
function getVideo(p) {
  if (video) return video;
  video = document.createElement('video');
  video.src = p.video.src; if (p.video.poster) video.poster = p.video.poster;
  video.loop = true; video.muted = true; video.playsInline = true; video.preload = 'auto';
  video.setAttribute('playsinline', ''); video.crossOrigin = 'anonymous';
  video.addEventListener('error', () => {
    videoFailed = true; idleTex = idleTexture(true);
    if (stateBox.v === 'tv') { tvMat.uniforms.map.value = idleTex; tvMat.uniforms.uAspect.value = 4 / 3; tvMat.uniforms.uStatic.value = 0.5; hint('The tape would not load. Try again later.'); }
  });
  video.addEventListener('loadedmetadata', () => { if (stateBox.v === 'tv' && video.videoWidth) tvMat.uniforms.uAspect.value = video.videoWidth / video.videoHeight; });
  videoTex = new THREE.VideoTexture(video);
  videoTex.minFilter = THREE.LinearFilter; videoTex.magFilter = THREE.LinearFilter;
  return video;
}
const tvbar = $('#tvbar'), tvPlay = $('#tvplay'), tvMute = $('#tvmute');
async function enterTV(i, fromDos) {
  const p = PROJECTS[i]; if (!p || !p.video) return;
  if (!(stateBox.v === 'overview' || (stateBox.v === 'reading' && fromDos))) return;
  stateBox.v = 'busy'; fromDossier = fromDos; setHover(null); hint(''); closeIndex();
  if (fromDos) { hideDossier(); await sleep(250); }
  const v = getVideo(p);
  const pr = v.play(); if (pr && pr.catch) pr.catch(() => {});
  sfx.tvOff();
  await tween(0.25, k => { tvMat.uniforms.uPower.value = 1 - k; });
  moveCam(tvPose(), 1.4);
  await sleep(500);
  if (!videoFailed) {
    tvMat.uniforms.map.value = videoTex;
    tvMat.uniforms.uAspect.value = v.videoWidth ? v.videoWidth / v.videoHeight : 9 / 16;
  }
  sfx.tvOn();
  tvMat.uniforms.uStatic.value = 0.9;
  await tween(0.7, k => { tvMat.uniforms.uPower.value = k; });
  tween(0.9, k => { tvMat.uniforms.uStatic.value = videoFailed ? 0.5 : 0.9 - 0.84 * k; });
  await sleep(500);
  videoMuted = true; v.muted = true;
  tvMute.textContent = 'Unmute'; tvPlay.textContent = 'Pause';
  tvbar.classList.add('on');
  stateBox.v = 'tv';
}
async function exitTV() {
  if (stateBox.v !== 'tv') return;
  stateBox.v = 'busy'; tvbar.classList.remove('on'); hint('');
  if (video) video.pause();
  sfx.tvOff();
  await tween(0.3, k => { tvMat.uniforms.uPower.value = 1 - k; });
  tvMat.uniforms.map.value = idleTex; tvMat.uniforms.uAspect.value = 4 / 3; tvMat.uniforms.uStatic.value = 0.55;
  if (fromDossier) {
    await moveCam(deskPose(), 1.3);
    showDossier(curProject);
    stateBox.v = 'reading';
  } else {
    await moveCam(overviewPose(), 1.3);
    stateBox.v = 'overview';
    hint(OV_HINT());
  }
  tween(0.5, k => { tvMat.uniforms.uPower.value = k; });
}
tvPlay.addEventListener('click', () => {
  if (!video) return;
  if (video.paused) { video.play().catch(() => {}); tvPlay.textContent = 'Pause'; } else { video.pause(); tvPlay.textContent = 'Play'; }
});
tvMute.addEventListener('click', () => {
  if (!video) return;
  videoMuted = !videoMuted; video.muted = videoMuted || !soundOn;
  tvMute.textContent = videoMuted ? 'Unmute' : 'Mute';
  if (!videoMuted && !soundOn) hint('Sound is off. Turn it on at the top right.');
});
$('#tvback').addEventListener('click', () => exitTV());

/* ---------- index menu ---------- */
const idx = $('#index'), idxBtn = $('#idxbtn');
idx.innerHTML = [`<button role="menuitem" data-open="-2"><b>About me</b><span>${esc(PROFILE.line || PROFILE.name)}</span></button>`]
  .concat(PROJECTS.map((p, i) => `<button role="menuitem" data-open="${i}"><b>${esc(p.tip?.title || p.drawerLabel)}</b><span>${esc(p.tip?.line || p.drawerSub || '')}</span></button>`)).join('');
function closeIndex() { idx.classList.remove('on'); idxBtn.setAttribute('aria-expanded', 'false'); }
idxBtn.addEventListener('click', () => {
  if (stateBox.v === 'intro') return;
  const on = !idx.classList.contains('on');
  idx.classList.toggle('on', on); idxBtn.setAttribute('aria-expanded', on);
});
idx.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (!b) return; closeIndex(); goto(+b.dataset.open); });
async function goto(i) {
  if (stateBox.v === 'busy' || stateBox.v === 'intro') return;
  if (stateBox.v === 'tv') { const fd = fromDossier; await exitTV(); if (fd && current === i) return; }
  if (stateBox.v === 'reading') { if (current === i) return; await closeProject(); }
  if (stateBox.v === 'overview') openProject(i);
}

/* ---------- keyboard ---------- */
addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (idx.classList.contains('on')) { closeIndex(); return; }
    if (stateBox.v === 'tv') exitTV(); else if (stateBox.v === 'reading') closeProject();
    return;
  }
  if (stateBox.v === 'reading' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && activeTab && activeTab.kind === 'pages') {
    e.preventDefault(); turnPage(e.key === 'ArrowRight' ? 1 : -1); return;
  }
  if (/^[1-9]$/.test(e.key) && +e.key <= PROJECTS.length && !e.metaKey && !e.ctrlKey && !e.altKey) goto(+e.key - 1);
});

/* ---------- intro ---------- */
const enter = $('#enter');
async function start() {
  if (stateBox.v !== 'intro') return;
  stateBox.v = 'busy';
  initAudio(); if (ac && ac.state === 'suspended') ac.resume();
  sfx.click();
  const flick = [[0.55, 70], [0, 90], [0.9, 50], [0.15, 110], [1, 0]];
  for (const [v, ms] of flick) { W.lamp.setOn(v); if (ms) await sleep(ms); }
  $('#intro').classList.add('gone');
  $('#hud').classList.add('on');
  if (portrait()) panGoal = -0.55;
  await moveCam(overviewPose(), reduce ? 0.2 : 2.6);
  sfx.tvOn();
  tvMat.uniforms.uStatic.value = 0.9;
  tween(0.6, k => { tvMat.uniforms.uPower.value = k; });
  tween(1.2, k => { tvMat.uniforms.uStatic.value = 0.9 - 0.35 * k; });
  stateBox.v = 'overview';
  hint(OV_HINT());
}
enter.addEventListener('click', start);
W.lamp.setOn(0);

/* ---------- resize ---------- */
function onResize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; fitFov();
  if (stateBox.v === 'overview') { const o = overviewPose(); cam.pos.copy(o.pos); cam.target.copy(o.target); }
  else if (stateBox.v === 'reading') { const o = deskPose(); cam.pos.copy(o.pos); cam.target.copy(o.target); }
  else if (stateBox.v === 'tv') { const o = tvPose(); cam.pos.copy(o.pos); cam.target.copy(o.target); }
  if (stateBox.v === 'reading') cloneLens();
}
addEventListener('resize', onResize);

/* ---------- loop ---------- */
const clock = new THREE.Clock();
let errCount = 0, frames = 0, t = 0;
const tmpV = new THREE.Vector3(), ZERO2 = new THREE.Vector2();
function safe(fn) { try { fn(); } catch (e) { if (errCount++ < 3) console.warn('frame step failed:', e); } }
function frame() {
  const dt = Math.min(clock.getDelta(), 0.1); t += dt;
  safe(() => {
    for (const tw of [...tweens]) {
      tw.t += dt; const k = Math.min(1, tw.t / tw.dur);
      tw.fn(tw.e(k));
      if (k >= 1) { tweens.delete(tw); tw.res(); }
    }
  });
  safe(() => {
    const kk = 1 - Math.exp(-dt * 9);
    W.drawers.forEach((d, i) => { d.group.position.z += (d.closedZ + drawerGoal[i] - d.group.position.z) * kk; });
  });
  safe(() => {
    if (stateBox.v === 'overview' && pointerIn && !coarse) {
      ray.setFromCamera(ndc, camera);
      const h = ray.intersectObjects(hitList, false)[0];
      setHover(h ? h.object.userData.hitInfo : null);
      if (hover) placeTip();
    } else if (hover && stateBox.v !== 'overview') setHover(null);
  });
  safe(() => {
    const goal = stateBox.v === 'overview' && !reduce ? parGoal : ZERO2;
    par.x += (goal.x - par.x) * Math.min(1, dt * 2.5); par.y += (goal.y - par.y) * Math.min(1, dt * 2.5);
    const pg = stateBox.v === 'overview' && portrait() ? panGoal : 0;
    pan += (pg - pan) * Math.min(1, dt * 4);
    camera.position.copy(cam.pos);
    camera.position.x += par.x * 0.09 + pan; camera.position.y += par.y * 0.05;
    tmpV.copy(cam.target); tmpV.x += pan;
    camera.lookAt(tmpV);
  });
  safe(() => { W.update && W.update(t, dt); });
  safe(() => {
    tvMat.uniforms.uTime.value = t;
    if (W.tv.glow) {
      const p = tvMat.uniforms.uPower.value;
      const flick = stateBox.v === 'tv' ? 0.75 + Math.random() * 0.35 : 0.55 + Math.random() * 0.25;
      W.tv.glow.intensity = glow0 * p * flick;
    }
  });
  try { renderer.render(scene, camera); } catch (e) { if (errCount++ < 3) console.warn('render failed:', e); }
  if (++frames === 2) { enter.disabled = false; enter.classList.add('ready'); $('#load').textContent = 'Best with sound on.'; }
}
renderer.setAnimationLoop(frame);

window.__app = {
  camera, scene, W,
  get state() { return stateBox.v; },
  api: { open: goto, close: closeProject, tv: i => enterTV(i ?? PROJECTS.findIndex(p => p.video), stateBox.v === 'reading'), exitTV, start, turnPage }
};
}
